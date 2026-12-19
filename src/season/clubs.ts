import type { Club, KitPattern } from '../shared/types';

// Twenty clubs named for the worlds of Dune. Strengths spread 0.55..0.92; the player's club sits
// mid-table. Trim is chosen to read on top of the primary colour, since name bands use colour + trim.
export const CLUBS: readonly Club[] = [
  { id: 'kaitain', name: 'Kaitain Imperial', short: 'KAI', color: '#5b2bb5', trim: '#ffd84d', pattern: 'sash', alt: '#ffd84d', strength: 0.92 },
  { id: 'giedi', name: 'Giedi Prime', short: 'GIE', color: '#111111', trim: '#e6e6e6', pattern: 'stripes', alt: '#c8102e', strength: 0.89 },
  { id: 'ix', name: 'Sporting Ix', short: 'SIX', color: '#1a5fe0', trim: '#ffffff', pattern: 'fade', alt: '#0a1f5c', strength: 0.86 },
  { id: 'salusa', name: 'Salusa Secundus', short: 'SAL', color: '#55585e', trim: '#ffffff', pattern: 'sash', alt: '#e0262f', strength: 0.84 },
  { id: 'arrakis', name: 'Real Arrakis', short: 'ARR', color: '#f6efe0', trim: '#8a5a2b', pattern: 'halves', alt: '#e0a33a', strength: 0.82 },
  { id: 'tleilax', name: 'Tleilax Union', short: 'TLX', color: '#17663f', trim: '#f2e3b3', pattern: 'hoops', alt: '#0f3d27', strength: 0.8 },
  { id: 'richese', name: 'Racing Richese', short: 'RIC', color: '#0e7fa6', trim: '#ffffff', pattern: 'stripes', alt: '#ffffff', strength: 0.78 },
  { id: 'ecaz', name: 'Ecaz City', short: 'ECZ', color: '#8a1c47', trim: '#9fd8ff', pattern: 'sleeves', alt: '#9fd8ff', strength: 0.76 },
  { id: 'grumman', name: 'Dynamo Grumman', short: 'GRU', color: '#0b46c7', trim: '#ffffff', pattern: 'hoops', alt: '#ffffff', strength: 0.74 },
  { id: 'caladan', name: 'Caladan Athletic', short: 'CAL', color: '#0f6b43', trim: '#f2ede3', pattern: 'plain', strength: 0.72 },
  { id: 'carthag', name: 'Carthag Rovers', short: 'CAR', color: '#2f2f33', trim: '#ffd84d', pattern: 'stripes', alt: '#ffd84d', strength: 0.7 },
  { id: 'tabr', name: 'Sietch Tabr', short: 'TAB', color: '#ff6a1f', trim: '#111111', pattern: 'fade', alt: '#b33a00', strength: 0.68 },
  { id: 'chusuk', name: 'Chusuk Albion', short: 'CHU', color: '#ffd23f', trim: '#14213d', pattern: 'sleeves', alt: '#14213d', strength: 0.66 },
  { id: 'lankiveil', name: 'Lankiveil Rangers', short: 'LAN', color: '#7fc4ff', trim: '#0d2a4a', pattern: 'hoops', alt: '#ffffff', strength: 0.65 },
  { id: 'gamont', name: 'Gamont Town', short: 'GAM', color: '#9b1d2a', trim: '#f0c987', pattern: 'halves', alt: '#1d1d1d', strength: 0.63 },
  { id: 'ginaz', name: 'Ginaz FC', short: 'GIN', color: '#e0262f', trim: '#ffffff', pattern: 'stripes', alt: '#ffffff', strength: 0.61 },
  { id: 'wallach', name: 'Wallach IX', short: 'WAL', color: '#1d2f6f', trim: '#f4f1e8', pattern: 'sash', alt: '#7fc4ff', strength: 0.6 },
  { id: 'poritrin', name: 'Atletico Poritrin', short: 'POR', color: '#6a35a8', trim: '#ffe14d', pattern: 'stripes', alt: '#2b1450', strength: 0.58 },
  { id: 'tegeuse', name: 'Bela Tegeuse', short: 'BEL', color: '#00a19a', trim: '#062a28', pattern: 'fade', alt: '#00514d', strength: 0.57 },
  { id: 'rossak', name: 'Rossak County', short: 'ROS', color: '#4f7a1f', trim: '#f5f5f5', pattern: 'sleeves', alt: '#f5f5f5', strength: 0.55 },
];

