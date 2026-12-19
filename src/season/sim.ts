import type { MomentKind, MomentResult } from '../shared/types';
import { CLUBS, clubById } from './clubs';
import type { Fixture } from './fixtures';
import { CATALOGUE } from '../shared/moments';
import { mulberry32, deriveSeed, poisson, randInt } from './rng';

export interface Result extends Fixture {
  hg: number;
  ag: number;
}

const LEAGUE_GOALS = 1.4;
// Goals swing with exp(SLOPE * strength gap): top vs bottom at home comes out near 3.4 vs 0.5.
const SLOPE = 2.2;
const HOME_EDGE = 1.1;
// The player's own match: the simulated "rest of the match" is thinned because moments add goals.
const BASE_DAMPING = 0.75;

export function expectedGoals(homeId: string, awayId: string): [number, number] {
  const gap = clubById(homeId).strength - clubById(awayId).strength;
  return [LEAGUE_GOALS * Math.exp(SLOPE * gap) * HOME_EDGE, (LEAGUE_GOALS * Math.exp(-SLOPE * gap)) / HOME_EDGE];
}

export function simulateFixture(seed: number, matchday: number, index: number, f: Fixture): Result {
  const rng = mulberry32(deriveSeed(seed, 3, matchday, index));
  const [lh, la] = expectedGoals(f.home, f.away);
  return { ...f, hg: poisson(rng, lh), ag: poisson(rng, la) };
}

// ---- The player's match ----

export interface GoalEvent {
  minute: number;
  ours: boolean;
}

export interface PlannedMoment {
  kind: MomentKind;
  minute: number;
  seed: number;
  /** Catalogue entry; older saves don't have one and play a classic moment of `kind`. */
  momentId?: string;
}

export interface MatchPlan {
  matchday: number;
  opponentId: string;
  home: boolean;
  difficulty: number;
  moments: PlannedMoment[];
  /** Goals from the simulated rest of the match, spread over the 90 so the scorebug moves believably. */
  baseGoals: GoalEvent[];
}

// Every scheduled moment is an on-the-ball one: the game is about passing. ('press' still plays
// if an older save scheduled it.)
const PLAYABLE = CATALOGUE.filter((d) => d.kind !== 'press');
/** Game-state moments only go in slots from this minute; the scoreline is checked when it's played. */
export const LATE_MINUTE = 75;

/** The first matchdays of every season are played easier while the player finds his feet. */
export const SETTLING_IN = 8;
const EASIEST = 0.08;

export function difficultyFor(opponentStrength: number, matchday = SETTLING_IN + 1): number {
  const t = (opponentStrength - 0.55) / (0.92 - 0.55);
  const full = 0.1 + Math.min(1, Math.max(0, t)) * 0.65;
  // Each settling-in matchday closes an equal share of the gap to the opponent's real level,
  // so the step into full difficulty is no bigger than any other week's.
  const eased = matchday <= SETTLING_IN ? Math.min(full, EASIEST + ((full - EASIEST) * (matchday - 1)) / SETTLING_IN) : full;
  return Math.round(eased * 100) / 100;
}

export function planMatch(seed: number, matchday: number, clubId: string, f: Fixture): MatchPlan {
  const rng = mulberry32(deriveSeed(seed, 2, matchday));
  const home = f.home === clubId;
  const opponentId = home ? f.away : f.home;
  const count = rng() < 0.5 ? 7 : 8;
  const moments: PlannedMoment[] = [];
  // No moment twice in a match while the catalogue has enough to go round.
  const pool = [...PLAYABLE];
  // One minute per equal slice of the 90 keeps them ascending, distinct and spread across both halves.
  for (let i = 0; i < count; i++) {
    const lo = 1 + Math.floor((i * 90) / count);
    const hi = Math.floor(((i + 1) * 90) / count);
    if (!pool.length) pool.push(...PLAYABLE);
    const minute = randInt(rng, lo, hi);
    const fits = pool.filter((d) => !d.state || minute >= LATE_MINUTE);
    const def = fits.length ? fits[Math.floor(rng() * fits.length)] : pool[0];
    pool.splice(pool.indexOf(def), 1);
    moments.push({
      kind: def.kind,
      momentId: def.id,
      minute,
      seed: deriveSeed(seed, 4, matchday, i),
    });
  }
  const [lh, la] = expectedGoals(f.home, f.away);
  const forL = (home ? lh : la) * BASE_DAMPING;
  const againstL = (home ? la : lh) * BASE_DAMPING;
  const taken = new Set(moments.map((m) => m.minute));
  const baseGoals: GoalEvent[] = [];
  const addGoals = (n: number, ours: boolean) => {
    for (let i = 0; i < n; i++) {
      let minute = randInt(rng, 1, 90);
      while (taken.has(minute)) minute = (minute % 90) + 1;
      taken.add(minute);
      baseGoals.push({ minute, ours });
    }
  };
  addGoals(poisson(rng, forL), true);
  addGoals(poisson(rng, againstL), false);
  baseGoals.sort((a, b) => a.minute - b.minute);
  return { matchday, opponentId, home, difficulty: difficultyFor(clubById(opponentId).strength, matchday), moments, baseGoals };
}

