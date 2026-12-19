import { CLUBS } from './clubs';
import { mulberry32, deriveSeed, shuffle } from './rng';

export interface Fixture {
  home: string;
  away: string;
}

/** 38 matchdays of 10 fixtures; index 0 is matchday 1. */
export type Schedule = Fixture[][];

// Berger tables (circle method): the last club stays fixed while the other 19 rotate, giving every
// pairing once in 19 rounds; venues alternate by slot so no club plays more than three in a row at
// home or away. The second half replays those rounds with venues swapped.
export function buildSchedule(seed: number): Schedule {
  const rng = mulberry32(deriveSeed(seed, 1));
  const ids = shuffle(rng, CLUBS.map((c) => c.id));
  const n = ids.length;
  const m = n - 1;
  const first: Fixture[][] = [];
  for (let r = 0; r < m; r++) {
    const round: Fixture[] = [r % 2 ? { home: ids[m], away: ids[r] } : { home: ids[r], away: ids[m] }];
    for (let k = 1; k < n / 2; k++) {
      const a = ids[(r + k) % m];
      const b = ids[(r - k + m) % m];
      round.push(k % 2 ? { home: a, away: b } : { home: b, away: a });
    }
    first.push(round);
  }
  const second = first.map((round) => round.map((f) => ({ home: f.away, away: f.home })));
  return [...first, ...second];
}

export function fixtureFor(schedule: Schedule, matchday: number, clubId: string): Fixture {
  const f = schedule[matchday - 1].find((x) => x.home === clubId || x.away === clubId);
  if (!f) throw new Error(`No fixture for ${clubId} on matchday ${matchday}`);
  return f;
}
