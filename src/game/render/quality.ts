import type { RenderQuality } from '../audio/settings.ts';

/** Presentation only. This never changes simulation ticks, grip or AI. Legacy
 * preferences retain the previous high-quality rendering until explicitly changed. */
export function renderProfile(quality: RenderQuality | undefined, deviceRatio: number) {
  const dpr = Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1;
  const cap = quality === 'low' ? .85 : quality === 'balanced' ? 1.25 : 1.75;
  return { pixelRatio: Math.min(dpr, cap), shadows: quality !== 'low' };
}
