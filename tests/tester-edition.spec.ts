import type { DiagnosticReport } from '../src/tester/diagnostics';
import { test, expect, openSettings } from './extension-fixture';

const tester = process.env.CHATALUME_TESTER_TEST === '1';

async function mockChats(context: Parameters<typeof openSettings>[0]) {
  for (const host of ['chatgpt.com', 'claude.ai', 'gemini.google.com']) {
    await context.route(`https://${host}/**`, route => route.fulfill({ contentType: 'text/html', body:
      '<style>body{margin:0}main{height:100vh}</style><main><p>Example chat</p><textarea aria-label="Message"></textarea></main>' }));
  }
}

test('The regular edition has no tester hint or report controls', async ({ extensionContext }) => {
  test.skip(tester, 'Regular edition only');
  await mockChats(extensionContext);
  const settings = await openSettings(extensionContext);
  await expect(settings.getByText('Tester diagnostics')).toHaveCount(0);
  const chat = await extensionContext.newPage();
  await chat.goto('https://chatgpt.com');
  await expect(chat.locator('#llm-wallpaper-controls')).toBeAttached();
  await expect(chat.locator('.tester-hint')).toHaveCount(0);
});

test.describe('Tester Edition', () => {
  test.skip(!tester, 'Build and run with bun run test:tester');

  test('Fresh install offers setup and dismisses permanently across providers', async ({ extensionContext }) => {
    await mockChats(extensionContext);
    const chat = await extensionContext.newPage();
    await chat.goto('https://chatgpt.com');
    const hint = chat.getByRole('region', { name: 'Make this chat yours' });
    await expect(hint).toBeVisible();
    await expect(hint.getByRole('button', { name: 'Choose a wallpaper' })).toBeVisible();
    const newEditor = extensionContext.waitForEvent('page', { predicate: async page => {
      await page.waitForURL(/\/popup\.html/);
      return true;
    } });
    await hint.getByRole('button', { name: 'Choose a wallpaper' }).click();
    const editor = await newEditor;
    await expect(editor).toHaveURL(/#provider=chatgpt$/);
    await expect(editor.getByRole('heading', { name: 'Make your AI workspace yours' })).toBeVisible();
    await expect.poll(() => editor.evaluate(async () => (await chrome.storage.local.get('chatalume_tester_hint')).chatalume_tester_hint)).toBe('dismissed');
    await editor.getByRole('radio', { name: 'Dusk', exact: true }).check();
    await chat.bringToFront();
    await chat.reload();
    await expect(chat.locator('#llm-wallpaper-overlay')).toBeAttached();
    await expect(hint).toBeHidden();
    const gemini = await extensionContext.newPage();
    await gemini.goto('https://gemini.google.com/app');
    await expect(gemini.locator('#llm-wallpaper-controls')).toBeAttached();
    await expect(gemini.getByRole('region', { name: 'Make this chat yours' })).toBeHidden();
  });

  test('Escape dismisses the hint from within it and restores focus', async ({ extensionContext }) => {
    await mockChats(extensionContext);
    const settings = await openSettings(extensionContext);
    await settings.getByRole('radio', { name: 'Dusk', exact: true }).check();
    const chat = await extensionContext.newPage();
    await chat.setViewportSize({ width: 360, height: 640 });
    await chat.goto('https://claude.ai/new');
    const hint = chat.getByRole('region', { name: 'Make this chat yours' });
    const done = hint.getByRole('button', { name: 'Got it' });
    await expect(done).toBeVisible();
    await done.press('Escape');
    await expect(hint).toBeHidden();
    await expect(chat.getByRole('button', { name: 'Wallpaper quick controls' })).toBeFocused();
    await expect.poll(() => settings.evaluate(async () => (await chrome.storage.local.get('chatalume_tester_hint')).chatalume_tester_hint)).toBe('dismissed');
  });

  test('Diagnostics capture only after opt-in and strip private fields', async ({ extensionContext }) => {
    await mockChats(extensionContext);
    const settings = await openSettings(extensionContext);
    await settings.getByRole('radio', { name: 'Dusk', exact: true }).check();
    await settings.getByText('Tester diagnostics', { exact: true }).click();
    const preview = settings.getByRole('button', { name: 'Preview report' });
    await expect(preview).toBeDisabled();
    const chat = await extensionContext.newPage();
    await chat.goto('https://chatgpt.com/c/private-route-marker');
    await expect(chat.locator('#llm-wallpaper-overlay')).toBeAttached();
    await settings.getByRole('button', { name: 'Start capture' }).click();
    await expect(settings.getByRole('button', { name: 'Stop capture' })).toBeVisible();
    await chat.bringToFront();
    await expect.poll(() => settings.evaluate(async () => ((await chrome.storage.session.get('chatalume_tester_report')).chatalume_tester_report as DiagnosticReport | undefined)?.events.length)).toBeGreaterThan(0);
    await settings.evaluate(async () => {
      const { chatalume_tester_report: report } = await chrome.storage.session.get('chatalume_tester_report');
      await chrome.runtime.sendMessage({ type: 'tester-diagnostic', code: 'wallpaper-state', until: (report as DiagnosticReport).until, wallpaper: {
        state: 'active', theme: 'dark', fit: 'cover', styleLoaded: true, viewport: [800, 600], overlay: [0,800,600],
        url: 'https://chatgpt.com/c/private-route-marker', prompt: 'private-prompt-marker'
      } });
    });
    await settings.getByRole('button', { name: 'Stop capture' }).click();
    await expect(settings.getByRole('button', { name: 'Start capture' })).toBeVisible();
    await preview.click();
    const text = await settings.getByRole('textbox', { name: 'Diagnostic report' }).inputValue();
    const report = JSON.parse(text);
    expect(report.edition).toBe('tester');
    expect(report.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'wallpaper-state', provider: 'chatgpt' }),
      expect.objectContaining({ wallpaper: expect.objectContaining({ viewport: [800, 600] }) })
    ]));
    expect(text).not.toContain('private-route-marker');
    expect(text).not.toContain('private-prompt-marker');
    expect(text).not.toContain('data:image');
  });
});
