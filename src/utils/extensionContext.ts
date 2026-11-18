/** Reloading/disabling the extension leaves old content scripts in existing tabs. */
export function hasExtensionContext(): boolean {
  try { return typeof chrome !== 'undefined' && !!chrome.runtime?.id; }
  catch { return false; }
}

export function isInvalidatedContext(error: unknown): boolean {
  const message = typeof error === 'string' ? error
    : error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  return /extension context invalidated/i.test(message);
}

const resourceUrls = new Map<string, string>();

/** Catch invalidation at the API boundary, including a reload after the ID check. */
export function getExtensionResourceUrl(path: string): string | null {
  if (!hasExtensionContext()) return null;
  const cached = resourceUrls.get(path);
  if (cached) return cached;
  try {
    const url = chrome.runtime.getURL(path);
    resourceUrls.set(path, url);
    return url;
  } catch (error) {
    if (isInvalidatedContext(error) || !hasExtensionContext()) return null;
    throw error;
  }
}
