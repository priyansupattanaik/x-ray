
export interface Point {
  x: number;
  y: number;
}

export type EffectMode =
  | 'particle'
  | 'xray'
  | 'airbrush'
  | 'thermal'
  | 'skeleton'
  | 'vascular'
  | 'ultrasonic'
  | 'fracture'
  | 'hologram'
  | 'nightvision'
  | 'magnetic'
  | 'flashlight'
  | 'scanline'
  | 'ghost'
  | 'blend';

export type ControlMode = 'auto' | 'manual';
export type PerformanceQuality = 'high' | 'balanced' | 'performance';
export type TrackingDelegate = 'GPU' | 'CPU';

export interface ModeDef {
  id: EffectMode;
  label: string;
  shortcut: string;
  description: string;
  color: string;
  gesture: string;
  implemented: boolean;
}

export interface BoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  area: number;
}

export interface HandMetrics {
  id: number;
  landmarks: Point[];
  rawLandmarks: Array<{ x: number; y: number; z?: number; visibility?: number }>;
  wrist: Point;
  center: Point;
  palmCenter: Point;
  boundingBox: BoundingBox;
  handSize: number;
  pinchDistance: number;
  pinchStrength: number;
  isPinching: boolean;
  isOpenPalm: boolean;
  isFist: boolean;
  isPointing: boolean;
  isPeace: boolean;
  fingerSpread: number;
  palmPushAmount: number;
  velocity: number;
  smoothedVelocity: number;
  confidenceScore: number;
}

export interface GestureState {
  hands: HandMetrics[];
  pinchCount: number;
  suggestedMode: EffectMode;
  primaryGesture: string;
  confidence: number;
}

export interface GestureConfig {
  pinchStart: number;
  pinchEnd: number;
  modeHoldMs: number;
}

export interface EffectWindowState {
  id: string;
  mode: EffectMode;
  points: [Point, Point, Point, Point];
  center: Point;
  rotation: number;
  scale: number;
  locked: boolean;
  visible: boolean;
  source: 'gesture' | 'manual' | 'fallback';
  intensity: number;
}

export interface AppSettings {
  activeMode: EffectMode;
  controlMode: ControlMode;
  mirror: boolean;
  quality: PerformanceQuality;
  intensity: number;
  pinchStart: number;
  pinchEnd: number;
  brushSize: number;
  brushOpacity: number;
  paintFade: number;
  showDebug: boolean;
  showParams: boolean;
  showLandmarks: boolean;
  includeHudInExport: boolean;
}

export interface RuntimeStatus {
  camera: 'idle' | 'loading' | 'ready' | 'error';
  model: 'idle' | 'loading' | 'ready' | 'error';
  delegate: TrackingDelegate | null;
  message: string;
  fps: number;
  frameCount: number;
}

export interface UserPreset {
  id: string;
  name: string;
  settings: AppSettings;
}
