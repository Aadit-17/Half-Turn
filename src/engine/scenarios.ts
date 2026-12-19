import { type MomentDef, type R, type Who, type XZ, momentById } from '../shared/moments';
import type { MomentKind, MomentSpec } from '../shared/types';
import { type P, clamp, p, yawTo } from './math';
import { rng } from './rng';
import { type Actor, HALF_L, HOLD_FOR_SCRIPT, Match, clampPitch } from './sim';

export interface Moment {
  match: Match;
  kind: MomentKind;
  title: string;
  brief: string;
  /** Seconds of play before the moment ends on its own. */
  limit: number;
  /** The moment starts with a pass coming to you: scans count until you take it. */
  receiving: boolean;
  /**
   * Timed scenario actions, e.g. the centre-back playing the ball into you. A step that returns
   * false isn't ready yet (its passer hasn't got the ball) and is retried for up to 3 s.
   */
  script: { at: number; fn: (m: Match) => boolean | void; done?: boolean }[];
  /** Start direction of your head. */
  lookYaw: number;
  /** How many passes the player gets before the moment plays out without him. */
  passes: number;
}

// Formation spots in each team's own attacking frame, for the ball on the halfway line.
const OURS: [number, string, number, number][] = [
  [1, 'your keeper', -48, 0],
  [2, 'your right-back', -18, 24],
  [4, 'your centre-back', -26, 9],
  [5, 'your centre-back', -26, -9],
  [3, 'your left-back', -18, -24],
  [6, 'the 6', -13, 0],
  [8, 'you', -4, 8],
  [10, 'the 10', 6, -7],
  [7, 'your right winger', 12, 26],
  [11, 'your left winger', 12, -26],
  [9, 'the 9', 16, 0],
];
const THEIRS: [number, string, number, number][] = [
  [1, 'their keeper', -48, 0],
  [2, 'their full-back', -20, 24],
  [4, 'their centre-back', -24, 8],
  [5, 'their centre-back', -24, -8],
  [3, 'their full-back', -20, -24],
  [7, 'their winger', -6, 22],
  [6, 'their 6', -8, 6],
  [8, 'their 8', -8, -6],
  [11, 'their winger', -6, -22],
  [9, 'their striker', 6, 4],
  [10, 'their striker', 6, -4],
];

const SHAPES: Record<'442' | '4231' | '433' | '541', [number, string, number, number][]> = {
  '442': THEIRS,
  '4231': [
    [1, 'their keeper', -48, 0],
    [2, 'their full-back', -20, 24],
    [4, 'their centre-back', -24, 8],
    [5, 'their centre-back', -24, -8],
    [3, 'their full-back', -20, -24],
    [6, 'their 6', -12, 5],
    [8, 'their 8', -12, -5],
    [7, 'their winger', -2, 22],
    [11, 'their winger', -2, -22],
    [10, 'their 10', 0, 0],
    [9, 'their striker', 8, 0],
  ],
  '433': [
    [1, 'their keeper', -48, 0],
    [2, 'their full-back', -20, 24],
    [4, 'their centre-back', -24, 8],
    [5, 'their centre-back', -24, -8],
    [3, 'their full-back', -20, -24],
    [6, 'their 6', -13, 0],
    [8, 'their 8', -6, -9],
    [10, 'their 10', -6, 9],
    [7, 'their winger', 4, 22],
    [11, 'their winger', 4, -22],
    [9, 'their striker', 8, 0],
  ],
  '541': [
    [1, 'their keeper', -48, 0],
    [2, 'their wing-back', -20, 26],
    [4, 'their centre-back', -25, 10],
    [6, 'their centre-back', -26, 0],
    [5, 'their centre-back', -25, -10],
    [3, 'their wing-back', -20, -26],
    [7, 'their winger', -10, 20],
    [8, 'their 8', -11, -6],
    [10, 'their 10', -11, 6],
    [11, 'their winger', -10, -20],
    [9, 'their striker', 4, 0],
  ],
};

const TITLES: Record<MomentKind, string> = {
  progression: 'Through the middle',
  lowblock: 'Breaking a low block',
  transition: 'Transition',
  escape: 'Escaping the press',
  final: 'Final third',
  restart: 'Restart',
  gamestate: 'Game on the line',
  buildup: 'Build-up',
  switch: 'Switch of play',
  counter: 'Counter-attack',
  edge: 'Edge of the box',
  press: 'Out of possession',
};

