// Local synthetic source-level regression probe. No build and no user browser session.
// Requires Node with stripTypeScriptTypes and an installed Playwright Chromium.
// Wallpaper analysis is stubbed to isolate rendering/observer costs.
const fs=require('fs');const {stripTypeScriptTypes}=require('node:module');
const {chromium}=require('@playwright/test');
const root=require('node:path').resolve(__dirname,'../..');
function source(file,name){let s=stripTypeScriptTypes(fs.readFileSync(root+'/'+file,'utf8'),{mode:'strip'}).replace(/^import .*;\s*$/gm,'').replace(/export /g,'');return `(function(){${s}\nwindow.${name}=${name};})();`}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {})});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const css=['public/providers/chatgpt.css','public/providers/reading-comfort.css','public/providers/wallpaper-contrast.css'].map(f=>fs.readFileSync(root+'/'+f,'utf8')).join('\n');
 const group=(label,count)=>Array.from({length:count},(_,i)=>`<section data-markdown-text-style style="margin:16px auto;max-width:700px"><p>${label} ${i}: a long conversation with <code style="color:#b91c1c">native code</code> and readable conversation text.</p></section>`).join('');
 await page.setContent(`<style>${css}body{margin:0}main{height:800px;overflow:auto}#llm-wallpaper-overlay{width:1280px;height:800px}p{font:16px/1.6 system-ui}</style><main><div id="visible">${group('Visible',12)}</div><div id="archives"></div></main><div id="llm-wallpaper-overlay"></div><div id="native-status"></div>`);
 await page.evaluate(()=>{
 window.analyzeWallpaper=async()=> 'dark';window.clearWallpaperAnalysis=()=>{};
 window.counts={styles:0,ranges:0,hiddenRanges:0,frames:0,workMs:0};
 const style=window.getComputedStyle;window.getComputedStyle=(...a)=>{counts.styles++;return style(...a)};
 const ranges=Range.prototype.getClientRects;Range.prototype.getClientRects=function(){counts.ranges++;const n=this.commonAncestorContainer;const el=n.nodeType===1?n:n.parentElement;if(el?.closest('.archived'))counts.hiddenRanges++;return ranges.call(this)};
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=cb=>raf.call(window,t=>{const start=performance.now();counts.frames++;try{cb(t)}finally{counts.workMs+=performance.now()-start}});
 window.reset=()=>Object.keys(counts).forEach(k=>counts[k]=0);
 window.settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 });
 if(fs.existsSync(root+'/src/content/conversationVisibility.ts')) await page.addScriptTag({content:source('src/content/conversationVisibility.ts','isConversationRendered')});
 await page.addScriptTag({content:source('src/content/readingComfort.ts','createReadingComfort')});
 await page.addScriptTag({content:source('src/content/wallpaperContrast.ts','createWallpaperContrast')});
 await page.evaluate(()=>{
 const appearance=()=>{document.documentElement.dataset.llmWallpaperComfort='dark';document.documentElement.dataset.llmWallpaperComfortProvider='chatgpt'};
 const provider={id:'chatgpt',readingSelectors:'[data-markdown-text-style]'};
 window.comfort=createReadingComfort(provider,appearance);window.contrast=createWallpaperContrast(provider,appearance);
 const observer=new MutationObserver(records=>{if(records.every(r=>r.target instanceof Element&&r.target.closest('#llm-reading-comfort,#llm-wallpaper-overlay')))return;comfort.refresh();contrast.refresh()});
 observer.observe(document.documentElement,{attributes:true,subtree:true,childList:true,characterData:true,attributeFilter:['class','style','hidden']});
 comfort.update('soft');contrast.update('probe',{opacity:1,dimming:0,dimTone:'dark',fit:'cover',positionX:50,positionY:50},'light');
 });
 await page.waitForTimeout(200);
 const stages=[];
 for(const total of [0,200,800]){
  await page.locator('#archives').evaluate((el,html)=>el.innerHTML=html,total?`<div class="archived" hidden>${group('Archived',total)}</div>`:'');
  await page.evaluate(()=>settle());
  await page.evaluate(async()=>{document.querySelector('#native-status').style.opacity='0';await settle();reset()});
  for(let i=1;i<=3;i++)await page.evaluate(async i=>{document.querySelector('#native-status').style.opacity=String(i%2);await settle()},i);
  stages.push(await page.evaluate(total=>({total,...counts,hiddenInk:document.querySelectorAll('.archived [data-llm-wallpaper-ink]').length,visibleRegions:document.querySelectorAll('.llm-comfort-region').length}),total));
 }
 await page.evaluate(async()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));await settle();reset();for(let i=0;i<10;i++){document.querySelector('#native-status').style.opacity=String(i%2);comfort.refresh();contrast.refresh();await settle()}});
 const hidden=await page.evaluate(()=>({...counts,trackedInk:document.querySelectorAll('[data-llm-wallpaper-ink]').length,trackedCode:document.querySelectorAll('[data-llm-wallpaper-native-code]').length}));
 await page.evaluate(async()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));await settle()});
 const resumed=await page.evaluate(()=>({regions:document.querySelectorAll('.llm-comfort-region').length,ink:getComputedStyle(document.querySelector('#visible p')).color}));
 // Visit an entire history and check that retained markup stays bounded.
 await page.locator('#archives').evaluate(el=>el.replaceChildren());
 await page.locator('#visible').evaluate((el,html)=>el.innerHTML=html,group('Visited',160));
 await page.evaluate(()=>settle());
 for(let step=0;step<=20;step++)await page.locator('main').evaluate(async(el,step)=>{el.scrollTop=(el.scrollHeight-el.clientHeight)*step/20;await settle()},step);
 const retained=await page.evaluate(()=>({ink:document.querySelectorAll('[data-llm-wallpaper-ink]').length,code:document.querySelectorAll('[data-llm-wallpaper-native-code]').length,totalMessages:document.querySelectorAll('[data-markdown-text-style]').length}));
 await page.addScriptTag({content:source('src/content/chatTheme.ts','watchChatTheme')});
 await page.evaluate(async()=>{window.themeChanges=0;const host=document.createElement('div');document.body.appendChild(host);window.stopTheme=watchChatTheme(host,()=>themeChanges++);await settle();themeChanges=0;for(let i=0;i<10;i++){document.documentElement.style.setProperty('--native-clock',String(i));await Promise.resolve()}});
 const repeatedTheme=await page.evaluate(()=>({callbacks:themeChanges}));
 await page.evaluate(()=>stopTheme());
 await page.addScriptTag({content:source('src/content/wallpaperViewport.ts','createWallpaperViewport')});
 await page.evaluate(async()=>{window.viewport=createWallpaperViewport({id:'chatgpt',wallpaperViewportSelectors:['main']});const main=document.querySelector('main');main.style.color='rgb(0,0,0)';getComputedStyle(main).color;main.style.transition='color 30s linear';main.style.color='rgb(255,255,255)';viewport.update(document.querySelector('#llm-wallpaper-overlay'));await settle();reset()});
 await page.waitForTimeout(250);
 const decorativeTransition=await page.evaluate(()=>({...counts}));
 await page.evaluate(()=>{viewport.update(null);comfort.update('off');contrast.destroy()});
 const visibilityCases=await page.evaluate(()=>{
  const host=document.createElement('div');host.innerHTML='<div style="display:contents"><span>Visibility probe</span></div>';document.body.appendChild(host);
  const contents=host.firstElementChild;const text=contents.firstElementChild;
  const visibleContents=isConversationRendered(contents);
  host.style.display='none';const hiddenContents=isConversationRendered(contents);
  host.style.display='block';host.style.contentVisibility='hidden';const skippedContent=isConversationRendered(text);
  host.remove();return {visibleContents,hiddenContents,skippedContent};
 });
 const result={stages,hidden,resumed,retained,repeatedTheme,decorativeTransition,visibilityCases};
 console.log(JSON.stringify(result,null,2));
 const failures=[];
 if(!visibilityCases.visibleContents||visibilityCases.hiddenContents||visibilityCases.skippedContent)failures.push('Rendering eligibility changed visible/hidden content behavior');
 if(stages[2].styles>stages[0].styles+60)failures.push('Work grows with hidden history');
 if(hidden.styles||hidden.ranges)failures.push('Renderer still measures hidden tabs');
 if(hidden.trackedInk||hidden.trackedCode)failures.push('Background tab retains conversation marks');
 if(retained.ink>40||retained.code>40)failures.push('Tracking retains old messages');
 if(repeatedTheme.callbacks)failures.push('Unchanged theme emits callbacks');
 if(decorativeTransition.frames>1)failures.push('Decorative transition runs viewport loop');
 if(!resumed.regions||resumed.ink!=='rgb(244, 244, 245)')failures.push('Visible resume lost appearance');
 if(failures.length)throw new Error(failures.join('; '));

 }finally{await browser.close()}
})();