/** Score just before the moment at index i kicks off. */
export function scoreBefore(plan: MatchPlan, results: readonly MomentResult[], i: number): [number, number] {
  const minute = plan.moments[i].minute;
  let f = 0;
  let a = 0;
  for (const g of plan.baseGoals) if (g.minute < minute) g.ours ? f++ : a++;
  for (const r of results.slice(0, i)) {
    if (r.teamGoal) f++;
    if (r.conceded) a++;
  }
  return [f, a];
}

export function finalScore(plan: MatchPlan, results: readonly MomentResult[]): { gf: number; ga: number; baseFor: number; baseAgainst: number } {
  const baseFor = plan.baseGoals.filter((g) => g.ours).length;
  const baseAgainst = plan.baseGoals.length - baseFor;
  return {
    gf: baseFor + results.filter((r) => r.teamGoal).length,
    ga: baseAgainst + results.filter((r) => r.conceded).length,
    baseFor,
    baseAgainst,
  };
}

export function matchRating(results: readonly MomentResult[], gf: number, ga: number): number {
  const delta = results.reduce((s, r) => s + r.ratingDelta, 0);
  const outcome = gf > ga ? 0.3 : gf < ga ? -0.3 : 0;
  const raw = Math.min(10, Math.max(3, 6 + delta + outcome));
  return Math.round(raw * 10) / 10;
}

export type RatingTier = 'bad' | 'poor' | 'ok' | 'good' | 'great' | 'elite';

export function ratingTier(r: number): RatingTier {
  if (r < 5.5) return 'bad';
  if (r < 6.3) return 'poor';
  if (r < 6.8) return 'ok';
  if (r < 7.5) return 'good';
  if (r < 8.5) return 'great';
  return 'elite';
}

// ---- League table ----

export interface TableRow {
  clubId: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
}

export function leagueTable(results: readonly Result[]): TableRow[] {
  const rows = new Map<string, TableRow>(
    CLUBS.map((c) => [c.id, { clubId: c.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }]),
  );
  const apply = (id: string, f: number, a: number) => {
    const r = rows.get(id)!;
    r.p++;
    r.gf += f;
    r.ga += a;
    r.gd = r.gf - r.ga;
    if (f > a) {
      r.w++;
      r.pts += 3;
    } else if (f === a) {
      r.d++;
      r.pts += 1;
    } else r.l++;
  };
  for (const res of results) {
    apply(res.home, res.hg, res.ag);
    apply(res.away, res.ag, res.hg);
  }
  // Name as the last key keeps the order stable before a ball is kicked.
  return [...rows.values()].sort(
    (x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || clubById(x.clubId).name.localeCompare(clubById(y.clubId).name),
  );
}

/** Most recent last; results must be in matchday order. */
export function form(results: readonly Result[], clubId: string, n = 5): ('W' | 'D' | 'L')[] {
  const out: ('W' | 'D' | 'L')[] = [];
  for (const r of results) {
    if (r.home !== clubId && r.away !== clubId) continue;
    const [f, a] = r.home === clubId ? [r.hg, r.ag] : [r.ag, r.hg];
    out.push(f > a ? 'W' : f < a ? 'L' : 'D');
  }
  return out.slice(-n);
}
