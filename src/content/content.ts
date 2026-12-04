import { createConversationCandidates, CONVERSATION_SCROLL_SETTLE_MS } from './conversationCandidates';
import { getExtensionResourceUrl, hasExtensionContext, isInvalidatedContext } from '../utils/extensionContext';
import { getEffectiveSettings, getSettings, normalizeSettings, WallpaperSettings } from '../utils/storage';
import { getProvider } from '../providers';
import { resolveWallpaper } from '../utils/wallpaperSource';
import { createQuickControls } from './quickControls';
import { createReadingComfort } from './readingComfort';
import { createWallpaperContrast } from './wallpaperContrast';
import type { WallpaperTone } from '../utils/wallpaperContrast';
import { createWallpaperViewport } from './wallpaperViewport';
import { refreshProviderSurfaces } from './providerSurfaces';
import { clearWallpaperPresentation, motionPreference, needsStillFrame, presentWallpaper } from '../utils/wallpaperPresentation';
import { createTesterCapture } from '../tester/contentCapture';
import { reportTesterFailure } from '../tester/diagnostics';
let testerCapture: ReturnType<typeof createTesterCapture> | undefined;
let presentationVersion = 0;
let stopped = false;
let observer: MutationObserver | undefined;
let candidates: ReturnType<typeof createConversationCandidates> | undefined;
let pageFrame = 0;
let pageTimer = 0;
let lastScroll = -Infinity;

function noteScroll() {
  lastScroll = performance.now();
}

function cancelPageRefresh() {
  if (pageFrame) cancelAnimationFrame(pageFrame);
  window.clearTimeout(pageTimer);
  pageFrame = 0;
  pageTimer = 0;
  lastScroll = -Infinity;
}

const provider = getProvider(new URL(window.location.href));
let currentSettings: WallpaperSettings | undefined;
let quickControls: ReturnType<typeof createQuickControls> | undefined;
let wallpaperViewport: ReturnType<typeof createWallpaperViewport> | undefined;
let hasReadingRegions = false;
let wallpaperContrast: ReturnType<typeof createWallpaperContrast> | undefined;
let wallpaperTone: WallpaperTone | undefined;
let currentTheme: 'light' | 'dark' = 'light';
let readingComfort: ReturnType<typeof createReadingComfort> | undefined;

function stopContentScript() {
  if (stopped) return;
  stopped = true;
  presentationVersion++;
  observer?.disconnect();
  testerCapture?.destroy();
  candidates?.clear();
  cancelPageRefresh();
  document.removeEventListener('scroll', noteScroll, true);
  document.removeEventListener('visibilitychange', pageVisibilityChanged);
  motionPreference.removeEventListener('change', restoreProviderUi);
  readingComfort?.destroy();
  wallpaperViewport?.destroy();
  quickControls?.destroy();
  wallpaperContrast?.destroy();
  currentSettings = undefined;
  clearWallpaperPresentation();
  if (provider) refreshProviderSurfaces(provider, false);
  document.getElementById('llm-wallpaper-overlay')?.remove();
  document.querySelectorAll('link[data-llm-wallpaper-provider], link[data-llm-wallpaper-comfort], link[data-llm-wallpaper-contrast]').forEach(node => node.remove());
  document.documentElement.removeAttribute('data-llm-wallpaper-comfort');
  document.documentElement.removeAttribute('data-llm-wallpaper-comfort-provider');
  document.documentElement.removeAttribute('data-llm-wallpaper-comfort-mode');
}

function contextIsActive() {
  if (stopped) return false;
  if (hasExtensionContext()) return true;
  stopContentScript();
  return false;
}

function syncReadingComfortAppearance() {
  if (!contextIsActive()) return;
  const settings = currentSettings && provider ? getEffectiveSettings(currentSettings, provider.id) : undefined;
  const active = hasReadingRegions && !!settings?.enabled && settings.readingComfort !== 'off' && !!resolveWallpaper(settings);
  if (!active) {
    document.documentElement.removeAttribute('data-llm-wallpaper-comfort');
    document.documentElement.removeAttribute('data-llm-wallpaper-comfort-provider');
    document.documentElement.removeAttribute('data-llm-wallpaper-comfort-mode');
    return;
  }
  document.documentElement.dataset.llmWallpaperComfort = wallpaperTone || currentTheme;
  document.documentElement.dataset.llmWallpaperComfortProvider = provider!.id;
  document.documentElement.dataset.llmWallpaperComfortMode = settings!.readingComfort;
}

