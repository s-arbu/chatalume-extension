import { TESTER_HINT } from './keys';

export function mountTesterHint(
  root: ShadowRoot,
  host: HTMLElement,
  more: HTMLButtonElement,
  openEditor: () => Promise<boolean>,
) {
  const card = document.createElement('section');
  card.className = 'panel tester-hint';
  card.setAttribute('aria-labelledby', 'tester-hint-title');
  card.hidden = true;
  card.innerHTML = `
    <h2 id="tester-hint-title">Make this chat yours</h2>
    <p>Use the switch to pause wallpaper on this site. Open the three-dot menu for Reading comfort.</p>
    <button type="button" class="tester-choose">Choose a wallpaper</button>
    <button type="button" class="tester-dismiss">Got it</button>
    <p role="status" class="tester-status"></p>
  `;
  root.append(card);
  const choose = card.querySelector<HTMLButtonElement>('.tester-choose')!;
  const done = card.querySelector<HTMLButtonElement>('.tester-dismiss')!;
  const status = card.querySelector<HTMLElement>('.tester-status')!;
  let pending = false;
  let receivedChange = false;
  let disposed = false;
  let busy = false;
  let wallpaperSelected: boolean | undefined;

  function update(hasWallpaper = choose.hidden === true) {
    if (wallpaperSelected !== hasWallpaper) {
      wallpaperSelected = hasWallpaper;
      choose.hidden = hasWallpaper;
      card.querySelector('p')!.textContent = hasWallpaper
        ? 'Use the switch to pause wallpaper on this site. Open the three-dot menu for Reading comfort.'
        : 'Choose a preset or use your own image. You can pause it from this switch.';
      done.textContent = hasWallpaper ? 'Got it' : 'Dismiss';
    }
    const hide = !pending || host.hidden || document.hidden || more.getAttribute('aria-expanded') === 'true';
    if (hide && !card.hidden && card.contains(root.activeElement)) more.focus();
    if (card.hidden !== hide) card.hidden = hide;
  }
  function sync() { update(); }
  function storageChanged(changes: Record<string, chrome.storage.StorageChange>, area: string) {
    if (area !== 'local' || !changes[TESTER_HINT]) return;
    receivedChange = true;
    pending = changes[TESTER_HINT].newValue === 'pending';
    sync();
  }
  async function dismiss(open: boolean) {
    if (busy) return;
    busy = true;
    try {
      if (open && !await openEditor()) {
        status.textContent = 'Could not open settings. Try the Chatalume toolbar button.';
        return;
      }
      await chrome.storage.local.set({ [TESTER_HINT]: 'dismissed' });
      pending = false;
      sync();
    } catch { status.textContent = 'Could not save your choice. Try again.'; }
    finally { busy = false; }
  }
  choose.addEventListener('click', event => { if (event.isTrusted) void dismiss(true); });
  done.addEventListener('click', event => { if (event.isTrusted) void dismiss(false); });
  card.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    void dismiss(false);
  });
  chrome.storage.onChanged.addListener(storageChanged);
  document.addEventListener('visibilitychange', sync);
  void chrome.storage.local.get(TESTER_HINT).then(values => {
    if (disposed || receivedChange) return;
    pending = values[TESTER_HINT] === 'pending';
    sync();
  }).catch(() => {});

  return { update, destroy() {
    disposed = true;
    try { chrome.storage.onChanged.removeListener(storageChanged); } catch { /* Extension reloaded. */ }
    document.removeEventListener('visibilitychange', sync);
    card.remove();
  } };
}
