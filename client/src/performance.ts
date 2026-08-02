import type { PerformanceQuality } from './types';

export function nextQuality(current: PerformanceQuality): PerformanceQuality {
  if (current === 'high') return 'balanced';
  if (current === 'balanced') return 'performance';
  return 'high';
}

export function qualityToPlaneSegments(quality: PerformanceQuality): number {
  if (quality === 'high') return 40;
  if (quality === 'balanced') return 28;
  return 16;
}

export function qualityToDetectionStride(quality: PerformanceQuality): number {
  if (quality === 'high') return 1;
  if (quality === 'balanced') return 2;
  return 3;
}

export function qualityToShaderAmount(quality: PerformanceQuality): number {
  if (quality === 'high') return 1;
  if (quality === 'balanced') return 0.72;
  return 0.38;
}

export function autoDowngradeQuality(current: PerformanceQuality, fps: number): PerformanceQuality {
  if (fps <= 0 || fps >= 24) return current;
  if (current === 'high') return 'balanced';
  if (current === 'balanced') return 'performance';
  return current;
}
