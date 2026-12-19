// Headless bot plays many moments of each kind: checks every moment ends and outcomes look plausible.
import type { Club, MomentKind, MomentSpec } from '../src/shared/types';
import { buildMoment, runScript } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { dist, p } from '../src/engine/math';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const opp: Club = { id: 'b', name: 'B', short: 'BBB', color: '#a8322d', trim: '#000', strength: 0.8 };
const kinds: MomentKind[] = ['buildup', 'switch', 'counter', 'edge', 'press'];
const N = Number(process.argv[2] ?? 60);
const LEVEL = Number(process.argv[3] ?? 0.5);

const failures: string[] = [];
for (const kind of kinds) {
  const tally: Record<string, number> = {};
  let deltaSum = 0, maxT = 0, goals = 0, conceded = 0, stuck = 0;
  const agg: Record<string, number> = {};
  for (let i = 0; i < N; i++) {
    const spec: MomentSpec = { kind, minute: 30, seed: 1000 + i * 7919, club, opponent: opp, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: LEVEL, matchday: 1 };
    const mo = buildMoment(spec);
    const m = mo.match;
    const ref = new Referee(mo, spec);
    m.onEvent = (e) => ref.event(e);
    let gotAt = -1;
    let steps = 0;
    let ended = false;
    while (!(ended = ref.tick()) && steps++ < 120 * 30) {
      const me = m.me;
      me.targetSpeed = 5.3;
      me.wish = p(0, 0);
      if (m.ball.owner === me) {
        if (gotAt < 0) gotAt = m.t;
        if (kind === 'counter' && me.pos.x < 30 && m.nearestOpp(0, me.pos) > 3) me.wish = p(1, 0);
        else if (kind === 'edge' || (kind === 'counter' && me.pos.x >= 30)) m.shoot(me, p(1, 0), 2, 0.9);
        else if (m.t - gotAt > 0.35) {
          const mates = m.actors.filter((a) => a.team === 0 && !a.isMe && !a.isGK);
          const best = mates.sort((a, b) => m.laneGap(me.pos, b.pos, 0) + b.pos.x * 0.05 - (m.laneGap(me.pos, a.pos, 0) + a.pos.x * 0.05))[0];
          m.pass(me, best.pos, false, best);
        }
      } else if (kind === 'press' && m.ball.owner) {
        const c = m.ball.owner;
        const d = dist(me.pos, c.pos);
        me.wish = p((c.pos.x - me.pos.x) / d, (c.pos.z - me.pos.z) / d);
        me.targetSpeed = 7.4;
        if (d < 1.5) m.tryTackle(me, Math.atan2(-(c.pos.x - me.pos.x), -(c.pos.z - me.pos.z)));
      }
      m.step(1 / 120);
      runScript(mo);
      ref.look(mo.lookYaw);
      ref.track(1 / 120);
    }
    // A moment must end on its own; hitting the safety cap means it froze.
    if (!ended) stuck++;
    const r = ref.result();
    tally[r.summary.replace(/ (to|from|by|with) .*/, '')] = (tally[r.summary.replace(/ (to|from|by|with) .*/, '')] ?? 0) + 1;
    deltaSum += r.ratingDelta;
    for (const [k, v] of Object.entries(r.stats)) agg[k] = k === 'topSpeed' ? Math.max(agg[k] ?? 0, v) : (agg[k] ?? 0) + v;
    maxT = Math.max(maxT, m.t);
    goals += r.teamGoal ? 1 : 0;
    conceded += r.conceded ? 1 : 0;
  }
  if (stuck) failures.push(`${kind}: ${stuck} moments never ended`);
  console.log(`\n${kind}: avg delta ${(deltaSum / N).toFixed(2)}, longest ${maxT.toFixed(1)}s, goals ${goals}, conceded ${conceded}`);
  console.log('  stats per moment: ' + Object.entries(agg).filter(([, v]) => v).map(([k, v]) => `${k}=${(k === 'topSpeed' ? v : v / N).toFixed(2)}`).join(' '));
  for (const [k, v] of Object.entries(tally).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(3)}  ${k}`);
}

if (failures.length) {
  console.error('\nFAIL\n' + failures.join('\n'));
  process.exit(1);
}
