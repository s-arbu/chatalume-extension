import { getExtensionResourceUrl } from './extensionContext';
import { WALLPAPER_PRESETS } from '../wallpapers/presets';
import type { WallpaperSettings } from './storage';

export function resolveWallpaper(settings: WallpaperSettings): { url: string; label: string } | null {
  const preset = WALLPAPER_PRESETS.find((item) => item.id === settings.presetId);
  if (preset) {
    const url = getExtensionResourceUrl(preset.path);
    return url ? { url, label: preset.title } : null;
  }
  if (settings.imageDataUrl) return { url: settings.imageDataUrl, label: settings.fileName || 'Selected wallpaper' };
  return null;
}