export const PLAYER_CLUB_ID = 'caladan';

/** Club ids before the Dune rename, in the same order as CLUBS; saves are migrated on load. */
export const LEGACY_IDS: Record<string, string> = Object.fromEntries(
  [
    'northgate', 'castellan', 'saltire', 'brennholt', 'valdoria', 'alcanta', 'marenne', 'hartwell', 'kessel', 'aldmere',
    'lusso', 'blackwater', 'serrano', 'stellan', 'calder', 'montbrun', 'wexley', 'rocafort', 'grimsholm', 'lowmarsh',
  ].map((old, i) => [old, CLUBS[i].id]),
);

/** Kits the player can pick for their club. The first is the club's own. */
export const PLAYER_KITS: readonly { name: string; color: string; trim: string; pattern: KitPattern; alt?: string; swatch: string }[] = [
  kit('Caladan green', '#0f6b43', '#f2ede3', 'plain'),
  kit('Green hoops', '#0f6b43', '#f2ede3', 'hoops', '#f2ede3'),
  kit('Sky stripes', '#7fc4ff', '#14213d', 'stripes', '#ffffff'),
  kit('Red sash', '#e0262f', '#ffffff', 'sash', '#ffffff'),
  kit('White', '#f6f6f2', '#15181d', 'sleeves', '#15181d'),
  kit('Midnight fade', '#1f3fae', '#f4f1e8', 'fade', '#0b1233'),
  kit('Black and gold', '#15181d', '#ffd84d', 'stripes', '#ffd84d'),
  kit('Electric yellow', '#ffd23f', '#15181d', 'plain'),
  kit('Claret halves', '#8a1c47', '#9fd8ff', 'halves', '#9fd8ff'),
  kit('Sunset fade', '#ff6a1f', '#15181d', 'fade', '#d41f6a'),
  kit('Purple', '#6a35a8', '#ffffff', 'plain'),
];

/** A kit option with a CSS preview of its pattern for the kit picker. */
function kit(name: string, color: string, trim: string, pattern: KitPattern, alt?: string) {
  const b = alt ?? trim;
  const swatch = {
    plain: color,
    stripes: `repeating-linear-gradient(90deg, ${color} 0 8px, ${b} 8px 16px)`,
    hoops: `repeating-linear-gradient(0deg, ${color} 0 8px, ${b} 8px 16px)`,
    halves: `linear-gradient(90deg, ${color} 50%, ${b} 50%)`,
    sash: `linear-gradient(135deg, ${color} 40%, ${b} 40% 60%, ${color} 60%)`,
    fade: `linear-gradient(180deg, ${color}, ${b})`,
    sleeves: `linear-gradient(90deg, ${b} 18%, ${color} 18% 82%, ${b} 82%)`,
  }[pattern];
  return { name, color, trim, pattern, alt, swatch };
}

const byId = new Map(CLUBS.map((c) => [c.id, c]));

export function clubById(id: string): Club {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown club ${id}`);
  return c;
}

/** Dress the player's club in one of PLAYER_KITS. */
export function applyPlayerKit(i: number): void {
  const k = PLAYER_KITS[i] ?? PLAYER_KITS[0];
  const c = clubById(PLAYER_CLUB_ID);
  c.color = k.color;
  c.trim = k.trim;
  c.pattern = k.pattern;
  c.alt = k.alt;
}
