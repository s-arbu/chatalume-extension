import { CONVERSATION_SCROLL_SETTLE_MS } from './conversationCandidates';
import { isConversationRendered } from './conversationVisibility';
import type { WallpaperProviderAdapter } from '../providers/types';
import type { ReadingComfortMode } from '../utils/storage';

type Region = { left: number; top: number; right: number; bottom: number };

export function createReadingComfort(provider: WallpaperProviderAdapter, onVisibilityChange?: (visible: boolean) => void, candidates?: ReadonlySet<HTMLElement>) {
  let mode: ReadingComfortMode = 'off';
  let visible = false;
  function setVisible(value: boolean) {
    if (visible === value) return;
    visible = value;
    onVisibilityChange?.(value);
  }
  let frame = 0;
  let scrollTimer = 0;
  let layer: HTMLElement | undefined;
  const observed = new Set<Element>();
  const resize = new ResizeObserver(refresh);

  function onScroll() {
    if (mode === 'off' || document.hidden) return;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (layer && !layer.hidden) layer.hidden = true;
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      scrollTimer = 0;
      refresh();
    }, CONVERSATION_SCROLL_SETTLE_MS);
  }

  function refresh() {
    if (mode !== 'off' && !document.hidden && !scrollTimer && !frame) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    if (mode === 'off' || document.hidden) return;
    const regions: Region[] = [];
    const nextObserved = new Set<Element>();
    const rendered = new Map<Element, boolean>();
    const messages = [...(candidates ?? document.querySelectorAll<HTMLElement>(provider.readingSelectors))];
    const controls: HTMLElement[] = [];
    if (provider.id === 'claude' && messages.length) {
      const header = document.querySelector('[data-testid="chat-header"], .dframe-header, [data-llm-wallpaper-header-backdrop]');
      const buttons = [...header?.querySelectorAll<HTMLButtonElement>('button') || []].filter(button => button.getBoundingClientRect().width > 0);
      // Claude's first header button is the conversation title dropdown.
      for (const button of buttons) {
        if (button === buttons[0] || /^(share|teilen)$/i.test((button.getAttribute('aria-label') || button.textContent || '').trim())) controls.push(button);
      }
    }
    for (const anchor of [...messages, ...controls]) {
      if (!controls.includes(anchor)) {
        // Measure each message once, including prose beside nested writing blocks.
        if (anchor.parentElement?.closest(provider.readingSelectors)) continue;
      }
      if (!isConversationRendered(anchor, rendered)) continue;
      const anchorBox = anchor.getBoundingClientRect();
      // Keep display:contents anchors eligible, but avoid walking off-screen chats.
      if (anchorBox.width > 0 && anchorBox.height > 0 && (anchorBox.bottom <= 0 || anchorBox.top >= innerHeight || anchorBox.right <= 0 || anchorBox.left >= innerWidth)) continue;
      const clip = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      for (let node: Element | null = anchor; node; node = node.parentElement) {
        nextObserved.add(node);
        const style = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        // display:contents has no clipping box, despite inherited overflow rules.
        if (style.display === 'contents') continue;
        if (/^(auto|scroll|hidden|clip)$/.test(style.overflowX)) { clip.left = Math.max(clip.left, rect.left + node.clientLeft); clip.right = Math.min(clip.right, rect.left + node.clientLeft + node.clientWidth); }
        if (/^(auto|scroll|hidden|clip)$/.test(style.overflowY)) { clip.top = Math.max(clip.top, rect.top + node.clientTop); clip.bottom = Math.min(clip.bottom, rect.top + node.clientTop + node.clientHeight); }
      }
      // Message wrappers can span the whole page. Measure glyphs, never their wrapper.
      const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let bounds: Region | undefined;
      const eligibleParents = new Map<HTMLElement, boolean>();
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const parent = node.parentElement;
        if (!node.textContent?.trim() || !parent) continue;
        let eligible = eligibleParents.get(parent);
        if (eligible === undefined) {
          if (!isConversationRendered(parent, rendered)) { eligibleParents.set(parent, false); continue; }
          const box = parent.getBoundingClientRect();
          const outside = box.width > 0 && box.height > 0 && (box.bottom <= clip.top || box.top >= clip.bottom || box.right <= clip.left || box.left >= clip.right);
          const writingBlock = provider.id === 'chatgpt' && !!parent.closest('.writing-block-editor .ProseMirror');
          eligible = !outside && !parent.closest(controls.includes(anchor)
            ? 'svg, script, style, textarea, input, #prompt-textarea, [aria-hidden="true"], [hidden], .sr-only, .cdk-visually-hidden'
            : 'button, svg, script, style, textarea, input, #prompt-textarea, [aria-hidden="true"], [hidden], .sr-only, .cdk-visually-hidden') &&
            (writingBlock || !parent.closest('[contenteditable="true"]')) && getComputedStyle(parent).visibility === 'visible';
          eligibleParents.set(parent, eligible);
        }
        if (!eligible) continue;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (rect.width <= 2 || rect.height <= 2 || rect.bottom <= clip.top || rect.top >= clip.bottom || rect.right <= clip.left || rect.left >= clip.right) continue;
          bounds = bounds ? { left: Math.min(bounds.left, rect.left), top: Math.min(bounds.top, rect.top), right: Math.max(bounds.right, rect.right), bottom: Math.max(bounds.bottom, rect.bottom) }
            : { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
        }
      }
      if (bounds) regions.push({ left: Math.max(clip.left, bounds.left - 24), top: Math.max(clip.top, bounds.top - 24), right: Math.min(clip.right, bounds.right + 24), bottom: Math.min(clip.bottom, bounds.bottom + 24) });
    }
    for (const node of observed) if (!nextObserved.has(node)) { resize.unobserve(node); observed.delete(node); }
    for (const node of nextObserved) if (!observed.has(node)) { observed.add(node); resize.observe(node); }
    setVisible(regions.length > 0);
    if (!regions.length) { layer?.remove(); return; }
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'llm-reading-comfort';
      layer.setAttribute('aria-hidden', 'true');
    }
    if (layer.hidden) layer.hidden = false;
    if (!layer.isConnected) document.documentElement.appendChild(layer);
    regions.forEach((region, index) => {
      let surface = layer!.children.item(index) as HTMLElement | null;
      if (!surface) {
        surface = document.createElement('div');
        surface.className = 'llm-comfort-region';
        layer!.appendChild(surface);
      }
      const bounds = { left: region.left, top: region.top, width: region.right - region.left, height: region.bottom - region.top };
      for (const [property, number] of Object.entries(bounds)) {
        const value = `${number}px`;
        if (surface.style.getPropertyValue(property) !== value) surface.style.setProperty(property, value);
      }
    });
    while (layer.children.length > regions.length) layer.lastElementChild!.remove();
  }

  function update(value: ReadingComfortMode) {
    mode = value;
    if (mode === 'off') {
      window.clearTimeout(scrollTimer);
      scrollTimer = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      layer?.remove();
      setVisible(false);
      resize.disconnect();
      observed.clear();
    } else refresh();
  }
  function visibilityChanged() {
    if (document.hidden) {
      window.clearTimeout(scrollTimer);
      scrollTimer = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      resize.disconnect();
      observed.clear();
    }
    else refresh();
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  window.addEventListener('resize', refresh, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  document.addEventListener('transitionend', refresh, true);
  function destroy() {
    update('off');
    window.removeEventListener('resize', refresh);
    document.removeEventListener('scroll', onScroll, true);
    document.removeEventListener('transitionend', refresh, true);
    document.removeEventListener('visibilitychange', visibilityChanged);
  }
  return { update, refresh, destroy };
}
