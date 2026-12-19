// Share cards: a still image of a match result or a finished season, printed as a matchday ticket.
// 1080x1350 (4:5) suits Instagram, WhatsApp and X alike.
import { BARCODE, CLIP_FONTS, DISPLAY, GREEN, INK, MONO, PAPER, RED, splitInk, stamp, ticket } from '../engine/clip';
import { openShareSheet } from '../shared/sharesheet';
import type { Club } from '../shared/types';

export interface CardStat {
  label: string;
  value: string;
}

export type ShareCard =
  | {
      kind: 'match';
      club: Club;
      matchday: number;
      home: Club;
      away: Club;
      homeGoals: number;
      awayGoals: number;
      result: 'WIN' | 'DRAW' | 'DEFEAT';
      player: string;
      rating: number;
      grade: string;
      verdict: string;
      stats: CardStat[];
    }
  | {
      kind: 'season';
      position: number;
      club: Club;
      player: string;
      average: number;
      grade: string;
      verdict: string;
      apps: number;
      stats: CardStat[];
    };

const W = 1080;
const H = 1350;
const MUTED = '#5c5345';

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}
const inkOn = (hex: string) => ((luminance(hex) + 0.05) / (luminance(INK) + 0.05) > (luminance(PAPER) + 0.05) / (luminance(hex) + 0.05) ? INK : PAPER);

/** Draws the card and returns it as a PNG. */
export async function renderCard(c: ShareCard): Promise<Blob> {
  await Promise.all(CLIP_FONTS.map((f) => document.fonts.load(f).catch(() => [])));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const club = c.club;

  // Backdrop: the club colour fading into night, with a faint pitch pattern.
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, club.color);
  bg.addColorStop(1, '#0f1012');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.07;
  g.fillStyle = '#ffffff';
  for (let y = 0; y < H; y += 120) g.fillRect(0, y, W, 60);
  g.globalAlpha = 1;

  // The ticket: main body and a tear-off stub at the foot.
  const tx = 70;
  const ty = 80;
  const tw = W - 140;
  const th = H - 160;
  const stubY = th - 220;
  ticket(g, tx, ty, tw, th, 1);
  g.save();
  g.translate(tx, ty);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(0, stubY, 20, 0, Math.PI * 2);
  g.arc(tw, stubY, 20, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.strokeStyle = '#b9ad94';
  g.lineWidth = 4;
  g.setLineDash([12, 9]);
  g.beginPath();
  g.moveTo(28, stubY);
  g.lineTo(tw - 28, stubY);
  g.stroke();
  g.setLineDash([]);

  const pad = 64;
  g.textBaseline = 'alphabetic';
  g.fillStyle = MUTED;
  g.font = `700 24px ${MONO}`;
  g.fillText(
    c.kind === 'match' ? `ADMIT ONE · MATCHDAY ${c.matchday} · STAND B · ROW 8 · SEAT 8` : 'SEASON TICKET · 38 MATCHDAYS · SEAT 8',
    pad,
    pad + 6,
  );
  g.font = `900 64px ${DISPLAY}`;
  g.fillStyle = splitInk(g, pad + 30, pad + 84);
  g.fillText('HALF-TURN', pad, pad + 84);

  if (c.kind === 'match') drawMatch(g, c, pad, tw);
  else drawSeason(g, c, pad, tw);

  // Stub: who and where to play.
  g.fillStyle = INK;
  g.font = `900 58px ${DISPLAY}`;
  g.fillText(`${c.player.toUpperCase()} #8`, pad, stubY + 86);
  g.fillStyle = MUTED;
  g.font = `700 24px ${MONO}`;
  g.fillText('BE THE 8. FIND THE PASS.', pad, stubY + 124);
  g.fillStyle = RED;
  g.font = `900 46px ${DISPLAY}`;
  g.fillText(`PLAY FREE → ${location.host.toUpperCase()}`, pad, stubY + 196);
  g.fillStyle = INK;
  g.font = `64px ${BARCODE}`;
  g.textAlign = 'right';
  g.fillText('*HALFTURN*', tw - pad, stubY + 110);
  g.textAlign = 'left';
  g.restore();

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('card'))), 'image/png'));
}

