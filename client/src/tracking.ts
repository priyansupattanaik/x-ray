import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { TrackingDelegate } from './types';
import { MAX_HANDS, PERFORMANCE_MAX_HANDS, TARGET_VIDEO_HEIGHT, TARGET_VIDEO_WIDTH } from './constants';

export interface CameraResult {
  stream: MediaStream;
  width: number;
  height: number;
}

export async function setupCamera(video: HTMLVideoElement): Promise<CameraResult> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser does not expose webcam access on this origin. Use localhost in a modern browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: 'user',
      width: { ideal: TARGET_VIDEO_WIDTH },
      height: { ideal: TARGET_VIDEO_HEIGHT },
    },
    audio: false,
  });

  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    const fail = () => reject(new Error('Camera metadata did not load. Check browser camera permissions.'));
    video.onloadedmetadata = () => resolve();
    video.onerror = fail;
  });

  await video.play();
  return {
    stream,
    width: video.videoWidth || TARGET_VIDEO_WIDTH,
    height: video.videoHeight || TARGET_VIDEO_HEIGHT,
  };
}

export function stopCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

export async function createHandLandmarker(quality: 'high' | 'balanced' | 'performance'): Promise<{ landmarker: HandLandmarker; delegate: TrackingDelegate }> {
  const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  const numHands = quality === 'performance' ? PERFORMANCE_MAX_HANDS : MAX_HANDS;
  const baseOptions = {
    modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  };

  try {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { ...baseOptions, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands,
    });
    return { landmarker, delegate: 'GPU' };
  } catch {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { ...baseOptions, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands,
    });
    return { landmarker, delegate: 'CPU' };
  }
}

export function closeLandmarker(landmarker: HandLandmarker | null): void {
  const closeable = landmarker as HandLandmarker & { close?: () => void };
  closeable?.close?.();
}
