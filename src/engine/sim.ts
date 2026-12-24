import { type P, angDiff, clamp, dirOf, dist, p } from './math';
import type { Rng } from './rng';

// Team 0 is the player's side and attacks +x; team 1 attacks -x.
export type Team = 0 | 1;

export const HALF_L = 52.5;
export const HALF_W = 34;
export const GOAL_HALF = 3.66;
export const GOAL_H = 2.44;
const G = 9.81;
/** holdUntil at or above this means the carrier waits for a scripted action. */
export const HOLD_FOR_SCRIPT = 1000;
const BALL_R = 0.11;
const ROLL_DECEL = 3.0;
/** Ground passes are struck to still be travelling at this speed when they arrive. */
const PASS_END_SPEED = 9;
/** Share of horizontal pace a bouncing ball keeps: grass and backspin check a lofted ball up. */
const BOUNCE_KEEP = 0.55;

export interface Actor {
  id: string;
  team: Team;
  num: number;
  /** "the 10", "your left-back": how the match report names this player. */
  label: string;
  isMe: boolean;
  isGK: boolean;
  pos: P;
  vel: P;
  yaw: number;
  /** Formation spot in the team's own attacking frame (fx along the pitch, fz across). */
  home: P;
  sprint: number;
  accel: number;
  target: P;
  targetSpeed: number;
  think: number;
  kickCooldown: number;
  tackleT: number;
  /** Scripted run: waypoints with start time, taking over from the team brain while active. */
  run: { from: number; points: P[]; speed: number } | null;
  /** Press the ball carrier, starting at this time (scenario-driven). */
  pressFrom: number | null;
  holdUntil: number;
  kicked: boolean;
  /** Part of a scripted service chain: holds the ball for his scripted pass. */
  scripted: boolean;
  /** Can't be tackled before this time (just won the ball, or a scripted server). */
  immuneUntil: number;
  /** Keeper only: world z direction of a dive in progress (0 = not diving). */
  diving: number;
  /** Running to, or celebrating with, the scorer. */
  celebrating: boolean;
  /** Player only: desired movement direction (unit or zero), set from WASD each frame. */
  wish: P;
  /** Defending the man on the ball face to face: he keeps his eyes on the ball while he backs off. */
  jockey: boolean;
  /** Committed to a challenge in front of the carrier until this time: the tackle comes in quicker. */
  lunge: number;
}

export interface Ball {
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  owner: Actor | null;
  lastTouch: Actor | null;
  intended: Actor | null;
  /** Where the intended receiver should meet the ball. */
  meet: P | null;
  kind: 'ground' | 'lofted' | 'shot' | 'loose';
  kickedAt: number;
  /** A scripted service pass (the ball that starts a moment): nobody else may take it. */
  protectedFor: Actor | null;
  /** The intended receiver was offside when this pass was played. */
  offside: Actor | null;
  /** Came off this man (not controlled) since it was last played: still a loose ball, not his. */
  deflectedBy: Actor | null;
}

export type MatchEvent =
  | { type: 'kick'; t: number; by: Actor; kind: Ball['kind']; power: number; through: boolean }
  | { type: 'control'; t: number; by: Actor; from: Actor | null; wasIntended: boolean }
  | { type: 'tackle'; t: number; by: Actor; victim: Actor }
  | { type: 'goal'; t: number; team: Team; scorer: Actor | null }
  | { type: 'save'; t: number; by: Actor; shooter: Actor | null }
  | { type: 'out'; t: number; last: Actor | null }
  | { type: 'dive'; t: number; by: Actor; dz: number }
  | { type: 'offside'; t: number; by: Actor; passer: Actor | null };

/** Off-ball state of a player whose side has the ball. */
interface Support {
  mode: 'hold' | 'run' | 'check';
  /** Chosen spot as an offset from his anchor, so it travels with the play. */
  off: P | null;
  keepUntil: number;
  /** End and destination of the current run or check. */
  until: number;
  goal: P;
  nextRun: number;
  nextCheck: number;
  /** The possession (heldFrom) his run delay was drawn for. */
  poss: number;
  delay: number;
  /** Forward playing on the last line (rather than showing in his zone). */
  high: boolean;
  /** Where along the line he is hovering (NaN until he first does). */
  hz: number;
  /** A forward keeps the spot a moment placed him on (if onside) until this time. */
  settle: number;
  /** When an unfound run started bending across the line (0 = not bending). */
  bend: number;
  seen: number;
}

export interface Difficulty {
  /** 0..1 */
  level: number;
}

