import type { WallpaperProviderAdapter } from '../providers/types';

/** Size the fixed wallpaper to the layout pane, not the window behind navigation. */
export function createWallpaperViewport(provider: WallpaperProviderAdapter) {
  let overlay: HTMLElement | null = null;
  let frame = 0;
  const observed = new Set<Element>();
  const resize = new ResizeObserver(refresh);

  function refresh() {
    if (overlay && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    if (!overlay || document.hidden) return;
    let left = 0;
    let right = innerWidth;
    const nextObserved = new Set<Element>();
    // Some Claude layouts put both navigation and chat inside main.
    // Follow the composer up to its largest layout pane that excludes navigation.
    let anchoredPane: HTMLElement | undefined;
    if (provider.wallpaperViewportAnchorSelectors && provider.wallpaperSidebarSelectors) {
      const sidebars = [...document.querySelectorAll<HTMLElement>(provider.wallpaperSidebarSelectors)].filter(node => {
        const box = node.getBoundingClientRect();
        return box.width > 0 && box.height >= innerHeight / 2 && getComputedStyle(node).visibility === 'visible';
      });
      for (const anchor of document.querySelectorAll<HTMLElement>(provider.wallpaperViewportAnchorSelectors)) {
        if (!anchor.getBoundingClientRect().width) continue;
        for (let node: HTMLElement | null = anchor; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
          if (sidebars.some(sidebar => node!.contains(sidebar))) break;
          const box = node.getBoundingClientRect();
          if (box.width > 0 && box.height >= innerHeight / 2 && getComputedStyle(node).visibility === 'visible') anchoredPane = node;
        }
        if (anchoredPane) break;
      }
    }
    // Selector order expresses provider preference; ignore small prose-only mains.
    for (const selector of provider.wallpaperViewportSelectors) {
      const pane = anchoredPane || [...document.querySelectorAll<HTMLElement>(selector)].find(node => {
        const box = node.getBoundingClientRect();
        return box.width > 0 && box.height >= innerHeight / 2 && box.right > 0 && box.left < innerWidth && getComputedStyle(node).visibility === 'visible';
      });
      if (!pane) continue;
      const box = pane.getBoundingClientRect();
      left = Math.max(0, box.left);
      right = Math.min(innerWidth, box.right);
      for (let node: Element | null = pane; node; node = node.parentElement) nextObserved.add(node);
      break;
    }
    if (provider.wallpaperSidebarSelectors) {
      let sidebarEdge = 0;
      for (const sidebar of document.querySelectorAll<HTMLElement>(provider.wallpaperSidebarSelectors || 'nav')) {
        nextObserved.add(sidebar);
        const box = sidebar.getBoundingClientRect();
        const style = getComputedStyle(sidebar);
        // Ignore hidden drawers, top navigation, and off-screen closing panels.
        if (style.visibility === 'hidden' || style.display === 'none' || box.height < innerHeight / 2 || box.right <= 0 || box.left > 1 || box.width >= innerWidth / 2) continue;
        sidebarEdge = Math.max(sidebarEdge, box.right);
      }
      left = Math.max(left, sidebarEdge);
      // Keep ChatGPT/Claude's chosen fit; resizing the pane must not add letterboxing.
      if (provider.id === 'gemini' && left > 96) overlay.style.setProperty('--llm-wallpaper-viewport-fit', 'contain');
      else overlay.style.removeProperty('--llm-wallpaper-viewport-fit');
    }
    for (const node of observed) if (!nextObserved.has(node)) { resize.unobserve(node); observed.delete(node); }
    for (const node of nextObserved) if (!observed.has(node)) { resize.observe(node); observed.add(node); }
    for (const [key, value] of Object.entries({ left: `${left}px`, right: 'auto', width: `${right - left}px` })) {
      if (overlay.style.getPropertyValue(key) !== value) overlay.style.setProperty(key, value, 'important');
    }
    // Keep user-selected blur inside the same boundary as the image.
    overlay.style.clipPath = 'inset(0)';
    // Position-only transitions do not resize the pane. Follow them until they finish.
    if ([...observed].some(node => node.getAnimations().some(animation => animation instanceof CSSTransition && animation.playState === 'running' && /^(transform|translate|scale|rotate|left|right|inset.*|width|min-width|max-width|margin.*|padding.*|flex-.*|grid-template-columns)$/.test(animation.transitionProperty)))) refresh();
  }

  function update(node: HTMLElement | null) {
    overlay = node;
    if (overlay) refresh();
    else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      resize.disconnect();
      observed.clear();
    }
  }
  function visibilityChanged() {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      resize.disconnect();
      observed.clear();
    }
    else refresh();
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  window.addEventListener('resize', refresh, { passive: true });
  document.addEventListener('transitionrun', refresh, true);
  document.addEventListener('transitionend', refresh, true);
  document.addEventListener('transitioncancel', refresh, true);
  function destroy() {
    update(null);
    window.removeEventListener('resize', refresh);
    document.removeEventListener('transitionrun', refresh, true);
    document.removeEventListener('transitionend', refresh, true);
    document.removeEventListener('transitioncancel', refresh, true);
    document.removeEventListener('visibilitychange', visibilityChanged);
  }
  return { update, refresh, destroy };
}
