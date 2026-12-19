// The save sheet for share cards: a preview with Download, Copy image and Share, rather than a file
// landing in Downloads unasked. (Clips download directly: browsers can't put video on the clipboard.)
import './sharesheet.css';

export interface ShareItem {
  blob: Blob;
  name: string;
  title: string;
}

const SHARE_TEXT = () => `Be the 8. Find the pass. Play Half-Turn free: ${location.origin}`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Opens the sheet; resolves when it is closed. */
export function openShareSheet(item: ShareItem): Promise<void> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(item.blob);
    const file = new File([item.blob], item.name, { type: item.blob.type });
    const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
    const sizeMb = (item.blob.size / 1e6).toFixed(1);

    const root = document.createElement('div');
    root.className = 'ss-backdrop';
    root.innerHTML = `
      <div class="ss-sheet" role="dialog" aria-modal="true" aria-labelledby="ss-title">
        <p class="ss-small">ADMIT ONE · CARD · ${sizeMb} MB</p>
        <h2 class="ss-title" id="ss-title">${esc(item.title)}</h2>
        <div class="ss-preview"><img src="${url}" alt="Preview of your share card"></div>
        <div class="ss-actions">
          <button type="button" class="ss-btn ss-go" data-a="download">Download</button>
          ${canCopyImage ? '<button type="button" class="ss-btn" data-a="copy">Copy image</button>' : ''}
          ${canShare ? '<button type="button" class="ss-btn" data-a="share">Share…</button>' : ''}
        </div>
        <p class="ss-status" role="status" aria-live="polite"></p>
        <button type="button" class="ss-close" data-a="close" aria-label="Close">Close <kbd>Esc</kbd></button>
      </div>`;
    document.body.appendChild(root);
    const status = root.querySelector<HTMLElement>('.ss-status')!;
    const say = (s: string) => (status.textContent = s);
    const before = document.activeElement as HTMLElement | null;
    root.querySelector<HTMLButtonElement>('.ss-go')!.focus();

    const close = () => {
      removeEventListener('keydown', onKey, true);
      root.remove();
      URL.revokeObjectURL(url);
      before?.focus?.();
      resolve();
    };
    // The game listens for keys on the window too; while the sheet is open it gets them first.
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const btns = [...root.querySelectorAll<HTMLButtonElement>('button')];
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        const next = (i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length;
        btns[next].focus();
        e.preventDefault();
      }
    };
    addEventListener('keydown', onKey, true);
    // Stop clicks reaching the game underneath (a click closes a replay).
    root.addEventListener('mousedown', (e) => e.stopPropagation());
    root.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (e.target === root) return close();
      const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
      try {
        if (a === 'close') close();
        else if (a === 'download') {
          const link = document.createElement('a');
          link.href = url;
          link.download = item.name;
          link.click();
          say('Saved to your downloads.');
        } else if (a === 'copy') {
          // Clipboard images must be PNG.
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': item.blob })]);
          say('Image copied. Paste it anywhere.');
        } else if (a === 'share') {
          await navigator.share({ files: [file], title: 'Half-Turn', text: SHARE_TEXT() });
          say('Shared.');
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') say('That didn’t work here. Try Download instead.');
      }
    });
  });
}

