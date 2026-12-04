import { getDiagnosticReport } from './diagnostics';
import { REPORT_KEY } from './keys';

export function mountTesterDiagnostics(support: HTMLElement) {
  const section = document.createElement('details');
  section.className = 'tester-diagnostics';
  section.innerHTML = `
    <summary>Tester diagnostics</summary>
    <p>Capture wallpaper events for five minutes while you reproduce an issue. The report stays in this browser session until you share it.</p>
    <button class="btn btn-secondary" type="button" data-capture>Start capture</button>
    <button class="btn btn-secondary" type="button" data-preview>Preview report</button>
    <div data-report hidden>
      <label for="tester-report">Diagnostic report</label>
      <textarea id="tester-report" rows="8" readonly></textarea>
      <button class="btn btn-secondary" type="button" data-copy>Copy report</button>
    </div>
    <p role="status" data-status></p>
  `;
  support.append(section);
  const capture = section.querySelector<HTMLButtonElement>('[data-capture]')!;
  const preview = section.querySelector<HTMLButtonElement>('[data-preview]')!;
  const reportPanel = section.querySelector<HTMLElement>('[data-report]')!;
  const reportText = section.querySelector<HTMLTextAreaElement>('textarea')!;
  const copy = section.querySelector<HTMLButtonElement>('[data-copy]')!;
  const status = section.querySelector<HTMLElement>('[data-status]')!;
  let expiry = 0;
  let until = 0;
  let busy = false;

  async function render() {
    const report = await getDiagnosticReport();
    until = report?.until ?? 0;
    capture.textContent = until > Date.now() ? 'Stop capture' : 'Start capture';
    preview.disabled = !report;
    window.clearTimeout(expiry);
    if (until > Date.now()) expiry = window.setTimeout(() => { void refresh(); }, until - Date.now());
  }
  async function refresh() {
    try { await render(); }
    catch { status.textContent = 'Diagnostic storage is unavailable. Reopen settings and try again.'; }
  }
  capture.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    capture.setAttribute('aria-disabled', 'true');
    const starting = until <= Date.now();
    try {
      const response = await chrome.runtime.sendMessage({ type: 'tester-capture', action: starting ? 'start' : 'stop' });
      if (!response?.ok) throw new Error();
      if (reportPanel.contains(document.activeElement)) capture.focus();
      reportPanel.hidden = true;
      status.textContent = starting ? 'Capture started. Reproduce the issue in your chat tab, then return here.' : 'Capture stopped. You can preview the report.';
      await render();
    } catch { status.textContent = 'Could not change capture state. Try again.'; }
    finally { busy = false; capture.removeAttribute('aria-disabled'); }
  });
  preview.addEventListener('click', async () => {
    try {
      const report = await getDiagnosticReport();
      if (!report) return;
      const version = chrome.runtime.getManifest().version;
      reportText.value = JSON.stringify({ edition: 'tester', version, started: new Date(report.started).toISOString(), events: report.events.map(({ at, ...event }) => ({ ...event, elapsedMs: at - report.started })) }, null, 2);
      reportPanel.hidden = false;
      reportText.focus();
      status.textContent = 'Review the report before sharing. Preview again to include newer events.';
    } catch { status.textContent = 'Could not read the report. Try again.'; }
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(reportText.value);
      status.textContent = 'Report copied.';
    } catch {
      reportText.focus();
      reportText.select();
      status.textContent = 'Use your browser’s copy command to copy the selected report.';
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes[REPORT_KEY] && !busy) void refresh();
  });
  void refresh();
}
