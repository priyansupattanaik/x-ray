import { XRAY_STRIP_HEIGHT_RATIO } from './constants';
import type { EffectMode, EffectWindowState, GestureState, HandMetrics, Point } from './types';

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function point(x: number, y: number): Point {
  return { x: clamp(x), y: clamp(y) };
}

function smoothPoint(a: Point, b: Point, amount: number): Point {
  return { x: a.x + (b.x - a.x) * amount, y: a.y + (b.y - a.y) * amount };
}

function smoothWindow(previous: EffectWindowState, next: EffectWindowState, amount: number): EffectWindowState {
  return {
    ...next,
    points: next.points.map((corner, index) => smoothPoint(previous.points[index], corner, amount)) as [Point, Point, Point, Point],
    center: smoothPoint(previous.center, next.center, amount),
  };
}

export function defaultWindow(mode: EffectMode, intensity: number): EffectWindowState {
  return {
    id: 'primary',
    mode,
    points: [point(0.25, 0.24), point(0.75, 0.24), point(0.75, 0.76), point(0.25, 0.76)],
    center: point(0.5, 0.5),
    rotation: 0,
    scale: 1,
    locked: false,
    visible: true,
    source: 'fallback',
    intensity,
  };
}

function windowAround(center: Point, width: number, height: number, mode: EffectMode, intensity: number, source: EffectWindowState['source']): EffectWindowState {
  return {
    id: 'primary',
    mode,
    points: [
      point(center.x - width / 2, center.y - height / 2),
      point(center.x + width / 2, center.y - height / 2),
      point(center.x + width / 2, center.y + height / 2),
      point(center.x - width / 2, center.y + height / 2),
    ],
    center,
    rotation: 0,
    scale: Math.max(width, height),
    locked: false,
    visible: true,
    source,
    intensity,
  };
}

function boundsForHands(hands: HandMetrics[]): { minX: number; minY: number; maxX: number; maxY: number } {
  return hands.reduce(
    (bounds, hand) => ({
      minX: Math.min(bounds.minX, hand.boundingBox.minX),
      minY: Math.min(bounds.minY, hand.boundingBox.minY),
      maxX: Math.max(bounds.maxX, hand.boundingBox.maxX),
      maxY: Math.max(bounds.maxY, hand.boundingBox.maxY),
    }),
    { minX: 1, minY: 1, maxX: 0, maxY: 0 },
  );
}

export function computeEffectWindow(
  mode: EffectMode,
  gesture: GestureState,
  previous: EffectWindowState,
  intensity: number,
  frozen: boolean,
  pointer: Point,
): EffectWindowState {
  if (frozen) return { ...previous, locked: true, mode, intensity };

  const hands = gesture.hands;
  let next = defaultWindow(mode, intensity);

  if ((mode === 'airbrush' || mode === 'flashlight' || mode === 'ultrasonic' || mode === 'magnetic') && hands.length >= 1) {
    const target = mode === 'flashlight' && hands[0].landmarks[8] ? hands[0].landmarks[8] : hands[0].center;
    const size = mode === 'airbrush' ? 0.22 : 0.34;
    next = windowAround(target, size, size, mode, intensity, 'gesture');
  } else if ((mode === 'xray' || mode === 'thermal') && hands.length >= 2) {
    const p0 = hands[0].isPinching ? midpoint(hands[0].landmarks[4], hands[0].landmarks[8]) : hands[0].center;
    const p1 = hands[1].isPinching ? midpoint(hands[1].landmarks[4], hands[1].landmarks[8]) : hands[1].center;
    const left = p0.x <= p1.x ? p0 : p1;
    const right = p0.x <= p1.x ? p1 : p0;
    const cy = (left.y + right.y) / 2;
    const halfHeight = mode === 'xray' ? XRAY_STRIP_HEIGHT_RATIO / 2 : 0.22;
    next = {
      id: 'primary',
      mode,
      points: [point(left.x, cy - halfHeight), point(right.x, cy - halfHeight), point(right.x, cy + halfHeight), point(left.x, cy + halfHeight)],
      center: point((left.x + right.x) / 2, cy),
      rotation: 0,
      scale: Math.abs(right.x - left.x),
      locked: false,
      visible: true,
      source: 'gesture',
      intensity,
    };
  } else if (hands.length > 0) {
    const bounds = boundsForHands(hands);
    const pad = 0.08;
    next = {
      id: 'primary',
      mode,
      points: [point(bounds.minX - pad, bounds.minY - pad), point(bounds.maxX + pad, bounds.minY - pad), point(bounds.maxX + pad, bounds.maxY + pad), point(bounds.minX - pad, bounds.maxY + pad)],
      center: point((bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2),
      rotation: 0,
      scale: Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY),
      locked: false,
      visible: true,
      source: 'gesture',
      intensity,
    };
  } else if (mode === 'airbrush' || mode === 'flashlight') {
    next = windowAround(pointer, 0.24, 0.24, mode, intensity, 'manual');
  }

  return smoothWindow(previous, next, previous.source === 'fallback' ? 0.45 : 0.28);
}

export function midpoint(a: Point, b: Point): Point {
  return point((a.x + b.x) / 2, (a.y + b.y) / 2);
}
