import { getProvider } from '../providers';
import { CAPTURE_MS, CAPTURE_SIGNAL, EVENT_LIMIT, REPORT_KEY, TESTER_HINT } from './keys';
import { EVENT_CODES, getDiagnosticReport, readWallpaperState, type DiagnosticCode } from './diagnostics';

export function registerTesterWorker() {
  let queue = Promise.resolve();
  chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason !== 'install') return;
    void chrome.storage.local.get(TESTER_HINT).then(values => {
      if (values[TESTER_HINT] === undefined) return chrome.storage.local.set({ [TESTER_HINT]: 'pending' });
    }).catch(() => console.warn('Chatalume tester onboarding could not initialize.'));
  });
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || !sender.url) return;
    const from = new URL(sender.url);
    const editor = from.protocol === 'chrome-extension:' && from.hostname === chrome.runtime.id && from.pathname === '/popup.html';
    const provider = from.protocol === 'https:' && sender.frameId === 0 && sender.tab ? getProvider(from)?.id : undefined;
    const command = message?.type === 'tester-capture' && editor && (message.action === 'start' || message.action === 'stop');
    const event = message?.type === 'tester-diagnostic' && (provider || editor) && EVENT_CODES.includes(message.code);
    if (!command && !event) return;
    const work = queue.then(async () => {
      if (command && message.action === 'start') {
        const started = Date.now();
        const until = started + CAPTURE_MS;
        await chrome.storage.session.set({ [REPORT_KEY]: { started, until, events: [] } });
        await chrome.storage.local.set({ [CAPTURE_SIGNAL]: until });
        return;
      }
      const report = await getDiagnosticReport();
      if (command) {
        await chrome.storage.local.remove(CAPTURE_SIGNAL);
        if (report) await chrome.storage.session.set({ [REPORT_KEY]: { ...report, until: 0 } });
        return;
      }
      if (!report || message.until !== report.until || report.until <= Date.now()) return;
      const code = message.code as DiagnosticCode;
      const wallpaper = code === 'wallpaper-state' ? readWallpaperState(message.wallpaper) : undefined;
      if (code === 'wallpaper-state' && !wallpaper) return;
      const at = Date.now();
      const recent = report.events.at(-1);
      if (recent && at - recent.at < 500 && recent.provider === provider && recent.code === code &&
          JSON.stringify(recent.wallpaper) === JSON.stringify(wallpaper)) return;
      const events = [...report.events, { at, code, provider, wallpaper }].slice(-EVENT_LIMIT);
      await chrome.storage.session.set({ [REPORT_KEY]: { ...report, events } });
    });
    queue = work.catch(() => {});
    void work.then(() => respond({ ok: true }), () => respond({ ok: false }));
    return true;
  });
}
