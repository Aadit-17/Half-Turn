// Contract between the match engine (src/engine) and the season layer (src/season).
// The season decides which moments a match has; the engine plays one moment in first person
// and reports back what happened, including how much it moved the player's match rating.

export interface Club {
  id: string;
  name: string;
  /** Three-letter broadcast abbreviation, e.g. "NBA". */
  short: string;
  /** Primary kit colour as a CSS hex string. */
  color: string;
  /** Secondary colour (shorts, trim), CSS hex. */
  trim: string;
  /** Shirt design, drawn in `color` and `alt`. */
  pattern?: KitPattern;
  /** Second shirt colour for the pattern (defaults to `trim`). */
  alt?: string;
  /** 0..1, used for fixture simulation and opponent difficulty. */
  strength: number;
}

export type KitPattern = 'plain' | 'stripes' | 'hoops' | 'halves' | 'sash' | 'fade' | 'sleeves';

export type MomentKind =
  | 'buildup'
  | 'switch'
  | 'counter'
  | 'edge'
  | 'press'
  | 'progression'
  | 'lowblock'
  | 'transition'
  | 'escape'
  | 'final'
  | 'restart'
  | 'gamestate';

export interface MomentSpec {
  kind: MomentKind;
  /** Match minute shown on the scorebug, 1..90. */
  minute: number;
  /** Seed for every random choice inside the moment, so a moment is replayable. */
  seed: number;
  club: Club;
  opponent: Club;
  home: boolean;
  scoreFor: number;
  scoreAgainst: number;
  /** 0 (easy) .. 1 (hard); derived from opponent strength. */
  difficulty: number;
  matchday: number;
  /** Shown on the moment card, e.g. "Settling in · easier" or "Practice". */
  note?: string;
  /** Match clock speed; below 1 slows play down (practice). */
  pace?: number;
  /** The player's surname, for the goal graphic. */
  playerName?: string;
  /** Label for the pause menu's quit button, e.g. "End practice". */
  quitLabel?: string;
  /** A specific catalogue moment (src/shared/moments.ts); otherwise a classic one of `kind`. */
  momentId?: string;
}

export interface MomentStats {
  // Passing
  passes: number;
  passesCompleted: number;
  /** Completed passes that gained at least 10m towards goal or reached the final third. */
  progressivePasses: number;
  /** Lofted or 30m+ passes attempted / completed. */
  longPasses: number;
  longPassesCompleted: number;
  /** Passes played into space for a runner, attempted / completed. */
  throughBalls: number;
  throughBallsCompleted: number;
  /** Passes played first time, without a controlling touch. */
  firstTimePasses: number;
  keyPasses: number;
  assists: number;
  /** Expected assists: xG of shots taken straight from your passes. */
  xa: number;
  // Shooting
  goals: number;
  shots: number;
  shotsOnTarget: number;
  /** Expected goals of your shots. */
  xg: number;
  // Defending
  tackles: number;
  interceptions: number;
  // Ball security
  touches: number;
  /** Times an opponent tackled you off the ball. */
  timesTackled: number;
  /** All possession losses: tackled, pass cut out, ball out of play. */
  turnovers: number;
  // Movement (metres, m/s)
  distanceCovered: number;
  distanceCarried: number;
  sprintDistance: number;
  topSpeed: number;
  // Awareness and tempo
  /** Shoulder checks before receiving. */
  scans: number;
  /** Times you received the ball, and total seconds between receiving and releasing it. */
  receptions: number;
  timeOnBall: number;
}

export interface MomentResult {
  kind: MomentKind;
  minute: number;
  outcome: 'success' | 'neutral' | 'fail';
  /** One line for the match report, e.g. "Line-breaking pass into the 10". */
  summary: string;
  /** Contribution to the match rating, roughly -1.0 .. +1.5. */
  ratingDelta: number;
  stats: MomentStats;
  /** The moment ended in a goal for the player's team. */
  teamGoal: boolean;
  /** Bird's-eye replay held by the engine until the page reloads (see EngineApi.replay). */
  replayId?: number;
  /** The moment ended in a goal against the player's team. */
  conceded: boolean;
}

export interface EngineApi {
  /**
   * Plays one moment in first person; resolves when it is over and the result card is dismissed,
   * or with null if the player quits from the pause menu.
   */
  playMoment(spec: MomentSpec): Promise<MomentResult | null>;
  /** Slow camera drift over the empty stadium, used behind menus. */
  showIdle(): void;
  /** Whether a replay is still held for this id. */
  hasReplay(id: number | undefined): boolean;
  /** Plays a moment back from above; resolves when the player closes it (false if it is gone). */
  replay(id: number): Promise<boolean>;
}

export const emptyStats = (): MomentStats => ({
  passes: 0,
  passesCompleted: 0,
  progressivePasses: 0,
  longPasses: 0,
  longPassesCompleted: 0,
  throughBalls: 0,
  throughBallsCompleted: 0,
  firstTimePasses: 0,
  keyPasses: 0,
  assists: 0,
  xa: 0,
  goals: 0,
  shots: 0,
  shotsOnTarget: 0,
  xg: 0,
  tackles: 0,
  interceptions: 0,
  touches: 0,
  timesTackled: 0,
  turnovers: 0,
  distanceCovered: 0,
  distanceCarried: 0,
  sprintDistance: 0,
  topSpeed: 0,
  scans: 0,
  receptions: 0,
  timeOnBall: 0,
});
