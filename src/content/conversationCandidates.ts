// Trackpad bursts often pause longer than 100 ms. Wait for the gesture to
// settle before measuring glyphs or rebuilding blurred reading surfaces.
export const CONVERSATION_SCROLL_SETTLE_MS = 250;

/** Let the browser track nearby messages across nested scroll containers. */
export function createConversationCandidates(selector: string, changed: () => void) {
  const tracked = new Set<HTMLElement>();
  const nearby = new Set<HTMLElement>();
  // A display:contents wrapper has no intersectable box. Its descendants
  // still supply glyph bounds in the normal reading and contrast passes.
  const zeroArea = new Set<HTMLElement>();
  const observer = new IntersectionObserver(entries => {
    let dirty = false;
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      if (!tracked.has(node)) continue;
      const hasBox = entry.boundingClientRect.width > 0 && entry.boundingClientRect.height > 0;
      if (hasBox) zeroArea.delete(node);
      else zeroArea.add(node);
      const include = entry.isIntersecting || (!hasBox && getComputedStyle(node).display === 'contents');
      if (include === nearby.has(node)) continue;
      if (include) nearby.add(node);
      else nearby.delete(node);
      dirty = true;
    }
    if (dirty) changed();
  }, { rootMargin: '240px' });

  function sync() {
    const current = new Set(document.querySelectorAll<HTMLElement>(selector));
    for (const node of tracked) {
      if (current.has(node)) continue;
      observer.unobserve(node);
      tracked.delete(node);
      nearby.delete(node);
      zeroArea.delete(node);
    }
    for (const node of current) {
      if (tracked.has(node)) {
        // A hidden wrapper can become display:contents without gaining a box.
        if (zeroArea.has(node) && getComputedStyle(node).display === 'contents') nearby.add(node);
        continue;
      }
      tracked.add(node);
      observer.observe(node);
    }
  }

  function clear() {
    observer.disconnect();
    tracked.clear();
    nearby.clear();
    zeroArea.clear();
  }
  return { nearby, sync, clear };
}
