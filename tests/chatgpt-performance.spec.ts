import { test, expect, openSettings } from './extension-fixture';

test('Long ChatGPT history does not rewrite stable text colors on ordinary page updates', async ({ extensionContext }) => {
  const messages = Array.from({ length: 60 }, (_, index) => `<section ${index % 2 ? 'data-user-message-bubble' : 'data-markdown-text-style'}>${Array.from({ length: 8 }, (_, paragraph) => `<p id="message-${index}-${paragraph}">A stable conversation paragraph includes ordinary text and <code style="color:#b91c1c">native code</code> followed by more conversation text.</p>`).join('')}</section>`).join('');
  await extensionContext.route('https://chatgpt.com/**', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><style>
    body{margin:0}main{height:800px;overflow:hidden}.thread-scroll-container{height:800px;overflow:auto}section{max-width:700px;margin:24px auto}p{font:16px/1.6 system-ui}code{font:14px monospace}
    </style><body><main><div class="thread-scroll-container">${messages}</div></main><div id="native-status"></div></body></html>` }));
  const settings = await openSettings(extensionContext);
  await settings.getByRole('radio', { name: 'Dusk', exact: true }).check();
  const page = await extensionContext.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('https://chatgpt.com/c/performance');
  await page.locator('.thread-scroll-container').evaluate(el => el.scrollTop = el.scrollHeight);
  await expect(page.locator('html')).toHaveAttribute('data-llm-wallpaper-tone', 'dark');
  await expect(page.locator('#message-59-7')).toHaveAttribute('data-llm-wallpaper-ink', '');
  await page.evaluate(async () => {
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    (window as any).contrastWrites = 0;
    (window as any).contrastObserver = new MutationObserver(records => {
      (window as any).contrastWrites += records.filter(record => record.attributeName === 'data-llm-wallpaper-ink' || record.attributeName === 'data-llm-wallpaper-native-code').length;
    });
    (window as any).contrastObserver.observe(document.body, { attributes: true, subtree: true });
    for (let index = 0; index < 10; index++) {
      document.getElementById('native-status')!.style.opacity = String(index % 2);
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }
  });
  expect(await page.evaluate(() => (window as any).contrastWrites)).toBe(0);
  await page.evaluate(() => (window as any).contrastObserver.disconnect());
  expect(await page.locator('[data-llm-wallpaper-ink]').count()).toBeLessThan(480);
  await page.locator('.thread-scroll-container').evaluate(el => el.scrollTop = 0);
  await expect(page.locator('#message-0-0')).toHaveAttribute('data-llm-wallpaper-ink', '');
  await expect(page.locator('#message-0-0')).toHaveCSS('color', 'rgb(244, 244, 245)');
  await expect(page.locator('#message-0-0 code')).toHaveCSS('color', 'rgb(185, 28, 28)');
  await expect.poll(async () => {
    const box = await page.locator('#message-0-0').boundingBox();
    if (!box) return false;
    return page.locator('.llm-comfort-region').evaluateAll((nodes, point) => nodes.some(node => {
      const r = node.getBoundingClientRect();
      return r.left <= point.x && r.right >= point.x && r.top <= point.y && r.bottom >= point.y;
    }), { x: box.x + 12, y: box.y + box.height / 2 });
  }).toBe(true);
  await settings.getByLabel('Enable wallpaper', { exact: true }).uncheck();
  await expect(page.locator('[data-llm-wallpaper-ink], [data-llm-wallpaper-native-code]')).toHaveCount(0);
});

test('Writing editors do not enter an attribute repair loop with automatic ink', async ({ extensionContext }) => {
  await extensionContext.route('https://chatgpt.com/**', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html><style>
      body{margin:0}main{height:800px;overflow:auto}
      .writing-block-editor{margin:40px auto;width:700px}
    </style><body><main>
      <div class="writing-block-editor"><div class="ProseMirror" contenteditable="true"><p>Editable answer</p></div></div>
      <section data-markdown-text-style><p>Ordinary answer</p></section>
    </main></body></html>`
  }));
  const settings = await openSettings(extensionContext);
  await settings.getByRole('radio', { name: 'Dusk', exact: true }).check();
  const page = await extensionContext.newPage();
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const editor = document.querySelector('.writing-block-editor .ProseMirror')!;
      (window as any).editorResets = 0;
      new MutationObserver(records => {
        if (!records.some(record => record.type === 'attributes' && record.target !== editor)) return;
        (window as any).editorResets++;
        editor.innerHTML = '<p>Editable answer</p>';
      }).observe(editor, { subtree: true, attributes: true });
    }, { once: true });
  });
  await page.goto('https://chatgpt.com/c/editor-performance');
  await expect(page.locator('html')).toHaveAttribute('data-llm-wallpaper-tone', 'dark');
  await expect(page.locator('main [data-markdown-text-style] p')).toHaveAttribute('data-llm-wallpaper-ink', '');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as any).editorResets)).toBe(0);
  await expect(page.locator('.ProseMirror [data-llm-wallpaper-ink]')).toHaveCount(0);
});
