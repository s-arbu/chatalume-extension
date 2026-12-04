import { CAPTURE_SIGNAL, REPORT_KEY } from './keys';
import type { ProviderId } from '../providers/types';

export const EVENT_CODES = ['wallpaper-state', 'provider-style-loaded', 'provider-style-failed',
  'image-presentation-failed', 'settings-save-failed', 'startup-failed'] as const;
export type DiagnosticCode = typeof EVENT_CODES[number];
export type WallpaperState = {
  state: 'missing' | 'paused' | 'active';
  theme: 'light' | 'dark';
  fit: 'cover' | 'contain';
  styleLoaded: boolean;
  viewport: number[];
  overlay: number[];
};
export type DiagnosticEvent = { code: DiagnosticCode; at: number; provider?: ProviderId; wallpaper?: WallpaperState };
export type DiagnosticReport = { until: number; started: number; events: DiagnosticEvent[] };

// Rebuild the payload from allowlisted primitives before retaining it.
export function readWallpaperState(input: unknown): WallpaperState | undefined {
  if (!input || typeof input !== 'object') return;
  const { state, theme, fit, styleLoaded, viewport, overlay } = input as WallpaperState;
  const validSize = (value: unknown, length: number) => Array.isArray(value) && value.length === length &&
    value.every(number => Number.isInteger(number) && number >= -32000 && number <= 32000);
  if ((state !== 'missing' && state !== 'paused' && state !== 'active') ||
      (theme !== 'light' && theme !== 'dark') || (fit !== 'cover' && fit !== 'contain') ||
      typeof styleLoaded !== 'boolean' || !validSize(viewport, 2) || !validSize(overlay, 3)) return;
  return { state, theme, fit, styleLoaded, viewport, overlay };
}

export async function getDiagnosticReport(): Promise<DiagnosticReport | undefined> {
  return (await chrome.storage.session.get(REPORT_KEY))[REPORT_KEY] as DiagnosticReport | undefined;
}

export function sendDiagnostic(until: number, code: DiagnosticCode, wallpaper?: WallpaperState) {
  if (!Number.isFinite(until) || until <= Date.now()) return;
  void (async () => {
    try { await chrome.runtime.sendMessage({ type: 'tester-diagnostic', code, until, wallpaper }); }
    catch { /* Diagnostics cannot interrupt wallpaper or settings. */ }
  })();
}

export async function reportTesterFailure(code: DiagnosticCode) {
  try {
    const values = await chrome.storage.local.get(CAPTURE_SIGNAL);
    sendDiagnostic(Number(values[CAPTURE_SIGNAL]), code);
  } catch { /* Extension reloaded or storage unavailable. */ }
}
