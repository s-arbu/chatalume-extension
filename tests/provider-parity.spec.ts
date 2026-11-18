import { test, expect, openSettings } from './extension-fixture';

for (const provider of ['claude', 'chatgpt'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`${provider}: ${theme} newer layout binds crop and protects assistant answers`, async ({ extensionContext }, testInfo) => {
    const url = provider === 'claude' ? 'https://claude.ai/chat/example' : 'https://chatgpt.com/c/example';
    const user = provider === 'claude' ? '<div data-user-message-bubble="true">A short user question</div>' : '<section data-turn="user">A short user question</section>';
    const answer = provider === 'claude' ? '<div class="standard-markdown"><p class="font-claude-response-body">An assistant answer with several readable lines. The original wallpaper stays visible outside the answer.</p></div>' : '<section data-conversation-role="assistant"><div class="markdown prose"><p>An assistant answer with several readable lines. The original wallpaper stays visible outside the answer.</p></div></section>';
    const composer = provider === 'claude' ? '<form class="native-composer" data-testid="chat-input"><div class="ProseMirror" contenteditable="true" role="textbox" aria-label="Message"></div></form>' : '<form class="native-composer"><div id="prompt-textarea" contenteditable="true" role="textbox" aria-label="Message"></div></form>';
    await extensionContext.route(`${new URL(url).origin}/**`, route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><style>
      :root{color-scheme:light dark}body{margin:0;font:16px/1.6 system-ui;color:light-dark(#18181b,#f4f4f5)}main{display:flex;width:100vw;height:100vh}aside{width:280px;flex:none;background:light-dark(#fafafa,#18181b)}body.compact aside{width:64px}body.closed aside{display:none}body.mobile aside{position:absolute;z-index:20}.workspace{flex:1;min-width:0;height:100%;position:relative}.messages{height:65%;overflow:auto;padding:80px 60px 0}.messages>div,.messages>section{max-width:600px;margin:0 auto 40px}p{margin:0}.bottom{position:absolute;bottom:0;width:100%;padding:24px;background:light-dark(#fff,#18181b)}.native-composer{max-width:600px;margin:auto;border-radius:20px;background:light-dark(#fff,#18181b);padding:16px;border:1px solid #888}.ProseMirror,#prompt-textarea{min-height:48px}nav button{display:block;margin:8px}
      </style><body><main><aside class="dframe-sidebar" aria-label="Sidebar"><nav><button id="compact">Compact</button><button id="close">Close</button><button id="mobile">Overlay</button></nav></aside><div class="workspace"><div class="messages">${user}${answer}</div><div class="bottom @container/composer">${composer}</div></div></main><script>for(const [id,cls] of [['compact','compact'],['close','closed'],['mobile','mobile']])document.getElementById(id).onclick=()=>document.body.classList.toggle(cls)</script></body></html>` }));
    const settings = await openSettings(extensionContext);
    await settings.getByRole('radio', { name: 'Dusk', exact: true }).check();
    const page = await extensionContext.newPage(); await page.emulateMedia({ colorScheme: theme }); await page.setViewportSize({width:1280,height:800}); await page.goto(url);
    const regions = page.locator('#llm-reading-comfort .llm-comfort-region');
    await expect(regions).toHaveCount(2);
    const answerBox = await page.locator(provider === 'claude' ? '.standard-markdown' : '[data-conversation-role="assistant"]').boundingBox();
    expect((await regions.nth(1).boundingBox())!.y).toBeLessThan(answerBox!.y + 8);
    await expect(regions.nth(1)).toHaveCSS('backdrop-filter', 'blur(20px)');
    if(provider === 'claude') {
      for(const [cls,left] of [['',280],['compact',64],['closed',0],['mobile',0]] as const) {
        await page.locator('body').evaluate((el,cls)=>{el.setAttribute('class',cls);},cls);
        await expect.poll(async()=>Math.round((await page.locator('#llm-wallpaper-overlay').boundingBox())!.x)).toBe(left);
        await expect.poll(async()=>Math.round((await page.locator('#llm-wallpaper-overlay').boundingBox())!.width)).toBe(1280-left);
      }
      await page.locator('body').evaluate(el=>{el.setAttribute('class','');});
    } else {
      await expect(page.locator('.bottom')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
      await expect(page.locator('.native-composer')).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    }
    await page.screenshot({path:testInfo.outputPath(`${provider}-${theme}-parity.png`)});
    await settings.getByLabel('Reading comfort',{exact:true}).selectOption('off');await expect(regions).toHaveCount(0);
    await settings.getByLabel('Enable wallpaper',{exact:true}).uncheck();await expect(page.locator('#llm-wallpaper-overlay')).toHaveCount(0);
  });
}
