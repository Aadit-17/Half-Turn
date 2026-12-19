// Inline SVG charts for the programme: the attribute wheel and the season rating sparkline.
// Geometry is in viewBox units; CSS scales the SVG to its column, so text shrinks with it.
import { ATTRS, type Attributes } from './stats';
import { ratingTier } from './sim';
import { clubById } from './clubs';
import type { PlayedMatch } from './store';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export interface RadarSeries {
  label: string;
  values: Attributes;
}

let radarCount = 0;

/** Attribute wheel; `behind` is drawn faintly underneath (the season average). */
export function radar(main: RadarSeries, behind: RadarSeries | null): string {
  const id = `pg-radar-${++radarCount}`;
  const W = 510, H = 380, CX = W / 2, CY = H / 2 + 4, R = 118;
  const n = ATTRS.length;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number) => {
    const r = (R * Math.max(0, Math.min(100, v))) / 100;
    return [CX + r * Math.cos(ang(i)), CY + r * Math.sin(ang(i))] as const;
  };
  const poly = (vals: Attributes) => ATTRS.map((a, i) => pt(i, vals[a.key]).map((x) => x.toFixed(1)).join(',')).join(' ');
  const rings = [25, 50, 75, 100]
    .map((v) => `<polygon class="pg-radar-ring${v === 100 ? ' pg-radar-rim' : ''}" points="${ATTRS.map((_, i) => pt(i, v).join(',')).join(' ')}"/>`)
    .join('');
  const spokes = ATTRS.map((_, i) => {
    const [x, y] = pt(i, 100);
    return `<line class="pg-radar-spoke" x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
  }).join('');
  const labels = ATTRS.map((a, i) => {
    const lx = CX + (R + 16) * Math.cos(ang(i));
    const ly = CY + (R + 16) * Math.sin(ang(i));
    const c = Math.cos(ang(i));
    const anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
    // Top label sits above its value, bottom label below the spoke tip; sides centre vertically.
    const s = Math.sin(ang(i));
    const y0 = s < -0.9 ? ly - 24 : s > 0.9 ? ly + 14 : ly - 4;
    const prior = behind ? `<tspan class="pg-radar-prior"> ${behind.values[a.key]}</tspan>` : '';
    return `<text class="pg-radar-label" x="${lx.toFixed(1)}" y="${y0.toFixed(1)}" text-anchor="${anchor}">${a.label}</text>
      <text class="pg-radar-val" x="${lx.toFixed(1)}" y="${(y0 + 21).toFixed(1)}" text-anchor="${anchor}">${main.values[a.key]}${prior}</text>`;
  }).join('');
  const dots = ATTRS.map((a, i) => {
    const [x, y] = pt(i, main.values[a.key]);
    return `<circle class="pg-radar-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`;
  }).join('');
  const desc = ATTRS.map((a) => `${a.label} ${main.values[a.key]}${behind ? ` (${behind.label.toLowerCase()} ${behind.values[a.key]})` : ''}`).join(', ');
  const legend = `<p class="pg-radar-legend"><span class="pg-key pg-key-main"></span>${esc(main.label)}${
    behind ? `<span class="pg-key pg-key-prior"></span>${esc(behind.label)}` : ''
  }</p>`;
  const list = `<ul class="pg-attr-list">${ATTRS.map(
    (a) => `<li title="${a.hint}"><span>${a.label}</span><b class="pg-num">${main.values[a.key]}</b>${
      behind ? `<span class="pg-muted pg-num">${behind.values[a.key]}</span>` : ''
    }</li>`,
  ).join('')}</ul>`;
  return `<figure class="pg-radar">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t ${id}-d">
      <title id="${id}-t">Attribute wheel, 0 to 100</title>
      <desc id="${id}-d">${esc(desc)}</desc>
      ${rings}${spokes}
      ${behind ? `<polygon class="pg-radar-prior-poly" points="${poly(behind.values)}"/>` : ''}
      <polygon class="pg-radar-poly" points="${poly(main.values)}"/>
      ${dots}${labels}
    </svg>
    <figcaption>${legend}${list}</figcaption>
  </figure>`;
}

export function sparkline(played: readonly PlayedMatch[]): string {
  const W = 380, H = 96, PX = 26, PY = 10, LO = 4, HI = 9.5;
  const x = (i: number) => PX + (i * (W - 2 * PX)) / Math.max(1, played.length - 1);
  const y = (r: number) => PY + ((HI - Math.min(HI, Math.max(LO, r))) * (H - 2 * PY)) / (HI - LO);
  const pts = played.map((m, i) => `${x(i).toFixed(1)},${y(m.rating).toFixed(1)}`).join(' ');
  const dots = played
    .map(
      (m, i) =>
        `<circle cx="${x(i).toFixed(1)}" cy="${y(m.rating).toFixed(1)}" r="4" class="pg-dot r-${ratingTier(m.rating)}"><title>Matchday ${m.matchday} v ${esc(clubById(m.opponentId).name)}: ${m.rating.toFixed(1)}</title></circle>`,
    )
    .join('');
  return `<svg class="pg-spark" viewBox="0 0 ${W} ${H + 16}" role="img" aria-label="Match rating for each of the ${played.length} matchdays">
    <line x1="${PX - 6}" x2="${W - PX}" y1="${y(6)}" y2="${y(6)}" class="pg-spark-base"/>
    <text x="0" y="${y(6) + 3.5}" class="pg-spark-text">6.0</text>
    <polyline points="${pts}" class="pg-spark-line"/>
    ${dots}
    <text x="${PX}" y="${H + 14}" class="pg-spark-text">MD 1</text>
    <text x="${W - PX}" y="${H + 14}" text-anchor="end" class="pg-spark-text">MD ${played.length}</text>
  </svg>`;
}
