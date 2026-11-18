import { CONVERSATION_SCROLL_SETTLE_MS } from './conversationCandidates';
import { isConversationRendered } from './conversationVisibility';
import type { WallpaperProviderAdapter } from '../providers/types';
import type { WallpaperSettings } from '../utils/storage';
import { analyzeWallpaper, clearWallpaperAnalysis, type WallpaperTone } from '../utils/wallpaperContrast';

/** Color only conversation glyphs over wallpaper, leaving native surfaces alone. */
export function createWallpaperContrast(provider: WallpaperProviderAdapter, onToneChange: (tone: WallpaperTone | undefined) => void, candidates?: ReadonlySet<HTMLElement>) {
  let input: { url: string; settings: WallpaperSettings } | undefined;
  let theme: WallpaperTone = 'light';
  let tone: WallpaperTone | undefined;
  let generation = 0;
  let frame = 0;
  let scrollTimer = 0;
  let sampleKey = '';
  const marked = new Set<HTMLElement>();
  const codeInk = new Set<HTMLElement>();
  const codeAttribute = 'data-llm-wallpaper-native-code';
  const resize = new ResizeObserver(refresh);
  const attribute = 'data-llm-wallpaper-ink';

  function setTone(next: WallpaperTone | undefined) {
    if (next) document.documentElement.dataset.llmWallpaperTone = next;
    else document.documentElement.removeAttribute('data-llm-wallpaper-tone');
    if (next !== tone) { tone = next; onToneChange(next); }
  }
  function clearCodeInk() {
    for (const node of codeInk) { node.removeAttribute(codeAttribute); node.style.removeProperty('--llm-wallpaper-native-code-ink'); }
    codeInk.clear();
  }
  function clearInk() {
    for (const node of marked) node.removeAttribute(attribute);
    marked.clear();
    clearCodeInk();
  }
  function updateInk() {
    if (!tone) { clearInk(); return; }
    const next = new Set<HTMLElement>();
    const nextCode = new Set<HTMLElement>();
    const rendered = new Map<Element, boolean>();
    const parents = new Set<HTMLElement>();
    const surfaces = new Map<Element, boolean>();
    function opaque(node: Element | null): boolean {
      if (!node || node === document.documentElement) return false;
      const cached = surfaces.get(node);
      if (cached !== undefined) return cached;
      const style = getComputedStyle(node);
      const color = style.backgroundColor;
      const alpha = color === 'transparent' ? 0 : color.startsWith('rgba') ? Number(color.slice(color.lastIndexOf(',') + 1, -1)) : 1;
      const result = alpha >= .8 || style.backgroundImage !== 'none' || opaque(node.parentElement);
      surfaces.set(node, result);
      return result;
    }
    function preserveCode(code: HTMLElement) {
      if (!codeInk.has(code)) {
        // Only new code needs a native-color read. Suspend affected ancestor ink
        // locally instead of resetting the entire conversation on every frame.
        const suspended: HTMLElement[] = [];
        for (let node: HTMLElement | null = code; node; node = node.parentElement) {
          if (node.hasAttribute(attribute)) { node.removeAttribute(attribute); suspended.push(node); }
        }
        const color = getComputedStyle(code).color;
        for (const node of suspended) node.setAttribute(attribute, '');
        if (code.style.getPropertyValue('--llm-wallpaper-native-code-ink') !== color) code.style.setProperty('--llm-wallpaper-native-code-ink', color);
        codeInk.add(code);
      }
      if (!code.hasAttribute(codeAttribute)) code.setAttribute(codeAttribute, '');
      nextCode.add(code);
    }
    for (const anchor of candidates ?? document.querySelectorAll<HTMLElement>(provider.readingSelectors)) {
      // ProseMirror owns its descendants. Marking their attributes makes some
      // editors rebuild the document, which retriggers our observer indefinitely.
      if (anchor.closest('[contenteditable="true"], .writing-block-editor .ProseMirror')) continue;
      if (!isConversationRendered(anchor, rendered)) continue;
      const box = anchor.getBoundingClientRect();
      // Include a small look-ahead to color incoming messages before they scroll in.
      if (box.width > 0 && box.height > 0 && (box.bottom < -200 || box.top > innerHeight + 200 || box.right <= 0 || box.left >= innerWidth)) continue;
      if (anchor.parentElement?.closest(provider.readingSelectors)) continue;
      const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const parent = node.parentElement;
        if (!node.textContent?.trim() || !parent || parents.has(parent)) continue;
        parents.add(parent);
        if (!isConversationRendered(parent, rendered)) continue;
        const parentBox = parent.getBoundingClientRect();
        if (parentBox.width > 0 && parentBox.height > 0 && (parentBox.bottom < -200 || parentBox.top > innerHeight + 200 || parentBox.right <= 0 || parentBox.left >= innerWidth)) continue;
        if (parent.closest('button, a, svg, pre, code, kbd, samp, script, style, textarea, input, #prompt-textarea, [role="menu"], [role="dialog"], [aria-hidden="true"], [hidden], .sr-only, .cdk-visually-hidden')) continue;
        if (parent.closest('[contenteditable="true"], .writing-block-editor .ProseMirror') || getComputedStyle(parent).visibility !== 'visible' || opaque(parent)) continue;
        for (const code of parent.querySelectorAll<HTMLElement>('pre, code, kbd, samp')) preserveCode(code);
        next.add(parent);
        const item = parent.closest<HTMLElement>('li');
        if (item && !opaque(item)) next.add(item);
      }
    }
    // Keep strong references bounded to the current viewport/look-ahead. Native
    // chat caches may keep old turns connected for the entire browser session.
    for (const node of marked) if (!next.has(node)) { node.removeAttribute(attribute); marked.delete(node); }
    for (const node of next) {
      if (!node.hasAttribute(attribute)) node.setAttribute(attribute, '');
      marked.add(node);
    }
    for (const node of codeInk) if (!nextCode.has(node)) {
      node.removeAttribute(codeAttribute);
      node.style.removeProperty('--llm-wallpaper-native-code-ink');
      codeInk.delete(node);
    }
  }
  function onScroll() {
    if (!input || document.hidden) return;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      scrollTimer = 0;
      refresh();
    }, CONVERSATION_SCROLL_SETTLE_MS);
  }

  function refresh() {
    if (input && !document.hidden && !scrollTimer && !frame) frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    const overlay = document.getElementById('llm-wallpaper-overlay');
    if (!input || !overlay || document.hidden) return;
    const { width, height } = overlay.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;
    const fit = getComputedStyle(overlay).getPropertyValue('--llm-wallpaper-viewport-fit').trim() || input.settings.fit;
    const key = JSON.stringify([width, height, fit, theme, input.settings.opacity, input.settings.dimming, input.settings.dimTone, input.settings.positionX, input.settings.positionY]);
    if (key !== sampleKey) {
      sampleKey = key;
      const version = ++generation;
      void analyzeWallpaper(input.url, input.settings, theme, width, height, fit === 'contain' ? 'contain' : 'cover').then(result => {
        if (version !== generation || !input) return;
        setTone(result);
        updateInk();
      }).catch(() => {
        if (version !== generation) return;
        setTone(undefined);
        clearInk();
      });
    }
    updateInk();
  }
  function update(url: string, settings: WallpaperSettings, nextTheme: WallpaperTone) {
    input = { url, settings };
    if (theme !== nextTheme) clearCodeInk();
    theme = nextTheme;
    generation++;
    sampleKey = '';
    const overlay = document.getElementById('llm-wallpaper-overlay');
    if (overlay && !document.hidden) resize.observe(overlay);
    refresh();
  }
  function setTheme(next: WallpaperTone) {
    if (next === theme) return;
    theme = next;
    clearCodeInk();
    generation++;
    refresh();
  }
  function clear() {
    window.clearTimeout(scrollTimer);
    scrollTimer = 0;
    input = undefined;
    generation++;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    sampleKey = '';
    resize.disconnect();
    clearInk();
    setTone(undefined);
    clearWallpaperAnalysis();
  }
  function visibilityChanged() {
    if (document.hidden) {
      window.clearTimeout(scrollTimer);
      scrollTimer = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      resize.disconnect();
      clearInk();
    } else {
      const overlay = document.getElementById('llm-wallpaper-overlay');
      if (overlay) resize.observe(overlay);
      refresh();
    }
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  window.addEventListener('resize', refresh, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  function destroy() { clear(); window.removeEventListener('resize', refresh); document.removeEventListener('scroll', onScroll, true); document.removeEventListener('visibilitychange', visibilityChanged); }
  return { update, refresh, setTheme, clear, destroy };
}
