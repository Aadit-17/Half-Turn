import * as THREE from 'three';
import type { Club, EngineApi, MomentResult, MomentSpec } from '../shared/types';
import { createAudio } from './audio';
import { type Kit, KEEPER_KITS, awayKit, kitOf } from './figure';
import { type PlayerView, SQUAD_SIZE, createPlayer, squadReady } from './players';
import { Hud } from './hud';
import { angDiff, clamp, dirOf, p } from './math';
import { CLIP_FONTS, END_CARD, type ClipInfo, drawEndCard, drawPlay } from './clip';
import { Referee } from './referee';
import { REC_DT, Recorder, type Recording, actorAt, ballAt, recording } from './replay';
import { type Moment, buildMoment, runScript } from './scenarios';
import type { Actor, Match, MatchEvent } from './sim';
import { buildWorld } from './world';

const STEP = 1 / 120;
const EYE = 1.72;
const SENS = 0.0022;
const WALK = 5.3;
const SPRINT = 7.4;
/** How far off the crosshair (radians) a teammate can be and still be the pass target. */
const AIM_CONE = 0.3;
/** Holding the click this long makes it a lofted ball. */
const LOB_HOLD_MS = 280;
/** A second click inside this window turns a pass into a through ball. */
const DOUBLE_MS = 220;
/** Holding Space this long reaches full shot power. */
const SHOT_CHARGE_MS = 700;
/** The result card ignores clicks and keys this long, so input meant for play doesn't skip it. */
const RESULT_LOCK_MS = 900;
/** ?speed=0.25 slows the match clock (not the camera): handy for practice and for testing. */
const TIME_SCALE = clamp(Number(new URLSearchParams(location.search).get('speed') ?? 1) || 1, 0.05, 2);

const IDLE_CLUB: Club = { id: 'idle-a', name: '', short: '', color: '#0f5b3a', trim: '#f2ede3', strength: 0.7 };
const IDLE_OPP: Club = { id: 'idle-b', name: '', short: '', color: '#a8322d', trim: '#15181d', strength: 0.7 };

/** scan: on the pitch with the clock stopped, free to look around before kick-off. */
type Mode = 'idle' | 'intro' | 'scan' | 'live' | 'paused' | 'result' | 'replay';
type Action = 'pass' | 'loft' | 'through' | 'shoot';

