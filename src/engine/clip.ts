// The look of a shared replay clip, in the game's matchday-ticket style. Built for vertical feeds first
// (TikTok, Reels, Shorts): a hook in the first second, captions that read with the sound off, nothing
// under the platforms' own buttons, and an end card that sends viewers to the game.

export interface ClipInfo {
  minute: number;
  label: string;
  player: string;
  delta: number;
  outcome: 'success' | 'neutral' | 'fail';
  goal: boolean;
  club: string;
  site: string;
  credit: string;
}

/** Seconds the end card holds after the play. */
export const END_CARD = 2.6;

/** Fonts the clip draws with; load them before rendering or the canvas falls back silently. */
export const CLIP_FONTS = ['900 40px "Big Shoulders Display"', '700 20px "Courier Prime"', '40px "Libre Barcode 39 Text"'];

/** Shared with the share cards (src/season/card.ts). */
export const PAPER = '#fbf6ea';
export const INK = '#1a1a1a';
export const RED = '#c8102e';
export const GREEN = '#0f6b43';
const PERF = '#b9ad94';
export const DISPLAY = '"Big Shoulders Display", Impact, sans-serif';
export const MONO = '"Courier Prime", "Courier New", monospace';
export const BARCODE = '"Libre Barcode 39 Text", monospace';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
/** Overshoots then settles: for things that slam in. */
const easeBack = (x: number) => {
  const t = clamp01(x) - 1;
  return 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
};

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}
/** Ink or paper, whichever reads better on this colour. */
const inkOn = (hex: string) => ((luminance(hex) + 0.05) / (luminance(INK) + 0.05) > (luminance(PAPER) + 0.05) / (luminance(hex) + 0.05) ? INK : PAPER);

export function hookLines(c: ClipInfo): [string, string] {
  if (c.goal) return ['WAIT FOR', 'THE FINISH'];
  if (c.outcome === 'success') return /line-breaking|through/i.test(c.label) ? ['ONE PASS.', 'LINE GONE.'] : ['EYES UP.', 'PASS ON.'];
  if (c.outcome === 'fail') return ['WOULD YOU', 'HAVE SEEN IT?'];
  return ['WHAT WOULD', 'YOU PLAY?'];
}

/** A paper ticket: rounded corners, a soft drop shadow and, if `notch` is set, a perforation at x = notch. */
export function ticket(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, u: number, notch?: number) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.45)';
  g.shadowBlur = 24 * u;
  g.shadowOffsetY = 10 * u;
  g.fillStyle = PAPER;
  g.beginPath();
  g.roundRect(x, y, w, h, 8 * u);
  g.fill();
  g.restore();
  if (notch !== undefined) {
    // Notches punched top and bottom, joined by a dashed tear line.
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(x + notch, y, 11 * u, 0, Math.PI * 2);
    g.arc(x + notch, y + h, 11 * u, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.save();
    g.strokeStyle = PERF;
    g.lineWidth = 3 * u;
    g.setLineDash([9 * u, 7 * u]);
    g.beginPath();
    g.moveTo(x + notch, y + 14 * u);
    g.lineTo(x + notch, y + h - 14 * u);
    g.stroke();
    g.restore();
  }
}

/** Display type split ink over red, like the printed ticket hero. */
export function splitInk(g: CanvasRenderingContext2D, top: number, bottom: number) {
  const gr = g.createLinearGradient(0, top, 0, bottom);
  gr.addColorStop(0, INK);
  gr.addColorStop(0.56, INK);
  gr.addColorStop(0.56, RED);
  gr.addColorStop(1, RED);
  return gr;
}

/** A rubber stamp: an outlined box of capitals, rotated, slamming down from large. */
export function stamp(g: CanvasRenderingContext2D, text: string, sub: string, cx: number, cy: number, size: number, colour: string, k: number, angle: number) {
  if (k <= 0) return;
  const s = 1 + (1 - easeBack(k)) * 1.6;
  g.save();
  g.translate(cx, cy);
  g.rotate(angle);
  g.scale(s, s);
  g.globalAlpha = Math.min(1, k * 3) * 0.92;
  g.font = `900 ${size}px ${DISPLAY}`;
  const tw = g.measureText(text).width;
  g.font = `700 ${size * 0.32}px ${MONO}`;
  const sw = g.measureText(sub).width;
  const w = Math.max(tw, sw) + size * 0.6;
  const h = size * 1.45;
  g.fillStyle = 'rgba(251,246,234,0.88)';
  g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = colour;
  g.lineWidth = size * 0.08;
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.lineWidth = size * 0.03;
  g.strokeRect(-w / 2 + size * 0.1, -h / 2 + size * 0.1, w - size * 0.2, h - size * 0.2);
  g.fillStyle = colour;
  g.textAlign = 'center';
  g.font = `900 ${size}px ${DISPLAY}`;
  g.fillText(text, 0, size * 0.18);
  g.font = `700 ${size * 0.32}px ${MONO}`;
  g.fillText(sub, 0, size * 0.55);
  g.restore();
}