function drawMatch(g: CanvasRenderingContext2D, c: Extract<ShareCard, { kind: 'match' }>, pad: number, tw: number) {
  // Score: club bands either side of the goals.
  const y = 250;
  const bandW = 260;
  for (const [club, x, goals] of [
    [c.home, pad, c.homeGoals],
    [c.away, tw - pad - bandW, c.awayGoals],
  ] as const) {
    g.fillStyle = club.color;
    g.fillRect(x, y, bandW, 150);
    g.fillStyle = inkOn(club.color);
    g.font = `900 44px ${DISPLAY}`;
    const name = club.name.toUpperCase();
    const words = name.split(' ');
    const lines = g.measureText(name).width > bandW - 40 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name];
    lines.forEach((l, i) => g.fillText(l, x + 20, y + 58 + i * 46 - (lines.length - 1) * 18));
    g.font = `700 22px ${MONO}`;
    g.fillText(club.short, x + 20, y + 132);
    g.fillStyle = INK;
    g.font = `900 150px ${DISPLAY}`;
    const gw = g.measureText(String(goals)).width;
    const gx = x === pad ? x + bandW + 26 : x - 26 - gw;
    g.fillText(String(goals), gx, y + 138);
  }
  g.fillStyle = MUTED;
  g.font = `900 60px ${DISPLAY}`;
  g.textAlign = 'center';
  g.fillText('–', tw / 2, y + 100);
  g.textAlign = 'left';

  // Rating and grade.
  const ry = 520;
  g.fillStyle = MUTED;
  g.font = `700 24px ${MONO}`;
  g.fillText('MATCH RATING', pad, ry);
  g.fillStyle = INK;
  g.font = `900 190px ${DISPLAY}`;
  g.fillText(c.rating.toFixed(1), pad - 6, ry + 170);
  g.font = `700 26px ${MONO}`;
  g.fillStyle = INK;
  wrap(g, c.verdict, pad, ry + 222, 520, 34);
  stamp(g, c.grade, 'GRADE', tw - pad - 150, ry + 90, 110, c.rating >= 7 ? GREEN : c.rating < 6 ? RED : INK, 1, 0.1);
  stamp(g, c.result, `MATCHDAY ${c.matchday}`, tw - pad - 120, 122, 58, c.result === 'WIN' ? GREEN : c.result === 'DEFEAT' ? RED : INK, 1, -0.14);

  statRow(g, c.stats, pad, 880, tw - pad * 2);
}

function drawSeason(g: CanvasRenderingContext2D, c: Extract<ShareCard, { kind: 'season' }>, pad: number, tw: number) {
  const y = 250;
  g.fillStyle = MUTED;
  g.font = `700 24px ${MONO}`;
  g.fillText('FINISHED', pad, y);
  g.font = `900 200px ${DISPLAY}`;
  g.fillStyle = splitInk(g, y + 20, y + 200);
  g.fillText(ordinal(c.position), pad - 8, y + 190);
  g.fillStyle = c.club.color;
  g.fillRect(pad, y + 220, 420, 66);
  g.fillStyle = inkOn(c.club.color);
  g.font = `900 40px ${DISPLAY}`;
  g.fillText(c.club.name.toUpperCase(), pad + 18, y + 268);

  const ry = 600;
  g.fillStyle = MUTED;
  g.font = `700 24px ${MONO}`;
  g.fillText(`AVERAGE RATING · ${c.apps} APPS`, pad, ry);
  g.fillStyle = INK;
  g.font = `900 130px ${DISPLAY}`;
  g.fillText(c.average.toFixed(2), pad - 6, ry + 125);
  g.font = `700 26px ${MONO}`;
  wrap(g, c.verdict, pad, ry + 172, 560, 34);
  stamp(g, c.grade, 'SEASON GRADE', tw - pad - 160, ry + 60, 110, c.average >= 7 ? GREEN : c.average < 6.2 ? RED : INK, 1, 0.1);
  stamp(g, 'FINAL WHISTLE', 'SEASON 2026/27', tw - pad - 190, 290, 56, RED, 1, -0.12);

  statRow(g, c.stats, pad, 880, tw - pad * 2);
}

/** Up to four headline numbers in a ruled row. */
function statRow(g: CanvasRenderingContext2D, stats: CardStat[], x: number, y: number, w: number) {
  const items = stats.slice(0, 4);
  const cw = w / items.length;
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y - 54);
  g.lineTo(x + w, y - 54);
  g.stroke();
  items.forEach((s, i) => {
    const cx = x + i * cw;
    if (i) {
      g.strokeStyle = '#b9ad94';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx, y - 36);
      g.lineTo(cx, y + 60);
      g.stroke();
    }
    g.fillStyle = INK;
    g.font = `900 64px ${DISPLAY}`;
    g.fillText(s.value, cx + (i ? 22 : 0), y + 20);
    g.fillStyle = MUTED;
    g.font = `700 20px ${MONO}`;
    g.fillText(s.label.toUpperCase(), cx + (i ? 22 : 0), y + 52);
  });
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > maxW && line) {
      g.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = next;
  }
  if (line) g.fillText(line, x, yy);
}

/** Offer the card in the save sheet: preview, download, copy image, copy link, share. */
export function shareOrSave(blob: Blob, name: string, title: string): Promise<void> {
  return openShareSheet({ blob, name, title });
}
