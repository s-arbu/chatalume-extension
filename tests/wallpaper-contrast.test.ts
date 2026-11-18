import { test, expect } from 'bun:test';
import { classifyWallpaperPixels } from '../src/utils/wallpaperContrast';

const pixel = (r: number, g: number, b: number, a = 255) => new Uint8ClampedArray([r, g, b, a]);

test('opaque dark and light wallpapers choose their corresponding conversation palette', () => {
  expect(classifyWallpaperPixels(pixel(0, 0, 0), 1, 'light')).toBe('dark');
  expect(classifyWallpaperPixels(pixel(255, 255, 255), 1, 'dark')).toBe('light');
});

test('transparent image areas retain the underlying provider theme', () => {
  expect(classifyWallpaperPixels(pixel(255, 255, 255, 0), 1, 'dark')).toBe('dark');
  expect(classifyWallpaperPixels(pixel(0, 0, 0, 0), 1, 'light')).toBe('light');
});

test('wallpaper visibility participates in classification instead of using raw image brightness', () => {
  expect(classifyWallpaperPixels(pixel(0, 0, 0), .05, 'light')).toBe('light');
  expect(classifyWallpaperPixels(pixel(255, 255, 255), .05, 'dark')).toBe('dark');
});
