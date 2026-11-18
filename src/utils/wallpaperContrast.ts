import type { WallpaperSettings } from './storage';

export type WallpaperTone = 'light' | 'dark';
type Effects = Pick<WallpaperSettings, 'opacity' | 'dimming' | 'dimTone' | 'positionX' | 'positionY'>;
let cachedUrl: string | undefined;
let cachedImage: Promise<HTMLImageElement> | undefined;

function linear(value: number) {
  const channel = value / 255;
  return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
}
function luminance(red: number, green: number, blue: number) {
  return .2126 * linear(red) + .7152 * linear(green) + .0722 * linear(blue);
}

/** Classify the displayed pixels, composited over the provider's page color. */
export function classifyWallpaperPixels(pixels: Uint8ClampedArray, opacity: number, theme: WallpaperTone): WallpaperTone {
  const base = theme === 'dark' ? 23 : 255;
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255 * opacity;
    sum += luminance(pixels[i] * alpha + base * (1 - alpha), pixels[i + 1] * alpha + base * (1 - alpha), pixels[i + 2] * alpha + base * (1 - alpha));
  }
  const average = sum / (pixels.length / 4);
  const darkInk = luminance(24, 24, 27);
  const lightInk = luminance(244, 244, 245);
  const contrast = (a: number, b: number) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  return contrast(average, lightInk) > contrast(average, darkInk) ? 'dark' : 'light';
}

export function clearWallpaperAnalysis() { cachedUrl = undefined; cachedImage = undefined; }

/** One local, downsampled frame; match CSS cover/contain and background position. */
export async function analyzeWallpaper(url: string, effects: Effects, theme: WallpaperTone, width: number, height: number, fit: 'cover' | 'contain'): Promise<WallpaperTone> {
  if (cachedUrl !== url || !cachedImage) {
    cachedUrl = url;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = url;
    cachedImage = image.decode().then(() => image);
  }
  const image = await cachedImage;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Wallpaper analysis is unavailable.');
  const scale = (fit === 'contain' ? Math.min : Math.max)(width / image.naturalWidth, height / image.naturalHeight);
  const drawnWidth = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  context.drawImage(image,
    (width - drawnWidth) * effects.positionX / 100 * 64 / width,
    (height - drawnHeight) * effects.positionY / 100 * 64 / height,
    drawnWidth * 64 / width, drawnHeight * 64 / height);
  context.globalAlpha = effects.dimming;
  context.fillStyle = effects.dimTone === 'dark' ? '#000' : '#fff';
  context.fillRect(0, 0, 64, 64);
  return classifyWallpaperPixels(context.getImageData(0, 0, 64, 64).data, effects.opacity, theme);
}