export class Match {
  t = 0;
  actors: Actor[] = [];
  me!: Actor;
  ball: Ball = {
    pos: { x: 0, y: BALL_R, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    owner: null,
    lastTouch: null,
    intended: null,
    meet: null,
    kind: 'loose',
    kickedAt: -10,
    protectedFor: null,
    offside: null,
    deflectedBy: null,
  };
  events: MatchEvent[] = [];
  over = false;
  /** How far up the pitch the opponents defend: + presses higher, - sits deeper (metres). */
  blockShift = 0;
  /** While true, our AI carriers look to give the ball back to the player (he has passes left). */
  feedMe = false;
  /** Set when a goal ends the moment: the ball carries on into the net and the scorers celebrate. */
  goalBy: Team | null = null;
  private diveFor = -1;
  private support = new Map<Actor, Support>();
  /** When the man on the ball took it: runners time their move off this. */
  private heldFrom = 0;
  /** Called for every event as it happens (audio, scoring). */
  onEvent: (e: MatchEvent) => void = () => {};

  constructor(
    public rng: Rng,
    public difficulty: number,
  ) {}

  add(a: Pick<Actor, 'id' | 'team' | 'num' | 'label' | 'isMe' | 'isGK' | 'pos' | 'home' | 'sprint' | 'accel'>) {
    const actor: Actor = {
      ...a,
      run: null,
      pressFrom: null,
      immuneUntil: 0,
      scripted: false,
      diving: 0,
      celebrating: false,
      wish: p(0, 0),
      jockey: false,
      lunge: 0,
      vel: p(0, 0),
      // Face the direction of attack (three.js yaw: -PI/2 faces +x).
      yaw: a.team === 0 ? -Math.PI / 2 : Math.PI / 2,
      target: { ...a.pos },
      targetSpeed: 0,
      think: this.rng.range(0, 0.3),
      kickCooldown: 0,
      tackleT: 0,
      holdUntil: 0,
      kicked: false,
    };
    this.actors.push(actor);
    if (actor.isMe) this.me = actor;
    return actor;
  }

  give(a: Actor) {
    this.ball.protectedFor = null;
    this.ball.deflectedBy = null;
    this.ball.offside = null;
    this.ball.owner = a;
    this.heldFrom = this.t;
    this.ball.lastTouch = a;
    this.ball.intended = null;
    this.ball.meet = null;
    this.ball.kind = 'loose';
    this.ball.vel = { x: 0, y: 0, z: 0 };
    this.placeAtFeet(a);
  }

  emit(e: MatchEvent) {
    this.events.push(e);
    this.onEvent(e);
  }

  /** Team in possession: the owner's team, or the kicker's team while his pass is travelling. */
  possession(): Team | null {
    const b = this.ball;
    if (b.owner) return b.owner.team;
    if (b.intended && b.lastTouch) return b.lastTouch.team;
    return null;
  }

  // ---- kicking -------------------------------------------------------------

  /** Ground or lofted pass to a point, leading a moving receiver when one is given. */
  /** Beyond the second-last opponent and the ball, in the opponents' half, when the pass is played. */
  private isOffside(kicker: Actor, receiver: Actor) {
    if (receiver.team !== kicker.team || receiver === kicker) return false;
    const dir = kicker.team === 0 ? 1 : -1;
    const line = this.actors
      .filter((o) => o.team !== kicker.team)
      .map((o) => o.pos.x * dir)
      .sort((x, y) => y - x)[1] ?? -Infinity;
    const rx = receiver.pos.x * dir;
    return rx > 0 && rx > line + 0.3 && rx > this.ball.pos.x * dir;
  }

  /**
   * The player lets a pass meant for him run on to a teammate behind him in its path (a dummy).
   * Counts as his pass. Returns the teammate, or null if nobody is there to take it.
   */
  letRun(me: Actor): Actor | null {
    const b = this.ball;
    if (b.owner || b.intended !== me) return null;
    const sp = Math.hypot(b.vel.x, b.vel.z);
    if (sp < 2) return null;
    const d = unit(b.vel.x, b.vel.z);
    let best: Actor | null = null;
    let bestAlong = Infinity;
    for (const a of this.actors) {
      if (a.team !== me.team || a.isMe || a.isGK) continue;
      const rx = a.pos.x - me.pos.x;
      const rz = a.pos.z - me.pos.z;
      const along = rx * d.x + rz * d.z;
      const side = Math.abs(rx * d.z - rz * d.x);
      if (along < 2 || along > 28 || side > along * 0.45 + 1.5) continue;
      if (along < bestAlong) {
        bestAlong = along;
        best = a;
      }
    }
    if (!best) return null;
    me.kickCooldown = 0.9;
    b.protectedFor = null;
    b.offside = this.isOffside(me, best) ? best : null;
    b.intended = best;
    b.meet = p(me.pos.x + d.x * bestAlong, me.pos.z + d.z * bestAlong);
    b.lastTouch = me;
    b.deflectedBy = null;
    best.target = b.meet;
    best.targetSpeed = best.sprint;
    best.think = 0.6;
    this.emit({ type: 'kick', t: this.t, by: me, kind: 'ground', power: 0, through: false });
    return best;
  }

  /** The pass that sets up a moment: delivered to the player without interference. */
  serve(kicker: Actor, receiver: Actor, lofted = false) {
    this.pass(kicker, receiver.pos, lofted, receiver);
    this.ball.protectedFor = receiver;
  }

  /** Into space ahead of a runner, weighted for him to run onto; he goes for it at full speed. */
  throughBall(kicker: Actor, receiver: Actor, lofted: boolean) {
    this.passTo(kicker, this.throughSpot(receiver), lofted, receiver, true);
  }

  /** Where a through ball for this runner goes: along his run, or diagonally towards goal if he's standing. */
  throughSpot(receiver: Actor): P {
    const dir = receiver.team === 0 ? 1 : -1;
    const sp = Math.hypot(receiver.vel.x, receiver.vel.z);
    const run = sp > 3 ? unit(receiver.vel.x, receiver.vel.z) : unit(dir, -Math.sign(receiver.pos.z) * 0.35);
    const lead = clamp(6 + sp * 1.1, 6, 15);
    return insetPitch(p(receiver.pos.x + run.x * lead, receiver.pos.z + run.z * lead), 4);
  }

  pass(kicker: Actor, to: P, lofted: boolean, receiver: Actor | null) {
    this.passTo(kicker, to, lofted, receiver, false);
  }

  private passTo(kicker: Actor, to: P, lofted: boolean, receiver: Actor | null, through: boolean) {
    // Nothing is aimed at the lines: passes land inside a margin whatever the receiver is doing.
    let aim = insetPitch(to, lofted ? 4 : 2.5);
    if (receiver && !through) {
      for (let i = 0; i < 3; i++) {
        const tt = this.travelTime(dist(this.ball.pos as P, aim), lofted);
        aim = insetPitch(p(receiver.pos.x + receiver.vel.x * tt * 0.85, receiver.pos.z + receiver.vel.z * tt * 0.85), lofted ? 4 : 2.5);
      }
    }
    const from = p(this.ball.pos.x, this.ball.pos.z);
    const d = Math.max(1, dist(from, aim));
    const dx = (aim.x - from.x) / d;
    const dz = (aim.z - from.z) / d;
    // Into space or in behind, the ball should die near its target; to feet it arrives firm, but
    // never so firm that a missed control rolls over the line.
    const room = roomPast(aim, p(dx, dz));
    const wanted = receiver ? (through ? 6 : PASS_END_SPEED) : 3.5;
    const endSpeed = Math.min(wanted, Math.sqrt(2 * ROLL_DECEL * Math.max(0.5, room - 1.5)));
    // A little inaccuracy, more for long balls; weaker opponents are sloppier on easy settings.
    const sloppy = kicker.team === 1 ? 1 + (1 - this.difficulty) * 1.6 : 1;
    const err = this.rng.range(-1, 1) * (0.012 + d * 0.0009) * sloppy;
    const ex = dx * Math.cos(err) - dz * Math.sin(err);
    const ez = dx * Math.sin(err) + dz * Math.cos(err);
    let vy = 0;
    let vh: number;
    if (lofted) {
      // To a teammate the ball drops on him; into space it lands short of its roll. Either way it is
      // pulled back only as far as needed to stop before the line.
      let land = d;
      let T = 0;
      vh = 0;
      for (let i = 0; i < 3; i++) {
        T = clamp(land / 17, 0.7, 2.4) + 0.25;
        vh = land / T;
        const roll = ((vh * BOUNCE_KEEP) ** 2 / (2 * ROLL_DECEL)) * 0.75;
        const short = receiver && !through ? Math.max(0, roll - (room - 1.5)) : roll;
        land = Math.max(4, d - short);
      }
      vy = 0.5 * G * T;
    } else {
      vh = Math.min(26, Math.sqrt(endSpeed ** 2 + 2 * ROLL_DECEL * d));
    }
    this.release(kicker, { x: ex * vh, y: vy, z: ez * vh }, lofted ? 'lofted' : 'ground', receiver, aim, clamp(vh / 25, 0.2, 0.8), through);
  }

  /** Shot along a direction (unit, ground plane) with a vertical lift; power 0..1. */
  shoot(kicker: Actor, dir: P, lift: number, power: number) {
    const v = 15 + 14 * power;
    // Placed shots are more accurate than ones leathered at full power.
    const err = this.rng.range(-1, 1) * (0.01 + 0.035 * power);
    const ex = dir.x * Math.cos(err) - dir.z * Math.sin(err);
    const ez = dir.x * Math.sin(err) + dir.z * Math.cos(err);
    this.release(kicker, { x: ex * v, y: clamp(lift, 0, 9), z: ez * v }, 'shot', null, null, power, false);
  }

  private release(kicker: Actor, vel: Ball['vel'], kind: Ball['kind'], receiver: Actor | null, meet: P | null, power: number, through: boolean) {
    const b = this.ball;
    b.owner = null;
    b.vel = vel;
    b.kind = kind;
    b.lastTouch = kicker;
    b.deflectedBy = null;
    b.protectedFor = null;
    b.offside = receiver && this.isOffside(kicker, receiver) ? receiver : null;
    b.intended = receiver;
    b.meet = meet;
    b.kickedAt = this.t;
    if (b.pos.y < BALL_R) b.pos.y = BALL_R;
    kicker.kickCooldown = 0.35;
    kicker.kicked = true;
    if (receiver && meet) {
      receiver.target = meet;
      receiver.targetSpeed = receiver.sprint;
      receiver.think = 0.6;
    }
    if (receiver && through) receiver.run = null;
    this.emit({ type: 'kick', t: this.t, by: kicker, kind, power, through });
  }

  travelTime(d: number, lofted: boolean) {
    if (lofted) return clamp(d / 17, 0.7, 2.4) + 0.25;
    const v0 = Math.min(26, Math.sqrt(PASS_END_SPEED ** 2 + 2 * ROLL_DECEL * d));
    return (v0 - Math.sqrt(Math.max(0, v0 * v0 - 2 * ROLL_DECEL * d))) / ROLL_DECEL;
  }

  // ---- step ----------------------------------------------------------------

  step(dt: number) {
    if (this.over) {
      // The ball is dead, but the clock keeps running so the referee can blow up.
      this.t += dt;
      if (this.goalBy !== null) this.netBall(dt);
      const scorer = this.goalBy !== null ? this.ball.lastTouch : null;
      for (const a of this.actors) {
        if (scorer && a.team === this.goalBy && a !== scorer && !a.isGK && !a.isMe && dist(a.pos, scorer.pos) < 35) {
          // Teammates sprint over and pull up a few metres short, where a first-person scorer can see them.
          const d = dist(a.pos, scorer.pos);
          const near = d < 3.4;
          const u = unit(a.pos.x - scorer.pos.x, a.pos.z - scorer.pos.z);
          a.target = near ? { ...a.pos } : p(scorer.pos.x + u.x * 3, scorer.pos.z + u.z * 3);
          a.targetSpeed = near ? 0 : a.sprint;
          a.celebrating = true;
        } else {
          a.target = { ...a.pos };
          a.targetSpeed = 0;
        }
        a.wish = p(0, 0);
        if (a.isMe) a.targetSpeed = 0;
        this.move(a, dt);
      }
      this.separate();
      return;
    }
    this.t += dt;
    for (const a of this.actors) {
      a.kickCooldown = Math.max(0, a.kickCooldown - dt);
      if (!a.isMe) this.brain(a, dt);
      this.move(a, dt);
    }
    this.separate();
    this.stepBall(dt);
    this.checkControl();
    this.checkTackles(dt);
  }

  private move(a: Actor, dt: number) {
    const dx = a.target.x - a.pos.x;
    const dz = a.target.z - a.pos.z;
    const d = Math.hypot(dx, dz);
    const want = a.isMe ? a.targetSpeed : d < 0.05 ? 0 : Math.min(a.targetSpeed, d * 2.2 + 0.4);
    const ux = a.isMe ? a.wish.x : d > 0 ? dx / d : 0;
    const uz = a.isMe ? a.wish.z : d > 0 ? dz / d : 0;
    let ax = ux * want - a.vel.x;
    let az = uz * want - a.vel.z;
    const al = Math.hypot(ax, az);
    const max = a.accel * dt;
    if (al > max) {
      ax *= max / al;
      az *= max / al;
    }
    a.vel.x += ax;
    a.vel.z += az;
    a.pos.x += a.vel.x * dt;
    a.pos.z += a.vel.z * dt;
    a.pos.x = clamp(a.pos.x, -HALF_L - 3, HALF_L + 3);
    a.pos.z = clamp(a.pos.z, -HALF_W - 3, HALF_W + 3);
    if (a.isMe) return;
    const sp = Math.hypot(a.vel.x, a.vel.z);
    const face =
      this.ball.owner === a || (sp > 2.5 && !a.jockey) ? Math.atan2(-a.vel.x, -a.vel.z) : Math.atan2(-(this.ball.pos.x - a.pos.x), -(this.ball.pos.z - a.pos.z));
    if (sp > 0.3 || this.ball.owner !== a) a.yaw += clamp(angDiff(face, a.yaw), -7 * dt, 7 * dt);
  }

  /** After a goal the ball carries on into the net, which catches it. */
  private netBall(dt: number) {
    const b = this.ball;
    if (b.owner) return;
    const side = this.goalBy === 0 ? 1 : -1;
    b.vel.y -= G * dt;
    b.pos.x += b.vel.x * dt;
    b.pos.y += b.vel.y * dt;
    b.pos.z += b.vel.z * dt;
    const back = side * (HALF_L + 1.85);
    if ((b.pos.x - back) * side > 0) {
      b.pos.x = back;
      b.vel.x *= -0.15;
      b.vel.z *= 0.4;
    }
    if (Math.abs(b.pos.z) > GOAL_HALF - 0.1) {
      b.pos.z = Math.sign(b.pos.z) * (GOAL_HALF - 0.1);
      b.vel.z *= -0.2;
    }
    if (b.pos.y > GOAL_H - 0.12) {
      b.pos.y = GOAL_H - 0.12;
      b.vel.y = Math.min(0, b.vel.y);
    }
    if (b.pos.y < BALL_R) {
      b.pos.y = BALL_R;
      b.vel.y = Math.abs(b.vel.y) > 1 ? -b.vel.y * 0.3 : 0;
      b.vel.x *= 0.92;
      b.vel.z *= 0.92;
    }
  }

  /** Bodies: players can't overlap, so a defender in your path has to be gone around. */
  private separate() {
    const R = 0.72;
    const as = this.actors;
    for (let i = 0; i < as.length; i++) {
      for (let j = i + 1; j < as.length; j++) {
        const a = as[i];
        const b = as[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz);
        if (d >= R || d < 1e-4) continue;
        const push = (R - d) / 2;
        const ux = dx / d;
        const uz = dz / d;
        a.pos.x -= ux * push;
        a.pos.z -= uz * push;
        b.pos.x += ux * push;
        b.pos.z += uz * push;
      }
    }
  }

  placeAtFeet(a: Actor) {
    const sp = Math.hypot(a.vel.x, a.vel.z);
    const yaw = sp > 1.2 ? Math.atan2(-a.vel.x, -a.vel.z) : a.yaw;
    const reach = 0.55 + Math.min(0.5, sp * 0.06);
    this.ball.pos = { x: a.pos.x - Math.sin(yaw) * reach, y: BALL_R, z: a.pos.z - Math.cos(yaw) * reach };
    this.ball.vel = { x: a.vel.x, y: 0, z: a.vel.z };
  }

  private stepBall(dt: number) {
    const b = this.ball;
    if (b.owner) {
      this.placeAtFeet(b.owner);
      return;
    }
    const prevX = b.pos.x;
    b.pos.x += b.vel.x * dt;
    b.pos.y += b.vel.y * dt;
    b.pos.z += b.vel.z * dt;
    if (b.pos.y > BALL_R + 0.01) {
      b.vel.y -= G * dt;
      const drag = 1 - 0.08 * dt;
      b.vel.x *= drag;
      b.vel.z *= drag;
    } else {
      b.pos.y = BALL_R;
      if (b.vel.y < -1.5) {
        b.vel.y *= -0.45;
        b.vel.x *= BOUNCE_KEEP;
        b.vel.z *= BOUNCE_KEEP;
      } else {
        b.vel.y = 0;
        const sp = Math.hypot(b.vel.x, b.vel.z);
        if (sp > 0) {
          const ns = Math.max(0, sp - ROLL_DECEL * dt);
          b.vel.x *= ns / sp;
          b.vel.z *= ns / sp;
        }
      }
    }

    // Goal line and touchline.
    for (const side of [1, -1] as const) {
      const line = side * HALF_L;
      const crossed = side > 0 ? prevX < line && b.pos.x >= line : prevX > line && b.pos.x <= line;
      if (!crossed) continue;
      if (Math.abs(b.pos.z) < GOAL_HALF && b.pos.y < GOAL_H) {
        this.goalBy = side > 0 ? 0 : 1;
        this.emit({ type: 'goal', t: this.t, team: side > 0 ? 0 : 1, scorer: b.lastTouch });
      } else {
        this.emit({ type: 'out', t: this.t, last: b.deflectedBy ?? b.lastTouch });
      }
      this.over = true;
      return;
    }
    if (Math.abs(b.pos.z) > HALF_W + 0.2) {
      this.emit({ type: 'out', t: this.t, last: b.deflectedBy ?? b.lastTouch });
      this.over = true;
    }
  }

  private checkControl() {
    const b = this.ball;
    if (b.owner) return;
    const sp = Math.hypot(b.vel.x, b.vel.z);
    let best: Actor | null = null;
    let bestD = Infinity;
    if (b.protectedFor && sp < 0.5) b.protectedFor = null;
    // Offside is given when the man who was beyond the line takes the ball.
    if (b.offside && !b.owner) {
      const o = b.offside;
      if (o.kickCooldown <= 0 && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 1.15 && b.pos.y < 1.9) {
        b.vel = { x: 0, y: 0, z: 0 };
        this.emit({ type: 'offside', t: this.t, by: o, passer: b.lastTouch });
        this.over = true;
        return;
      }
    }
    for (const a of this.actors) {
      if (a.kickCooldown > 0) continue;
      if (b.protectedFor && a !== b.protectedFor) continue;
      // Anyone the ball wasn't meant for has to read it: a quick ball must come closer to be cut out,
      // and above head height an outfield player can't bring it down at all.
      const cutting = !a.isGK && !a.isMe && a !== b.intended;
      const reachH = a.isGK ? 2.6 : cutting ? 1.5 : 1.9;
      if (b.pos.y > reachH) continue;
      const r = a.isGK ? 1.5 : a === b.intended ? 1.15 : a.isMe ? 1.0 : 0.85 * clamp(1.15 - sp / 30, 0.55, 1);
      const d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
      // A hard shot is only stopped by a keeper or someone right in its path.
      if (b.kind === 'shot' && sp > 14 && !a.isGK && d > 0.45) continue;
      if (d < r && d < bestD) {
        best = a;
        bestD = d;
      }
    }
    if (!best) return;
    // A firm pass into a man who wasn't meant to get it often comes off him rather than sticking.
    if (!best.isGK && !best.isMe && best !== b.intended && sp > 9 && this.rng.next() > clamp(1.25 - sp / 16, 0.25, 0.9)) {
      const ang = this.rng.range(-0.6, 0.6);
      const k = this.rng.range(0.35, 0.6);
      const c = Math.cos(ang);
      const sn = Math.sin(ang);
      b.vel = { x: (b.vel.x * c - b.vel.z * sn) * k, y: Math.max(b.vel.y, this.rng.range(0.5, 2.5)), z: (b.vel.x * sn + b.vel.z * c) * k };
      best.kickCooldown = 0.35;
      // It isn't his: a loose ball until somebody controls it (the referee's cut-out needs a control).
      b.deflectedBy = best;
      return;
    }
    const from = b.lastTouch;
    const wasIntended = best === b.intended;
    if (best.isGK && b.kind === 'shot' && from && from.team !== best.team) {
      this.emit({ type: 'save', t: this.t, by: best, shooter: from });
    }
    this.give(best);
    // Easy opponents dwell on the ball, giving the player a chance to close them down.
    best.holdUntil = best.scripted
      ? HOLD_FOR_SCRIPT
      : this.t + this.rng.range(0.5, 1.2) * (best.team === 1 ? 1 + (1 - this.difficulty) * 0.8 : 1);
    best.think = 0;
    this.emit({ type: 'control', t: this.t, by: best, from, wasIntended });
  }

  private checkTackles(dt: number) {
    const c = this.ball.owner;
    if (!c || c.holdUntil >= HOLD_FOR_SCRIPT || this.t < c.immuneUntil) return;
    for (const a of this.actors) {
      if (a.team === c.team || a.isMe) continue;
      // A tackle is on the ball, not the man: he has to get near it, and the carrier's body is in the way
      // when the challenge comes from behind.
      const d = dist(a.pos, c.pos);
      const toBall = Math.hypot(a.pos.x - this.ball.pos.x, a.pos.z - this.ball.pos.z);
      const f = dirOf(c.yaw);
      const to = unit(a.pos.x - c.pos.x, a.pos.z - c.pos.z);
      const behind = f.x * to.x + f.z * to.z < -0.35;
      if (d < 1.05 && toBall < (behind ? 0.75 : 1.15)) a.tackleT += dt;
      else a.tackleT = Math.max(0, a.tackleT - dt * 2);
      // Taking the ball off the player needs longer contact on easier settings.
      let need = 0.42 - this.difficulty * 0.12 + (c.isMe ? 0.05 + (1 - this.difficulty) * 0.15 : 0);
      // Shielding: with his back to the challenge, the player keeps it much longer.
      if (c.isMe && behind) need *= 2.6;
      // A timed challenge from in front, once committed, wins it or loses it quickly.
      else if (this.t < a.lunge) need *= 0.55;
      if (a.tackleT > need) {
        a.tackleT = 0;
        this.tackle(a, c, this.rng.next() < 0.7);
        return;
      }
    }
  }

  /** The tackler either takes the ball cleanly or knocks it loose. */
  tackle(by: Actor, victim: Actor, clean: boolean) {
    this.emit({ type: 'tackle', t: this.t, by, victim });
    victim.kickCooldown = 0.6;
    by.immuneUntil = this.t + 0.9;
    for (const o of this.actors) o.tackleT = 0;
    if (clean) {
      this.give(by);
      by.holdUntil = this.t + 0.4;
      this.emit({ type: 'control', t: this.t, by, from: victim, wasIntended: false });
    } else {
      const ang = this.rng.range(0, Math.PI * 2);
      this.ball.owner = null;
      this.ball.kind = 'loose';
      this.ball.intended = null;
      this.ball.lastTouch = by;
      this.ball.deflectedBy = null;
      this.ball.vel = { x: Math.cos(ang) * 4, y: 0, z: Math.sin(ang) * 4 };
      by.kickCooldown = 0.15;
    }
  }

  /** Player-initiated tackle: works if the carrier is close and roughly in front of you. */
  tryTackle(me: Actor, lookYaw: number) {
    const c = this.ball.owner;
    if (!c || c.team === me.team) return false;
    const d = dist(me.pos, c.pos);
    if (d > 1.8) return false;
    const facing = Math.abs(angDiff(Math.atan2(-(c.pos.x - me.pos.x), -(c.pos.z - me.pos.z)), lookYaw)) < 1.0;
    if (!facing) return false;
    this.tackle(me, c, this.rng.next() < 0.55 + (1 - this.difficulty) * 0.25);
    return true;
  }

  // ---- team brain ----------------------------------------------------------

  private brain(a: Actor, dt: number) {
    const b = this.ball;
    if (b.owner === a) {
      this.carrierBrain(a);
      return;
    }
    // Scripted runs override everything except receiving a pass.
    if (a.run && this.t >= a.run.from && b.intended !== a) {
      const pts = a.run.points;
      let i = 0;
      while (i < pts.length - 1 && dist(a.pos, pts[i]) < 1.5) i++;
      a.target = pts[i];
      a.targetSpeed = a.run.speed;
      if (i === pts.length - 1 && dist(a.pos, pts[i]) < 1.5) a.run = null;
      // A scripted run in behind reaching the line while a teammate is still on the ball (not a scripted
      // server) hasn't been found yet: he bends across the line like any other runner and goes again later.
      const c = b.owner;
      const dir = a.team === 0 ? 1 : -1;
      const lim = this.onsideLimit(a.team);
      const end = pts[pts.length - 1];
      // (A slow scripted hold keeping a man on a spot isn't a run and stays as the moment set it.)
      if (a.run && a.run.speed >= 4 && c && c.team === a.team && c !== a && !c.scripted && c.holdUntil < HOLD_FOR_SCRIPT && a.pos.x * dir > lim - 2.5 && end.x * dir > lim) {
        a.run = null;
        const s = this.supportState(a);
        s.mode = 'run';
        s.goal = end;
        s.bend = this.t;
        s.until = this.t + 0.9;
        a.think = 0;
      }
      return;
    }
    a.think -= dt;
    if (a.think > 0) return;
    // Defenders react more slowly against weaker difficulty.
    a.think = this.rng.range(0.18, 0.4) * (a.team === 1 ? 1.3 - this.difficulty * 0.5 : 1);

    if (a.isGK) {
      this.keeperBrain(a);
      return;
    }
    if (b.intended === a && !b.owner) {
      a.target = this.onBall(a, this.receiveAt(a));
      a.targetSpeed = a.sprint;
      a.think = Math.min(a.think, 0.15);
      return;
    }
    const poss = this.possession();
    if (this.chaseLooseBall(a, poss)) return;
    if (poss === a.team) this.supportBrain(a);
    else this.defendBrain(a);
  }

  private keeperBrain(a: Actor) {
    const goalX = a.team === 0 ? -HALF_L : HALF_L;
    const b = this.ball;
    const incoming = b.kind === 'shot' && !b.owner && Math.sign(b.vel.x) === Math.sign(goalX);
    // He reads a shot a moment after it's struck: a hard one into a corner can beat him.
    if (incoming && Math.abs(b.vel.x) > 1 && this.t - b.kickedAt < 0.08 + (1 - this.difficulty) * 0.08) {
      a.target = { ...a.pos };
      a.think = 0.02;
      return;
    }
    if (incoming && Math.abs(b.vel.x) > 1) {
      // Across to where the shot crosses the depth he is standing at (off his line if he came out).
      const px = Math.abs(a.pos.x - goalX) < Math.abs(b.pos.x - goalX) ? a.pos.x : goalX - Math.sign(goalX) * 0.8;
      const tt = Math.max(0, (px - b.pos.x) / b.vel.x);
      a.target = p(px, clamp(b.pos.z + b.vel.z * tt, -GOAL_HALF - 0.5, GOAL_HALF + 0.5));
      a.targetSpeed = 5 + this.difficulty * 2.5;
      a.think = 0.05;
      // Out of reach on his feet in the time left: he dives, once per shot. The dive is visual only,
      // so save rates are set by his movement, not by the animation.
      const gap = a.target.z - a.pos.z;
      if (this.diveFor !== b.kickedAt && Math.abs(gap) > 0.9 && tt < 0.75) {
        this.diveFor = b.kickedAt;
        a.diving = Math.sign(gap);
        this.emit({ type: 'dive', t: this.t, by: a, dz: a.diving });
      }

      return;
    }
    a.diving = 0;
    const out = -Math.sign(goalX);
    const c = b.owner;
    // A through ball into his area that he gets to first: he comes and claims it.
    if (!c && b.intended && b.intended.team !== a.team) {
      const mine = this.interceptPoint(a, 3);
      const theirs = this.interceptPoint(b.intended, 3);
      if (mine && Math.abs(mine.at.x - goalX) < 17 && Math.abs(mine.at.z) < 20 && mine.tt < (theirs?.tt ?? Infinity)) {
        a.target = mine.at;
        a.targetSpeed = a.sprint;
        a.think = 0.08;
        return;
      }
    }
    // Clean through on him inside 14 m with nobody goal-side to stop it: he rushes out to smother.
    if (c && c.team !== a.team && Math.hypot(c.pos.x - goalX, c.pos.z) < 14) {
      const covered = this.actors.some(
        (o) => o.team === a.team && !o.isGK && Math.abs(goalX - o.pos.x) < Math.abs(goalX - c.pos.x) && dist(o.pos, c.pos) < 3,
      );
      if (!covered) {
        a.target = p(b.pos.x + c.vel.x * 0.2, b.pos.z + c.vel.z * 0.2);
        a.targetSpeed = a.sprint;
        if (dist(a.pos, c.pos) < 2.5 && this.t >= a.lunge) a.lunge = this.t + 0.6;
        a.think = 0.06;
        return;
      }
    }
    // Otherwise on the line from the ball to the middle of the goal, off his line to narrow the angle:
    // further out the more central and closer the ball, never beyond his six-yard box.
    const bx = b.pos.x - goalX;
    const D = Math.hypot(bx, b.pos.z);
    const central = Math.abs(bx) / Math.max(1, D);
    const depth = D >= 40 ? 1.2 : D >= 25 ? 1.2 + ((40 - D) / 15) * 1.8 : D >= 16 ? 3 + ((25 - D) / 9) * 1.5 : Math.max(1.5, D * 0.2);
    const adv = Math.max(1.2, depth * (0.4 + 0.6 * central));
    const u = unit(bx, b.pos.z);
    a.target = p(goalX + u.x * adv, clamp(u.z * adv, -GOAL_HALF - 1, GOAL_HALF + 1));
    if ((a.target.x - goalX) * out < 0.8) a.target = p(goalX + out * 0.8, a.target.z);
    a.targetSpeed = dist(a.pos, a.target) > 2 ? 5 : 3;
    a.think = Math.min(a.think, 0.15);
  }

  /**
   * Run onto a pass that will arrive firm; otherwise attack it along its line: when it will die short of
   * him, when it's slow, or when one of theirs could get there around the same time.
   */
  private receiveAt(a: Actor): P {
    const b = this.ball;
    const rest = this.restPoint();
    const mine = this.interceptPoint(a, 6);
    if (!mine) return rest ?? b.meet ?? p(b.pos.x, b.pos.z);
    if (!b.meet) return mine.at;
    const sp = Math.hypot(b.vel.x, b.vel.z);
    const short = !!rest && dist(b.pos as P, rest) < dist(b.pos as P, b.meet) - 1.5;
    const contested = this.actors.some((o) => o.team !== a.team && !o.isGK && (this.interceptPoint(o, 6)?.tt ?? Infinity) < mine.tt + 0.8);
    return short || (sp < 6 && !rest) || (sp < 6 && b.pos.y < 0.3) || contested ? mine.at : b.meet;
  }

  /** Close to a slow ball, run through it rather than pulling up at a spot and letting it come. */
  private onBall(a: Actor, at: P): P {
    const b = this.ball;
    if (b.pos.y > 0.5 || Math.hypot(b.vel.x, b.vel.z) > 4 || dist(a.pos, b.pos as P) > 4) return at;
    return p(b.pos.x + b.vel.x * 0.25, b.pos.z + b.vel.z * 0.25);
  }

  /** Where a ball on the ground comes to rest; null while it's still in the air. */
  private restPoint(): P | null {
    const b = this.ball;
    if (b.pos.y > BALL_R + 0.05 || Math.abs(b.vel.y) > 0.5) return null;
    const sp = Math.hypot(b.vel.x, b.vel.z);
    const d = (sp * sp) / (2 * ROLL_DECEL);
    return sp > 0.01 ? p(b.pos.x + (b.vel.x / sp) * d, b.pos.z + (b.vel.z / sp) * d) : p(b.pos.x, b.pos.z);
  }

  /**
   * Our pass has gone astray: it has died away from the man it was for, or he can't get to it before
   * one of theirs. It's then a loose ball for his teammates too.
   */
  private passAstray(): boolean {
    const b = this.ball;
    const r = b.intended;
    if (!r || b.owner) return false;
    const his = this.interceptPoint(r, 6)?.tt ?? Infinity;
    if (his === Infinity) return true;
    if (Math.hypot(b.vel.x, b.vel.z) < 0.5 && dist(r.pos, b.pos as P) > 3) return true;
    return this.actors.some((o) => o.team !== r.team && !o.isGK && (this.interceptPoint(o, 6)?.tt ?? Infinity) < his);
  }

  /** The best-placed one or two players on each side go for a ball nobody controls. */
  private chaseLooseBall(a: Actor, poss: Team | null): boolean {
    const b = this.ball;
    if (b.owner || b.protectedFor) return false;
    const passing = b.intended && b.lastTouch && b.lastTouch.team === a.team;
    // Our pass on its way is the receiver's, until it goes astray: then the nearest other man helps.
    if (passing && poss === a.team && !this.passAstray()) return false;
    const horizon = passing ? 6 : 2.5;
    const meet = this.interceptPoint(a, horizon);
    if (!meet) return false;
    const mates = this.actors.filter((o) => o.team === a.team && !o.isGK && !o.isMe && o !== b.intended);
    const rank = mates
      .map((o) => ({ o, tt: this.interceptPoint(o, horizon)?.tt ?? Infinity }))
      .sort((x, y) => x.tt - y.tt)
      .findIndex((x) => x.o === a);
    if (rank > (passing ? 0 : 1)) return false;
    a.target = this.onBall(a, meet.at);
    a.targetSpeed = a.sprint;
    a.think = 0.12;
    return true;
  }

  /** Earliest point on the ball's path this player can reach before the ball, within the horizon (s). */
  interceptPoint(a: Actor, horizon = 2.5): { at: P; tt: number } | null {
    const b = this.ball;
    let x = b.pos.x;
    let z = b.pos.z;
    let y = b.pos.y;
    let vx = b.vel.x;
    let vz = b.vel.z;
    let vy = b.vel.y;
    const reactDelay = a.team === 1 ? 0.38 - this.difficulty * 0.12 : 0.3;
    for (let s = 0; s <= horizon; s += 0.05) {
      if (y < 1.6) {
        const need = Math.hypot(x - a.pos.x, z - a.pos.z) - 0.8;
        if (need <= reach(Math.max(0, s - reactDelay), a.sprint, a.accel)) return { at: p(x, z), tt: s };
      }
      x += vx * 0.05;
      z += vz * 0.05;
      if (y > BALL_R + 0.01 || vy > 0) {
        vy -= G * 0.05;
        y = Math.max(BALL_R, y + vy * 0.05);
      } else {
        const sp = Math.hypot(vx, vz);
        if (sp < 0.05) return { at: p(x, z), tt: s + Math.hypot(x - a.pos.x, z - a.pos.z) / a.sprint };
        const ns = Math.max(0, sp - ROLL_DECEL * 0.05);
        vx *= ns / sp;
        vz *= ns / sp;
      }
    }
    return null;
  }

  /** Off the ball with our side in possession. Forwards play on the last line and time runs in behind;
   *  everyone else keeps a chosen pocket of space for a beat; one man at a time comes short. */
  private supportBrain(a: Actor) {
    const b = this.ball;
    const carrier = b.owner && b.owner.team === a.team && b.owner !== a ? b.owner : null;
    const s = this.supportState(a);
    const dir = a.team === 0 ? 1 : -1;
    const lim = this.onsideLimit(a.team);

    // A run or a check plays out before anything else is decided.
    if (s.mode === 'run') {
      const fx = a.pos.x * dir;
      if (this.t < s.until && (s.goal.x - a.pos.x) * dir > 1.5 && fx < lim + 0.3) {
        // Nearing the line with no ball played, he bends across it instead of running offside: a pass
        // can still find him moving, and if none comes he goes again later.
        if (!s.bend && fx > lim - 2.5) {
          s.bend = this.t;
          s.until = Math.min(s.until, this.t + 0.9);
        }
        const side = Math.sign(s.goal.z - a.pos.z) || -Math.sign(a.pos.z) || 1;
        a.target = s.bend ? clampPitch(p(dir * (lim - 3), a.pos.z + side * 8)) : s.goal;
        a.targetSpeed = s.bend ? a.sprint * 0.85 : a.sprint;
        a.think = 0.1;
        return;
      }
      // Not found: back onside and go again later.
      s.mode = 'hold';
      s.bend = 0;
      s.nextRun = this.t + this.rng.range(1.0, 2.0);
    } else if (s.mode === 'check') {
      if (this.t < s.until && dist(a.pos, s.goal) > 1) {
        a.target = s.goal;
        a.targetSpeed = a.sprint * 0.95;
        return;
      }
      // Spin off again: the old spot is gone, he picks a fresh one.
      s.mode = 'hold';
      s.off = null;
      s.nextCheck = this.t + this.rng.range(1.5, 3);
    }
    if (carrier && this.startCheck(a, s, carrier, lim)) return;
    if (a.home.x > 8 && this.forwardBrain(a, s, carrier, lim)) return;
    if (carrier && this.driveSupport(a, carrier, lim)) return;
    this.findSpace(a, s, carrier, lim);
  }

  /** A player's off-ball state, fresh (keeping the spot he's on) when he's just come into support. */
  private supportState(a: Actor): Support {
    let s = this.support.get(a);
    if (!s || this.t - s.seen > 0.5) {
      const anc = this.anchor(a, true);
      // A man a moment placed near his zone stays there for a beat; one far out of shape rejoins it.
      const off = dist(a.pos, anc) < 10 ? p(a.pos.x - anc.x, a.pos.z - anc.z) : null;
      const keep = this.t + this.rng.range(0.8, 1.6);
      s = { mode: 'hold', off, keepUntil: keep, until: 0, goal: a.pos, nextRun: 0, nextCheck: 0, poss: -1, delay: 0, high: false, hz: NaN, settle: keep, bend: 0, seen: this.t };
      this.support.set(a, s);
    }
    s.seen = this.t;
    return s;
  }

  /** Forwards hover onside off the last defender's shoulder and go in behind once the ball can be played.
   *  False when the line is too far off to matter (he finds space instead). */
  private forwardBrain(a: Actor, s: Support, carrier: Actor | null, lim: number): boolean {
    const dir = a.team === 0 ? 1 : -1;
    const anchor = this.anchor(a, true);
    const fx = a.pos.x * dir;
    // Deep in our own build-up the line is miles away: he shows in his zone instead, unless offside.
    // The margin differs each way so he doesn't flick between the two.
    const behind = lim - anchor.x * dir;
    s.high = fx > lim || behind < (s.high ? 18 : 12);
    if (!s.high) return false;
    const chans = this.channels(a.team);
    const wide = Math.abs(a.home.z) > 15;
    // Wingers hold the width and attack the channel inside the full-back; the 9 picks the nearest gap.
    const prefer = wide ? anchor.z * 0.7 : anchor.z;
    const near = chans.filter((z) => Math.abs(z - prefer) < 15).sort((x, y) => Math.abs(x - prefer) - Math.abs(y - prefer));
    const room = HALF_L - 7 - lim;

    if (carrier && near.length && room > 5 && this.t >= s.nextRun && fx > lim - 7 && fx <= lim - 1.5 && !carrier.scripted && carrier.holdUntil < HOLD_FOR_SCRIPT) {
      // Timing is drawn once per possession: the player gets a beat to control it and look up.
      if (s.poss !== this.heldFrom) {
        s.poss = this.heldFrom;
        s.delay = carrier.isMe ? this.rng.range(0.25, 0.7) : this.rng.range(0.2, 0.5);
      }
      const cx = carrier.pos.x * dir;
      const held = this.t - this.heldFrom;
      // An AI passer must be facing up and not hurried; the player we can't read, so the run is offered.
      const canPlay = carrier.isMe || (this.nearestOpp(a.team, carrier.pos) > 2.2 && dirOf(carrier.yaw).x * dir > -0.2);
      // A carrier driving forward at pace is the cue: the runs go now, and two can go if they're apart.
      const driving = (carrier.vel.x * dir) > 3.5;
      const others = this.actors.filter((o) => o !== a && o.team === a.team && this.support.get(o)?.mode === 'run' && dist(o.pos, a.pos) < (driving ? 12 : 18)).length;
      if ((held >= s.delay || driving) && canPlay && !others && cx < lim - 4 && dist(carrier.pos, a.pos) < 42) {
        const gx = Math.min(lim + this.rng.range(7, 11), HALF_L - 7);
        let goal: P | null = null;
        let gap = 1.8;
        for (const z of near) {
          // Mostly upfield: a run across the line is easy to track and leaves no lane for the ball.
          const g = clampPitch(p(dir * gx, a.pos.z + clamp(z * 0.9 - a.pos.z, -(gx - fx) * 0.5, (gx - fx) * 0.5)));
          // Into a gap the ball can reach, and off his marker's line rather than through him.
          const lane = Math.min(this.laneGap(carrier.pos, g, a.team), this.laneGap(a.pos, g, a.team) + 0.4);
          if (lane > gap) {
            gap = lane;
            goal = g;
          }
        }
        if (goal) {
          s.mode = 'run';
          s.bend = 0;
          s.goal = goal;
          s.until = this.t + this.rng.range(2.2, 3.0);
          a.target = goal;
          a.targetSpeed = a.sprint;
          return true;
        }
      }
    }
    // Standing where the moment put him, onside: stay a beat, he may be the ball it was built around.
    if (this.t < s.settle && s.off && fx < lim - 0.3) {
      this.goTo(a, clampPitch(p(anchor.x + s.off.x, anchor.z + s.off.z)));
      return true;
    }
    // Hover a few metres onside (room to be at full pace when he crosses the line), drifting along it
    // towards his gap rather than snapping to it when the back line reshuffles.
    const want = clamp((wide ? anchor.z : (near[0] ?? anchor.z)) + Math.sin(this.t * 0.5 + a.num) * 1.5, -HALF_W + 3, HALF_W - 3);
    s.hz = Number.isNaN(s.hz) ? want : s.hz + clamp(want - s.hz, -0.6, 0.6);
    // Against where the line and the ball are heading, so a step up or a ball played back doesn't catch him.
    const hx = Math.min(lim, this.onsideLimit(a.team, 0.6)) - 3.5;
    a.target = clampPitch(p(dir * hx, s.hz));
    const d = dist(a.pos, a.target);
    // Caught offside: get back quickly; otherwise jog and keep the shape.
    a.targetSpeed = fx > lim ? a.sprint : d > 6 ? a.sprint * 0.85 : a.sprint * 0.45;
    return true;
  }

  /** Coming short: one man at a time (two when the carrier has fewer than two open passes) who is
   *  marked, hidden behind a body or too far to find shows for the ball where his lane is clear. */
  private startCheck(a: Actor, s: Support, carrier: Actor, lim: number): boolean {
    const short = this.openCount(carrier) < 2;
    if (!this.wantsCheck(a, carrier, s, short)) return false;
    const mates = this.actors.filter((o) => o.team === a.team && !o.isGK && !o.isMe && o !== carrier);
    if (mates.filter((o) => this.support.get(o)?.mode === 'check').length >= (short ? 2 : 1)) return false;
    // Only the nearest willing men go, so the shape keeps its width and its depth.
    const d = dist(a.pos, carrier.pos);
    const nearer = mates.filter((o) => o !== a && dist(o.pos, carrier.pos) < d && this.wantsCheck(o, carrier, this.support.get(o), short)).length;
    if (nearer >= (short ? 2 : 1)) return false;
    const dir = a.team === 0 ? 1 : -1;
    const to = unit(carrier.pos.x - a.pos.x, carrier.pos.z - a.pos.z);
    // Towards the ball and off the marker's line, whichever way opens the cleanest lane.
    let goal: P | null = null;
    let best = Math.max(2, this.laneClear(carrier.pos, a.pos, a.team) + 0.5);
    for (const [along, across] of [[0.6, 0.3], [0.6, -0.3], [0.4, 0.6], [0.4, -0.6], [0, 1], [0, -1]]) {
      const len = Math.min(8, Math.max(3, d - 9));
      let g = clampPitch(p(a.pos.x + (to.x * along - to.z * across) * len, a.pos.z + (to.z * along + to.x * across) * len));
      if (g.x * dir > lim - 0.5) g = p(dir * (lim - 1), g.z);
      if (dist(g, carrier.pos) < 7) continue;
      const lane = Math.min(this.laneClear(carrier.pos, g, a.team), this.nearestOpp(a.team, g));
      if (lane > best) {
        best = lane;
        goal = g;
      }
    }
    if (!goal) return false;
    s.mode = 'check';
    s.goal = goal;
    s.until = this.t + this.rng.range(1.0, 1.5);
    a.target = goal;
    a.targetSpeed = a.sprint * 0.95;
    return true;
  }

  private wantsCheck(o: Actor, carrier: Actor, s: Support | undefined, short: boolean) {
    if (!s || s.mode !== 'hold' || this.t < s.nextCheck || (o.run && this.t >= o.run.from)) return false;
    const d = dist(o.pos, carrier.pos);
    if (d < 8 || d > 38) return false;
    const hidden = this.laneClear(carrier.pos, o.pos, o.team) < 1.4;
    // Starved of options, anyone near enough who isn't open shows, behind the ball as well as ahead.
    if (short) return d < 34 && (hidden || this.nearestOpp(o.team, o.pos) < 2.6 || d > 30);
    const dir = o.team === 0 ? 1 : -1;
    // Otherwise only men ahead of the ball come back to it; wingers only on the ball's side.
    if ((o.pos.x - carrier.pos.x) * dir < -2) return false;
    if (Math.abs(o.home.z) > 15 && o.home.x > 8 && Math.abs(o.pos.z - carrier.pos.z) > 15) return false;
    if (d < 10) return false;
    const marked = this.nearestOpp(o.team, o.pos) < 2.6;
    const pressed = this.nearestOpp(o.team, carrier.pos) < 4;
    return marked || (hidden && (d > 26 || pressed)) || (pressed && d < 22 && hidden);
  }

  /** Teammates the carrier could find now: onside, 6-35 m away, lane clear by 2 m. */
  private openCount(c: Actor) {
    let n = 0;
    for (const o of this.actors) {
      if (o.team !== c.team || o === c || o.isGK || this.isOffside(c, o)) continue;
      const d = dist(o.pos, c.pos);
      if (d >= 6 && d <= 35 && this.laneClear(c.pos, o.pos, c.team) > 2) n++;
    }
    return n;
  }

  /**
   * The carrier driving forward at pace: the wide man on his side goes round (or inside) him, and the
   * nearest midfielder behind trails a few metres back as the safe ball. Everyone else keeps his spot.
   */
  private driveSupport(a: Actor, c: Actor, lim: number): boolean {
    const dir = a.team === 0 ? 1 : -1;
    if ((c.vel.x * dir) < 3.5 || dist(a.pos, c.pos) > 30) return false;
    const mates = this.actors.filter((o) => o.team === a.team && o !== c && !o.isGK && !o.isMe && o.home.x <= 8 && !(o.run && this.t >= o.run.from));
    const sameSide = (o: Actor) => Math.sign(o.home.z) === Math.sign(c.pos.z || 1) && Math.abs(o.home.z) > 15;
    const behind = (o: Actor) => (o.pos.x - c.pos.x) * dir < 2;
    const wide = mates.filter((o) => sameSide(o) && behind(o)).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0];
    if (a === wide) {
      // Overlap outside him when he's infield; underlap inside him when he's already out wide.
      const out = Math.abs(c.pos.z) < HALF_W - 12;
      const z = out ? c.pos.z + Math.sign(c.pos.z || 1) * 9 : c.pos.z - Math.sign(c.pos.z) * 8;
      const x = Math.min((c.pos.x + dir * 10) * dir, lim - 1);
      a.target = clampPitch(p(dir * x, clamp(z, -HALF_W + 3, HALF_W - 3)));
      a.targetSpeed = a.sprint;
      return true;
    }
    const trail = mates.filter((o) => o !== wide && behind(o) && Math.abs(o.home.z) < 15).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0];
    if (a === trail) {
      const side = Math.sign(a.pos.z - c.pos.z) || 1;
      a.target = clampPitch(p(c.pos.x - dir * 9, c.pos.z + side * 5));
      a.targetSpeed = a.sprint * 0.85;
      return true;
    }
    return false;
  }

  /** Midfielders and the back line keep a chosen spot (an offset from the anchor, so it moves with
   *  play) until it is closed down or a clearly better pocket opens: no twitching every think. */
  private findSpace(a: Actor, s: Support, carrier: Actor | null, lim: number) {
    const dir = a.team === 0 ? 1 : -1;
    const anchor = this.anchor(a, true);
    const cur = s.off ? clampPitch(p(anchor.x + s.off.x, anchor.z + s.off.z)) : null;
    const offside = (c: P) => c.x * dir > lim - 0.5;
    // Closed down: a man on the spot, or a body in the lane from the ball.
    const shut = (c: P) => this.nearestOpp(a.team, c) < 2.2 || (!!carrier && this.laneClear(carrier.pos, c, a.team) < 1.2);
    if (cur && this.t < s.keepUntil && !shut(cur) && !offside(cur)) {
      this.goTo(a, cur);
      return;
    }
    const mates = this.actors.filter((o) => o.team === a.team && o !== a && !o.isGK);
    const score = (c: P) => {
      let v = Math.min(7, this.nearestOpp(a.team, c)) - dist(c, anchor) * 0.3;
      if (carrier) {
        v += Math.min(5, this.laneClear(carrier.pos, c, a.team)) * 0.9;
        const d = dist(carrier.pos, c);
        if (d > 32) v -= (d - 32) * 0.3;
        // On top of the carrier he's no option and drags a marker into the ball's space.
        if (d < 8) v -= 2 + (8 - d) * 0.8;
      }
      // Spread out: two men in one pocket is one option.
      for (const o of mates) {
        const d = dist(c, o.isMe ? o.pos : o.target);
        if (d < 8) v -= (8 - d) * 0.4;
      }
      if (offside(c)) v -= 8;
      return v;
    };
    const cands: P[] = [anchor];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + this.rng.range(0, 0.6);
      const r = this.rng.range(2, 8);
      cands.push(clampPitch(p(anchor.x + Math.cos(ang) * r, anchor.z + Math.sin(ang) * r)));
    }
    // An angle to the ball at a passing distance, on his side of the carrier.
    if (carrier) {
      const u = unit(anchor.x - carrier.pos.x, anchor.z - carrier.pos.z);
      for (const ang of [-0.6, 0, 0.6]) {
        const r = this.rng.range(10, 16);
        const ux = u.x * Math.cos(ang) - u.z * Math.sin(ang);
        const uz = u.x * Math.sin(ang) + u.z * Math.cos(ang);
        const c = clampPitch(p(carrier.pos.x + ux * r, carrier.pos.z + uz * r));
        if (dist(c, anchor) < 14) cands.push(c);
      }
    }
    // The pocket behind their midfield for central men; the touchline for wide ones.
    if (Math.abs(a.home.z) < 15 && a.home.x > -16) cands.push(clampPitch(p(dir * Math.min(lim - 6, anchor.x * dir + 10), anchor.z)));
    if (Math.abs(anchor.z) > 14) cands.push(clampPitch(p(anchor.x, Math.sign(anchor.z) * (HALF_W - 3))));
    let best = cands[0];
    let bestScore = -Infinity;
    for (const c of cands) {
      const v = score(c);
      if (v > bestScore) {
        bestScore = v;
        best = c;
      }
    }
    // Hysteresis: the current spot stays unless something clearly better is on.
    if (cur && !offside(cur) && !shut(cur) && score(cur) + 1.5 >= bestScore) best = cur;
    s.off = p(best.x - anchor.x, best.z - anchor.z);
    s.keepUntil = this.t + this.rng.range(1.2, 2.2);
    this.goTo(a, best);
  }

  /** Stride to a spot: run if far, jog to adjust, walk the last bit. */
  private goTo(a: Actor, at: P) {
    a.target = at;
    const d = dist(a.pos, at);
    a.targetSpeed = d > 7 ? a.sprint * 0.85 : d > 2.5 ? a.sprint * 0.55 : a.sprint * 0.35;
  }

  /** Where offside starts for this team's attackers, along its attacking direction: the second-last
   *  opponent, the ball or halfway, whichever is furthest forward. */
  private onsideLimit(team: Team, ahead = 0) {
    const dir = team === 0 ? 1 : -1;
    const line = this.actors
      .filter((o) => o.team !== team)
      .map((o) => (o.pos.x + o.vel.x * ahead) * dir)
      .sort((x, y) => y - x)[1] ?? -Infinity;
    const b = this.ball;
    const bx = b.owner ? b.pos.x : b.meet && b.intended ? b.meet.x : b.pos.x + b.vel.x * ahead;
    return Math.max(line, (ahead ? bx : b.pos.x) * dir, 0);
  }

  /** Gaps across their back line to run into: between defenders, and outside the widest. */
  private channels(team: Team): number[] {
    const dir = team === 0 ? 1 : -1;
    const opps = this.actors.filter((o) => o.team !== team && !o.isGK);
    const deepest = Math.max(...opps.map((o) => o.pos.x * dir));
    const back = opps.filter((o) => o.pos.x * dir > deepest - 8).map((o) => o.pos.z).sort((x, y) => x - y);
    if (!back.length) return [0];
    const zs: number[] = [];
    for (let i = 1; i < back.length; i++) if (back[i] - back[i - 1] > 5) zs.push((back[i] + back[i - 1]) / 2);
    if (back[0] > -HALF_W + 9) zs.push(back[0] - 5);
    if (back[back.length - 1] < HALF_W - 9) zs.push(back[back.length - 1] + 5);
    return zs;
  }

  private defendBrain(a: Actor) {
    const c = this.ball.owner ?? this.ball.lastTouch;
    const ownGoal = p(a.team === 0 ? -HALF_L : HALF_L, 0);
    const opps = this.actors.filter((o) => o.team !== a.team && !o.isGK);
    const mates = this.actors.filter((o) => o.team === a.team && !o.isGK && !o.isMe);

    a.jockey = false;
    if (c && c.team !== a.team) {
      const scripted = mates.filter((m) => m.pressFrom !== null);
      // The man nearest the carrier presses (or the one the scenario names); the nearest one goal-side of
      // him engages face to face; the next goal-side man covers behind that one.
      const byDist = mates.slice().sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos));
      const presser = scripted.length ? scripted.find((m) => this.t >= (m.pressFrom ?? 0)) : byDist[0];
      const goalSide = (o: Actor) => Math.abs(ownGoal.x - o.pos.x) < Math.abs(ownGoal.x - c.pos.x) - 1;
      // Nearer his own goal the last line comes out to meet a carrier from further away.
      const reachOut = dist(c.pos, ownGoal) < 36 ? 22 : 14;
      const stepper = mates.filter((o) => o !== presser && goalSide(o) && dist(o.pos, c.pos) < reachOut).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0];
      // A presser in front of him with a second man goal-side: that one covers a few metres behind and
      // steps in himself once the carrier comes near him or gets past the first.
      const pressing = presser && presser !== a && goalSide(presser) && dist(presser.pos, c.pos) < 3;
      if (a === stepper && pressing && dist(a.pos, c.pos) > 7) {
        const g = unit(ownGoal.x - c.pos.x, ownGoal.z - c.pos.z);
        a.target = p(presser.pos.x + g.x * 5, presser.pos.z + g.z * 5 - Math.sign(presser.pos.z) * 1.5);
        a.targetSpeed = a.sprint * 0.9;
        a.jockey = true;
        a.think = 0.1;
        return;
      }
      if (presser === a || stepper === a || dist(a.pos, c.pos) < 3) {
        this.engage(a, c, ownGoal, !!stepper);
        return;
      }
      if (a.pressFrom !== null && this.t < a.pressFrom) {
        // Waiting to spring the press: hold a spot goal-side of the carrier's likely target.
        a.target = this.anchor(a, false);
        a.targetSpeed = a.sprint * 0.5;
        return;
      }
    }

    const anchor = this.anchor(a, false);
    // Forwards hold a screening zone; midfielders mark loosely, defenders tightly. Each attacker
    // gets at most one marker: whoever on our side is nearest to him.
    const line = a.home.x > 0 ? 'fwd' : a.home.x > -14 ? 'mid' : 'def';
    const range = line === 'fwd' ? 0 : line === 'mid' ? 7 : 10;
    let mark: Actor | null = null;
    let md = range;
    for (const o of opps) {
      if (o === c) continue;
      const d = dist(o.pos, anchor);
      if (d >= md) continue;
      const mine = dist(a.pos, o.pos);
      if (mates.some((m2) => m2 !== a && dist(m2.pos, o.pos) < mine - 0.5)) continue;
      md = d;
      mark = o;
    }
    if (mark) {
      const g = unit(ownGoal.x - mark.pos.x, ownGoal.z - mark.pos.z);
      const bl = unit(this.ball.pos.x - mark.pos.x, this.ball.pos.z - mark.pos.z);
      const tight = (line === 'def' ? 1.4 : 2.6) + (1 - this.difficulty) * 1.2;
      a.target = p(mark.pos.x + g.x * tight + bl.x * 0.9, mark.pos.z + g.z * tight + bl.z * 0.9);
    } else {
      a.target = anchor;
    }
    // Only the presser engages the man on the ball; everyone else holds off and covers.
    if (c && c.team !== a.team) {
      const off = dist(a.target, c.pos);
      if (off < 4) {
        const u = off > 0.01 ? unit(a.target.x - c.pos.x, a.target.z - c.pos.z) : unit(ownGoal.x - c.pos.x, ownGoal.z - c.pos.z);
        a.target = p(c.pos.x + u.x * 4, c.pos.z + u.z * 4);
      }
    }
    a.targetSpeed = dist(a.pos, a.target) > 4 ? a.sprint * 0.85 : a.sprint * 0.55;
  }

  /**
   * One against one: close him down quickly, then jockey side-on a couple of metres off, backing off at
   * his pace on the inside line so he is shown wide; step in when he slows, turns, knocks it too far or
   * gets near the box. A man with cover behind him steps in sooner.
   */
  private engage(a: Actor, c: Actor, ownGoal: P, covered: boolean) {
    const b = this.ball;
    const g = unit(ownGoal.x - c.pos.x, ownGoal.z - c.pos.z);
    const d = dist(a.pos, c.pos);
    const sp = Math.hypot(c.vel.x, c.vel.z);
    const heading = sp > 0.5 ? (c.vel.x * g.x + c.vel.z * g.z) / sp : 0;
    const front = (a.pos.x - c.pos.x) * g.x + (a.pos.z - c.pos.z) * g.z > 0.3;
    a.think = 0.08;
    if (d > 3 || !front) {
      // Closing down: into his path ahead of him, on his goal side. The point leads him by enough that
      // he doesn't ease off as he arrives (move() slows near a target) and fall in behind the carrier.
      const lead = Math.max(0.45, Math.min(0.6, d / 8));
      a.target = p(c.pos.x + c.vel.x * lead + g.x * 0.6, c.pos.z + c.vel.z * lead + g.z * 0.6);
      a.targetSpeed = a.sprint * (0.9 + this.difficulty * 0.1);
      a.jockey = front && d < 5;
      return;
    }
    // Face to face: jockey on the inside line, giving ground at his pace, so he is shown wide.
    const toGoal = dist(c.pos, ownGoal);
    const loose = Math.hypot(b.pos.x - c.pos.x, b.pos.z - c.pos.z) > 0.95;
    const inside = clamp(-c.pos.z, -1, 1) * 0.5;
    // The last man doesn't back off towards his six-yard box: near the area he goes in.
    const urgent = toGoal < 30;
    const chance = (covered ? 0.5 : 0.3) * (0.6 + this.difficulty * 0.8);
    const step = this.t < a.lunge || sp < 2.5 || heading < 0.75 || loose || urgent || this.rng.next() < chance * 0.3;
    a.jockey = !step;
    if (step) {
      // In for the ball, just ahead of where it is going, committed for a moment.
      if (this.t >= a.lunge) a.lunge = this.t + 0.6;
      a.target = p(b.pos.x + c.vel.x * 0.12, b.pos.z + c.vel.z * 0.12);
      a.targetSpeed = a.sprint;
      return;
    }
    a.target = p(c.pos.x + g.x * 1.2 + c.vel.x * 0.45, c.pos.z + g.z * 1.2 + inside + c.vel.z * 0.45);
    a.targetSpeed = Math.min(a.sprint, sp + 1);
  }

  /**
   * In range of goal: shoot, or carry it closer while nobody is on him. False hands the ball back to the
   * passing logic (no angle, or a wall of bodies in front and time to look up).
   */
  private attackGoal(a: Actor, goalX: number, dir: number, D: number): boolean {
    const b = this.ball;
    const at = p(b.pos.x, b.pos.z);
    const view = mouthAngle(at, goalX);
    if (view < 0.22) return false;
    const press = this.nearestOutfield(a.team, a.pos);
    const keeper = this.actors.find((o) => o.team !== a.team && o.isGK);
    const kd = keeper ? dist(keeper.pos, a.pos) : Infinity;
    // Outfield men inside the cone from the ball to the posts: they'd block it.
    const gx = goalX - at.x;
    let inCone = 0;
    for (const o of this.actors) {
      if (o.team === a.team || o.isGK) continue;
      const f = (o.pos.x - at.x) / gx;
      if (f < 0.03 || f > 0.92) continue;
      if (Math.abs(o.pos.z - (at.z + (0 - at.z) * f)) < GOAL_HALF * f + 0.45) inCone++;
    }
    // A touch to set it (a first-time finish is rarer than a controlled one), unless he's about to lose it.
    const settled = this.t - this.heldFrom > 0.15 || press < 1.2;
    if (settled) {
      const shoot =
        (D < 12 && view > 0.3) ||
        (press < 2.2 && D < 20) ||
        (press < 1.8 && D < 25 && inCone === 0) ||
        (kd < 5 && D < 18);
      if (shoot) {
        this.aiShot(a, goalX, D, keeper ?? null);
        return true;
      }
    }
    if (press < 2.2 && settled) return false;
    // Time on the ball and grass ahead: run at goal, towards the middle, to finish from closer in.
    const blocked = this.actors.some((o) => o.team !== a.team && !o.isGK && (o.pos.x - a.pos.x) * dir > 0 && (o.pos.x - a.pos.x) * dir < 5 && Math.abs(o.pos.z - a.pos.z) < 2.2);
    if (blocked && settled) {
      if (D < 23 && inCone === 0) {
        this.aiShot(a, goalX, D, keeper ?? null);
        return true;
      }
      return false;
    }
    a.target = p(goalX - dir * 9, a.pos.z * 0.55);
    a.targetSpeed = a.sprint * 0.88;
    return true;
  }

  /** An AI finish: low and to the side the keeper has left open, mostly; struck harder from further out. */
  private aiShot(a: Actor, goalX: number, D: number, keeper: Actor | null) {
    const b = this.ball;
    let side = this.rng.sign();
    if (keeper) {
      // Where the keeper stands, seen from the ball, projected onto the goal line.
      const kx = keeper.pos.x - b.pos.x;
      const f = Math.abs(kx) > 0.3 ? (goalX - b.pos.x) / kx : 1;
      const kz = b.pos.z + (keeper.pos.z - b.pos.z) * f;
      const far = GOAL_HALF - kz > kz + GOAL_HALF ? 1 : -1;
      side = this.rng.next() < 0.8 ? far : -far;
    }
    // Nobody finishes like a machine: the strike drifts, more from range and with a man on him.
    const press = this.nearestOutfield(a.team, a.pos);
    const shank = 0.35 + D * 0.03 + Math.max(0, D - 16) * 0.14 + (press < 1.5 ? 0.35 : 0);
    const miss = (this.rng.next() + this.rng.next() - 1) * 2 * shank;
    const aimZ = side * (GOAL_HALF - this.rng.range(0.35, 1.1)) + miss;
    const power = D < 12 ? this.rng.range(0.55, 0.85) : D < 18 ? this.rng.range(0.7, 0.95) : this.rng.range(0.8, 1);
    const T = D / (15 + 14 * power);
    const h = (this.rng.next() < 0.25 ? this.rng.range(1.3, 2.1) : this.rng.range(0.15, 0.9)) + Math.abs(this.rng.next() + this.rng.next() - 1) * shank;
    const lift = (h - BALL_R + 0.5 * G * T * T) / T;
    this.shoot(a, unit(goalX - b.pos.x, aimZ - b.pos.z), lift, power);
  }

  /** Nearest outfield opponent (the keeper doesn't press). */
  private nearestOutfield(team: Team, at: P) {
    let m = Infinity;
    for (const o of this.actors) if (o.team !== team && !o.isGK) m = Math.min(m, dist(o.pos, at));
    return m;
  }

  /** AI with the ball: shoot in range, otherwise hold briefly and pass to the most open teammate. */
  private carrierBrain(a: Actor) {
    // A scenario's server waits for the script to play the ball.
    if (a.holdUntil >= HOLD_FOR_SCRIPT) {
      a.target = { ...a.pos };
      a.targetSpeed = 0;
      return;
    }
    const dir = a.team === 0 ? 1 : -1;
    const goalX = dir * HALF_L;
    const toGoal = Math.hypot(goalX - a.pos.x, a.pos.z);
    if (toGoal < 27 && Math.abs(a.pos.z) < 20 && this.attackGoal(a, goalX, dir, toGoal)) return;
    const pressure = this.nearestOpp(a.team, a.pos);
    // The player still has passes to make: give it back as soon as his lane is open, unless this man
    // is already in on goal, which beats any return pass.
    const inOnGoal = toGoal < 28 || (a.pos.x - this.me.pos.x) * dir > 15;
    if (this.feedMe && a.team === this.me.team && !inOnGoal) {
      const d = dist(a.pos, this.me.pos);
      const lane = this.laneGap(a.pos, this.me.pos, a.team);
      // Someone marking him loosely always sits near the lane; ~0.75 m clear is a playable ball.
      if (d > 3.5 && d < 35 && lane > 0.75 && this.t > a.holdUntil - 0.6 && !this.isOffside(a, this.me)) {
        this.pass(a, this.me.pos, d > 30, this.me);
        return;
      }
      if (pressure > 2) {
        // Shield it and wait a beat for him to get open.
        a.target = { ...a.pos };
        a.targetSpeed = 0;
        return;
      }
    }
    // With grass ahead, drive at goal; otherwise hold briefly unless pressed hard.
    const ahead = this.actors.some((o) => o.team !== a.team && !o.isGK && (o.pos.x - a.pos.x) * dir > 0 && (o.pos.x - a.pos.x) * dir < 7 && Math.abs(o.pos.z - a.pos.z) < 3);
    if (pressure > 3 && !ahead && (goalX - a.pos.x) * dir > 12) {
      a.target = clampPitch(p(a.pos.x + dir * 6, a.pos.z * 0.6));
      a.targetSpeed = 6;
      return;
    }
    const hurried = pressure < (this.ball.owner?.team === 1 ? 2 + this.difficulty * 1.5 : 3.5);
    if (this.t < a.holdUntil && pressure > 1.4 && !hurried) {
      a.target = clampPitch(p(clamp(a.pos.x + dir * 4, -HALF_L + 3, HALF_L - 3), a.pos.z));
      a.targetSpeed = pressure > 6 ? 5 : 2;
      return;
    }
    const mates = this.actors.filter((o) => o.team === a.team && o !== a && !o.isGK);
    let best: Actor | null = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const d = dist(a.pos, m.pos);
      if (d < 6 || d > 40 || this.isOffside(a, m)) continue;
      const lane = this.laneGap(a.pos, m.pos, a.team);
      if (lane < 1.6) continue;
      const fwd = (m.pos.x - a.pos.x) * dir;
      if (fwd < -10 && pressure > 2.5 && !m.isMe) continue;
      // The player gets it back if he has made himself available.
      const feed = this.feedMe && m.isMe ? 6 : 0;
      const score = Math.min(6, this.nearestOpp(a.team, m.pos)) + lane * 0.5 + fwd * 0.2 + feed;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (best) this.pass(a, best.pos, dist(a.pos, best.pos) > 30, best);
    else {
      a.target = p(a.pos.x + dir * 3, a.pos.z);
      a.targetSpeed = 3;
      a.holdUntil = this.t + 0.4;
    }
  }

  /** Formation spot shifted with the ball: attacking shapes stretch, defending shapes compress. */
  anchor(a: Actor, attacking: boolean): P {
    const dir = a.team === 0 ? 1 : -1;
    const bx = this.ball.pos.x * dir;
    const bz = this.ball.pos.z;
    const depth = attacking ? 1.0 : 0.75;
    const shift = attacking ? bx * 0.45 + 4 : bx * 0.4 - 4 + (a.team === 1 ? this.blockShift : 0);
    const x = clamp(a.home.x * depth + shift, -HALF_L + 4, HALF_L - 4);
    const z = clamp(a.home.z * (attacking ? 1.0 : 0.72) + bz * (attacking ? 0.2 : 0.35), -HALF_W + 2, HALF_W - 2);
    return p(x * dir, z);
  }

  nearestOpp(team: Team, at: P) {
    let m = Infinity;
    for (const o of this.actors) if (o.team !== team) m = Math.min(m, dist(o.pos, at));
    return m;
  }

  /**
   * Like laneGap, but only opponents in front of the passer along the lane count: the man pressing him
   * from goal-side is close to every lane yet can't block a ball played square or back.
   */
  laneClear(from: P, to: P, team: Team) {
    let m = Infinity;
    const L = dist(from, to) || 1;
    for (const o of this.actors) {
      if (o.team === team) continue;
      const u = ((o.pos.x - from.x) * (to.x - from.x) + (o.pos.z - from.z) * (to.z - from.z)) / (L * L);
      if (u * L < 0.5) continue;
      const k = Math.min(1, u);
      m = Math.min(m, Math.hypot(from.x + (to.x - from.x) * k - o.pos.x, from.z + (to.z - from.z) * k - o.pos.z));
    }
    return m;
  }

  /** Smallest distance from an opponent to the passing lane between two points. */
  laneGap(from: P, to: P, team: Team) {
    let m = Infinity;
    const L = dist(from, to) || 1;
    for (const o of this.actors) {
      if (o.team === team) continue;
      const u = clamp(((o.pos.x - from.x) * (to.x - from.x) + (o.pos.z - from.z) * (to.z - from.z)) / (L * L), 0, 1);
      m = Math.min(m, Math.hypot(from.x + (to.x - from.x) * u - o.pos.x, from.z + (to.z - from.z) * u - o.pos.z));
    }
    return m;
  }
}

