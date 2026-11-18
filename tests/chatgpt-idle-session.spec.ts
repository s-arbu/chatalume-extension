import { test, expect, openSettings } from './extension-fixture';

test('Cached hidden transcripts stay untouched and visited message tracking remains bounded', async ({ extensionContext }) => {
  const messages = Array.from({ length: 160 }, (_, index) => `<section data-markdown-text-style><p id="turn-${index}">A long conversation has readable text with <code style="color:#b91c1c">native code</code> and a stable ending.</p></section>`).join('');
  await extensionContext.route('https://chatgpt.com/**', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><style>
    body{margin:0}main{height:800px;overflow:auto}section{max-width:700px;margin:24px auto}p{font:16px/1.6 system-ui}
    </style><body><main>${messages}<div id="cached" style="display:none">${messages.replaceAll('id="turn-', 'id="cached-turn-')}</div></main></body></html>` }));
  const settings = await openSettings(extensionContext);
  await settings.getByRole('radio', { name: 'Dusk', exact: true }).check();
  const page = await extensionContext.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('https://chatgpt.com/c/idle-session');
  await expect(page.locator('#turn-0')).toHaveAttribute('data-llm-wallpaper-ink', '');
  await expect(page.locator('#cached [data-llm-wallpaper-ink], #cached [data-llm-wallpaper-native-code]')).toHaveCount(0);
  for (let index = 0; index <= 12; index++) {
    await page.locator('main').evaluate(async (el, fraction) => {
      el.scrollTop = (el.scrollHeight - el.clientHeight) * fraction;
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, index / 12);
  }
  await expect(page.locator('#turn-159')).toHaveAttribute('data-llm-wallpaper-ink', '');
  await expect.poll(() => page.locator('[data-llm-wallpaper-ink]').count()).toBeLessThan(40);
  await expect.poll(() => page.locator('[data-llm-wallpaper-native-code]').count()).toBeLessThan(40);
  await page.locator('main').evaluate(el => el.scrollTop = 0);
  await expect(page.locator('#turn-0')).toHaveCSS('color', 'rgb(244, 244, 245)');
  await expect(page.locator('#turn-0 code')).toHaveCSS('color', 'rgb(185, 28, 28)');
  await expect(page.locator('.llm-comfort-region')).not.toHaveCount(0);
});
