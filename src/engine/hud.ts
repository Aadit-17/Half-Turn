import type { MomentResult, MomentSpec } from '../shared/types';
import './hud.css';
import { controlsHtml } from '../shared/controls';

const el = (tag: string, cls: string, parent: HTMLElement, html = '') => {
  const e = document.createElement(tag);
  e.className = cls;
  if (html) e.innerHTML = html;
  parent.appendChild(e);
  return e;
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const KIND_LABEL: Record<MomentResult['kind'], string> = {
  progression: 'Through the middle',
  lowblock: 'Breaking a low block',
  transition: 'Transition',
  escape: 'Escaping the press',
  final: 'Final third',
  restart: 'Restart',
  gamestate: 'Game on the line',
  buildup: 'Build-up',
  switch: 'Switch of play',
  counter: 'Counter-attack',
  edge: 'Edge of the box',
  press: 'Out of possession',
};

/** Broadcast-style overlay: scorebug, crosshair, teammate tags, lower thirds and cards. */
export class Hud {
  private bug: HTMLElement;
  private timebar: HTMLElement;
  private cross: HTMLElement;
  private chargeEl: HTMLElement;
  private aim: HTMLElement;
  private keys: HTMLElement[] = [];
  private lower: HTMLElement;
  private shoutEl: HTMLElement;
  private card: HTMLElement;
  private mute: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private replayTag: HTMLElement;
  private replayBar: HTMLElement;
  private clipBtn: HTMLButtonElement;
  private replayPanel: HTMLElement;
  private onView: () => void = () => {};
  private onFormat: () => void = () => {};

  constructor(root: HTMLElement, onMute: () => boolean) {
    root.classList.add('ft-hud');
    this.bug = el('div', 'ft-bug hide', root);
    this.timebar = el('div', 'ft-timebar hide', root, '<i></i>');
    this.cross = el('div', 'ft-cross hide', root);
    this.chargeEl = el('div', 'ft-charge hide', root, '<span></span>');
    this.aim = el('div', 'ft-aim hide', root);
    for (let i = 0; i < 4; i++) this.keys.push(el('div', 'ft-key hide', root, String(i + 1)));
    this.lower = el('div', 'ft-lower hide', root);
    this.shoutEl = el('div', 'ft-shout hide', root);
    this.card = el('div', 'ft-card hide', root);
    this.replayTag = el('div', 'ft-replay hide', root);
    this.replayBar = el('div', 'ft-timebar ft-replay-bar hide', root, '<i></i>');
    // Replay controls: two labelled switches that always show what's on, and the clip button.
    this.replayPanel = el(
      'div',
      'ft-replay-panel hide',
      root,
      `<div class="ft-seg" role="group" aria-label="Camera"><span class="ft-seg-label">View <kbd>V</kbd></span>
        <button type="button" data-v="top">Bird’s-eye</button><button type="button" data-v="eye">First person</button></div>
      <div class="ft-seg" role="group" aria-label="Clip shape"><span class="ft-seg-label">Clip <kbd>F</kbd></span>
        <button type="button" data-f="tall">Vertical 9:16</button><button type="button" data-f="wide">Wide 16:9</button></div>`,
    );
    this.clipBtn = el('button', 'ft-pause ft-clip', this.replayPanel) as HTMLButtonElement;
    this.clipBtn.type = 'button';
    this.replayPanel.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-v], button[data-f]');
      if (!b) return;
      e.stopPropagation();
      if (b.getAttribute('aria-pressed') === 'true') return;
      (b.dataset.v ? this.onView : this.onFormat)();
    });
    this.mute = el('button', 'ft-mute', root) as HTMLButtonElement;
    this.pauseBtn = el('button', 'ft-pause hide', root, 'Pause <kbd>P</kbd>') as HTMLButtonElement;
    this.pauseBtn.type = 'button';
    this.pauseBtn.onclick = (e) => {
      e.stopPropagation();
      this.onPause();
    };
    const paint = (muted: boolean) => {
      this.mute.textContent = muted ? 'Sound off' : 'Sound on';
      this.mute.setAttribute('aria-pressed', String(!muted));
    };
    this.mute.onclick = (e) => {
      e.stopPropagation();
      paint(onMute());
    };
    paint(false);
  }

  /** Set by the engine: what the Pause button does. */
  onPause: () => void = () => {};

  replay(label: string | null) {
    this.replayTag.classList.toggle('hide', label === null);
    this.replayBar.classList.toggle('hide', label === null);
    if (label !== null) this.replayTag.textContent = label;
  }

  /** The replay's Download clip button: hidden, ready, or recording the clip. */
  replayClip(state: 'hidden' | 'idle' | 'recording', onClick?: () => void, percent?: number) {
    if (onClick)
      this.clipBtn.onclick = (e) => {
        e.stopPropagation();
        onClick();
      };
    this.clipBtn.classList.toggle('hide', state === 'hidden');
    this.clipBtn.disabled = state === 'recording';
    this.clipBtn.innerHTML =
      state === 'recording'
        ? `Saving clip…${percent !== undefined ? ` ${percent}%` : ''}`
        : `${matchMedia('(pointer: coarse)').matches ? 'Share clip' : 'Download clip'} <kbd>D</kbd>`;
  }

  /** Toggle between the bird's-eye and first-person replay; null hides it. */
  replayView(view: 'top' | 'eye' | null, onClick?: () => void) {
    if (onClick) this.onView = onClick;
    this.replayPanel.classList.toggle('hide', view === null);
    if (view) for (const b of this.replayPanel.querySelectorAll<HTMLElement>('[data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === view));
  }

  /** Clip shape: vertical (TikTok, Reels, Shorts) or widescreen. */
  replayFormat(format: 'tall' | 'wide' | null, onClick?: () => void) {
    if (onClick) this.onFormat = onClick;
    if (format) for (const b of this.replayPanel.querySelectorAll<HTMLElement>('[data-f]')) b.setAttribute('aria-pressed', String(b.dataset.f === format));
  }

  replayProgress(frac: number) {
    (this.replayBar.firstChild as HTMLElement).style.transform = `scaleX(${frac})`;
  }

  showPause(on: boolean) {
    this.pauseBtn.classList.toggle('hide', !on);
  }

  setMuted(m: boolean) {
    this.mute.textContent = m ? 'Sound off' : 'Sound on';
  }

  scorebug(spec: MomentSpec, minute: number, forGoals: number, againstGoals: number) {
    const [h, a] = spec.home ? [spec.club, spec.opponent] : [spec.opponent, spec.club];
    const [hg, ag] = spec.home ? [forGoals, againstGoals] : [againstGoals, forGoals];
    this.bug.innerHTML = `
      <span class="ft-team"><b style="background:${h.color}"></b>${esc(h.short)}</span>
      <span class="ft-score">${hg}<i>–</i>${ag}</span>
      <span class="ft-team"><b style="background:${a.color}"></b>${esc(a.short)}</span>
      <span class="ft-min">${minute}′</span>`;
    this.bug.classList.remove('hide');
  }

  hideBug() {
    this.bug.classList.add('hide');
  }

  playing(on: boolean) {
    for (const e of [this.cross, this.timebar]) e.classList.toggle('hide', !on);
    if (!on) {
      this.aimAt(null);
      this.keyTags([]);
      this.prompt(null);
      this.shout(null);
    }
  }

  /** Ring around the crosshair while a lob or a shot is being held. */
  charge(frac: number | null, kind: 'lob' | 'shot') {
    this.chargeEl.classList.toggle('hide', frac === null || frac < 0.05);
    if (frac === null) return;
    this.chargeEl.style.setProperty('--p', `${Math.round(frac * 100)}%`);
    this.chargeEl.classList.toggle('full', frac >= 1);
    this.chargeEl.dataset.kind = kind;
    const label = kind === 'lob' ? (frac >= 1 ? 'Lob' : '') : 'Power';
    const span = this.chargeEl.firstChild as HTMLElement;
    if (span.textContent !== label) span.textContent = label;
  }

  time(frac: number) {
    (this.timebar.firstChild as HTMLElement).style.transform = `scaleX(${Math.max(0, 1 - frac)})`;
  }

  aimAt(at: { x: number; y: number; label: string; hint: string } | null) {
    this.aim.classList.toggle('hide', !at);
    if (!at) return;
    this.aim.style.transform = `translate(${at.x}px, ${at.y}px)`;
    const html = `<b>${esc(at.label)}</b><span>${esc(at.hint)}</span>`;
    if (this.aim.innerHTML !== html) this.aim.innerHTML = html;
  }

  keyTags(tags: { x: number; y: number }[]) {
    this.keys.forEach((k, i) => {
      const t = tags[i];
      k.classList.toggle('hide', !t);
      if (t) k.style.transform = `translate(${t.x}px, ${t.y}px)`;
    });
  }

  prompt(text: string | null) {
    this.lower.classList.toggle('hide', text === null);
    if (text !== null && this.lower.textContent !== text) this.lower.textContent = text;
  }

  shout(text: string | null, calm = false) {
    this.shoutEl.classList.toggle('hide', text === null);
    this.shoutEl.classList.toggle('calm', calm);
    if (text !== null && this.shoutEl.textContent !== text) this.shoutEl.textContent = text;
  }

  intro(spec: MomentSpec, title: string, brief: string, first: boolean) {
    this.card.className = `ft-card ft-intro${first ? ' ft-wide' : ''}`;
    this.card.innerHTML = `
      <div class="ft-strip" style="background:${spec.club.color}"></div>
      <p class="ft-kicker">${spec.minute}′ · ${esc(title)}${spec.note ? ` · <span class="ft-note">${esc(spec.note)}</span>` : ''}</p>
      <p class="ft-brief">${esc(brief)}</p>
      ${first ? `<div class="ft-controls">${controlsHtml()}</div>` : ''}
      <p class="ft-go">Click to step onto the pitch and look around · <kbd>H</kbd> controls</p>`;
  }

  /** The pause menu; with `controls` it shows the controls reference instead (H toggles it). */
  paused(quitLabel: string, onResume: () => void, onQuit: () => void, controls = false) {
    this.pausedArgs = [quitLabel, onResume, onQuit];
    this.pauseControls = controls;
    if (controls) {
      this.card.className = 'ft-card ft-intro ft-paused ft-wide';
      this.card.innerHTML = `<p class="ft-kicker">Paused · Controls</p>
        <div class="ft-controls">${controlsHtml()}</div>
        <div class="ft-menu ft-menu-row">
          <button type="button" class="ft-btn" data-resume>Resume</button>
          <button type="button" class="ft-btn ft-btn-2" data-back>Back</button>
        </div>`;
      this.card.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => this.paused(quitLabel, onResume, onQuit, false);
    } else {
      this.card.className = 'ft-card ft-intro ft-paused';
      this.card.innerHTML = `<p class="ft-kicker">Paused</p>
        <div class="ft-menu">
          <button type="button" class="ft-btn" data-resume>Resume</button>
          <button type="button" class="ft-btn ft-btn-2" data-controls>Controls</button>
          <button type="button" class="ft-btn ft-btn-2" data-quit>${esc(quitLabel)}</button>
        </div>
        <p class="ft-go">P or Esc pauses · H controls</p>`;
      this.card.querySelector<HTMLButtonElement>('[data-controls]')!.onclick = () => this.paused(quitLabel, onResume, onQuit, true);
      this.card.querySelector<HTMLButtonElement>('[data-quit]')!.onclick = onQuit;
    }
    this.card.querySelector<HTMLButtonElement>('[data-resume]')!.onclick = onResume;
  }

  private pausedArgs: [string, () => void, () => void] | null = null;
  private pauseControls = false;

  /** H on the pause menu: flip between the menu and the controls. */
  togglePauseControls() {
    if (this.pausedArgs) this.paused(...this.pausedArgs, !this.pauseControls);
  }

  result(r: MomentResult) {
    const sign = r.ratingDelta >= 0 ? '+' : '−';
    const tone = r.ratingDelta >= 0.15 ? 'up' : r.ratingDelta <= -0.15 ? 'down' : 'flat';
    const s = r.stats;
    const facts = [
      s.scans ? `${s.scans} shoulder check${s.scans === 1 ? '' : 's'}` : '',
      s.passes ? `${s.passesCompleted}/${s.passes} passes` : '',
      s.goals ? 'Goal' : '',
      s.assists ? 'Assist' : '',
      s.keyPasses && !s.assists ? 'Key pass' : '',
      s.tackles ? 'Tackle won' : '',
      s.interceptions ? 'Interception' : '',
      s.turnovers ? 'Possession lost' : '',
    ].filter(Boolean);
    this.card.className = `ft-card ft-result ${tone}`;
    this.card.innerHTML = `
      <p class="ft-kicker">${r.minute}′ · ${esc(KIND_LABEL[r.kind])}</p>
      <p class="ft-summary">${esc(r.summary)}</p>
      <p class="ft-delta"><b>${sign}${Math.abs(r.ratingDelta).toFixed(1)}</b><span>to your match rating</span></p>
      ${facts.length ? `<p class="ft-facts">${facts.map(esc).join(' · ')}</p>` : ''}
      <p class="ft-go">Click or press Enter to continue${r.replayId !== undefined ? ' · R to watch the replay' : ''}</p>`;
    // The prompt appears only once the card accepts input (the engine ignores it for 0.9 s).
    const go = this.card.querySelector<HTMLElement>('.ft-go')!;
    go.style.opacity = '0';
    go.style.transition = 'opacity 0.25s';
    setTimeout(() => (go.style.opacity = '1'), 900);
  }

  /** A short call that outlives the per-frame shouts, e.g. OFFSIDE or DUMMY. */
  flash(text: string, calm = false) {
    const f = document.createElement('div');
    f.className = `ft-shout ft-flash ${calm ? 'calm' : ''}`;
    f.textContent = text;
    this.card.parentElement!.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }

  /** The broadcast goal slab: who scored, when, and the new score. */
  goal(scorer: string, minute: number, score: string, ours: boolean) {
    const g = document.createElement('div');
    g.className = `ft-goal ${ours ? '' : 'against'}`;
    g.innerHTML = `<b>GOAL</b><span>${esc(scorer)} ${minute}′</span><i>${esc(score)}</i>`;
    this.card.parentElement!.appendChild(g);
    setTimeout(() => g.remove(), 2800);
  }

  hideCard() {
    this.card.className = 'ft-card hide';
  }
}