/** Overlay for time t (seconds) of a play lasting `play` seconds; the game frame is already drawn. */
export function drawPlay(g: CanvasRenderingContext2D, w: number, h: number, t: number, play: number, c: ClipInfo) {
  const tall = h > w;
  const u = Math.min(w, h) / 1080;
  g.save();
  g.textBaseline = 'alphabetic';

  // A soft vignette keeps captions readable over bright grass.
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(10,10,10,0.4)');
  v.addColorStop(0.2, 'rgba(10,10,10,0)');
  v.addColorStop(0.6, 'rgba(10,10,10,0)');
  v.addColorStop(1, 'rgba(10,10,10,0.5)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);

  // ADMIT ONE mini ticket, top left, below the platforms' status bars.
  const top = tall ? 160 * u : 40 * u;
  g.font = `900 ${46 * u}px ${DISPLAY}`;
  const mw = g.measureText('HALF-TURN').width;
  ticket(g, 44 * u, top, mw + 150 * u, 92 * u, u, mw + 64 * u);
  g.fillStyle = splitInk(g, top + 26 * u, top + 74 * u);
  g.fillText('HALF-TURN', 66 * u, top + 70 * u);
  g.fillStyle = '#6b6153';
  g.font = `700 ${15 * u}px ${MONO}`;
  g.fillText('ADMIT ONE', 66 * u, top + 26 * u);
  g.fillStyle = INK;
  g.font = `${40 * u}px ${BARCODE}`;
  g.save();
  g.translate(mw + 130 * u, top + 46 * u);
  g.rotate(-Math.PI / 2);
  g.textAlign = 'center';
  g.fillText('*8*', 0, 10 * u);
  g.restore();

  // Hook: a long ticket strip that slams in, holds, then tears away to the side.
  const pin = easeBack(t / 0.3);
  const pout = clamp01((t - 1.45) / 0.3);
  if (pout < 1) {
    const [a, b] = hookLines(c);
    const size = (tall ? 132 : 116) * u;
    g.save();
    g.translate(w / 2 + pout * w, tall ? h * 0.3 : h * 0.42);
    g.rotate(-0.045 + pout * 0.25);
    g.scale(pin, pin);
    g.globalAlpha = 1 - pout;
    g.font = `900 ${size}px ${DISPLAY}`;
    const tw = Math.max(g.measureText(a).width, g.measureText(b).width);
    const bw = tw + 120 * u;
    const bh = size * 2.15;
    ticket(g, -bw / 2, -bh / 2 - size * 0.3, bw, bh, u);
    g.fillStyle = '#6b6153';
    g.font = `700 ${22 * u}px ${MONO}`;
    g.textAlign = 'center';
    g.fillText(`MATCHDAY · ${c.minute}′ · STAND B · ROW 8`, 0, -bh / 2 - size * 0.3 + 40 * u);
    g.font = `900 ${size}px ${DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(a, 0, -size * 0.12);
    g.fillStyle = RED;
    g.fillText(b, 0, size * 0.86);
    g.restore();
  }

  // Ticket stub: club band with gate and seat, the player, what happened, and a barcode.
  const sin = easeOut((t - 1.5) / 0.35);
  if (sin > 0) {
    const x0 = 44 * u - (1 - sin) * 1000 * u;
    const y0 = tall ? h * 0.62 : h - 290 * u;
    const name = `${c.player.toUpperCase()} #8`;
    g.font = `900 ${70 * u}px ${DISPLAY}`;
    const nw = g.measureText(name).width;
    g.font = `700 ${(tall ? 30 : 26) * u}px ${MONO}`;
    // Long captions wrap rather than running under the side buttons.
    const maxW = Math.min(w - 300 * u, 760 * u);
    const lines: string[] = [''];
    for (const word of c.label.split(' ')) {
      const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (g.measureText(next).width > maxW && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    const lh = (tall ? 38 : 34) * u;
    const textW = Math.max(nw, ...lines.map((l) => g.measureText(l).width));
    const band = 150 * u;
    const sw = textW + 70 * u + band;
    const sh = 104 * u + lh * lines.length + 58 * u;
    ticket(g, x0, y0, sw, sh, u, sw - band);
    // Club band on the right with gate and seat, inked to contrast with the kit.
    g.save();
    g.beginPath();
    g.roundRect(x0 + sw - band + 2 * u, y0, band - 2 * u, sh, [0, 8 * u, 8 * u, 0]);
    g.fillStyle = c.club;
    g.fill();
    const ink = inkOn(c.club);
    g.fillStyle = ink;
    g.textAlign = 'center';
    const bx = x0 + sw - band / 2;
    g.font = `700 ${18 * u}px ${MONO}`;
    g.fillText('GATE', bx, y0 + sh / 2 - 46 * u);
    g.font = `900 ${64 * u}px ${DISPLAY}`;
    g.fillText(`${c.minute}′`, bx, y0 + sh / 2 + 16 * u);
    g.font = `700 ${18 * u}px ${MONO}`;
    g.fillText('SEAT 8', bx, y0 + sh / 2 + 48 * u);
    g.restore();
    g.fillStyle = INK;
    g.font = `900 ${70 * u}px ${DISPLAY}`;
    g.fillText(name, x0 + 32 * u, y0 + 84 * u);
    g.font = `700 ${(tall ? 30 : 26) * u}px ${MONO}`;
    lines.forEach((l, i) => g.fillText(l, x0 + 32 * u, y0 + 84 * u + lh * (i + 1) + 6 * u));
    g.font = `${46 * u}px ${BARCODE}`;
    g.fillText(`*${c.player.slice(0, 6).toUpperCase()}${c.minute}*`, x0 + 32 * u, y0 + sh - 18 * u);
  }

  // Rating: a rubber stamp that slams down as the play ends.
  const k = (t - (play - 0.75)) / 0.28;
  const up = c.delta >= 0.15;
  const text = `${c.delta >= 0 ? '+' : '−'}${Math.abs(c.delta).toFixed(1)}`;
  stamp(g, text, 'MATCH RATING', tall ? w - 230 * u : w - 220 * u, tall ? h * 0.53 : h - 190 * u, 104 * u, up ? GREEN : c.delta <= -0.15 ? RED : '#8a6d00', k, 0.12);
  g.restore();
}

/** End card: a full matchday ticket over the blurred last frame; e runs 0..END_CARD. */
export function drawEndCard(g: CanvasRenderingContext2D, w: number, h: number, still: CanvasImageSource, e: number, c: ClipInfo) {
  const tall = h > w;
  const u = Math.min(w, h) / 1080;
  const k = easeOut(e / 0.35);
  g.save();
  g.filter = `blur(${Math.round(16 * k * u)}px) brightness(${1 - 0.45 * k})`;
  g.drawImage(still, 0, 0, w, h);
  g.filter = 'none';

  // The ticket slides up into place.
  const tw = tall ? w * 0.86 : w * 0.56;
  const th = tall ? h * 0.5 : h * 0.72;
  const tx = (w - tw) / 2;
  const ty = (h - th) / 2 + (1 - easeBack(e / 0.5)) * h * 0.6;
  const stub = th * 0.3;
  g.save();
  g.translate(tx, ty);
  // A vertical ticket: main body on top, tear-off stub below.
  g.shadowColor = 'rgba(0,0,0,0.5)';
  g.shadowBlur = 40 * u;
  g.shadowOffsetY = 16 * u;
  g.fillStyle = PAPER;
  g.beginPath();
  g.roundRect(0, 0, tw, th, 14 * u);
  g.fill();
  g.shadowColor = 'transparent';
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(0, th - stub, 18 * u, 0, Math.PI * 2);
  g.arc(tw, th - stub, 18 * u, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.strokeStyle = PERF;
  g.lineWidth = 4 * u;
  g.setLineDash([12 * u, 9 * u]);
  g.beginPath();
  g.moveTo(24 * u, th - stub);
  g.lineTo(tw - 24 * u, th - stub);
  g.stroke();
  g.setLineDash([]);

  const pad = 56 * u;
  g.fillStyle = '#6b6153';
  g.font = `700 ${26 * u}px ${MONO}`;
  g.fillText('ADMIT ONE · STAND B · ROW 8 · SEAT 8', pad, pad + 10 * u);
  const size = (tall ? 220 : 200) * u;
  g.font = `900 ${size}px ${DISPLAY}`;
  g.fillStyle = splitInk(g, pad + 40 * u, pad + 40 * u + size * 1.7);
  g.fillText('HALF-', pad, pad + 40 * u + size * 0.82);
  g.fillText('TURN', pad, pad + 40 * u + size * 1.64);
  g.fillStyle = INK;
  g.font = `700 ${(tall ? 34 : 30) * u}px ${MONO}`;
  g.fillText('Be the 8. Find the pass.', pad, pad + 40 * u + size * 1.64 + 64 * u);

  // The stub: where to play, with a barcode.
  const sy = th - stub;
  g.fillStyle = INK;
  g.font = `900 ${(tall ? 58 : 52) * u}px ${DISPLAY}`;
  g.fillText('PLAY FREE →', pad, sy + stub * 0.42);
  g.fillStyle = RED;
  g.font = `900 ${(tall ? 50 : 44) * u}px ${DISPLAY}`;
  g.fillText(c.site.toUpperCase(), pad, sy + stub * 0.72);
  g.fillStyle = INK;
  g.font = `${(tall ? 64 : 56) * u}px ${BARCODE}`;
  g.textAlign = 'right';
  g.fillText('*HALFTURN*', tw - pad, sy + stub * 0.72);
  g.textAlign = 'left';
  g.fillStyle = '#6b6153';
  g.font = `700 ${22 * u}px ${MONO}`;
  g.fillText(c.credit.toUpperCase(), pad, th - 26 * u);
  g.restore();

  // YOUR TURN stamp slams onto the ticket.
  // Lands in the space beside HALF-, clear of the logo.
  stamp(g, 'YOUR TURN', 'NO REFUNDS', tx + tw * 0.74, ty + th * 0.2, (tall ? 76 : 68) * u, RED, (e - 0.6) / 0.3, -0.16);
  g.restore();
}