/** Distance a player covers from a standstill in time t, accelerating up to top speed. */
function reach(t: number, top: number, accel: number) {
  const tTop = top / accel;
  return t < tTop ? 0.5 * accel * t * t : top * t - (top * top) / (2 * accel);
}

export const unit = (x: number, z: number): P => {
  const l = Math.hypot(x, z) || 1;
  return p(x / l, z / l);
};

export const clampPitch = (q: P): P => p(clamp(q.x, -HALF_L + 1, HALF_L - 1), clamp(q.z, -HALF_W + 1, HALF_W - 1));

export const insetPitch = (q: P, m: number): P => p(clamp(q.x, -HALF_L + m, HALF_L - m), clamp(q.z, -HALF_W + m, HALF_W - m));

/** Distance from a point to the pitch boundary along a direction. */
function roomPast(at: P, dir: P) {
  const tx = dir.x > 1e-6 ? (HALF_L - at.x) / dir.x : dir.x < -1e-6 ? (-HALF_L - at.x) / dir.x : Infinity;
  const tz = dir.z > 1e-6 ? (HALF_W - at.z) / dir.z : dir.z < -1e-6 ? (-HALF_W - at.z) / dir.z : Infinity;
  return Math.min(tx, tz);
}

/** Rough threat of having the ball at a spot when attacking +x: the basis for pass value. */
export function threat(at: P) {
  const u = clamp((at.x + HALF_L) / (2 * HALF_L), 0, 1);
  const wide = Math.min(1, Math.abs(at.z) / HALF_W);
  const box = at.x > 36 && Math.abs(at.z) < 20 ? 0.08 : 0;
  return 0.01 + 0.35 * u ** 4 * (1 - wide * wide * 0.6) + box;
}

/** Angle (radians) the goal mouth at goalX subtends from a spot. */
function mouthAngle(at: P, goalX: number) {
  const gx = Math.abs(goalX - at.x);
  return Math.abs(Math.atan2(GOAL_HALF - at.z, gx) - Math.atan2(-GOAL_HALF - at.z, gx));
}
