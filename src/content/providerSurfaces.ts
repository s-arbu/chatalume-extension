import type { WallpaperProviderAdapter } from '../providers/types';

/** Clear structural backdrops while preserving the actual input and header controls. */
export function refreshProviderSurfaces(provider: WallpaperProviderAdapter, active: boolean) {
  const composerAttribute = 'data-llm-wallpaper-composer-backdrop';
  const headerAttribute = 'data-llm-wallpaper-header-backdrop';
  const composerTargets = new Set<Element>();
  const headerTargets = new Set<Element>();
  if (active && (provider.id === 'chatgpt' || provider.id === 'claude')) {
    const input = document.querySelector<HTMLElement>(provider.id === 'chatgpt'
      ? '#prompt-textarea' : '[data-testid="chat-input"] .ProseMirror, .ProseMirror, [data-testid="chat-input"]');
    const form = input?.closest('form, [data-testid="composer"], [data-type="unified-composer"]');
    let card: HTMLElement | undefined;
    // Find the nearest painted, rounded input card before the surrounding layout.
    // Claude's composer need not be a form at all.
    for (let node = input; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (parseFloat(style.borderTopLeftRadius) > 0 && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') { card = node; break; }
      if (node === form || node.matches('main, [role="main"]') || node.querySelector(provider.readingSelectors)) break;
    }
    const composer = card || form;
    if (composer) {
      for (let node = composer.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
        if (node.matches('main, [role="main"]') || node.querySelector(provider.readingSelectors)) break;
        composerTargets.add(node);
      }
    }
    // Header shells can contain another full-width painted div. Clear those
    // structural shells, leaving the title, Share, menus and popovers intact.
    for (const header of document.querySelectorAll<HTMLElement>('[data-testid="chat-header"], .dframe-header, main header, [role="main"] header, #page-header')) {
      const box = header.getBoundingClientRect();
      if (box.width < innerWidth / 2 || box.height <= 0 || box.height > 160 || box.top < 0 || box.top > 160) continue;
      headerTargets.add(header);
      for (const shell of header.querySelectorAll<HTMLElement>('div, section')) {
        const rect = shell.getBoundingClientRect();
        if (rect.width >= box.width * .8 && rect.height <= box.height && !shell.closest('button, [role="button"], [role="menu"], [role="dialog"]')) headerTargets.add(shell);
      }
    }
  }
  for (const [attribute, targets] of [[composerAttribute, composerTargets], [headerAttribute, headerTargets]] as const) {
    for (const node of document.querySelectorAll(`[${attribute}]`)) if (!targets.has(node)) node.removeAttribute(attribute);
    for (const node of targets) if (!node.hasAttribute(attribute)) node.setAttribute(attribute, '');
  }
}
