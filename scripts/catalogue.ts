// Plays every data-driven catalogue moment with a simple bot: each must end on its own, get the
// ball to the player, and not be hopeless. Prints a table; exits non-zero on broken entries.
import type { Club, MomentSpec } from '../src/shared/types';
import { CATALOGUE } from '../src/shared/moments';
import { buildMoment, runScript } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { p } from '../src/engine/math';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const RUNS = Number(process.argv[2] ?? 20);
const broken: string[] = [];
const rows: string[] = [];

// ONLY=id-a,id-b checks just those moments (handy while authoring).
const only = (process.env.ONLY ?? '').split(',').filter(Boolean);
for (const def of CATALOGUE.filter((d) => !d.legacy && (!only.length || only.includes(d.id)))) {
  let stuck = 0, touched = 0, sum = 0, good = 0;
  for (let i = 0; i < RUNS; i++) {
    const spec: MomentSpec = { kind: def.kind, momentId: def.id, minute: 30, seed: 900 + i * 7919, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.4, matchday: 10 };
    const mo = buildMoment(spec);
    const m = mo.match;
    const ref = new Referee(mo, spec);
    m.onEvent = (e) => ref.event(e);
    let ended = false, steps = 0, had = false, gotAt = -1;
    while (!(ended = ref.tick()) && steps++ < 120 * 40) {
      const me = m.me;
      me.wish = p(0, 0);
      me.targetSpeed = 5;
      if (m.ball.owner === me) {
        had = true;
        if (gotAt < 0) gotAt = m.t;
        if (m.t - gotAt > 0.4) {
          gotAt = -1;
          if (me.pos.x > 30 && Math.abs(me.pos.z) < 15) m.shoot(me, p(1, -me.pos.z / 30), 2, 0.9);
          else {
            const mates = m.actors.filter((a) => a.team === 0 && !a.isMe && !a.isGK);
            const best = mates.sort((a, b) => m.laneGap(me.pos, b.pos, 0) + b.pos.x * 0.04 - (m.laneGap(me.pos, a.pos, 0) + a.pos.x * 0.04))[0];
            m.pass(me, best.pos, false, best);
          }
        }
      }
      m.step(1 / 120);
      runScript(mo);
      ref.look(mo.lookYaw);
      ref.track(1 / 120);
    }
    const r = ref.result();
    if (!ended) stuck++;
    if (had) touched++;
    sum += r.ratingDelta;
    if (r.outcome === 'success') good++;
  }
  rows.push(`${def.id.padEnd(34)} ${def.kind.padEnd(8)} touched ${String(touched).padStart(2)}/${RUNS}  success ${String(good).padStart(2)}  avg ${(sum / RUNS).toFixed(2)}${stuck ? `  STUCK ${stuck}` : ''}`);
  if (stuck || touched < RUNS * 0.8) broken.push(`${def.id}: ${stuck} stuck, ball reached the player ${touched}/${RUNS}`);
}

console.log(rows.join('\n') || '(no data-driven moments yet)');
if (broken.length) {
  console.error('\nBROKEN\n' + broken.join('\n'));
  process.exit(1);
}
