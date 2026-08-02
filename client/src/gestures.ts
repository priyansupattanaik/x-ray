import type { EffectMode, GestureConfig, GestureState, HandMetrics, Point } from './types';

const tipIds = [8, 12, 16, 20];
const pipIds = [6, 10, 14, 18];

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function average(points: Point[]): Point {
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

function findPreviousHand(center: Point, previous: HandMetrics[], used: Set<number>): HandMetrics | undefined {
  let best: HandMetrics | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;

  previous.forEach((hand, index) => {
    if (used.has(index)) return;
    const d = distance(center, hand.center);
    if (d < bestDistance) {
      best = hand;
      bestDistance = d;
    }
  });

  if (best && bestDistance < 0.28) {
    const index = previous.indexOf(best);
    used.add(index);
    return best;
  }
  return undefined;
}

function smoothPoint(current: Point, previous: Point | undefined, amount = 0.36): Point {
  if (!previous) return current;
  return {
    x: previous.x + (current.x - previous.x) * amount,
    y: previous.y + (current.y - previous.y) * amount,
  };
}

export function classifyHands(rawHands: { x: number; y: number; z?: number }[][], previous: HandMetrics[], config: GestureConfig): GestureState {
  const usedPrevious = new Set<number>();
  const hands: HandMetrics[] = rawHands.filter((rawHand) => rawHand.length >= 21).map((rawHand, id) => {
    const landmarks = rawHand.map((point) => ({ x: clamp01(point.x), y: clamp01(point.y) }));
    const xs = landmarks.map((point) => point.x);
    const ys = landmarks.map((point) => point.y);
    const boundingBox = {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
      area: (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)),
    };
    const wrist = landmarks[0];
    const rawPalmCenter = average([landmarks[0], landmarks[5], landmarks[9], landmarks[13], landmarks[17]]);
    const rawCenter = average(landmarks);
    const previousHand = findPreviousHand(rawCenter, previous, usedPrevious);
    const palmCenter = smoothPoint(rawPalmCenter, previousHand?.palmCenter);
    const center = smoothPoint(rawCenter, previousHand?.center);
    const palmLength = distance(wrist, landmarks[9]);
    const palmWidth = distance(landmarks[5], landmarks[17]);
    const boxDiagonal = Math.hypot(boundingBox.maxX - boundingBox.minX, boundingBox.maxY - boundingBox.minY);
    const handSize = Math.max(0.06, palmLength * 0.75 + palmWidth * 0.5 + boxDiagonal * 0.2);
    const previousCenter = previousHand?.center ?? center;
    const previousArea = previousHand?.boundingBox.area ?? boundingBox.area;
    const velocity = distance(center, previousCenter);
    const smoothedVelocity = previousHand ? previousHand.smoothedVelocity * 0.82 + velocity * 0.18 : velocity;
    const pinchDistance = distance(landmarks[4], landmarks[8]) / handSize;
    const wasPinching = previousHand?.isPinching ?? false;
    const isPinching = wasPinching ? pinchDistance < config.pinchEnd : pinchDistance < config.pinchStart;
    const pinchStrength = clamp01(1 - (pinchDistance - config.pinchStart) / Math.max(0.01, config.pinchEnd - config.pinchStart));
    const tipDistances = tipIds.map((tip) => distance(landmarks[tip], palmCenter) / handSize);
    const extended = tipIds.map((tip, index) => {
      const tipFromWrist = distance(landmarks[tip], wrist);
      const pipFromWrist = distance(landmarks[pipIds[index]], wrist);
      return tipFromWrist > pipFromWrist * 1.04 && tipDistances[index] > 0.72;
    });
    const folded = tipDistances.map((value, index) => value < (index === 0 ? 0.72 : 0.78));
    const fingerSpread = distance(landmarks[8], landmarks[20]) / handSize;
    const avgTipDistance = tipDistances.reduce((sum, value) => sum + value, 0) / tipDistances.length;
    const rawOpenPalm = extended.filter(Boolean).length >= 3 && avgTipDistance > 0.86 && fingerSpread > 0.82;
    const rawFist = folded.filter(Boolean).length >= 3 && avgTipDistance < 0.78;
    const rawPointing = extended[0] && folded[1] && folded[2] && folded[3];
    const rawPeace = extended[0] && extended[1] && folded[2] && folded[3];
    const isOpenPalm = rawOpenPalm || Boolean(previousHand?.isOpenPalm && extended.filter(Boolean).length >= 3 && avgTipDistance > 0.78);
    const isFist = rawFist || Boolean(previousHand?.isFist && avgTipDistance < 0.88 && folded.filter(Boolean).length >= 2);
    const isPointing = rawPointing || Boolean(previousHand?.isPointing && extended[0] && folded[1] && folded[2] && avgTipDistance < 0.95);
    const isPeace = rawPeace || Boolean(previousHand?.isPeace && extended[0] && extended[1] && folded[2] && avgTipDistance < 1.05);
    const palmPushAmount = previousHand ? previousHand.palmPushAmount * 0.8 + Math.max(0, boundingBox.area - previousArea) * 0.2 : 0;
    const confidenceScore = clamp01(0.62 + handSize * 0.9 - smoothedVelocity * 1.35);

    return {
      id,
      landmarks,
      rawLandmarks: rawHand,
      wrist,
      center,
      palmCenter,
      boundingBox,
      handSize,
      pinchDistance,
      pinchStrength,
      isPinching,
      isOpenPalm,
      isFist,
      isPointing,
      isPeace,
      fingerSpread,
      palmPushAmount,
      velocity,
      smoothedVelocity,
      confidenceScore,
    };
  });

  const pinchCount = hands.filter((hand) => hand.isPinching).length;
  const openCount = hands.filter((hand) => hand.isOpenPalm).length;
  const fastest = hands.reduce((max, hand) => Math.max(max, hand.smoothedVelocity), 0);
  let suggestedMode: EffectMode = 'particle';
  let primaryGesture = 'No hands';

  if (hands.length >= 2 && pinchCount >= 2) {
    suggestedMode = 'xray';
    primaryGesture = 'Two-hand pinch';
  } else if (hands.length === 1 && pinchCount === 1) {
    suggestedMode = 'airbrush';
    primaryGesture = 'One-hand pinch';
  } else if (hands.length >= 2 && openCount >= 2) {
    suggestedMode = 'thermal';
    primaryGesture = 'Two open hands';
  } else if (hands.some((hand) => hand.isPointing)) {
    suggestedMode = 'flashlight';
    primaryGesture = 'Pointing';
  } else if (hands.some((hand) => hand.isPeace)) {
    suggestedMode = 'ghost';
    primaryGesture = 'Peace';
  } else if (hands.length > 0) {
    suggestedMode = 'particle';
    primaryGesture = fastest > 0.045 ? 'Fast movement' : 'Hand tracked';
  }

  const confidence = hands.length ? hands.reduce((sum, hand) => sum + hand.confidenceScore, 0) / hands.length : 0;
  return { hands, pinchCount, suggestedMode, primaryGesture, confidence };
}
