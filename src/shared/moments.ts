// The moment catalogue: every situation the player can face, as data. The engine builds a moment
// from its entry; the season and practice screens list them. Coordinates are metres in our
// attacking frame (we attack +x, our goal at x = -52.5, z runs across from -34 to 34).
import type { MomentKind } from './types';
import { pressBuildup } from './moments/press-buildup';
import { midBlock } from './moments/mid-block';
import { lowBlock } from './moments/low-block';
import { transition } from './moments/transition';
import { counterPress } from './moments/counter-press';
import { finalThird } from './moments/final-third';
import { restarts } from './moments/restarts';
import { gameState } from './moments/game-state';


/** A number, or a [min, max] range picked at random when the moment is built. */
export type R = number | readonly [number, number];
export type XZ = readonly [R, R];
/** A player by side and shirt number. Ours play 4-3-3 (you are the 8); theirs depend on `shape`. */
export type Who = `us${number}` | `them${number}`;

export interface MomentDef {
  id: string;
  /** Broad category: used for labels, stats and how often it appears. */
  kind: MomentKind;
  title: string;
  /** What the player is told on the moment card. */
  brief: string;
  /** Passes the player gets before the move plays out without him. */
  passes: R;
  /** Seconds before the moment ends on its own (before extra time for extra passes). */
  limit?: number;
  /** Where the ball is when it starts; both teams take up their shape around it. */
  ball: XZ;
  me: XZ;
  meVel?: readonly [number, number];
  /** Randomly flip the whole moment to the other flank (default true). */
  mirror?: boolean;
  /**
   * How the ball reaches the player: one pass to him, a chain of scripted passes ending with him
   * (each step waits until its passer actually has the ball), or he starts on the ball.
   */
  service:
    | { from: Who; at?: R; lofted?: boolean }
    | { chain: readonly { from: Who; to: Who | 'me'; at: R; lofted?: boolean }[] }
    | { onBall: true };
  /**
   * Game-state moments only appear late in a match when the score fits (chasing = behind,
   * leading = ahead, level = drawing); practice sets a matching scoreline.
   */
  state?: 'chasing' | 'leading' | 'level';
  /** Opponents' shape and how high they defend. */
  shape?: { them?: '442' | '4231' | '433' | '541'; block?: 'high' | 'mid' | 'low' };
  /** Players moved off their shape: absolute, or relative to the player or the ball. */
  place?: readonly { who: Who; at: XZ; rel?: 'me' | 'ball'; vel?: readonly [number, number] }[];
  /** Scripted runs: waypoints, starting at a time. */
  runs?: readonly { who: Who; at: R; to: readonly XZ[]; rel?: 'me' | 'ball'; speed?: number }[];
  /** Opponents who press the man on the ball from a given time. */
  press?: readonly { who: Who; at: R }[];
  /** Built by hand-written code in the engine rather than from this entry. */
  legacy?: boolean;
}

/** The original four, still built by code. Data-driven moments follow. */
export const CATALOGUE: readonly MomentDef[] = [
  { id: 'buildup-classic', kind: 'buildup', title: 'Build-up', brief: '', passes: [2, 3], ball: [0, 0], me: [0, 0], service: { onBall: true }, legacy: true },
  { id: 'switch-classic', kind: 'switch', title: 'Switch of play', brief: '', passes: [1, 2], ball: [0, 0], me: [0, 0], service: { onBall: true }, legacy: true },
  { id: 'counter-classic', kind: 'counter', title: 'Counter-attack', brief: '', passes: 2, ball: [0, 0], me: [0, 0], service: { onBall: true }, legacy: true },
  { id: 'edge-classic', kind: 'edge', title: 'Edge of the box', brief: '', passes: 1, ball: [0, 0], me: [0, 0], service: { onBall: true }, legacy: true },

  {
    id: 'pocket-half-turn',
    kind: 'buildup',
    title: 'Half-turn in the pocket',
    brief: 'The 6 finds you between their lines. Their 6 is coming from behind. The 9 is about to spin in behind.',
    passes: 2,
    shape: { them: '4231', block: 'mid' },
    ball: [-10, [-4, 4]],
    me: [[4, 8], [6, 10]],
    service: { from: 'us6', at: 0.8 },
    place: [{ who: 'them6', at: [[3, 5], [-2, 1]], rel: 'me' }],
    press: [{ who: 'them6', at: [1.2, 1.8] }],
    runs: [
      { who: 'us9', at: 2.0, to: [[30, [-4, 4]]], speed: 7.6 },
      { who: 'us11', at: 1.5, to: [[12, [-14, -10]]] },
    ],
  },
  {
    id: 'keeper-short',
    kind: 'buildup',
    title: 'Short from the keeper',
    brief: 'Goal kick, and they are pressing high. Drop in to get it from the keeper and find a way through the first wave.',
    passes: 3,
    limit: 14,
    shape: { them: '433', block: 'high' },
    ball: [-47, 0],
    me: [[-36, -33], [6, 10]],
    service: { from: 'us1', at: 1.0 },
    place: [
      { who: 'us4', at: [-44, 14] },
      { who: 'us5', at: [-44, -14] },
      { who: 'them9', at: [-38, 0] },
    ],
    press: [{ who: 'them8', at: [1.4, 2.0] }],
    runs: [{ who: 'us6', at: 1.2, to: [[-30, [-6, -2]]] }],
  },
  // Researched catalogue, one file per group (docs/moments-catalogue.md).
  ...pressBuildup,
  ...midBlock,
  ...lowBlock,
  ...transition,
  ...counterPress,
  ...finalThird,
  ...restarts,
  ...gameState,
];

export const momentById = (id: string) => CATALOGUE.find((d) => d.id === id);
