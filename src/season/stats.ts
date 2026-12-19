// Match and season numbers: stat totals, the 0..100 attribute wheel, letter grades, and the
// grouped stat sheet. Pure functions; views.ts turns them into markup.
import type { MomentStats } from '../shared/types';
import { emptyStats } from '../shared/types';
import type { PlayedMatch } from './store';

/** Saves from before a stat existed hold no field for it; read those as 0. */
export function normalizeStats(s: Partial<MomentStats> | undefined): MomentStats {
  const out = emptyStats();
  if (!s) return out;
  for (const k of Object.keys(out) as (keyof MomentStats)[]) {
    const v = s[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

export function sumStats(list: readonly (Partial<MomentStats> | undefined)[]): MomentStats {
  const total = emptyStats();
  for (const raw of list) {
    const s = normalizeStats(raw);
    for (const k of Object.keys(total) as (keyof MomentStats)[]) {
      // Top speed is a peak, not a quantity.
      total[k] = k === 'topSpeed' ? Math.max(total[k], s[k]) : total[k] + s[k];
    }
  }
  return total;
}

export function matchStats(m: PlayedMatch): MomentStats {
  return sumStats(m.moments.map((r) => r.stats));
}

export function seasonStats(played: readonly PlayedMatch[]): MomentStats {
  return sumStats(played.flatMap((m) => m.moments.map((r) => r.stats)));
}

// ---- Attribute wheel ----

export type AttrKey = 'vision' | 'passing' | 'progression' | 'creativity' | 'finishing' | 'range' | 'security' | 'tempo';

export const ATTRS: readonly { key: AttrKey; label: string; hint: string }[] = [
  { key: 'vision', label: 'Vision', hint: 'Shoulder checks per reception' },
  { key: 'passing', label: 'Passing', hint: 'Accuracy, weighted by volume' },
  { key: 'progression', label: 'Progression', hint: 'Progressive passes and ball carrying' },
  { key: 'creativity', label: 'Creativity', hint: 'Key passes, xA and assists' },
  { key: 'finishing', label: 'Finishing', hint: 'Goals and shots on target against xG' },
  { key: 'range', label: 'Range', hint: 'Long balls and through balls that found a man' },
  { key: 'security', label: 'Security', hint: 'Few possessions lost per touch' },
  { key: 'tempo', label: 'Tempo', hint: 'Short time on the ball' },
];

export type Attributes = Record<AttrKey, number>;

const clamp100 = (x: number) => Math.round(Math.min(100, Math.max(0, x)));
/** Saturating curve: x = k scores 63, x = 0.8k about 55, so one good match sits mid-wheel. */
const sat = (x: number, k: number) => 100 * (1 - Math.exp(-Math.max(0, x) / k));

// Normalisations, calibrated to one match of 7-8 moments: roughly one action each, so about
// 4-5 passes, 3-4 receptions and one defensive action in a typical match.
// A tidy, unspectacular match should land around 50-65 on each spoke.
// `matches` divides the counting stats, so a season total scores as its per-match average.
export function attributes(s: MomentStats, matches = 1): Attributes {
  const n = Math.max(1, matches);
  const receptions = s.receptions || s.passes;
  const touches = s.touches || s.passes + s.receptions;
  const acc = s.passes ? s.passesCompleted / s.passes : 0;
  return {
    // 2.2 checks per reception is elite scanning; 1.2 a decent 55.
    vision: clamp100(receptions ? (100 * s.scans) / receptions / 2.2 : sat(s.scans / n, 3)),
    // Accuracy cubed punishes sloppiness; volume tops out at 6 passes a match.
    passing: clamp100(100 * acc ** 3 * (0.6 + 0.4 * Math.min(1, s.passes / n / 6))),
    // A 40 m carry counts like one progressive pass.
    progression: clamp100(sat((s.progressivePasses + s.throughBallsCompleted + s.distanceCarried / 40) / n, 1.8)),
    creativity: clamp100(sat((s.keyPasses + 3 * s.assists + 4 * s.xa + 0.5 * s.throughBallsCompleted) / n, 1.3)),
    // Only shots count here, so a midfielder who never shoots sits near zero, as in real data.
    finishing: clamp100(sat((2 * s.goals + 0.6 * s.shotsOnTarget + 2 * (s.goals - s.xg)) / n, 1.2)),
    // One completed long ball or through ball a match is a solid 63.
    range: clamp100(sat((s.longPassesCompleted + s.throughBallsCompleted) / n, 1)),
    // One loss in ten touches scores 51; none scores 100. No touches at all is neutral.
    security: clamp100(touches ? 100 * Math.exp(-s.turnovers / touches / 0.15) : 50),
    // First-time play (0.5 s) is 100; 2.5 s on the ball about 45.
    tempo: clamp100(receptions && s.timeOnBall ? 100 * Math.exp(-(s.timeOnBall / receptions - 0.5) / 2.5) : 50),
  };
}

// ---- Grades ----

export interface Grade {
  letter: string;
  verdict: string;
}

const MATCH_GRADES: readonly [number, string, string][] = [
  [8.5, 'A+', 'Man of the match, and nobody else was close.'],
  [8.0, 'A', 'Ran the midfield from first whistle to last.'],
  [7.5, 'B+', 'A real influence on the game.'],
  [7.0, 'B', 'Tidy, useful, trusted on the ball.'],
  [6.5, 'C+', 'Did the job without stamping your mark on it.'],
  [6.0, 'C', 'A passenger in patches.'],
  [5.5, 'D', 'A difficult afternoon in the middle.'],
  [-Infinity, 'F', 'One to forget, quickly.'],
];

// Season averages bunch far tighter than single matches, so the season scale is compressed.
const SEASON_GRADES: readonly [number, string, string][] = [
  [7.8, 'A+', 'Player of the Season. Nobody else was close.'],
  [7.4, 'A', 'Player of the Season shortlist.'],
  [7.1, 'B+', 'Team of the Season contender. First name on the team sheet.'],
  [6.8, 'B', 'A dependable season in the engine room.'],
  [6.5, 'C+', 'Solid, if short of the standout moments.'],
  [6.2, 'C', 'Steady, unspectacular. The manager wants more next year.'],
  [5.9, 'D', 'Patchy. Your place is up for grabs in pre-season.'],
  [-Infinity, 'F', 'A season to forget. The fans’ forum has opinions.'],
];

const pick = (table: readonly [number, string, string][], r: number): Grade => {
  const row = table.find(([min]) => r >= min)!;
  return { letter: row[1], verdict: row[2] };
};
export const matchGrade = (rating: number) => pick(MATCH_GRADES, rating);
export const seasonGrade = (avg: number) => pick(SEASON_GRADES, avg);

// ---- Formatting ----

export const fmtInt = (n: number) => String(Math.round(n));
export const fmt1 = (n: number) => n.toFixed(1);
export const fmt2 = (n: number) => n.toFixed(2);
export const fmtPct = (num: number, den: number) => (den ? `${Math.round((100 * num) / den)}%` : '—');
export const fmtDist = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`);
export const fmtKmh = (ms: number) => (ms ? `${(ms * 3.6).toFixed(1)} km/h` : '—');
export const fmtSecs = (s: number) => `${s.toFixed(1)} s`;

// ---- Stat sheet ----

export interface SheetRow {
  label: string;
  /** Match value, or season total. */
  value: string;
  /** Season sheet only; null for rates that are already per-touch or per-reception. */
  perMatch?: string | null;
}
export interface SheetGroup {
  title: string;
  rows: SheetRow[];
}

/** With `matches` set, the sheet is a season sheet and counting rows also get a per-match column. */
export function statSheet(s: MomentStats, matches?: number): SheetGroup[] {
  const per = (n: number, f: (x: number) => string = fmt1) => (matches ? f(n / matches) : undefined);
  const count = (label: string, n: number): SheetRow => ({ label, value: fmtInt(n), perMatch: per(n) });
  const rate = (label: string, value: string): SheetRow => ({ label, value, perMatch: matches ? null : undefined });
  const ratio = (num: number, den: number) => `${fmtInt(num)}/${fmtInt(den)}`;
  return [
    {
      title: 'Passing',
      rows: [
        { label: 'Passes completed', value: ratio(s.passesCompleted, s.passes), perMatch: matches ? `${fmt1(s.passesCompleted / matches)}/${fmt1(s.passes / matches)}` : undefined },
        rate('Pass accuracy', fmtPct(s.passesCompleted, s.passes)),
        count('Progressive passes', s.progressivePasses),
        { label: 'Through balls', value: ratio(s.throughBallsCompleted, s.throughBalls), perMatch: matches ? `${fmt1(s.throughBallsCompleted / matches)}/${fmt1(s.throughBalls / matches)}` : undefined },
        { label: 'Long balls', value: ratio(s.longPassesCompleted, s.longPasses), perMatch: matches ? `${fmt1(s.longPassesCompleted / matches)}/${fmt1(s.longPasses / matches)}` : undefined },
        count('First-time passes', s.firstTimePasses),
        count('Key passes', s.keyPasses),
        count('Assists', s.assists),
        { label: 'xA', value: fmt2(s.xa), perMatch: per(s.xa, fmt2) },
      ],
    },
    {
      title: 'Shooting',
      rows: [
        count('Goals', s.goals),
        count('Shots', s.shots),
        count('On target', s.shotsOnTarget),
        { label: 'xG', value: fmt2(s.xg), perMatch: per(s.xg, fmt2) },
      ],
    },
    {
      title: 'Possession',
      rows: [
        count('Touches', s.touches),
        count('Times tackled', s.timesTackled),
        count('Possession lost', s.turnovers),
        count('Balls won', s.tackles + s.interceptions),
      ],
    },
    {
      title: 'Physical',
      rows: [
        { label: 'Distance covered', value: fmtDist(s.distanceCovered), perMatch: per(s.distanceCovered, fmtDist) },
        { label: 'Distance carried', value: fmtDist(s.distanceCarried), perMatch: per(s.distanceCarried, fmtDist) },
        { label: 'Sprint distance', value: fmtDist(s.sprintDistance), perMatch: per(s.sprintDistance, fmtDist) },
        rate('Top speed', fmtKmh(s.topSpeed)),
      ],
    },
    {
      title: 'Awareness',
      rows: [
        count('Shoulder checks', s.scans),
        rate('Checks per reception', s.receptions ? fmt1(s.scans / s.receptions) : '—'),
        rate('Avg time on the ball', s.receptions ? fmtSecs(s.timeOnBall / s.receptions) : '—'),
      ],
    },
  ];
}

// ---- Season standouts ----

export interface Standout {
  label: string;
  value: string;
  match: PlayedMatch;
}

/** Single-match highs across the season, skipping any that never happened. */
export function standouts(played: readonly PlayedMatch[]): Standout[] {
  const per = played.map((m) => ({ m, s: matchStats(m) }));
  const best = (label: string, f: (s: MomentStats) => number, show: (n: number) => string = fmtInt): Standout | null => {
    let top: { m: PlayedMatch; v: number } | null = null;
    for (const { m, s } of per) {
      const v = f(s);
      if (v > 0 && (!top || v > top.v)) top = { m, v };
    }
    return top && { label, value: show(top.v), match: top.m };
  };
  return [
    best('Most progressive passes in a match', (s) => s.progressivePasses),
    best('Most key passes in a match', (s) => s.keyPasses),
    best('Most tackles and interceptions in a match', (s) => s.tackles + s.interceptions),
    best('Most passes completed in a match', (s) => s.passesCompleted),
    best('Furthest carried in a match', (s) => s.distanceCarried, fmtDist),
    best('Top speed', (s) => s.topSpeed, fmtKmh),
  ].filter((x): x is Standout => x !== null);
}
