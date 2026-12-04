import { test, expect, openSettings } from './extension-fixture';

// Based on the user's live ChatGPT diagnostics, including DIL answers and a
// decorative footer outside data-thread-scroll-footer. This is not a live-site test.
for (const theme of ['light', 'dark'] as const) {
  test(`ChatGPT checkpoint: ${theme} answers, footer, composer and sidebar`, async ({ extensionContext }) => {
    await extensionContext.route('https://chatgpt.com/**', route => route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html><style>
        *{box-sizing:border-box}body{margin:0;display:flex;height:100vh;font:16px/1.6 system-ui;color:${theme === 'light' ? '#18181b' : '#f4f4f5'}}
        #root{flex:1;min-width:0}
        .shell-debug-panel-margins{height:100vh;width:100%;background:#eee}
        .shell-frame{position:relative;display:flex;height:100%}
        .shell-frame::before{content:'';position:absolute;inset:0;background:#fff;pointer-events:none}
        aside{width:280px;flex:none;height:100vh;background:#888}body.closed aside{display:none}main{position:relative;flex:1;min-width:0;height:100vh}
        #messages{max-width:700px;margin:100px auto 0}#messages>div{margin-bottom:32px}p{margin:0}
        .native-footer{pointer-events:none;position:absolute;inset: auto 0 0;height:100px}
        .native-footer::before{content:'';position:absolute;inset:0;background-image:linear-gradient(transparent,#fcfcfc)}
        .native-footer::after{content:'';position:absolute;inset:50% 0 0;background:#fcfcfc}
        .native-card{position:relative;z-index:1;pointer-events:auto;max-width:700px;margin:12px auto;background:#fff;color:#18181b;border-radius:24px;padding:12px 24px}
        #toggle-sidebar{color:rgb(128,0,128)}header{position:absolute;top:8px;left:24px}
      </style><body><div id="root"><div class="shell-debug-panel-margins"><div class="shell-frame min-[768px]:before:bg-surface"><aside id="stage-sidebar"></aside><main>
        <header><button id="toggle-sidebar" onclick="document.body.classList.toggle('closed')">Toggle sidebar</button></header>
        <div id="messages">
          <div data-markdown-text-style><div data-dil-response><p id="ordinary-answer">An ordinary assistant answer rendered with the new response container, keeping the wallpaper visible around its text. <code id="native-code" style="color:rgb(185,28,28);background:#fff">native code</code></p></div></div>
          <div class="writing-block-editor"><div class="ProseMirror" contenteditable="true"><p id="writing-answer">An editable assistant writing block also needs reading comfort behind the answer text.</p></div></div>
          <div data-user-message-bubble style="background:rgb(235,224,255);color:rgb(46,28,76);border-radius:24px"><p id="user-message">A user question remains part of the conversation, receiving the same reading comfort as assistant answers.</p></div>
        </div>
        <div class="native-footer footer-checkpoint pointer-events-none absolute inset-x-0 bottom-0">
          <div data-thread-scroll-footer="true"><div class="native-card"><div class="ProseMirror" role="textbox" contenteditable="true" aria-label="Message">Composer text is excluded from conversation comfort.</div></div></div>
        </div>
      </main></div></div></div></body></html>`
    }));
    const settings = await openSettings(extensionContext);
    await settings.getByRole('radio', { name: 'Mist', exact: true }).check();
    const page = await extensionContext.newPage();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('https://chatgpt.com/c/checkpoint');
    await expect(page.locator('.shell-debug-panel-margins')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect.poll(() => page.locator('.shell-frame').evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    await expect(page.locator('#stage-sidebar')).toHaveCSS('background-color', 'rgb(136, 136, 136)');
    const regions = page.locator('.llm-comfort-region');
    for (const id of ['ordinary-answer', 'writing-answer', 'user-message']) {
      await expect.poll(async () => {
        const box = await page.locator(`#${id}`).boundingBox();
        if (!box) return false;
        return regions.evaluateAll((nodes, point) => nodes.some(node => {
          const r = node.getBoundingClientRect();
          return r.left <= point.x && r.right >= point.x && r.top <= point.y && r.bottom >= point.y;
        }), { x: box.x + box.width / 2, y: box.y + box.height / 2 });
      }).toBe(true);
    }
    await expect(page.locator('html')).toHaveAttribute('data-llm-wallpaper-tone', /^(light|dark)$/);
    const tone = await page.locator('html').getAttribute('data-llm-wallpaper-tone');
    const ink = tone === 'dark' ? 'rgb(244, 244, 245)' : 'rgb(24, 24, 27)';
    await expect(page.locator('#ordinary-answer')).toHaveCSS('color', ink);
    await expect(page.locator('#native-code')).toHaveCSS('color', 'rgb(185, 28, 28)');
    await expect(page.locator('[data-user-message-bubble]')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await settings.getByLabel('Reading comfort', { exact: true }).selectOption('off');
    await expect(regions).toHaveCount(0);
    await expect(page.locator('#ordinary-answer')).toHaveCSS('color', ink);
    await expect(page.locator('[data-user-message-bubble]')).toHaveCSS('background-color', 'rgb(235, 224, 255)');
    await expect(page.locator('#user-message')).toHaveCSS('color', 'rgb(46, 28, 76)');
    await settings.getByLabel('Reading comfort', { exact: true }).selectOption('soft');
    await expect(page.locator('[data-user-message-bubble]')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const footer = page.locator('.native-footer');
    const footerPaint = () => footer.evaluate(el => ({
      gradient: getComputedStyle(el, '::before').backgroundImage,
      floor: getComputedStyle(el, '::after').backgroundColor
    }));
    await expect.poll(footerPaint).toEqual({ gradient: 'none', floor: 'rgba(0, 0, 0, 0)' });
    await expect(page.locator('.native-card')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.locator('#toggle-sidebar')).toHaveCSS('color', 'rgb(128, 0, 128)');
    const inputBox = await page.getByRole('textbox', { name: 'Message' }).boundingBox();
    expect(inputBox).not.toBeNull();
    for (const box of await regions.all()) expect((await box.boundingBox())!.y + (await box.boundingBox())!.height).toBeLessThan(inputBox!.y);
    const overlay = page.locator('#llm-wallpaper-overlay');
    for (const [index, left] of [280, 0, 280].entries()) {
      await expect.poll(async () => Math.round((await overlay.boundingBox())!.x)).toBe(left);
      await expect.poll(async () => Math.round((await overlay.boundingBox())!.width)).toBe(1280 - left);
      await expect(overlay).toHaveCSS('background-size', /cover/);
      if (index < 2) await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    }
    await page.locator('#messages').evaluate(el => el.replaceChildren());
    await expect(regions).toHaveCount(0);
    await expect(overlay).toBeAttached();
  });
}
