// Development stand-in for the match engine: one button per moment, a plausible random result.
import type { EngineApi, MomentKind, MomentResult, MomentSpec } from '../shared/types';
import { emptyStats } from '../shared/types';
import { mulberry32, randInt } from './rng';

const LINES: Partial<Record<MomentKind, [string, string, string]>> = {
  buildup: ['Line-breaking pass into the 10', 'Recycled it back to the centre-back', 'Received blind and lost it under pressure'],
  switch: ['Switched play to the far winger in stride', 'Safe pass square, the switch never came', 'Overhit the diagonal out of play'],
  counter: ['Released the striker through on goal', 'Slowed the break down to keep the ball', 'Pass cut out, they countered back'],
  edge: ['Slipped the runner in behind from the edge', 'Shot from 20 yards, comfortable save', 'Dallied on the edge and got crowded out'],
  press: ['Stepped in and won it high up the pitch', 'Held the shape, they went long', 'Bypassed by a one-two, line broken'],
};

export function createStubEngine(): EngineApi {
  return {
    hasReplay: () => false,
    replay: () => Promise.resolve(false),
    showIdle() {
      document.body.style.background = '#2c4a33';
    },
    playMoment(spec: MomentSpec): Promise<MomentResult | null> {
      return new Promise((resolve) => {
        const wrap = document.createElement('div');
        wrap.style.cssText =
          'position:fixed;inset:0;display:grid;place-items:center;z-index:50;background:rgba(10,20,14,.6);font:600 15px system-ui;color:#fff;text-align:center';
        wrap.innerHTML = `<div><p style="margin:0 0 12px">${spec.minute}' ${spec.kind} · ${spec.scoreFor}-${spec.scoreAgainst} · difficulty ${spec.difficulty}</p><button type="button" style="font:inherit;padding:12px 20px;cursor:pointer">Simulate moment</button></div>`;
        document.body.appendChild(wrap);
        const btn = wrap.querySelector('button')!;
        btn.focus();
        btn.addEventListener('click', () => {
          wrap.remove();
          resolve(fakeResult(spec));
        });
      });
    },
  };
}

function fakeResult(spec: MomentSpec): MomentResult {
  const rng = mulberry32(spec.seed);
  const roll = rng() + (0.5 - spec.difficulty) * 0.3;
  const outcome = roll > 0.55 ? 'success' : roll > 0.25 ? 'neutral' : 'fail';
  const stats = emptyStats();
  stats.passes = randInt(rng, 1, 4);
  stats.passesCompleted = outcome === 'fail' ? stats.passes - 1 : stats.passes;
  stats.scans = randInt(rng, 0, 4);
  const teamGoal = outcome === 'success' && rng() < 0.3;
  const conceded = outcome === 'fail' && rng() < 0.25;
  if (outcome === 'success') {
    stats.keyPasses = spec.kind === 'press' ? 0 : 1;
    if (teamGoal) rng() < 0.3 ? (stats.goals = 1) : (stats.assists = 1);
    if (spec.kind === 'press') rng() < 0.5 ? (stats.tackles = 1) : (stats.interceptions = 1);
  }
  if (outcome === 'fail') {
    stats.turnovers = 1;
    if (rng() < 0.4) stats.timesTackled = 1;
  }
  stats.receptions = randInt(rng, 1, 2);
  stats.touches = stats.receptions + stats.passes + randInt(rng, 0, 2);
  stats.timeOnBall = stats.receptions * (0.6 + rng() * 2);
  stats.firstTimePasses = rng() < 0.3 ? 1 : 0;
  stats.progressivePasses = Math.min(stats.passesCompleted, randInt(rng, 0, 2));
  stats.longPasses = spec.kind === 'switch' ? 1 : 0;
  stats.longPassesCompleted = stats.longPasses && outcome !== 'fail' ? 1 : 0;
  stats.xa = stats.keyPasses ? Math.round(rng() * 30) / 100 : 0;
  if (spec.kind === 'edge' && rng() < 0.5) {
    stats.shots = 1;
    stats.xg = Math.round((0.04 + rng() * 0.2) * 100) / 100;
    stats.shotsOnTarget = stats.goals || rng() < 0.4 ? 1 : 0;
  }
  stats.distanceCovered = 40 + rng() * 60;
  stats.distanceCarried = rng() * 20;
  stats.sprintDistance = rng() * 25;
  stats.topSpeed = 5.5 + rng() * 2.5;
  const base = outcome === 'success' ? 0.25 + rng() * 0.5 : outcome === 'neutral' ? rng() * 0.2 - 0.05 : -0.2 - rng() * 0.5;
  const ratingDelta = Math.round((base + (teamGoal ? 0.4 : 0) - (conceded ? 0.3 : 0)) * 100) / 100;
  const summary = (LINES[spec.kind] ?? LINES.buildup!)[outcome === 'success' ? 0 : outcome === 'neutral' ? 1 : 2];
  return { kind: spec.kind, minute: spec.minute, outcome, summary, ratingDelta, stats, teamGoal, conceded };
}
