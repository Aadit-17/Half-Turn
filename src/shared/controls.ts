// The controls reference: one list, shown on the first intro card, in the pause menu (H) and from
// the title and inner screens (the Controls link opens it as a sheet).
import './controls.css';

type Row = [keys: string[], action: string];
interface Group {
  title: string;
  rows: Row[];
}

export const CONTROLS: Group[] = [
  {
    title: 'Moving',
    rows: [
      [['Mouse'], 'Look around: check your shoulder before the ball arrives'],
      [['W A S D'], 'Move'],
      [['Shift'], 'Sprint'],
    ],
  },
  {
    title: 'On the ball',
    rows: [
      [['Click'], "Pass to the teammate you're facing"],
      [['Right-click', 'E'], 'Through ball into his run'],
      [['Hold click'], 'Lofted pass'],
      [['Space'], 'Shoot: hold for power, look up to lift it'],
      [['1–4'], 'Pass to a tagged teammate'],
    ],
  },
  {
    title: 'Ball on its way to you',
    rows: [
      [['Any pass'], 'Pressed before it arrives, it is played first time'],
      [['F'], 'Let it run through to the man behind you'],
    ],
  },
  {
    title: 'Off the ball',
    rows: [[['Click', 'Space'], 'Tackle']],
  },
  {
    title: 'Match',
    rows: [
      [['P', 'Esc'], 'Pause'],
      [['H'], 'These controls'],
      [['R'], 'On a result: watch the replay'],
      [['V', 'F', 'D'], 'In a replay: view, clip shape, download clip'],
    ],
  },
];

const keys = (k: string[]) => k.map((x) => `<kbd>${x}</kbd>`).join('<span class="ct-or">/</span>');

/** The reference as markup; styled by controls.css wherever it is placed. */
export function controlsHtml(): string {
  return `<div class="ct-list">${CONTROLS.map(
    (g) => `<section class="ct-group">
      <h3 class="ct-head">${g.title}</h3>
      <dl>${g.rows.map(([k, a]) => `<div class="ct-row"><dt>${keys(k)}</dt><dd>${a}</dd></div>`).join('')}</dl>
    </section>`,
  ).join('')}</div>`;
}

/** Opens the reference as a sheet over the menus; resolves when it is closed. */
export function openControls(): Promise<void> {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'ct-backdrop';
    root.innerHTML = `
      <div class="ct-sheet" role="dialog" aria-modal="true" aria-labelledby="ct-title">
        <p class="ct-small">ADMIT ONE · HOW TO PLAY</p>
        <h2 class="ct-title" id="ct-title">Controls</h2>
        ${controlsHtml()}
        <button type="button" class="ct-close" aria-label="Close">Close <kbd>Esc</kbd></button>
      </div>`;
    document.body.appendChild(root);
    const before = document.activeElement as HTMLElement | null;
    const btn = root.querySelector<HTMLButtonElement>('.ct-close')!;
    btn.focus();
    const close = () => {
      removeEventListener('keydown', onKey, true);
      root.remove();
      before?.focus?.();
      resolve();
    };
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.key === 'Enter' || e.key.toLowerCase() === 'h') {
        e.preventDefault();
        close();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        btn.focus();
      }
    };
    addEventListener('keydown', onKey, true);
    root.addEventListener('mousedown', (e) => e.stopPropagation());
    root.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === root || (e.target as HTMLElement).closest('.ct-close')) close();
    });
  });
}