function updateReadingComfort() {
  if (!contextIsActive()) return;
  const settings = currentSettings && provider ? getEffectiveSettings(currentSettings, provider.id) : undefined;
  const active = !!settings?.enabled && settings.readingComfort !== 'off' && !!resolveWallpaper(settings);
  readingComfort?.update(active ? settings!.readingComfort : 'off');
  syncReadingComfortAppearance();
  if (!active) { document.querySelector('link[data-llm-wallpaper-comfort]')?.remove(); return; }
  if (!document.querySelector('link[data-llm-wallpaper-comfort]')) {
    const url = getExtensionResourceUrl('providers/reading-comfort.css');
    if (!url) { stopContentScript(); return; }
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = url;
    stylesheet.dataset.llmWallpaperComfort = '';
    document.documentElement.appendChild(stylesheet);
  }
}

function loadProviderStylesheet() {
  if (!provider) return;
  if (!document.querySelector('link[data-llm-wallpaper-contrast]')) {
    const url = getExtensionResourceUrl('providers/wallpaper-contrast.css');
    if (!url) { stopContentScript(); return; }
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = url;
    stylesheet.dataset.llmWallpaperContrast = '';
    stylesheet.addEventListener('load', () => wallpaperContrast?.refresh(), { once: true });
    document.documentElement.appendChild(stylesheet);
  }
  if (document.querySelector(`link[data-llm-wallpaper-provider="${provider.id}"]`)) return;

  const url = getExtensionResourceUrl(provider.stylesheetPath);
  if (!url) { stopContentScript(); return; }
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = url;
  stylesheet.dataset.llmWallpaperProvider = provider.id;
  stylesheet.addEventListener('load', () => wallpaperContrast?.refresh(), { once: true });
  if (testerCapture) {
    stylesheet.addEventListener('load', () => { testerCapture?.track('provider-style-loaded'); testerCapture?.refresh(); }, { once: true });
    stylesheet.addEventListener('error', () => { testerCapture?.track('provider-style-failed'); testerCapture?.refresh(); }, { once: true });
  }
  document.documentElement.appendChild(stylesheet);
}

