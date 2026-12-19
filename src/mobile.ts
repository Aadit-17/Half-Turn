// The page touch-only devices see: a matchday ticket that explains the game is played on a computer
// and helps the visitor send themselves the link.
import './mobile.css';

export function showDesktopOnly(root: HTMLElement): void {
  const url = location.origin + '/';
  const canShare = typeof navigator.share === 'function';
  root.innerHTML = `
    <main class="mo">
      <article class="mo-ticket">
        <p class="mo-small">ADMIT ONE · STAND B · ROW 8 · SEAT 8</p>
        <h1 class="mo-logo">HALF-TURN</h1>
        <p class="mo-lead">A first-person football game about passing. Be the 8: look before the ball arrives, then choose.</p>
        <div class="mo-gate">
          <p class="mo-note">You play with a mouse and keyboard, so open it on a computer to take your seat.</p>
          <p class="mo-stamp" aria-hidden="true">DESKTOP<br>ENTRY</p>
        </div>
        <div class="mo-tear" aria-hidden="true"></div>
        <div class="mo-actions">
          ${canShare ? '<button type="button" class="mo-btn mo-go" data-a="share">Send me the link</button>' : ''}
          <button type="button" class="mo-btn ${canShare ? '' : 'mo-go'}" data-a="copy">Copy link</button>
        </div>
        <p class="mo-status" role="status" aria-live="polite"></p>
        <p class="mo-url">${url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</p>
      </article>
    </main>`;
  const status = root.querySelector<HTMLElement>('.mo-status')!;
  root.addEventListener('click', async (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    try {
      if (a === 'share') {
        await navigator.share({ title: 'Half-Turn', text: 'Half-Turn: be the 8. Play it on a computer.', url });
      } else if (a === 'copy') {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Link copied. Open it on your computer.';
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') status.textContent = `Couldn't do that here. The address is ${url}`;
    }
  });
}
