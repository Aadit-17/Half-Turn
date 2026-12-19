import type { MomentResult } from '../shared/types';
import type { MatchPlan, Result } from './sim';
import { LEGACY_IDS } from './clubs';

export interface PlayedMatch {
  matchday: number;
  opponentId: string;
  home: boolean;
  gf: number;
  ga: number;
  /** Goals from the simulated rest of the match; the remainder came from moments. */
  baseFor: number;
  baseAgainst: number;
  rating: number;
  moments: MomentResult[];
}

export type Phase = 'prematch' | 'live' | 'fulltime' | 'table' | 'end';

export interface SeasonState {
  v: 1;
  seed: number;
  surname: string;
  shirt: number;
  clubId: string;
  /** Next matchday to play, 1..38; 39 once the season is over. */
  matchday: number;
  phase: Phase;
  /** All results, every club, in matchday order. */
  results: Result[];
  played: PlayedMatch[];
  /** Present only while a match is in progress, so a refresh resumes at the next moment. */
  live: { plan: MatchPlan; results: MomentResult[] } | null;
}

const KEY = 'firsttouch.season.v1';

// Storage can be missing or throw (private mode, blocked site data); the game then runs from memory.
export function loadSeason(): SeasonState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    // Seasons saved before the clubs were renamed still use the old ids.
    const s = JSON.parse(raw.replace(/"([a-z]+)"/g, (m, id: string) => (LEGACY_IDS[id] ? `"${LEGACY_IDS[id]}"` : m))) as SeasonState;
    if (s?.v !== 1 || !Array.isArray(s.results) || !Array.isArray(s.played) || typeof s.matchday !== 'number') return null;
    return s;
  } catch {
    return null;
  }
}

export function saveSeason(s: SeasonState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Unavailable or full: keep playing from memory.
  }
}

export function clearSeason(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Per-browser settings that outlive any one season. */
export interface Prefs {
  kit: number;
}

const PREFS_KEY = 'firsttouch.prefs.v1';

export function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
    return { kit: Number.isInteger(p.kit) ? p.kit! : 0 };
  } catch {
    return { kit: 0 };
  }
}

export function savePrefs(p: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // Unavailable: the choice lasts until the page closes.
  }
}