export function createEngine(stage: HTMLElement, hudRoot: HTMLElement): EngineApi {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  buildWorld(scene, renderer);
  const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.05, 900);
  camera.rotation.order = 'YXZ';

  const audio = createAudio();
  const hud = new Hud(hudRoot, () => {
    audio.setMuted(!audio.muted);
    return audio.muted;
  });
  hud.setMuted(audio.muted);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.45 }));
  ball.castShadow = true;
  scene.add(ball);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.7, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  let mode: Mode = 'idle';
  let match: Match | null = null;
  let mo: Moment | null = null;
  let ref: Referee | null = null;
  let spec: MomentSpec | null = null;
  let resolveMoment: ((r: MomentResult | null) => void) | null = null;
  /** What the pause menu returns to. */
  let pausedFrom: 'intro' | 'scan' | 'live' = 'live';
  let recorder: Recorder | null = null;
  let mountedKits: Kit[] = [];
  let mountedRot = 0;
  let result: MomentResult | null = null;
  let figs: PlayerView[] = [];
  let yaw = 0;
  let pitch = -0.1;
  let acc = 0;
  let bob = 0;
  let stride = 0;
  let firstMoment = true;
  let queued: { action: Action; target: Actor | null; power: number } | null = null;
  let clickDown: number | null = null;
  let pendingClick: { timer: number; target: Actor | null } | null = null;
  let spaceDown: number | null = null;
  let aimed: Actor | null = null;
  let tagged: Actor[] = [];
  let shouted = false;
  let idleAngle = 0;
  let receivedAt = -1;
  /** Pointer lock was refused (no focus, embedded frame): play on with plain mouse movement. */
  let freeLook = false;
  const keys = new Set<string>();

  // ---- scene mounting --------------------------------------------------------

  function mount(m: Match, home: Club, away: Club, showMe: boolean, seed: number) {
    for (const f of figs) scene.remove(f.root);
    const ours = kitOf(home.color, home.trim, home.pattern, home.alt);
    const theirs: Kit = awayKit(ours, away.color, away.trim, away.pattern, away.alt);
    // Each moment draws all 22 squad faces in a seed-dependent order, so nobody appears twice.
    const rot = Math.abs(seed) % SQUAD_SIZE;
    mountedRot = rot;
    mountedKits = m.actors.map((a) => (a.isGK ? KEEPER_KITS[a.team] : a.team === 0 ? ours : theirs));
    figs = m.actors.map((a, i) => {
      const kit = mountedKits[i];
      const f = createPlayer(kit, a.num, (i + rot) % SQUAD_SIZE);
      f.root.visible = showMe || !a.isMe;
      scene.add(f.root);
      return f;
    });
    match = m;
  }

  function newIdle() {
    const s: MomentSpec = {
      kind: 'buildup',
      minute: 1,
      seed: (Math.random() * 1e9) | 0,
      club: IDLE_CLUB,
      opponent: IDLE_OPP,
      home: true,
      scoreFor: 0,
      scoreAgainst: 0,
      difficulty: 0.5,
      matchday: 0,
    };
    const m = buildMoment(s).match;
    m.me.isMe = false;
    mount(m, IDLE_CLUB, IDLE_OPP, true, s.seed);
  }

  // ---- input -----------------------------------------------------------------

  const canvas = renderer.domElement;
  const locked = () => document.pointerLockElement === canvas;
  const lock = () => {
    try {
      const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch {
      /* the next click tries again */
    }
  };

  addEventListener('mousedown', (e) => {
    // HUD buttons (sound, pause, the pause menu) handle their own clicks.
    if ((e.target as HTMLElement).closest?.('button')) return;
    if (mode === 'replay') {
      closeReplay();
      return;
    }
    if (mode === 'scan') {
      begin();
      return;
    }
    if (mode === 'intro' || mode === 'paused') {
      audio.start();
      lock();
      return;
    }
    if (mode === 'result') {
      if (resultReady()) finish();
      return;
    }
    if (mode !== 'live' || !(locked() || freeLook)) return;
    if (e.button === 2) {
      act('loft', aimed);
      return;
    }
    if (e.button !== 0) return;
    // Off the ball a click is a tackle, so it fires at once.
    if (!onTheBall()) {
      act('pass', aimed);
      return;
    }
    if (pendingClick) {
      clearTimeout(pendingClick.timer);
      const target = pendingClick.target ?? aimed;
      pendingClick = null;
      clickDown = null;
      act('through', target);
      return;
    }
    clickDown = performance.now();
  });
  addEventListener('mouseup', (e) => {
    if (e.button !== 0 || clickDown === null) return;
    const held = performance.now() - clickDown;
    clickDown = null;
    if (mode !== 'live') return;
    if (held >= LOB_HOLD_MS) {
      act('loft', aimed);
      return;
    }
    // Wait briefly for a second click before committing to a plain pass, unless someone is on him:
    // under pressure the pass goes at once.
    const target = aimed;
    const m = match;
    if (m && m.ball.owner === m.me && m.actors.some((o) => o.team !== 0 && Math.hypot(o.pos.x - m.me.pos.x, o.pos.z - m.me.pos.z) < 2.5)) {
      act('pass', target);
      return;
    }
    pendingClick = {
      target,
      timer: window.setTimeout(() => {
        pendingClick = null;
        if (mode === 'live') act('pass', target);
      }, DOUBLE_MS),
    };
  });
  addEventListener('contextmenu', (e) => {
    if (mode !== 'idle') e.preventDefault();
  });
  document.addEventListener('pointerlockerror', () => {
    freeLook = true;
    if (mode === 'intro') scan();
    else if (mode === 'paused') unpause();
  });
  document.addEventListener('pointerlockchange', () => {
    if (locked()) {
      freeLook = false;
      if (mode === 'intro') scan();
      else if (mode === 'paused') unpause();
    } else if (mode === 'live' || mode === 'scan') pause();
  });

  function pause() {
    if (mode !== 'live' && mode !== 'intro' && mode !== 'scan') return;
    pausedFrom = mode;
    mode = 'paused';
    keys.clear();
    spaceDown = null;
    clickDown = null;
    hud.charge(null, 'shot');
    hud.playing(false);
    hud.prompt(null);
    hud.paused(spec?.quitLabel ?? 'Quit to menu', lock, quit);
    if (locked()) document.exitPointerLock();
  }

  function unpause() {
    if (mode !== 'paused') return;
    if (pausedFrom === 'intro' || pausedFrom === 'scan') return scan();
    mode = 'live';
    hud.hideCard();
    hud.playing(true);
  }

  /** Leave the moment from the pause menu: nothing is scored and the caller gets null. */
  function quit() {
    if (mode !== 'paused' || !resolveMoment) return;
    const done = resolveMoment;
    resolveMoment = null;
    result = null;
    recorder = null;
    hud.hideCard();
    hud.hideBug();
    hud.showPause(false);
    audio.crowd(0.25);
    ring.visible = false;
    mode = 'idle';
    newIdle();
    done(null);
  }
  hud.onPause = () => (mode === 'paused' ? lock() : pause());
  addEventListener('mousemove', (e) => {
    if ((mode !== 'live' && mode !== 'scan') || !(locked() || freeLook)) return;
    yaw -= e.movementX * SENS;
    pitch = clamp(pitch - e.movementY * SENS, -1.1, 0.6);
  });
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (mode === 'replay') {
      if (e.code === 'KeyD' && !e.repeat) {
        void exportClip();
        return;
      }
      if (e.code === 'KeyV' && !e.repeat) {
        toggleView();
        return;
      }
      if (e.code === 'KeyF' && !e.repeat) {
        toggleFormat();
        return;
      }
      if (['Escape', 'Enter', 'Space', 'KeyR'].includes(e.code) && !e.repeat) {
        e.preventDefault();
        closeReplay();
      }
      return;
    }
    if (mode === 'result' && e.code === 'KeyR' && !e.repeat && result?.replayId !== undefined && resultReady()) {
      const rec = recording(result.replayId);
      if (rec) startReplay(rec, () => {});
      return;
    }
    if (mode === 'scan' && (e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      e.preventDefault();
      begin();
      return;
    }
    // Esc while the pointer is locked never arrives here: the browser drops the lock and that pauses.
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
      if (mode === 'live' || mode === 'intro' || mode === 'scan') pause();
      else if (mode === 'paused' && e.code === 'KeyP') lock();
      return;
    }
    if (mode === 'result' && (e.code === 'Enter' || e.code === 'Space')) {
      if (resultReady()) finish();
      return;
    }
    if (mode !== 'live') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
      if (onTheBall()) spaceDown = performance.now();
      else match?.tryTackle(match.me, yaw);
    }
    if (e.code === 'KeyE' && !e.repeat) act('through', aimed);
    // Let it run: a dummy, the incoming pass goes through to the man behind.
    if (e.code === 'KeyF' && !e.repeat && match && match.ball.intended === match.me && !match.ball.owner) {
      const to = match.letRun(match.me);
      if (to) hud.flash('DUMMY', true);
    }
    const n = /^Digit([1-4])$/.exec(e.code);
    if (n && tagged[Number(n[1]) - 1]) act('pass', tagged[Number(n[1]) - 1]);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Space' && spaceDown !== null) {
      const held = performance.now() - spaceDown;
      spaceDown = null;
      if (mode === 'live') act('shoot', null, 0.55 + 0.45 * clamp(held / SHOT_CHARGE_MS, 0, 1));
    }
  });
  addEventListener('blur', () => keys.clear());
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });

  // ---- moment lifecycle --------------------------------------------------------

  /** On the pitch before kick-off: the clock waits while the player looks around. */
  function scan() {
    if (!match || !mo) return;
    mode = 'scan';
    hud.hideCard();
    hud.playing(false);
    hud.prompt('Look around. Click or press Space to kick off.');
    audio.start();
    audio.crowd(0.3);
  }

  function begin() {
    if (!match || !mo) return;
    mode = 'live';
    hud.hideCard();
    hud.prompt(null);
    hud.playing(true);
    audio.start();
    audio.whistle('short');
    audio.crowd(0.35);
  }

  /** When the result card appeared; a click still meant for play mustn't skip it. */
  let resultAt = 0;
  const resultReady = () => performance.now() - resultAt > RESULT_LOCK_MS;

  function finish() {
    if (!result || !resolveMoment) return;
    const r = result;
    const done = resolveMoment;
    result = null;
    resolveMoment = null;
    hud.hideCard();
    hud.hideBug();
    hud.showPause(false);
    mode = 'idle';
    newIdle();
    done(r);
  }

  function end() {
    if (!ref || !spec) return;
    result = ref.result();
    if (recorder)
      result.replayId = recorder.save(result.summary, {
        player: spec.playerName ?? 'You',
        delta: result.ratingDelta,
        outcome: result.outcome,
        goal: result.teamGoal,
        club: spec.club.color,
      });
    recorder = null;
    mode = 'result';
    hud.showPause(false);
    if (locked()) document.exitPointerLock();
    hud.playing(false);
    hud.scorebug(spec, spec.minute, spec.scoreFor + (result.teamGoal ? 1 : 0), spec.scoreAgainst + (result.conceded ? 1 : 0));
    hud.result(result);
    resultAt = performance.now();
    audio.whistle('long');
    audio.crowd(0.25);
    ring.visible = false;
  }

  function onEvent(e: MatchEvent) {
    ref?.event(e);
    const me = match?.me;
    switch (e.type) {
      case 'kick':
        audio.kick(e.kind === 'shot' ? 1 : e.kind === 'lofted' ? 0.6 : 0.3 + e.power * 0.3);
        break;
      case 'control':
        audio.touch();
        if (e.by === me) {
          receivedAt = match!.t;
          if (queued) {
            const q = queued;
            queued = null;
            execute(q.action, q.target, q.power);
          }
        }
        break;
      case 'goal': {
        audio.react(e.team === 0 ? 'goal' : 'groan');
        // Slow motion for the ball hitting the net, then the graphic.
        slowUntil = performance.now() + 1500;
        goalAt = performance.now();
        startRipple(e.team === 0 ? 1 : -1, match!.ball.pos.z, match!.ball.pos.y);
        if (spec) {
          const ours = e.team === 0;
          const forG = spec.scoreFor + (ours ? 1 : 0);
          const agG = spec.scoreAgainst + (ours ? 0 : 1);
          const [hg, ag] = spec.home ? [forG, agG] : [agG, forG];
          const who = e.scorer?.isMe ? spec.playerName ?? 'You' : ours ? `${e.scorer?.label ?? spec.club.name}` : spec.opponent.name;
          const scoreLine = `${spec.home ? spec.club.short : spec.opponent.short} ${hg}–${ag} ${spec.home ? spec.opponent.short : spec.club.short}`;
          setTimeout(() => hud.goal(who.replace(/^the /, 'The '), spec!.minute, scoreLine, ours), 450);
          hud.scorebug(spec, spec.minute, forG, agG);
        }
        break;
      }
      case 'offside':
        audio.whistle('short');
        hud.flash('OFFSIDE');
        break;
      case 'dive':
        figs[match!.actors.indexOf(e.by)]?.dive?.(e.dz);
        break;
      case 'save':
        audio.react('chance');
        break;
      case 'out':
        if (e.last?.team === 0) audio.react('groan');
        break;
      case 'tackle':
        audio.touch();
        break;
    }
  }

  // ---- player actions ------------------------------------------------------------

  /** You have the ball, or a pass is on its way to you. */
  function onTheBall() {
    const m = match;
    return !!m && (m.ball.owner === m.me || (m.ball.intended === m.me && !m.ball.owner));
  }

  function act(action: Action, target: Actor | null, power = 0.9) {
    const m = match;
    if (!m) return;
    const me = m.me;
    if (m.ball.owner === me) execute(action, target, power);
    else if (m.ball.intended === me && !m.ball.owner) queued = { action, target, power };
    else if (action === 'pass') m.tryTackle(me, yaw);
  }

  function execute(action: Action, target: Actor | null, power = 0.9) {
    const m = match!;
    const me = m.me;
    const fwd = dirOf(yaw);
    if (action === 'shoot') {
      m.shoot(me, fwd, clamp(2.2 + pitch * 9, 0.3, 8), power);
      return;
    }
    const loft = action === 'loft';
    if (action === 'through' && target) m.throughBall(me, target, false);
    else if (target) m.pass(me, target.pos, loft, target);
    else m.pass(me, p(me.pos.x + fwd.x * (loft ? 28 : 16), me.pos.z + fwd.z * (loft ? 28 : 16)), loft, null);
  }

  // ---- per-frame -----------------------------------------------------------------

  const v = new THREE.Vector3();
  const fwd3 = new THREE.Vector3();
  const screen = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null;
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
  };

  function steerMe(dt: number) {
    const m = match!;
    const me = m.me;
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const fw = dirOf(yaw);
    const rt = dirOf(yaw - Math.PI / 2);
    let wx = fw.x * f + rt.x * s;
    let wz = fw.z * f + rt.z * s;
    const l = Math.hypot(wx, wz);
    if (l > 0) {
      wx /= l;
      wz /= l;
    }
    me.wish = p(wx, wz);
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    // Nobody dribbles as fast as they sprint without the ball.
    me.targetSpeed = (sprinting ? SPRINT : WALK) * (m.ball.owner === me ? 0.8 : 1);
    me.yaw = yaw;
    const sp = Math.hypot(me.vel.x, me.vel.z);
    stride += sp * dt;
    if (stride > 1.6) {
      stride = 0;
      audio.step();
    }
    bob += sp * dt * 1.9;
  }

  function updateAim() {
    const m = match!;
    // Once the ball is dead there's nothing to pass to: clear the tags for the celebration.
    if (m.over) {
      aimed = null;
      tagged = [];
      hud.aimAt(null);
      hud.keyTags([]);
      ring.visible = false;
      return;
    }
    camera.getWorldDirection(fwd3);
    let best: Actor | null = null;
    let bestAng = AIM_CONE;
    const visible: { a: Actor; x: number; y: number; d: number }[] = [];
    for (const a of m.actors) {
      if (a.team !== 0 || a.isMe || a.isGK) continue;
      const feet = screen(a.pos.x, 0.05, a.pos.z);
      const head = screen(a.pos.x, 1.8, a.pos.z);
      if (!feet || !head) continue;
      v.set(a.pos.x - camera.position.x, 1.3 - camera.position.y, a.pos.z - camera.position.z);
      const d = v.length();
      const ang = fwd3.angleTo(v.normalize());
      if (ang < bestAng) {
        bestAng = ang;
        best = a;
      }
      visible.push({ a, x: feet.x, y: feet.y + 6, d });
    }
    aimed = best;
    tagged = visible
      .sort((x, y) => x.d - y.d)
      .slice(0, 4)
      .sort((x, y) => x.x - y.x)
      .map((t) => t.a);
    hud.keyTags(tagged.map((a) => visible.find((t) => t.a === a)!));
    if (best) {
      // Above his head, or at head height when looking down puts the spot above him off the top of the
      // screen (his head is already known to be on screen).
      const h = screen(best.pos.x, 2.15, best.pos.z) ?? screen(best.pos.x, 1.8, best.pos.z);
      const onBall = m.ball.owner === m.me || m.ball.intended === m.me;
      const running = Math.hypot(best.vel.x, best.vel.z) > 5;
      hud.aimAt(h && { x: h.x, y: h.y, label: `${best.num} · ${best.label}`, hint: onBall ? (running ? 'running · double-click to play him in' : 'click to pass') : 'facing' });
      ring.position.set(best.pos.x, 0.03, best.pos.z);
      ring.visible = true;
    } else {
      hud.aimAt(null);
      ring.visible = false;
    }
  }

  function updateCalls() {
    const m = match!;
    const me = m.me;
    const mine = m.ball.owner === me || m.ball.intended === me;
    const pressure = m.nearestOpp(0, me.pos);
    if (mine && pressure < 4) {
      hud.shout('MAN ON');
      if (!shouted) audio.shout('manon');
      shouted = true;
    } else if (m.ball.owner === me && m.t - receivedAt < 0.9 && pressure > 9) {
      hud.shout('TIME', true);
      if (!shouted) audio.shout('time');
      shouted = true;
    } else {
      hud.shout(null);
      shouted = false;
    }

    let text: string | null = null;
    if (queued) text = queued.action === 'shoot' ? 'Hitting it first time' : `First time to ${queued.target?.label ?? 'space'}`;
    else if (m.ball.owner === me) text = aimed ? `Click pass · double-click in behind · hold to lob · Space shoot` : 'Face a teammate to pass · Space to shoot';
    else if (m.ball.intended === me) text = 'Coming to you. Check your shoulders · F to let it run';
    else if (mo?.kind === 'press' && m.ball.owner?.team === 1) text = 'Cut the lane, or get tight and press Space to tackle';
    else if (mo?.receiving && receivedAt < 0) text = 'Look around before it comes to you';
    hud.prompt(text);
    audio.crowd(0.3 + clamp((m.ball.pos.x + 10) / 70, 0, 0.45));
  }

  function syncScene(dt: number) {
    const m = match!;
    const me = m.me;
    m.actors.forEach((a, i) => {
      const f = figs[i];
      // Anyone at arm's length would fill the screen from eye height, so they step out of view.
      if (mode !== 'idle' && !a.isMe) f.root.visible = a.celebrating || Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) > 1.0;
      f.root.position.set(a.pos.x, 0, a.pos.z);
      f.root.rotation.y = a.yaw;
      if (a.kicked) {
        f.kick();
        a.kicked = false;
      }
      f.celebrate?.(a.celebrating);
      // Before kick-off everyone stands still, whatever their starting velocity.
      f.animate(dt, mode === 'scan' ? 0 : Math.hypot(a.vel.x, a.vel.z));
    });
    const b = m.ball;
    ball.position.set(b.pos.x, b.pos.y, b.pos.z);
    const sp = Math.hypot(b.vel.x, b.vel.z);
    if (sp > 0.05) ball.rotateOnWorldAxis(v.set(b.vel.z / sp, 0, -b.vel.x / sp), -(sp * dt) / 0.11);
  }

  // ---- replays: the recorded moment from a high camera, with the player's view cone ----

  const viewCone = new THREE.Group();
  const flat = (geo: THREE.BufferGeometry, opacity: number) => {
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
    );
    mesh.rotation.x = -Math.PI / 2;
    viewCone.add(mesh);
  };
  flat(new THREE.CircleGeometry(14, 24, -0.4, 0.8), 0.22);
  flat(new THREE.RingGeometry(0.7, 0.95, 32), 0.9);
  viewCone.visible = false;
  scene.add(viewCone);

  // The ball's path so far, and a marker wherever the player touched it, so a replay shows what
  // the pass actually did rather than one frozen frame.
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  trail.frustumCulled = false;
  trail.visible = false;
  scene.add(trail);
  const touches = new THREE.Group();
  scene.add(touches);
  const touchMark = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.55, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffe14d, depthWrite: false }),
  );

  let rp: {
    rec: Recording;
    figs: PlayerView[];
    t: number;
    frame: number;
    back: Mode;
    shown: boolean[];
    cam: { x: number; z: number };
    cam0: { x: number; z: number };
    /** Recording the replay to a downloadable clip: one pass, then save. */
    clip: { rec: MediaRecorder; chunks: Blob[]; ext: string } | null;
    /** Bird's-eye from up the touchline, or through the player's own eyes. */
    view: 'top' | 'eye';
    /** Clip shape: vertical for TikTok/Reels/Shorts, or widescreen. */
    format: 'tall' | 'wide';
    /** True while the exporter renders a vertical frame. */
    portrait: boolean;
    me: number;
    done: () => void;
  } | null = null;

  /** Bitrate is set so a clip lands near this size: sharp for the feeds, still easy to send. */
  const CLIP_BYTES = 12_000_000;
  const CLIP_BITRATE = 5_000_000;
  const CLIP_WIDTH = 1920;
  const screenRatio = Math.min(devicePixelRatio, 2);
  const clipCanvas = document.createElement('canvas');
  const clipCtx = clipCanvas.getContext('2d')!;
  /** Credit line on shared clips. */
  const CREDIT = 'a game by aadit';

  const clipInfo = (r: NonNullable<typeof rp>): ClipInfo => ({
    minute: r.rec.minute,
    label: r.rec.label,
    player: r.rec.info?.player ?? 'You',
    delta: r.rec.info?.delta ?? 0,
    outcome: r.rec.info?.outcome ?? 'neutral',
    goal: r.rec.info?.goal ?? false,
    club: r.rec.info?.club ?? '#0f5b3a',
    site: location.host,
    credit: CREDIT,
  });
  const playLength = (r: NonNullable<typeof rp>) => (r.rec.frames.length - 1) * REC_DT + 0.6;

  /** Copy the frame just rendered into the clip canvas and draw the overlay on top. */
  function composeClip(force = false) {
    const r = rp;
    if (!r || (!r.clip && !force)) return;
    clipCtx.drawImage(renderer.domElement, 0, 0, clipCanvas.width, clipCanvas.height);
    drawPlay(clipCtx, clipCanvas.width, clipCanvas.height, r.t, playLength(r), clipInfo(r));
  }

  function toggleView() {
    const r = rp;
    if (!r || r.clip || exporting) return;
    r.view = r.view === 'top' ? 'eye' : 'top';
    hud.replayView(r.view);
  }

  let exporting = false;

  /**
   * Render the replay frame by frame and encode it to MP4 with WebCodecs, as fast as the machine
   * allows rather than in real time. Falls back to recording the screen where WebCodecs is missing.
   */
  async function exportClip() {
    const r = rp;
    if (!r || r.clip || exporting) return;
    if (typeof VideoEncoder === 'undefined') return downloadClip();
    exporting = true;
    hud.replayClip('recording');
    const tall = r.format === 'tall';
    // Render straight at the clip's size: 1080x1920 vertical or 1920x1080 wide.
    const [cw, ch] = tall ? [1080, 1920] : [1920, 1080];
    renderer.setPixelRatio(1);
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    r.portrait = tall;
    try {
      const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, Quality, canEncodeVideo } = await import('mediabunny');
      // A canvas silently falls back to a default face if a web font isn't loaded yet.
      await Promise.all(CLIP_FONTS.map((f) => document.fonts.load(f).catch(() => [])));
      // H.264 wants even dimensions.
      clipCanvas.width = renderer.domElement.width & ~1;
      clipCanvas.height = renderer.domElement.height & ~1;
      const seconds = playLength(r) + END_CARD;
      const quality = new Quality({ bitrate: Math.round(Math.min(16e6, Math.max(6e6, (CLIP_BYTES * 8) / seconds))) });
      if (!(await canEncodeVideo('avc', { width: clipCanvas.width, height: clipCanvas.height, quality }))) throw new Error('no H.264 encoder');
      const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
      const source = new CanvasSource(clipCanvas, { codec: 'avc', quality });
      output.addVideoTrack(source, { frameRate: 30 });
      await output.start();
      const info = clipInfo(r);
      const play = Math.ceil(playLength(r) * 30);
      const frames = play + Math.ceil(END_CARD * 30);
      const still = document.createElement('canvas');
      still.width = clipCanvas.width;
      still.height = clipCanvas.height;
      r.t = -1 / 30;
      r.frame = -1;
      r.cam = { ...r.cam0 };
      for (let i = 0; i < frames; i++) {
        if (i < play) {
          stepReplay(1 / 30);
          renderer.render(scene, camera);
          clipCtx.drawImage(renderer.domElement, 0, 0, clipCanvas.width, clipCanvas.height);
          if (i === play - 1) still.getContext('2d')!.drawImage(clipCanvas, 0, 0);
          drawPlay(clipCtx, clipCanvas.width, clipCanvas.height, i / 30, play / 30, info);
        } else drawEndCard(clipCtx, clipCanvas.width, clipCanvas.height, still, (i - play) / 30, info);
        await source.add(i / 30, 1 / 30);
        if (i % 15 === 0) hud.replayClip('recording', undefined, Math.round((i / frames) * 100));
      }
      await output.finalize();
      restoreView(r);
      await deliver(new Blob([output.target.buffer!], { type: 'video/mp4' }), r, 'mp4');
    } catch (err) {
      console.error(err);
      restoreView(r);
      return downloadClip();
    }
    if (rp === r) hud.replayClip('idle');
  }

  function restoreView(r: NonNullable<typeof rp>) {
    exporting = false;
    r.portrait = false;
    renderer.setPixelRatio(screenRatio);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }

  /** Save the clip: straight to Downloads on a computer; on a phone, the native share sheet. */
  async function deliver(blob: Blob, r: NonNullable<typeof rp>, ext: string) {
    const name = clipName(r, ext);
    const file = new File([blob], name, { type: blob.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Half-Turn', text: `Be the 8. Find the pass. Play free: ${location.origin}` });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const clipName = (r: NonNullable<typeof rp>, ext: string) =>
    `half-turn-${r.rec.minute}min-${r.view === 'eye' ? 'pov-' : ''}${r.rec.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}.${ext}`;

  function toggleFormat() {
    const r = rp;
    if (!r || r.clip || exporting) return;
    r.format = r.format === 'tall' ? 'wide' : 'tall';
    hud.replayFormat(r.format);
  }



  function downloadClip() {
    const r = rp;
    if (!r || r.clip || typeof MediaRecorder === 'undefined') return;
    const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    const type = types.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return;
    // Render at exactly 1080p width whatever the screen.
    renderer.setPixelRatio(CLIP_WIDTH / innerWidth);
    renderer.setSize(innerWidth, innerHeight);
    // The clip is the game view plus a title card burned in, so a shared clip carries the site with it.
    const src = renderer.domElement;
    clipCanvas.width = src.width;
    clipCanvas.height = src.height;
    const rec = new MediaRecorder(clipCanvas.captureStream(30), { mimeType: type, videoBitsPerSecond: CLIP_BITRATE });
    const clip = { rec, chunks: [] as Blob[], ext: type.includes('mp4') ? 'mp4' : 'webm' };
    rec.ondataavailable = (e) => e.data.size && clip.chunks.push(e.data);
    rec.onstop = () => {
      renderer.setPixelRatio(screenRatio);
      renderer.setSize(innerWidth, innerHeight);
      void deliver(new Blob(clip.chunks, { type: type.split(';')[0] }), r, clip.ext);
      if (rp === r) {
        r.clip = null;
        hud.replayClip('idle');
      }
    };
    // Start from the top so the clip is the whole moment.
    r.t = 0;
    r.frame = -1;
    r.cam = { ...r.cam0 };
    r.clip = clip;
    rec.start(500);
    hud.replayClip('recording');
  }

  function startReplay(rec: Recording, done: () => void) {
    if (rp || !rec.frames.length) return done();
    const shown = figs.map((f) => f.root.visible);
    for (const f of figs) f.root.visible = false;
    const rfigs = rec.actors.map((a, i) => {
      const f = createPlayer(a.kit, a.num, (i + rec.rot) % SQUAD_SIZE);
      scene.add(f.root);
      return f;
    });
    const me = Math.max(0, rec.actors.findIndex((a) => a.isMe));
    const b = ballAt(rec, 0);
    const m0 = actorAt(rec, 0, me);
    const cam0 = { x: (b.x + m0.x) / 2, z: (b.z + m0.z) / 2 };
    rp = { rec, figs: rfigs, t: 0, frame: -1, back: mode, shown, cam: { ...cam0 }, cam0, clip: null, view: 'top', format: 'tall', portrait: false, me, done };
    mode = 'replay';
    if (locked()) document.exitPointerLock();
    hud.hideCard();
    hud.playing(false);
    hud.showPause(false);
    hud.replay(`Replay · ${rec.minute}′ · ${rec.label}`);
    hud.prompt('Click or press Esc to close');
    hud.replayClip(typeof VideoEncoder === 'undefined' && typeof MediaRecorder === 'undefined' ? 'hidden' : 'idle', () => void exportClip());
    hud.replayView('top', toggleView);
    hud.replayFormat('tall', toggleFormat);
    viewCone.visible = true;
    const pts = rec.frames.map((_, f) => {
      const b = ballAt(rec, f);
      return new THREE.Vector3(b.x, Math.max(0.04, b.y), b.z);
    });
    trail.geometry.dispose();
    trail.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    trail.geometry.setDrawRange(0, 0);
    trail.visible = true;
    touches.clear();
    rec.kicks.forEach((ks, f) => {
      if (!ks.includes(me)) return;
      const b = ballAt(rec, f);
      const mark = touchMark.clone();
      mark.position.set(b.x, 0.04, b.z);
      mark.visible = false;
      mark.userData.frame = f;
      touches.add(mark);
    });
  }

  function closeReplay() {
    if (!rp || exporting) return;
    const r = rp;
    // Closing mid-recording still saves what was recorded.
    if (r.clip && r.clip.rec.state !== 'inactive') r.clip.rec.stop();
    rp = null;
    hud.replayClip('hidden');
    hud.replayView(null);
    hud.replayFormat(null);
    for (const f of r.figs) scene.remove(f.root);
    figs.forEach((f, i) => (f.root.visible = r.shown[i] ?? true));
    viewCone.visible = false;
    trail.visible = false;
    touches.clear();
    hud.replay(null);
    hud.prompt(null);
    mode = r.back;
    if (mode === 'result' && result) {
      camera.fov = 74;
      hud.result(result);
    }
    r.done();
  }

  function stepReplay(dt: number) {
    const r = rp!;
    const { rec } = r;
    const last = rec.frames.length - 1;
    const length = last * REC_DT;
    r.t += dt;
    // A clip ends after one pass with the last frame held for a beat.
    if (r.clip && r.t > length + 1.0 && r.clip.rec.state === 'recording') r.clip.rec.stop();
    // Hold the last frame for a beat, then loop.
    if (r.t > length + 1.5 && !r.clip) {
      r.t = 0;
      r.frame = -1;
    }
    const ft = Math.min(r.t, length) / REC_DT;
    const f0 = Math.min(Math.floor(ft), last);
    const f1 = Math.min(f0 + 1, last);
    const k = ft - f0;
    for (let f = r.frame + 1; f <= f0; f++) for (const i of rec.kicks[f]) r.figs[i].kick();
    r.frame = f0;
    trail.geometry.setDrawRange(0, f0 + 1);
    for (const t of touches.children) t.visible = t.userData.frame <= f0;
    const held = r.t > length;
    let mx = 0;
    let mz = 0;
    r.figs.forEach((fig, i) => {
      const a = actorAt(rec, f0, i);
      const b = actorAt(rec, f1, i);
      const x = a.x + (b.x - a.x) * k;
      const z = a.z + (b.z - a.z) * k;
      fig.root.position.set(x, 0, z);
      fig.root.rotation.y = a.yaw + angDiff(b.yaw, a.yaw) * k;
      fig.root.visible = true;
      fig.celebrate?.(a.celebrating);
      fig.animate(dt, held ? 0 : a.speed + (b.speed - a.speed) * k);
      if (rec.actors[i].isMe) {
        mx = x;
        mz = z;
      }
    });
    const b0 = ballAt(rec, f0);
    const b1 = ballAt(rec, f1);
    const bx = b0.x + (b1.x - b0.x) * k;
    const bz = b0.z + (b1.z - b0.z) * k;
    ball.position.set(bx, b0.y + (b1.y - b0.y) * k, bz);
    const look = b0.look + angDiff(b1.look, b0.look) * k;
    viewCone.position.set(mx, 0.03, mz);
    viewCone.rotation.y = look + Math.PI / 2;
    const eye = r.view === 'eye';
    viewCone.visible = !eye;
    touches.visible = !eye;
    // Through his eyes he isn't in the picture, and nor is anyone close enough to fill it.
    r.figs.forEach((fig, i) => {
      if (eye) fig.root.visible = i !== r.me && Math.hypot(fig.root.position.x - mx, fig.root.position.z - mz) > 1;
    });
    // The camera follows a point between the ball and the player, from high up the touchline.
    const ease = Math.min(1, dt * 1.8);
    r.cam.x += ((bx * 0.6 + mx * 0.4) - r.cam.x) * ease;
    r.cam.z += ((bz * 0.6 + mz * 0.4) - r.cam.z) * ease;
    if (eye) {
      // A vertical frame needs a taller field of view to keep the same width of pitch in shot.
      camera.fov = r.portrait ? 96 : 74;
      camera.position.set(mx, EYE, mz);
      camera.rotation.set(b0.pitch + (b1.pitch - b0.pitch) * k, look, 0);
    } else if (r.portrait) {
      // Vertical: from behind the attack, so play runs up the screen.
      camera.fov = 62;
      camera.position.set(r.cam.x - 30, 42, r.cam.z);
      camera.lookAt(r.cam.x + 4, 0, r.cam.z);
    } else {
      camera.fov = 48;
      camera.position.set(r.cam.x, 40, r.cam.z + 30);
      camera.lookAt(r.cam.x, 0, r.cam.z);
    }
    camera.updateProjectionMatrix();
    hud.replayProgress(Math.min(r.t / Math.max(length, 0.01), 1));
  }

  const clock = new THREE.Clock();
  let slowUntil = 0;
  let goalAt = 0;

  /** After our goal, turn the scorer's head towards the nearest teammate running over to celebrate. */
  function lookAtCelebration(dt: number) {
    const m = match;
    if (!m || m.goalBy !== 0 || performance.now() - goalAt < 900) return;
    const me = m.me;
    let best: Actor | null = null;
    for (const a of m.actors) if (a.celebrating && (!best || Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < Math.hypot(best.pos.x - me.pos.x, best.pos.z - me.pos.z))) best = a;
    if (!best) return;
    const target = Math.atan2(-(best.pos.x - me.pos.x), -(best.pos.z - me.pos.z));
    yaw += clamp(angDiff(target, yaw), -2.4 * dt, 2.4 * dt);
    pitch += (-0.06 - pitch) * Math.min(1, dt * 3);
  }

  // ---- net ripple: the back net bulges where the ball hits it, then settles ----
  let ripple: { mesh: THREE.Mesh; base: Float32Array; lx: number; ly: number; out: number; t: number } | null = null;
  function startRipple(side: number, z: number, y: number) {
    endRipple();
    const mesh = scene.getObjectByName(side > 0 ? 'net-back-east' : 'net-back-west') as THREE.Mesh | undefined;
    if (!mesh) return;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    // The plane is turned a quarter about y: its local x runs along -z, local +z points along +x.
    ripple = { mesh, base: Float32Array.from(pos.array as Float32Array), lx: -z, ly: y - 1.22, out: side, t: 0 };
  }
  function endRipple() {
    if (!ripple) return;
    const pos = ripple.mesh.geometry.attributes.position as THREE.BufferAttribute;
    (pos.array as Float32Array).set(ripple.base);
    pos.needsUpdate = true;
    ripple = null;
  }
  function stepRipple(dt: number) {
    if (!ripple) return;
    ripple.t += dt;
    // Waits for the ball to reach the back of the net, then bulges and settles with a wobble.
    const t = ripple.t - 0.35;
    const amp = t < 0 ? 0 : 0.55 * Math.exp(-t * 2.2) * Math.cos(t * 9);
    const pos = ripple.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const dx = ripple.base[i] - ripple.lx;
      const dy = ripple.base[i + 1] - ripple.ly;
      arr[i + 2] = ripple.base[i + 2] + ripple.out * amp * Math.exp(-(dx * dx + dy * dy) / 0.9);
    }
    pos.needsUpdate = true;
    if (ripple.t > 4) endRipple();
  }

  /** Rolling average of the work each frame does (ms), independent of any display frame cap. */
  let frameMs = 0;
  function frame() {
    const workStart = performance.now();
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const m = match;
    if (mode === 'replay' && rp && exporting) {
      // The exporter drives the replay frame by frame.
      requestAnimationFrame(frame);
      return;
    }
    if (mode === 'replay' && rp) {
      stepReplay(dt);
      renderer.render(scene, camera);
      composeClip();
      frameMs = frameMs * 0.95 + (performance.now() - workStart) * 0.05;
      requestAnimationFrame(frame);
      return;
    }
    if (m && mode === 'live') {
      const slow = performance.now() < slowUntil ? 0.35 : 1;
      acc += dt * TIME_SCALE * (spec?.pace ?? 1) * slow;
      while (acc >= STEP) {
        steerMe(STEP);
        m.step(STEP);
        recorder?.step(m, STEP, yaw, pitch);
        runScript(mo!);
        ref!.look(yaw);
        ref!.track(STEP);
        acc -= STEP;
      }
      lookAtCelebration(dt);
      if (ref!.tick()) end();
      hud.time(m.t / mo!.limit);
    } else if (m && mode === 'idle') {
      m.step(dt);
      if (m.over || m.t > 40) newIdle();
    }

    if (match) {
      syncScene(dt);
      if (mode === 'idle') {
        idleAngle += dt * 0.05;
        camera.fov = 50;
        camera.position.set(Math.cos(idleAngle) * 62, 26, Math.sin(idleAngle) * 46);
        camera.lookAt(match.ball.pos.x * 0.4, 0, match.ball.pos.z * 0.4);
      } else {
        const me = match.me;
        const moving = Math.min(1, Math.hypot(me.vel.x, me.vel.z) / 5);
        camera.position.set(me.pos.x, EYE + Math.sin(bob * 2) * 0.035 * moving, me.pos.z);
        camera.rotation.set(pitch, yaw, Math.sin(bob) * 0.006 * moving);
        const want = keys.has('ShiftLeft') && moving > 0.8 ? 80 : 74;
        camera.fov += (want - camera.fov) * Math.min(1, dt * 6);
      }
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (mode === 'live' || mode === 'scan') updateAim();
      if (mode === 'live') {
        updateCalls();
        const now = performance.now();
        if (spaceDown !== null) hud.charge(clamp((now - spaceDown) / SHOT_CHARGE_MS, 0, 1), 'shot');
        else if (clickDown !== null) hud.charge(clamp((now - clickDown) / LOB_HOLD_MS, 0, 1), 'lob');
        else hud.charge(null, 'shot');
      }
    }
    stepRipple(dt);
    renderer.render(scene, camera);
    // Reading pixels back waits for the GPU, so the timing includes the draw, not just its submission.
    if (import.meta.env.DEV && measureGpu) renderer.getContext().finish();
    frameMs = frameMs * 0.95 + (performance.now() - workStart) * 0.05;
    requestAnimationFrame(frame);
  }
  let measureGpu = false;

  newIdle();
  frame();
  // Swap the menu backdrop to the real squad as soon as it has loaded.
  squadReady.then(() => {
    if (mode === 'idle') newIdle();
  });
  if (import.meta.env.DEV)
    Object.assign(window, {
      __ft: {
        get match() { return match; },
        get mode() { return mode; },
        get frameMs() { return frameMs; },
        set measureGpu(v: boolean) { measureGpu = v; },
        get draws() { return renderer.info.render.calls; },
        get tris() { return renderer.info.render.triangles; },
        look(y: number, p: number) {
          yaw = y;
          pitch = p;
        },
        keys,
      },
    });

  return {
    playMoment(s: MomentSpec) {
      return new Promise<MomentResult | null>((resolve) => {
        spec = s;
        resolveMoment = resolve;
        mo = buildMoment(s);
        ref = new Referee(mo, s);
        mount(mo.match, s.club, s.opponent, false, s.seed);
        mo.match.onEvent = onEvent;
        recorder = new Recorder(mo.match, mountedKits, mountedRot, s.minute);
        yaw = mo.lookYaw;
        pitch = -0.1;
        acc = 0;
        queued = null;
        clickDown = null;
        spaceDown = null;
        if (pendingClick) clearTimeout(pendingClick.timer);
        pendingClick = null;
        receivedAt = -1;
        shouted = false;
        camera.fov = 74;
        hudRoot.style.setProperty('--club', s.club.color);
        hud.scorebug(s, s.minute, s.scoreFor, s.scoreAgainst);
        hud.intro(s, mo.title, mo.brief, firstMoment);
        firstMoment = false;
        hud.showPause(true);
        mode = 'intro';
      });
    },
    hasReplay: (id) => !!recording(id),
    replay(id: number) {
      return new Promise<boolean>((resolve) => {
        const rec = recording(id);
        if (!rec || mode !== 'idle') return resolve(false);
        startReplay(rec, () => resolve(true));
      });
    },
    showIdle() {
      if (mode === 'idle') return;
      hud.hideCard();
      hud.hideBug();
      hud.playing(false);
      hud.showPause(false);
      mode = 'idle';
      newIdle();
    },
  };
}

function ballTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f7f7f5';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1b1d22';
  const spots = [
    [32, 32], [96, 32], [160, 32], [224, 32],
    [0, 80], [64, 80], [128, 80], [192, 80], [256, 80],
    [32, 120], [160, 120], [128, 6],
  ];
  for (const [x, y] of spots) {
    g.beginPath();
    g.arc(x, y, 13, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
