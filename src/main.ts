import './styles/tokens.css';

// Half-Turn needs a mouse and keyboard. Phones and touch-only tablets get a page that sends the link
// to a computer instead, and never download the engine or the player models.
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

if (touchOnly) {
  const { showDesktopOnly } = await import('./mobile');
  showDesktopOnly(document.getElementById('ui')!);
} else {
  const [{ createEngine }, { startSeasonApp }] = await Promise.all([import('./engine/engine'), import('./season/app')]);
  const engine = createEngine(document.getElementById('stage')!, document.getElementById('hud')!);
  startSeasonApp(document.getElementById('ui')!, engine);
}
