/** Check before reading geometry: do not force layout in skipped/hidden turns. */
export function isConversationRendered(node: HTMLElement, cache = new Map<Element, boolean>()): boolean {
  const cached = cache.get(node);
  if (cached !== undefined) return cached;
  let rendered: boolean;
  if (typeof node.checkVisibility === 'function') {
    rendered = node.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true });
    // display:contents has visible children but no box of its own. Only allow
    // that exception when its parent is rendered; hidden archives stay skipped.
    if (!rendered) rendered = !!node.parentElement && isConversationRendered(node.parentElement, cache) && getComputedStyle(node).display === 'contents';
  } else {
    const style = getComputedStyle(node);
    rendered = style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse' && (!node.parentElement || isConversationRendered(node.parentElement, cache));
  }
  cache.set(node, rendered);
  return rendered;
}