export function buildMoment(spec: MomentSpec): Moment {
  const r = rng(spec.seed);
  const m = new Match(r, spec.difficulty);
  const ballAt = p(0, 0);
  m.ball.pos = { x: 0, y: 0.11, z: 0 };

  // Place both teams at their shape for a given ball position, with a little jitter.
  /** flipZ = -1 mirrors every formation spot, for moments played on the other flank. */
  const place = (bx: number, bz: number, theirs = THEIRS, flipZ = 1) => {
    ballAt.x = bx;
    ballAt.z = bz;
    m.ball.pos = { x: bx, y: 0.11, z: bz };
    for (const [team, table] of [[0, OURS], [1, theirs]] as const) {
      for (const [num, label, hx, hz] of table) {
        const a = m.add({
          id: `${team}-${num}`,
          team,
          num,
          label,
          isMe: team === 0 && num === 8,
          isGK: num === 1,
          pos: p(0, 0),
          home: p(hx, hz * flipZ),
          sprint: (team === 0 ? 7.1 : 6.2 + spec.difficulty * 1.1) * r.range(0.95, 1.05),
          accel: team === 0 && num === 8 ? 16 : 9,
        });
        const anc = m.anchor(a, team === 0);
        a.pos = clampPitch(p(anc.x + r.range(-1.5, 1.5), anc.z + r.range(-1.5, 1.5)));
        if (a.isGK) a.pos = p(team === 0 ? -HALF_L + 1.2 : HALF_L - 1.2, bz * 0.1);
      }
    }
  };
  const us = (n: number) => m.actors.find((a) => a.team === 0 && a.num === n)!;
  const them = (n: number) => m.actors.find((a) => a.team === 1 && a.num === n)!;
  const runTo = (a: Actor, from: number, speed: number, ...points: P[]) => {
    a.run = { from, speed, points: points.map(clampPitch) };
  };

  // Build-ups and counters are sequences: teammates give it back and the player keeps the move going.
  const PASSES: Record<MomentKind, () => number> = {
    buildup: () => (r.next() < 0.5 ? 2 : 3),
    counter: () => 2,
    switch: () => (r.next() < 0.5 ? 1 : 2),
    edge: () => 1,
    press: () => 1,
    progression: () => 2,
    lowblock: () => 2,
    transition: () => 2,
    escape: () => 2,
    final: () => 1,
    restart: () => 2,
    gamestate: () => 1,
  };
  const moment = (kind: MomentKind, brief: string, limit: number, receiving: boolean): Moment => {
    const passes = PASSES[kind]();
    return {
      match: m,
      kind,
      title: TITLES[kind],
      brief: passes > 1 ? `${brief} You've got up to ${passes} passes to make something of it.` : brief,
      limit: limit + (passes - 1) * 6,
      receiving,
      script: [],
      lookYaw: -Math.PI / 2,
      passes,
    };
  };

  const def = spec.momentId ? momentById(spec.momentId) : undefined;
  if (def && !def.legacy) return fromDef(def);

  /** Builds a catalogue moment from its data entry. */
  function fromDef(d: MomentDef): Moment {
    const flip = (d.mirror ?? true) && r.next() < 0.5 ? -1 : 1;
    const v = (x: R) => (typeof x === 'number' ? x : r.range(x[0], x[1]));
    const at = (xz: XZ, base: P | null = null) => clampPitch(p(v(xz[0]) + (base?.x ?? 0), v(xz[1]) * flip + (base?.z ?? 0)));
    const who = (w: Who) => {
      const n = Number(w.replace(/\D/g, ''));
      return w.startsWith('us') ? us(n) : them(n);
    };

    m.blockShift = d.shape?.block === 'high' ? 9 : d.shape?.block === 'low' ? -12 : 0;
    const ball = at(d.ball);
    // Mirrored before anyone is positioned, or half the team starts on the wrong flank and runs across.
    place(ball.x, ball.z, SHAPES[d.shape?.them ?? '442'], flip);
    const me = m.me;
    me.pos = at(d.me);
    if (d.meVel) me.vel = p(d.meVel[0], d.meVel[1] * flip);
    const base = (rel?: 'me' | 'ball') => (rel === 'me' ? me.pos : rel === 'ball' ? ball : null);
    for (const pl of d.place ?? []) {
      const a = who(pl.who);
      a.pos = at(pl.at, base(pl.rel));
      if (pl.vel) a.vel = p(pl.vel[0], pl.vel[1] * flip);
    }

    // Each step of the service: the passer, who it goes to, when, and how.
    const steps: { from: Actor; to: Actor; at: number; lofted: boolean }[] = [];
    if ('onBall' in d.service) {
      m.ball.pos = { x: me.pos.x + 0.6, y: 0.11, z: me.pos.z };
      m.give(me);
    } else {
      const chain = 'chain' in d.service ? d.service.chain : [{ from: d.service.from, to: 'me' as const, at: d.service.at ?? 0.7, lofted: d.service.lofted }];
      for (const st of chain) steps.push({ from: who(st.from), to: st.to === 'me' ? me : who(st.to), at: v(st.at), lofted: !!st.lofted });
      const first = steps[0].from;
      first.pos = p(ball.x - 0.5, ball.z);
      m.ball.pos = { x: ball.x, y: 0.11, z: ball.z };
      m.give(first);
      // Everyone in the chain waits for his scripted pass instead of deciding for himself.
      for (const st of steps) st.from.scripted = true;
      first.holdUntil = HOLD_FOR_SCRIPT;
    }
    const server = steps.length ? steps[steps.length - 1].from : null;
    for (const run of d.runs ?? []) runTo(who(run.who), v(run.at), run.speed ?? 7, ...run.to.map((t) => at(t, base(run.rel))));
    for (const pr of d.press ?? []) who(pr.who).pressFrom = v(pr.at);

    const passes = Math.round(v(d.passes));
    const mo: Moment = {
      match: m,
      kind: d.kind,
      title: d.title,
      brief: passes > 1 ? `${d.brief} You've got up to ${passes} passes to make something of it.` : d.brief,
      limit: (d.limit ?? 12) + (passes - 1) * 6,
      receiving: !!server,
      script: [],
      lookYaw: server ? yawTo(me.pos, server.pos) : -Math.PI / 2,
      passes,
    };
    for (const st of steps) {
      mo.script.push({
        at: st.at,
        fn: (mm) => {
          if (mm.ball.owner !== st.from) return false;
          st.from.scripted = false;
          mm.serve(st.from, st.to, st.lofted);
        },
      });
    }
    return mo;
  }

  switch (def?.kind ?? spec.kind) {
    case 'buildup': {
      const side = r.sign();
      place(-30 + r.range(-3, 3), side * r.range(6, 11));
      const cb = us(side > 0 ? 4 : 5);
      cb.pos = p(m.ball.pos.x - 0.5, m.ball.pos.z);
      m.give(cb);
      cb.holdUntil = HOLD_FOR_SCRIPT;
      const me = m.me;
      me.pos = p(-10 + r.range(-3, 3), r.range(-4, 4));
      // The free man sits in the pocket between their midfield and defence.
      const free = r.pick([us(10), us(9)]);
      free.pos = p(r.range(6, 11), r.range(-8, 8));
      const presser = them(r.pick([6, 8]));
      const pSide = r.sign();
      presser.pos = p(me.pos.x + r.range(7, 11), me.pos.z + pSide * r.range(3, 6));
      presser.pressFrom = 1.4 + (1 - spec.difficulty) * 1.4;
      runTo(us(r.pick([7, 11])), 2.4, 7, p(r.range(22, 30), r.sign() * r.range(14, 22)));
      const mo = moment('buildup', `Your centre-back is coming short to you. Their midfield is about to press.`, 12, true);
      mo.lookYaw = yawTo(me.pos, cb.pos);
      mo.script.push({ at: 0.7, fn: (mm) => mm.ball.owner === cb && mm.serve(cb, mm.me) });
      return mo;
    }

    case 'switch': {
      const s = r.sign();
      place(r.range(-8, 4), s * 26);
      const fb = us(s > 0 ? 2 : 3);
      fb.pos = p(m.ball.pos.x - 0.6, m.ball.pos.z - s * 0.5);
      m.give(fb);
      fb.holdUntil = HOLD_FOR_SCRIPT;
      const me = m.me;
      me.pos = p(m.ball.pos.x + r.range(2, 6), s * r.range(7, 11));
      // Their block slides over; the far winger is left alone.
      for (const a of m.actors) if (a.team === 1 && !a.isGK) a.pos.z = clamp(a.pos.z + s * 7, -30, 30);
      const far = us(s > 0 ? 11 : 7);
      far.pos = p(r.range(8, 16), -s * r.range(22, 28));
      const presser = them(r.pick([6, 8]));
      presser.pos = p(me.pos.x + r.range(6, 9), me.pos.z - s * r.range(1, 4));
      presser.pressFrom = 1.5 + (1 - spec.difficulty) * 1.2;
      runTo(far, 3.0, 6.5, p(far.pos.x + 12, far.pos.z * 0.8));
      const flank = s > 0 ? 'right' : 'left';
      const mo = moment('switch', `Your full-back has it on the ${flank} touchline. Their whole team has come across with the ball.`, 12, true);
      mo.lookYaw = yawTo(me.pos, fb.pos);
      mo.script.push({ at: 0.6, fn: (mm) => mm.ball.owner === fb && mm.serve(fb, mm.me) });
      return mo;
    }

    case 'counter': {
      const mx = r.range(-10, 0);
      const mz = r.range(-8, 8);
      place(mx + 25, mz);
      const me = m.me;
      me.pos = p(mx, mz);
      me.vel = p(4, 0);
      m.ball.pos = { x: mx + 0.6, y: 0.11, z: mz };
      m.give(me);
      // They were attacking: most of their players are behind the ball, three defenders retreating.
      for (const a of m.actors) {
        if (a.team !== 1 || a.isGK) continue;
        if ([2, 3, 4, 5].includes(a.num)) {
          a.pos = p(mx + r.range(14, 26), r.range(-20, 20) * (a.num === 2 || a.num === 3 ? 1.2 : 0.4));
          a.vel = p(3, 0);
        } else {
          a.pos = p(mx - r.range(3, 18), r.range(-24, 24));
        }
      }
      const chaser = them(r.pick([6, 8]));
      chaser.pos = p(mx - r.range(2.5, 4), mz + r.sign() * r.range(1, 3));
      chaser.pressFrom = 0;
      for (const a of m.actors) if (a.team === 0 && !a.isGK && !a.isMe && a.pos.x > mx + 6) a.pos.x = mx + r.range(2, 8);
      const st = us(9);
      st.pos = p(mx + r.range(6, 10), r.range(-4, 4));
      runTo(st, 0.3, 7.6, p(36, r.range(-6, 6)));
      const w = us(r.pick([7, 11]));
      w.pos = p(mx + r.range(2, 6), Math.sign(w.home.z) * r.range(14, 20));
      runTo(w, 0.6, 7.8, p(34, Math.sign(w.home.z) * r.range(8, 14)));
      const mo = moment('counter', `You've won it in midfield and they're short at the back. Go.`, 12, false);
      return mo;
    }

    case 'edge': {
      const s = r.sign();
      place(36, s * 14);
      const w = us(s > 0 ? 7 : 11);
      w.pos = p(r.range(40, 44), s * r.range(15, 20));
      m.ball.pos = { x: w.pos.x + 0.5, y: 0.11, z: w.pos.z };
      m.give(w);
      w.holdUntil = HOLD_FOR_SCRIPT;
      const me = m.me;
      me.pos = p(r.range(21, 25), -s * r.range(0, 4));
      me.vel = p(3, 0);
      them(s > 0 ? 3 : 2).pos = p(w.pos.x + 1.5, w.pos.z - s * 1.5);
      them(4).pos = p(47, r.range(-5, 0));
      them(5).pos = p(47, r.range(0, 5));
      const tracker = them(r.pick([6, 8]));
      tracker.pos = p(me.pos.x - r.range(2, 4), me.pos.z + r.range(-2, 2));
      us(9).pos = p(r.range(44, 47), -s * r.range(1, 4));
      us(10).pos = p(r.range(28, 32), s * r.range(6, 11));
      const who = s > 0 ? 'right' : 'left';
      const mo = moment('edge', `Your ${who} winger is at the byline. Arrive at the edge of the box.`, 10, true);
      mo.lookYaw = yawTo(me.pos, w.pos);
      const at = r.range(1.1, 1.8);
      mo.script.push({
        at,
        fn: (mm) => {
          if (mm.ball.owner === w) mm.serve(w, mm.me);
        },
      });
      return mo;
    }

    case 'press':
    default: {
      const bz = r.range(-10, 10);
      place(r.range(20, 28), bz);
      const cb = them(bz > 0 ? 4 : 5);
      cb.pos = p(m.ball.pos.x + 0.5, bz);
      m.give(cb);
      cb.holdUntil = r.range(1.2, 2.0);
      const me = m.me;
      me.pos = p(m.ball.pos.x - r.range(9, 13), bz + r.range(-4, 4));
      // Their midfield shows for it; our forwards press the other options.
      them(6).pos = p(me.pos.x + r.range(-2, 3), me.pos.z + r.sign() * r.range(5, 9));
      them(8).pos = p(me.pos.x - r.range(1, 6), me.pos.z - Math.sign(bz || 1) * r.range(8, 14));
      us(9).pos = p(m.ball.pos.x - 3, -bz * 0.6);
      const mo = moment('press', `Their centre-back has it. Cut out the pass into midfield, or win it yourself.`, 11, false);
      mo.lookYaw = yawTo(me.pos, cb.pos);
      return mo;
    }
  }
}

/** Runs any due scenario steps; a step that isn't ready yet is retried for up to 3 s. */
export function runScript(mo: Moment) {
  const m = mo.match;
  for (const s of mo.script) {
    if (s.done || m.t < s.at) continue;
    s.done = s.fn(m) !== false || m.t > s.at + 3;
  }
}