function injectOverlay() {
  if (document.getElementById('llm-wallpaper-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'llm-wallpaper-overlay';
  document.documentElement.appendChild(overlay);
}

function restoreProviderUi() {
  if (!contextIsActive()) return;
  if (currentSettings) quickControls?.render(currentSettings);
  updateReadingComfort();
  testerCapture?.refresh();
  if (stopped) return;
  const settings = currentSettings && provider ? getEffectiveSettings(currentSettings, provider.id) : undefined;
  if (!settings || !resolveWallpaper(settings)) clearWallpaperPresentation();
  if (provider) refreshProviderSurfaces(provider, !!settings?.enabled && !!resolveWallpaper(settings));
  if (!settings?.enabled || !resolveWallpaper(settings)) {
    candidates?.clear();
    wallpaperContrast?.clear();
    document.querySelector('link[data-llm-wallpaper-contrast]')?.remove();
    wallpaperViewport?.update(null);
    document.getElementById('llm-wallpaper-overlay')?.remove();
    document.querySelector(`link[data-llm-wallpaper-provider="${provider?.id}"]`)?.remove();
    return;
  }
  loadProviderStylesheet();
  if (!document.hidden) candidates?.sync();
  if (stopped) return;
  injectOverlay();
  wallpaperViewport?.update(document.getElementById('llm-wallpaper-overlay'));
  void applySettings(settings);
}

async function applySettings(settings: WallpaperSettings) {
  const version = ++presentationVersion;
  const overlay = document.getElementById('llm-wallpaper-overlay');
  if (!overlay) return;

  // Apply directly to the element, avoiding :root CSS variables entirely
  const source = resolveWallpaper(settings);
  if (source) {
    if (needsStillFrame(source.url, settings.allowAnimations)) overlay.style.backgroundImage = 'none';
    let url: string;
    try { url = await presentWallpaper(source.url, settings.allowAnimations); }
    catch {
      if (version === presentationVersion && overlay.isConnected) {
        overlay.style.backgroundImage = 'none';
        wallpaperContrast?.clear();
        quickControls?.reportMotionError();
        testerCapture?.track('image-presentation-failed');
      }
      return;
    }
    if (!contextIsActive() || version !== presentationVersion || !overlay.isConnected) return;
    const tone = settings.dimTone === 'light' ? '255,255,255' : '0,0,0';
    const color = `rgba(${tone},${settings.dimming})`;
    overlay.style.backgroundImage = `linear-gradient(${color},${color}), url("${url}")`;
    overlay.style.setProperty('--llm-wallpaper-fit', settings.fit);
    overlay.style.backgroundSize = '100% 100%, var(--llm-wallpaper-viewport-fit, var(--llm-wallpaper-fit))';
    overlay.style.backgroundPosition = `center, ${settings.positionX}% ${settings.positionY}%`;
    wallpaperContrast?.update(url, settings, currentTheme);
  } else {
    overlay.style.backgroundImage = 'none';
  }
  
  overlay.style.opacity = settings.opacity.toString();
  overlay.style.filter = `blur(${settings.blur}px)`;
}

function schedulePageRefresh() {
  if (!provider || !contextIsActive() || document.hidden || pageFrame || pageTimer) return;
  // Virtualized chats update layout attributes while scrolling. Reconcile the
  // latest DOM once the gesture settles, including when its target was removed.
  const remaining = CONVERSATION_SCROLL_SETTLE_MS - (performance.now() - lastScroll);
  if (remaining > 0) {
    pageTimer = window.setTimeout(() => {
      pageTimer = 0;
      schedulePageRefresh();
    }, Math.ceil(remaining));
    return;
  }
  pageFrame = requestAnimationFrame(() => {
    pageFrame = 0;
    if (!provider || !contextIsActive() || document.hidden) return;
    if (performance.now() - lastScroll < CONVERSATION_SCROLL_SETTLE_MS) {
      schedulePageRefresh();
      return;
    }
    if (document.getElementById('llm-wallpaper-overlay')) candidates?.sync();
    readingComfort?.refresh();
    wallpaperViewport?.refresh();
    wallpaperContrast?.refresh();
    if (quickControls && !quickControls.host.isConnected) document.documentElement.appendChild(quickControls.host);
    const settings = currentSettings ? getEffectiveSettings(currentSettings, provider.id) : undefined;
    refreshProviderSurfaces(provider, !!settings?.enabled && !!resolveWallpaper(settings));
    if (settings?.enabled && resolveWallpaper(settings) &&
        (!document.getElementById('llm-wallpaper-overlay') ||
         !document.querySelector(`link[data-llm-wallpaper-provider="${provider.id}"]`) ||
         !document.querySelector('link[data-llm-wallpaper-contrast]') ||
         settings.readingComfort !== 'off' && !document.querySelector('link[data-llm-wallpaper-comfort]'))) {
      restoreProviderUi();
    }
  });
}

function pageVisibilityChanged() {
  if (document.hidden) cancelPageRefresh();
  else schedulePageRefresh();
}

async function init() {
  if (!provider || !contextIsActive()) return;

  const settings = await getSettings();
  if (!contextIsActive()) return;
  currentSettings = settings;
  if (typeof __CHATALUME_TESTER__ !== 'undefined' && __CHATALUME_TESTER__) {
    testerCapture = createTesterCapture(() => {
      const effective = getEffectiveSettings(currentSettings!, provider.id);
      const overlay = document.getElementById('llm-wallpaper-overlay');
      const box = overlay?.getBoundingClientRect();
      const stylesheet = document.querySelector<HTMLLinkElement>(`link[data-llm-wallpaper-provider="${provider.id}"]`);
      return {
        state: !resolveWallpaper(effective) ? 'missing' : effective.enabled ? 'active' : 'paused',
        fit: effective.fit, theme: currentTheme, styleLoaded: !!stylesheet?.sheet,
        viewport: [innerWidth, innerHeight],
        overlay: box ? [box.left, box.width, box.height].map(Math.round) : [0, 0, 0],
      };
    });
  }
  candidates = createConversationCandidates(provider.readingSelectors, () => {
    readingComfort?.refresh();
    wallpaperContrast?.refresh();
  });
  wallpaperViewport = createWallpaperViewport(provider);
  wallpaperContrast = createWallpaperContrast(provider, (tone) => { wallpaperTone = tone; syncReadingComfortAppearance(); }, candidates.nearby);
  readingComfort = createReadingComfort(provider, (visible) => { hasReadingRegions = visible; syncReadingComfortAppearance(); }, candidates.nearby);
  quickControls = createQuickControls(provider, (theme) => { currentTheme = theme; wallpaperContrast?.setTheme(theme); updateReadingComfort(); });
  document.documentElement.appendChild(quickControls.host);
  restoreProviderUi();
  if (stopped) return;
  motionPreference.addEventListener('change', restoreProviderUi);

  document.addEventListener('scroll', noteScroll, { capture: true, passive: true });
  document.addEventListener('visibilitychange', pageVisibilityChanged);
  observer = new MutationObserver((records) => {
    if (!contextIsActive() || document.hidden) return;
    const own = '#llm-reading-comfort, #llm-wallpaper-controls, #llm-wallpaper-overlay';
    if (records.every((record) => record.target instanceof Element && record.target.closest(own))) return;
    schedulePageRefresh();
  });
  observer.observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-expanded'] });

  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (!contextIsActive()) return;
    if (namespace === 'local' && changes.llm_wallpaper_settings) {
      currentSettings = normalizeSettings(changes.llm_wallpaper_settings.newValue as Partial<WallpaperSettings> | undefined);
      restoreProviderUi();
    }
  });
}

void init().catch(error => {
  if (isInvalidatedContext(error) || !hasExtensionContext()) { stopContentScript(); return; }
  // Keep unrelated startup failures visible instead of silently swallowing them.
  if (typeof __CHATALUME_TESTER__ !== 'undefined' && __CHATALUME_TESTER__) void reportTesterFailure('startup-failed');
  console.error('Chatalume could not initialize.', error);
});
