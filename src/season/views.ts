// Screen markup. Pure functions of data; app.ts owns state and wires [data-act] buttons.
import type { Club, MomentKind, MomentResult } from '../shared/types';
import { clubById, PLAYER_KITS } from './clubs';
import type { PlayedMatch } from './store';
import { radar, sparkline } from './charts';
import {
  attributes,
  fmtDist,
  fmtKmh,
  fmtPct,
  fmt1,
  matchGrade,
  matchStats,
  seasonGrade,
  seasonStats,
  standouts,
  statSheet,
  type SheetGroup,
} from './stats';
import { ratingTier, type TableRow } from './sim';

export const SEASON_LENGTH = 38;

const KIND_LABEL: Record<MomentKind, string> = {
  progression: 'Through the middle',
  lowblock: 'Breaking a low block',
  transition: 'Transition',
  escape: 'Escaping the press',
  final: 'Final third',
  restart: 'Restart',
  gamestate: 'Game on the line',
  buildup: 'Build-up',
  switch: 'Switch of play',
  counter: 'Counter',
  edge: 'Edge of the box',
  press: 'Press',
};

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const gd = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '0');

const signed = (n: number, dp = 2) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toFixed(dp);

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${s}`;
}

export function chip(rating: number, size: 'sm' | 'lg' | 'xl' = 'sm', dp = 1): string {
  return `<span class="pg-chip pg-chip-${size} r-${ratingTier(rating)}">${rating.toFixed(dp)}</span>`;
}

/** Text colour for a club colour: white or ticket ink, whichever contrasts more. Across every club and
 *  kit colour the weaker pick still clears 4.5:1 (Racing Richese #0e7fa6 with white, 4.56:1). */
function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  const INK_L = 0.0103; // #1a1a1a
  return 1.05 / (L + 0.05) >= (L + 0.05) / (INK_L + 0.05) ? '#ffffff' : '#1a1a1a';
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** A printed Code 39 barcode (decorative; the human-readable line is part of the font). */
function barcode(code: string, cls = ''): string {
  const clean = code.toUpperCase().replace(/[^A-Z0-9 .$/+%-]/g, '');
  return `<span class="pg-barcode ${cls}" aria-hidden="true">*${clean}*</span>`;
}

function band(club: Club, tag = 'div'): string {
  return `<${tag} class="pg-band" style="--bg:${club.color};--fg:${inkOn(club.color)}"><span class="pg-band-name">${esc(club.name)}</span><span class="pg-band-code">${club.short}</span></${tag}>`;
}

function swatch(club: Club): string {
  return `<span class="pg-swatch" style="--bg:${club.color};--fg:${club.trim}" aria-hidden="true"></span>`;
}

function masthead(left: string, right: string): string {
  return `<header class="pg-mast">
    <span class="pg-wordmark">Half-Turn</span>
    <span class="pg-mast-mid">${left}</span>
    <span class="pg-mast-right"><span class="pg-mast-tag">${right}</span><button type="button" class="pg-link pg-mast-menu" data-act="controls">Controls</button><button type="button" class="pg-link pg-mast-menu" data-act="menu">Menu</button></span>
  </header>`;
}

/** Every screen after the title is one printed ticket: the page, a perforation, and a stub in the
 *  player's club colour carrying the screen's code and a barcode. */
function sheet(inner: string, code: string, stubLabel: string, cls = ''): string {
  return `<main class="pg-sheet ${cls}">
    <div class="pg-paper">
      <div class="pg-page">${inner}</div>
      <div class="pg-sheet-stub" aria-hidden="true">
        <span class="pg-sheet-stub-text">Half-Turn · Admit one · ${stubLabel}</span>
        ${barcode(code, 'pg-barcode-stub')}
      </div>
    </div>
  </main>`;
}

// ---- Title ----

export interface TitleInfo {
  save: { surname: string; club: Club; matchday: number; done: boolean } | null;
  defaultSurname: string;
  clubName: string;
  asking: boolean;
  /** Index into PLAYER_KITS. */
  kit: number;
}

function kitPicker(current: number): string {
  const now = PLAYER_KITS[current] ?? PLAYER_KITS[0];
  return `<div class="pg-kitstrip">
    <p class="pg-small pg-kit-head"><span>Your kit</span><span class="pg-kit-name">${esc(now.name)}</span></p>
    <div class="pg-kits" role="group" aria-label="Kit colours">${PLAYER_KITS.map(
      (k, i) =>
        `<button type="button" class="pg-kit" data-act="kit-${i}" style="--bg:${k.swatch};--c:${k.color};--fg:${k.trim}" title="${esc(k.name)}" aria-label="${esc(k.name)}" aria-pressed="${i === current}"><span aria-hidden="true">8</span></button>`,
    ).join('')}</div>
  </div>`;
}

interface StubSpec {
  act: string;
  title: string;
  sub: string;
  /** Side band colour and its text colour (CSS values). */
  bg: string;
  fg: string;
  side: [string, string, string];
  code: string;
  autofocus?: boolean;
}

/** A tear-off ticket stub: the menu's buttons. The side band and barcode are decoration. */
function stub(s: StubSpec): string {
  return `<button type="button" class="pg-stub" data-act="${s.act}" style="--band:${s.bg};--band-ink:${s.fg}"${s.autofocus ? ' data-autofocus' : ''}>
    <span class="pg-stub-paper">
      <span class="pg-stub-main"><span class="pg-stub-title">${s.title}</span><span class="pg-stub-sub">${s.sub}</span>${barcode(s.code)}</span>
      <span class="pg-stub-side" aria-hidden="true"><span>${s.side[0]}</span><b>${s.side[1]}</b><span>${s.side[2]}</span></span>
    </span>
  </button>`;
}

export function titleView(t: TitleInfo): string {
  const save = t.save;
  const where = save ? (save.done ? 'Season complete' : `Matchday ${save.matchday} of ${SEASON_LENGTH}`) : '';
  const stamp = save ? (save.done ? 'Full time' : `Matchday ${save.matchday}`) : 'Kick-off';
  const form = t.asking
    ? `<form class="pg-form pg-ticket" data-form="new">
        <p class="pg-small pg-form-head"><span>Registration</span><span>${esc(t.clubName)}</span></p>
        <label class="pg-label" for="pg-surname">Name on the shirt</label>
        <div class="pg-form-row">
          <input id="pg-surname" name="surname" maxlength="18" autocomplete="off" spellcheck="false" value="${esc(t.defaultSurname)}" data-autofocus>
          <span class="pg-shirt" aria-label="Shirt number 8">8</span>
        </div>
        ${save ? `<p class="pg-note">Season in progress: ${esc(save.surname)} 8 · ${esc(save.club.name)} · ${where}. Starting again replaces it.</p>` : ''}
        <div class="pg-actions">
          <button type="submit" class="pg-btn pg-btn-go">Sign for ${esc(t.clubName)}</button>
          <button type="button" class="pg-btn pg-btn-2" data-act="cancel-new">Back</button>
        </div>
      </form>`
    : `<nav class="pg-menu" aria-label="Main menu">
        ${
          save
            ? stub({
                act: 'continue',
                title: 'Continue',
                sub: `${esc(save.surname)} 8 · ${esc(save.club.name)} · ${where}`,
                bg: 'var(--club)',
                fg: 'var(--club-ink)',
                side: ['Gate', save.done ? 'FT' : pad2(save.matchday), 'Seat 8'],
                code: save.done ? 'FT38' : `MD${pad2(save.matchday)}`,
                autofocus: true,
              })
            : ''
        }
        ${stub({
          act: 'new',
          title: 'New season',
          sub: `${SEASON_LENGTH} matches as the number 8`,
          bg: 'var(--red)',
          fg: 'var(--paper)',
          side: ['Gate', String(SEASON_LENGTH), 'All'],
          code: `SZN${SEASON_LENGTH}`,
          autofocus: !save,
        })}
        ${stub({
          act: 'practice',
          title: 'Practice',
          sub: 'Endless moments, nothing at stake',
          bg: 'var(--ink)',
          fg: 'var(--paper)',
          side: ['Gate', '&infin;', 'Free'],
          code: 'TRAIN',
        })}
      </nav>`;
  return `<main class="pg-sheet pg-sheet-title">
    <div class="pg-title">
      <header class="pg-hero pg-ticket">
        <p class="pg-small">Admit one · Stand B · Row 8 · Seat 8</p>
        <h1 class="pg-logo" aria-label="Half-Turn"><span class="pg-logo-ink">Half-Turn</span></h1>
        <span class="pg-stamp pg-hero-stamp" aria-hidden="true">${stamp}</span>
        <p class="pg-tagline">You are the 8. Look before the ball arrives, then choose.</p>
        <p class="pg-small pg-hero-foot"><span>First-person football · ${SEASON_LENGTH}-match season</span><button type="button" class="pg-link pg-foot-link" data-act="controls">Controls</button></p>
      </header>
      ${form}
      ${kitPicker(t.kit)}
      <p class="pg-colophon">Clubs named for the worlds of Dune. Every player and ground is invented.</p>
    </div>
  </main>`;
}

// ---- Practice ----

export interface PracticeInfo {
  /** Results from the session just ended, or null on arrival. */
  session: MomentResult[] | null;
  pace: number;
}

export function practiceView(p: PracticeInfo): string {
  const played = p.session ?? [];
  const summary = played.length
    ? (() => {
        const good = played.filter((r) => r.outcome === 'success').length;
        const avg = played.reduce((a, r) => a + r.ratingDelta, 0) / played.length;
        const best = played.reduce((a, r) => (r.ratingDelta > a.ratingDelta ? r : a));
        return `<div class="pg-receipt">
          <p class="pg-label">Last session</p>
          <dl class="pg-receipt-lines">
            <div><dt>Moments</dt><dd class="pg-num">${played.length}</dd></div>
            <div><dt>Came off</dt><dd class="pg-num">${good}</dd></div>
            <div><dt>Average</dt><dd class="pg-num">${signed(avg, 2)}</dd></div>
          </dl>
          <p class="pg-note">Best: ${esc(best.summary)} <span class="pg-num">${signed(best.ratingDelta, 1)}</span></p>
        </div>`;
      })()
    : p.session
      ? '<p class="pg-note">Session ended before the first moment finished.</p>'
      : '';
  return sheet(
    `
    ${masthead('Training ground', 'Practice')}
    <h2 class="pg-page-title">Practice <span class="pg-stamp pg-inline-stamp" aria-hidden="true">Free entry</span></h2>
    <p class="pg-tagline">Moment after moment against soft opposition, until you've had enough. Nothing here counts toward your season.</p>
    <p class="pg-note">Press <kbd>P</kbd> or <kbd>Esc</kbd> during play to pause, then end the session. <kbd>H</kbd> shows the controls any time.</p>
    ${summary}
    <p class="pg-label pg-mt">Pace</p>
    <div class="pg-seg" role="group" aria-label="Pace">
      <button type="button" class="pg-seg-btn" data-act="pace-normal" aria-pressed="${p.pace === 1}">Match speed</button>
      <button type="button" class="pg-seg-btn" data-act="pace-slow" aria-pressed="${p.pace < 1}">Slower (70%)</button>
    </div>
    <div class="pg-actions pg-mt">
      <button type="button" class="pg-btn pg-btn-go" data-act="practice-go" data-autofocus>${played.length ? 'Go again' : 'Start practice'}</button>
      <button type="button" class="pg-btn pg-btn-2" data-act="menu">Back to the menu</button>
    </div>
  `,
    'TRAIN',
    'Training',
  );
}

// ---- Pre-match ----

export interface PrematchInfo {
  matchday: number;
  home: Club;
  away: Club;
  playerClub: Club;
  opponent: Club;
  positions: Map<string, TableRow & { pos: number }>;
  started: boolean;
  opponentForm: ('W' | 'D' | 'L')[];
  ownForm: ('W' | 'D' | 'L')[];
  live: { played: number; total: number; score: [number, number] } | null;
  difficulty: number;
  /** Number of easier opening matchdays, or 0 once they are over. */
  settlingIn: number;
  error: string | null;
  dev: boolean;
}

function formRow(f: ('W' | 'D' | 'L')[]): string {
  if (!f.length) return '<span class="pg-muted">No games yet</span>';
  const word = { W: 'Win', D: 'Draw', L: 'Loss' };
  return `<span class="pg-form-list">${f.map((x) => `<span class="pg-form-${x}" title="${word[x]}">${x}</span>`).join('')}</span>`;
}

function standing(info: PrematchInfo, club: Club): string {
  const row = info.positions.get(club.id)!;
  return info.started
    ? `<span class="pg-big-num">${ordinal(row.pos)}</span><span class="pg-muted">${row.pts} pts · GD ${gd(row.gd)}</span>`
    : `<span class="pg-big-num">&mdash;</span><span class="pg-muted">Opening day</span>`;
}

const KICKOFFS = ['15:00', '17:30', '12:30', '20:00', '14:00', '19:45'];

export function prematchView(p: PrematchInfo): string {
  const level = p.difficulty < 0.35 ? 'Should be ours' : p.difficulty < 0.6 ? 'Even contest' : p.difficulty < 0.8 ? 'Stiff test' : 'Title favourites';
  const md = pad2(p.matchday);
  const atHome = p.home.id === p.playerClub.id;
  const action = p.live
    ? `<p class="pg-note">${p.live.played} of ${p.live.total} moments played · ${p.live.score[0]}&ndash;${p.live.score[1]}</p>
       <button type="button" class="pg-btn pg-btn-go" data-act="kickoff" data-autofocus>Resume match</button>`
    : `<button type="button" class="pg-btn pg-btn-go" data-act="kickoff" data-autofocus>Kick off</button>`;
  return sheet(
    `
    ${masthead(`Matchday ${p.matchday} of ${SEASON_LENGTH}`, `No. ${p.matchday}`)}
    ${p.error ? `<p class="pg-error" role="alert">${esc(p.error)}</p>` : ''}
    <section class="pg-fixture" aria-label="Match ticket">
      <div class="pg-fixture-main">
        <p class="pg-small pg-fixture-top"><span>Admit one</span><span>${atHome ? 'Home' : 'Away'} · League</span><span>No. 0${md}08</span></p>
        <h2 class="pg-fixture-teams">${band(p.home, 'span')}<span class="pg-vs">versus</span>${band(p.away, 'span')}</h2>
        <dl class="pg-fixture-data">
          <div><dt>Matchday</dt><dd>${md}<small>/${SEASON_LENGTH}</small></dd></div>
          <div><dt>Kick-off</dt><dd>${KICKOFFS[(p.matchday * 7) % KICKOFFS.length]}</dd></div>
          <div><dt>Stand</dt><dd>${atHome ? 'B' : 'Away'}</dd></div>
          <div><dt>Row</dt><dd>8</dd></div>
          <div><dt>Seat</dt><dd>8</dd></div>
        </dl>
        ${barcode(`MD${md}-${p.home.short}-${p.away.short}`)}
        <span class="pg-stamp pg-fixture-stamp" aria-hidden="true">${p.live ? 'In play' : level}</span>
      </div>
      <div class="pg-fixture-stub" aria-hidden="true">
        <span>Gate</span><b>${md}</b><span>Seat 8</span>
      </div>
    </section>
    <section class="pg-cols pg-cols-2">
      <div>
        <p class="pg-label">${esc(p.playerClub.name)}</p>
        <p class="pg-stand">${standing(p, p.playerClub)}</p>
        <p class="pg-label pg-mt">Form</p>
        ${formRow(p.ownForm)}
      </div>
      <div>
        <p class="pg-label">${esc(p.opponent.name)}</p>
        <p class="pg-stand">${standing(p, p.opponent)}</p>
        <p class="pg-label pg-mt">Form</p>
        ${formRow(p.opponentForm)}
      </div>
    </section>
    ${
      p.settlingIn
        ? `<p class="pg-settle"><span class="pg-label">Settling in</span> Matchdays 1–${p.settlingIn} are played at an easier level while you find your feet. It ramps up each week; full difficulty from matchday ${p.settlingIn + 1}.</p>`
        : ''
    }
    <p class="pg-scout"><span class="pg-label">Scouting</span> ${level}. Expect seven or eight moments on the ball; every one counts toward your rating.</p>
    <div class="pg-actions">
      ${action}
      <button type="button" class="pg-btn pg-btn-2" data-act="table">League table</button>
    </div>
    ${p.dev ? '<button type="button" class="pg-link pg-dev" data-act="skip">Skip to full time (sim remaining moments as neutral)</button>' : ''}
  `,
    `MD${md}`,
    `Matchday ${md}`,
  );
}

// ---- Shared stat pieces ----

function grade(letter: string, size: 'lg' | 'sm' = 'lg'): string {
  const tier = letter.charAt(0).toLowerCase();
  return `<span class="pg-grade pg-grade-${size} pg-g-${tier}" aria-label="Grade ${letter}">${letter}</span>`;
}

function sheetMarkup(groups: SheetGroup[], season: boolean): string {
  return `<div class="pg-sheet-grid">${groups
    .map(
      (g) => `<section class="pg-group">
        <h3 class="pg-label pg-group-title">${g.title}</h3>
        <table class="pg-st">
          ${season ? '<thead><tr><th scope="col"><span class="pg-sr">Stat</span></th><th scope="col">Total</th><th scope="col">Per match</th></tr></thead>' : ''}
          <tbody>${g.rows
            .map(
              (r) => `<tr><th scope="row">${r.label}</th><td class="pg-num">${r.value}</td>${
                season ? `<td class="pg-num pg-per">${r.perMatch ?? '<span aria-label="not applicable">&middot;</span>'}</td>` : ''
              }</tr>`,
            )
            .join('')}</tbody>
        </table>
      </section>`,
    )
    .join('')}</div>`;
}

// ---- Full time ----

export interface FulltimeInfo {
  match: PlayedMatch;
  /** Matches before this one, for the faint season-average wheel. */
  prior: PlayedMatch[];
  playerClub: Club;
  surname: string;
  last: boolean;
  /** Whether the engine still holds a replay (they last until the page reloads). */
  canReplay: (id: number | undefined) => boolean;
}

export function fulltimeView(f: FulltimeInfo): string {
  const m = f.match;
  const opp = clubById(m.opponentId);
  const [home, away] = m.home ? [f.playerClub, opp] : [opp, f.playerClub];
  const [hg, ag] = m.home ? [m.gf, m.ga] : [m.ga, m.gf];
  const momentFor = m.gf - m.baseFor;
  const momentAgainst = m.ga - m.baseAgainst;
  const deltaSum = m.moments.reduce((s, r) => s + r.ratingDelta, 0);
  const resultAdj = m.gf > m.ga ? 0.3 : m.gf < m.ga ? -0.3 : 0;
  const t = matchStats(m);
  const g = matchGrade(m.rating);
  const prior = f.prior.length
    ? { label: 'Season average', values: attributes(seasonStats(f.prior), f.prior.length) }
    : null;
  const result = m.gf > m.ga ? 'Win' : m.gf < m.ga ? 'Defeat' : 'Draw';
  const rows = m.moments
    .map(
      (r, i) => `<tr>
        <td class="pg-num">${r.minute}&prime;</td>
        <td><span class="pg-kind">${KIND_LABEL[r.kind]}</span><span class="pg-summary">${esc(r.summary)}${r.teamGoal ? ' <b class="pg-goal">Goal</b>' : ''}${r.conceded ? ' <b class="pg-conceded">Conceded</b>' : ''}</span>${
          f.canReplay(r.replayId) ? `<button type="button" class="pg-replay" data-act="replay-${i}">Watch the replay</button>` : ''
        }</td>
        <td class="pg-num pg-delta ${r.ratingDelta > 0 ? 'pg-up' : r.ratingDelta < 0 ? 'pg-down' : ''}">${signed(r.ratingDelta)}</td>
      </tr>`,
    )
    .join('');
  return sheet(
    `
    ${masthead(`Full time · Matchday ${m.matchday}`, result)}
    <section class="pg-score pg-res-${result.toLowerCase()}" aria-label="Final score">
      <div class="pg-score-main">
        <p class="pg-small pg-score-top"><span>Full time</span><span>Matchday ${pad2(m.matchday)} · League</span></p>
        <div class="pg-score-row">
          <div class="pg-score-side">${band(home)}</div>
          <div class="pg-score-num">${hg}<span class="pg-score-dash">&ndash;</span>${ag}</div>
          <div class="pg-score-side pg-score-away">${band(away)}</div>
        </div>
      </div>
      <div class="pg-score-stub">
        <p class="pg-stamp pg-res-tag">${result}</p>
        ${barcode(`FT${pad2(m.matchday)}-${hg}-${ag}`)}
      </div>
    </section>
    <p class="pg-scorers"><span class="pg-label">Moment goals</span> ${momentFor} for, ${momentAgainst} against
      <span class="pg-sep">·</span><span class="pg-label">The rest of the match</span> ${m.baseFor} for, ${m.baseAgainst} against</p>
    <hr class="pg-rule">
    <section class="pg-cols pg-cols-review">
      <div class="pg-rating-block">
        <p class="pg-label">Match rating · ${esc(f.surname)} 8</p>
        <div class="pg-grade-row">${chip(m.rating, 'xl')}${grade(g.letter)}</div>
        <p class="pg-grade-verdict">${g.verdict}</p>
        <dl class="pg-breakdown">
          <dt>Baseline</dt><dd class="pg-num">6.00</dd>
          <dt>Moments</dt><dd class="pg-num">${signed(deltaSum)}</dd>
          <dt>Result</dt><dd class="pg-num">${signed(resultAdj)}</dd>
        </dl>
      </div>
      <div>
        <p class="pg-label">Attribute wheel</p>
        ${radar({ label: 'This match', values: attributes(t) }, prior)}
      </div>
    </section>
    <h2 class="pg-section-head">Match stats</h2>
    ${sheetMarkup(statSheet(t), false)}
    <table class="pg-moments">
      <caption class="pg-label">Moment by moment</caption>
      <thead><tr><th scope="col">Min</th><th scope="col">Moment</th><th scope="col" class="pg-num">Rating</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="pg-actions">
      <button type="button" class="pg-btn pg-btn-go" data-act="to-table" data-autofocus>${f.last ? 'Final table' : 'Continue'}</button>
      <button type="button" class="pg-btn pg-btn-2" data-act="share-card">Share result card</button>
    </div>
  `,
    `FT${pad2(m.matchday)}`,
    `Full time · MD ${pad2(m.matchday)}`,
  );
}

// ---- League table ----

export interface PlayerSeason {
  apps: number;
  avg: number | null;
  played: PlayedMatch[];
}

export function playerSeason(played: PlayedMatch[]): PlayerSeason {
  return {
    apps: played.length,
    avg: played.length ? played.reduce((s, m) => s + m.rating, 0) / played.length : null,
    played,
  };
}

function tableMarkup(rows: TableRow[], playerClubId: string): string {
  const body = rows
    .map((r, i) => {
      const c = clubById(r.clubId);
      const me = r.clubId === playerClubId;
      return `<tr class="${me ? 'pg-me' : ''}"${me ? ' aria-current="true"' : ''}>
        <td class="pg-num">${i + 1}</td>
        <td class="pg-club">${swatch(c)}<span class="pg-club-name">${esc(c.name)}</span><span class="pg-club-code">${c.short}</span></td>
        <td class="pg-num">${r.p}</td>
        <td class="pg-num pg-wide">${r.w}</td><td class="pg-num pg-wide">${r.d}</td><td class="pg-num pg-wide">${r.l}</td>
        <td class="pg-num pg-wide">${r.gf}</td><td class="pg-num pg-wide">${r.ga}</td>
        <td class="pg-num">${gd(r.gd)}</td>
        <td class="pg-num pg-pts">${r.pts}</td>
      </tr>`;
    })
    .join('');
  return `<table class="pg-table">
    <thead><tr><th scope="col" class="pg-num"><abbr title="Position">#</abbr></th><th scope="col">Club</th>
      <th scope="col" class="pg-num"><abbr title="Played">P</abbr></th>
      <th scope="col" class="pg-num pg-wide"><abbr title="Won">W</abbr></th><th scope="col" class="pg-num pg-wide"><abbr title="Drawn">D</abbr></th><th scope="col" class="pg-num pg-wide"><abbr title="Lost">L</abbr></th>
      <th scope="col" class="pg-num pg-wide"><abbr title="Goals for">GF</abbr></th><th scope="col" class="pg-num pg-wide"><abbr title="Goals against">GA</abbr></th>
      <th scope="col" class="pg-num"><abbr title="Goal difference">GD</abbr></th><th scope="col" class="pg-num"><abbr title="Points">Pts</abbr></th></tr></thead>
    <tbody>${body}</tbody>
  </table>`;
}

function seasonPanel(p: PlayerSeason, surname: string): string {
  const s = seasonStats(p.played);
  const n = Math.max(1, p.apps);
  const cell = (label: string, value: string, sub = '') =>
    `<div><dt>${label}</dt><dd class="pg-num">${value}${sub ? `<small>${sub}</small>` : ''}</dd></div>`;
  const per = (x: number) => (p.apps ? `${fmt1(x / n)} per match` : '');
  return `<aside class="pg-panel" aria-label="Your season">
    <p class="pg-label pg-panel-head"><span>Season ticket</span><span>${esc(surname)} · 8</span></p>
    <dl class="pg-panel-grid">
      ${cell('Apps', String(p.apps))}
      <div><dt>Avg rating</dt><dd>${p.avg === null ? '&mdash;' : `${chip(p.avg, 'sm', 2)} ${grade(seasonGrade(p.avg).letter, 'sm')}`}</dd></div>
      ${cell('Goals', String(s.goals), per(s.goals))}
      ${cell('Assists', String(s.assists), per(s.assists))}
      ${cell('Key passes', String(s.keyPasses), per(s.keyPasses))}
      ${cell('Pass %', fmtPct(s.passesCompleted, s.passes).replace('%', ''), s.passes ? `${s.passesCompleted}/${s.passes}` : '')}
      ${cell('Prog. passes', String(s.progressivePasses), per(s.progressivePasses))}
      ${cell('Through balls', String(s.throughBallsCompleted), per(s.throughBallsCompleted))}
      ${cell('Covered', p.apps ? fmtDist(s.distanceCovered / n) : '&mdash;', p.apps ? 'per match' : '')}
      ${cell('Top speed', fmtKmh(s.topSpeed))}
    </dl>
  </aside>`;
}

export interface TableInfo {
  rows: TableRow[];
  playerClubId: string;
  surname: string;
  afterMatchday: number;
  season: PlayerSeason;
  nextLabel: string;
}

export function tableView(t: TableInfo): string {
  return sheet(
    `
    ${masthead(t.afterMatchday ? `League table after matchday ${t.afterMatchday}` : 'League table · pre-season', 'Standings')}
    <div class="pg-table-layout">
      ${tableMarkup(t.rows, t.playerClubId)}
      ${seasonPanel(t.season, t.surname)}
    </div>
    <div class="pg-actions">
      <button type="button" class="pg-btn pg-btn-go" data-act="next" data-autofocus>${t.nextLabel}</button>
    </div>
  `,
    `TABLE${pad2(t.afterMatchday)}`,
    'League ladder',
  );
}

// ---- Season end ----

function matchLine(m: PlayedMatch): string {
  const opp = clubById(m.opponentId);
  return `${chip(m.rating)} <span>${m.home ? 'v' : 'at'} ${esc(opp.name)}, ${m.gf}&ndash;${m.ga}</span> <span class="pg-muted">MD ${m.matchday}</span>`;
}

export interface EndInfo {
  position: number;
  rows: TableRow[];
  playerClub: Club;
  surname: string;
  played: PlayedMatch[];
  season: PlayerSeason;
}

export function endView(e: EndInfo): string {
  const avg = e.season.avg ?? 6;
  const g = seasonGrade(avg);
  const s = seasonStats(e.played);
  const sorted = [...e.played].sort((a, b) => b.rating - a.rating || a.matchday - b.matchday);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const row = e.rows[e.position - 1];
  const highs = standouts(e.played)
    .map(
      (x) =>
        `<li><span>${x.label}</span><b class="pg-num">${x.value}</b><span class="pg-muted">MD ${x.match.matchday} ${x.match.home ? 'v' : 'at'} ${clubById(x.match.opponentId).short}</span></li>`,
    )
    .join('');
  const all = e.played
    .map((m) => `<li><span class="pg-muted pg-num">${m.matchday}</span> ${clubById(m.opponentId).short} ${chip(m.rating)}</li>`)
    .join('');
  const n = e.played.length;
  return sheet(
    `
    ${masthead('Season review', 'Final whistle')}
    <section class="pg-end-hero">
      <span class="pg-stamp pg-end-stamp" aria-hidden="true">Final whistle</span>
      <div>
        <p class="pg-label">${esc(e.playerClub.name)} finished</p>
        <p class="pg-hero-num">${ordinal(e.position)}</p>
        <p class="pg-muted">${row.pts} points · ${row.w}W ${row.d}D ${row.l}L · GD ${gd(row.gd)}</p>
      </div>
      <div>
        <p class="pg-label">Season rating · ${esc(e.surname)} 8</p>
        <div class="pg-grade-row">${chip(avg, 'xl', 2)}${grade(g.letter)}</div>
      </div>
    </section>
    <p class="pg-verdict">${g.verdict}</p>
    <hr class="pg-rule">
    <section>
      <p class="pg-label">Rating by matchday</p>
      ${sparkline(e.played)}
    </section>
    <section class="pg-cols pg-cols-review">
      <div>
        <p class="pg-label">Season wheel · per-match average</p>
        ${radar({ label: `${n}-match season`, values: attributes(s, n) }, null)}
      </div>
      <div>
        <p class="pg-label">Best match</p><p class="pg-match-line">${matchLine(best)}</p>
        <p class="pg-label pg-mt">Worst match</p><p class="pg-match-line">${matchLine(worst)}</p>
        <p class="pg-label pg-mt">Standouts</p>
        <ul class="pg-highs">${highs || '<li class="pg-muted">Nothing stood out. That is its own verdict.</li>'}</ul>
      </div>
    </section>
    <h2 class="pg-section-head">Season stats <span class="pg-muted">${n} appearances</span></h2>
    ${sheetMarkup(statSheet(s, n), true)}
    <details class="pg-all">
      <summary class="pg-label">All ${n} ratings</summary>
      <ol class="pg-all-list">${all}</ol>
    </details>
    <div class="pg-actions">
      <button type="button" class="pg-btn pg-btn-go" data-act="new" data-autofocus>Start new season</button>
      <button type="button" class="pg-btn pg-btn-2" data-act="final-table">Final table</button>
      <button type="button" class="pg-btn pg-btn-2" data-act="share-season">Share season card</button>
    </div>
  `,
    `SZN${SEASON_LENGTH}-${ordinal(e.position)}`,
    'Season review',
  );
}
