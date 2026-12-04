import { CAPTURE_SIGNAL, CAPTURE_MS } from './keys';
import { sendDiagnostic, type DiagnosticCode, type WallpaperState } from './diagnostics';

export function createTesterCapture(readState: () => WallpaperState) {
  let until = 0;
  let timer = 0;
  let stopTimer = 0;
  let currentOverlay: Element | null = null;
  let lastState = '';
  let disposed = false;
  let receivedChange = false;
  const resize = new ResizeObserver(refresh);
  function syncOverlay() {
    const next = document.getElementById('llm-wallpaper-overlay');
    if (next === currentOverlay) return;
    resize.disconnect();
    currentOverlay = next;
    if (next) resize.observe(next);
  }
  function track(code: DiagnosticCode) { sendDiagnostic(until, code); }
  function refresh() {
    if (until <= Date.now() || timer) return;
    timer = window.setTimeout(() => {
      timer = 0;
      if (until <= Date.now() || document.hidden) return;
      syncOverlay();
      const state = readState();
      const key = JSON.stringify(state);
      if (key === lastState) return;
      lastState = key;
      sendDiagnostic(until, 'wallpaper-state', state);
    }, 250);
  }
  function setUntil(value: unknown) {
    until = typeof value === 'number' && value > Date.now() && value <= Date.now() + CAPTURE_MS ? value : 0;
    resize.disconnect();
    currentOverlay = null;
    lastState = '';
    window.clearTimeout(timer);
    timer = 0;
    window.clearTimeout(stopTimer);
    document.removeEventListener('visibilitychange', refresh);
    if (!until) return;
    stopTimer = window.setTimeout(() => setUntil(0), Math.max(0, until - Date.now()));
    document.addEventListener('visibilitychange', refresh);
    refresh();
  }
  function changed(changes: Record<string, chrome.storage.StorageChange>, area: string) {
    if (area !== 'local' || !changes[CAPTURE_SIGNAL]) return;
    receivedChange = true;
    setUntil(changes[CAPTURE_SIGNAL].newValue);
  }
  chrome.storage.onChanged.addListener(changed);
  void chrome.storage.local.get(CAPTURE_SIGNAL).then(values => {
    if (!disposed && !receivedChange) setUntil(values[CAPTURE_SIGNAL]);
  }).catch(() => {});
  return { refresh, track, destroy() {
    disposed = true;
    setUntil(0);
    try { chrome.storage.onChanged.removeListener(changed); } catch { /* Extension reloaded. */ }
  } };
}
