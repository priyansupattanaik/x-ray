import type { AppSettings, EffectMode, ModeDef, PerformanceQuality } from './types';

export const APP_TITLE = 'Analog Medical Scanner Console';
export const STORAGE_KEY = 'xray-hand-tracker-settings-v2';
export const PRESETS_KEY = 'xray-hand-tracker-presets-v2';

export const MAX_HANDS = 4;
export const PERFORMANCE_MAX_HANDS = 2;
export const TARGET_VIDEO_WIDTH = 1280;
export const TARGET_VIDEO_HEIGHT = 720;
export const DEFAULT_DISPLAY_SIZE = { w: 960, h: 540 };
export const XRAY_STRIP_HEIGHT_RATIO = 0.16;

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export const MODE_DEFS: ModeDef[] = [
  { id: 'particle', label: 'Particle', shortcut: '1', description: 'Topographic particle scanner', color: '#27d8ff', gesture: 'Default', implemented: true },
  { id: 'xray', label: 'X-Ray', shortcut: '2', description: 'Blue medical edge scan', color: '#43bfff', gesture: 'Two pinches', implemented: true },
  { id: 'airbrush', label: 'Airbrush', shortcut: '3', description: 'Persistent spray paint', color: '#3df5c0', gesture: 'One pinch', implemented: true },
  { id: 'thermal', label: 'Thermal', shortcut: '4', description: 'Heat map with grain', color: '#ff8a2a', gesture: 'Two open hands', implemented: true },
  { id: 'skeleton', label: 'Skeleton', shortcut: '5', description: 'Bone-like landmark overlay', color: '#e8f7ff', gesture: 'Manual or auto', implemented: true },
  { id: 'vascular', label: 'Vascular', shortcut: '6', description: 'Pulsing vessel-like flow', color: '#ff496d', gesture: 'Motion', implemented: true },
  { id: 'ultrasonic', label: 'Ultrasonic', shortcut: '7', description: 'Radial wave inspection', color: '#66ffcc', gesture: 'Motion', implemented: true },
  { id: 'fracture', label: 'Fracture', shortcut: '8', description: 'Red damage visualization', color: '#ff3d4d', gesture: 'Fast movement', implemented: true },
  { id: 'hologram', label: 'Hologram', shortcut: '9', description: 'Cyan wire grid', color: '#40f3ff', gesture: 'Manual or auto', implemented: true },
  { id: 'nightvision', label: 'Night Vision', shortcut: '0', description: 'Green low-light scanner', color: '#50ff72', gesture: 'Manual', implemented: true },
  { id: 'magnetic', label: 'Magnetic', shortcut: 'm', description: 'Field-line distortion', color: '#cf7dff', gesture: 'Manual', implemented: true },
  { id: 'flashlight', label: 'Flashlight', shortcut: 'l', description: 'Pointer spotlight', color: '#fff06a', gesture: 'Pointing', implemented: true },
  { id: 'scanline', label: 'Scanline', shortcut: 's', description: 'Moving scanner reveal', color: '#5dfcff', gesture: 'Manual', implemented: true },
  { id: 'ghost', label: 'Ghost', shortcut: 'g', description: 'Fading spectral trails', color: '#bd7cff', gesture: 'Peace sign', implemented: true },
  { id: 'blend', label: 'Blend', shortcut: 'b', description: 'Hybrid x-ray and thermal pass', color: '#73d7ff', gesture: 'Manual', implemented: true },
];

export const MODE_TO_SHADER_VALUE: Record<EffectMode, number> = {
  particle: 0,
  xray: 1,
  airbrush: 2,
  thermal: 3,
  skeleton: 4,
  vascular: 5,
  ultrasonic: 6,
  fracture: 7,
  hologram: 8,
  nightvision: 9,
  magnetic: 10,
  flashlight: 11,
  scanline: 12,
  ghost: 13,
  blend: 14,
};

export const KEYBOARD_MODE_MAP: Record<string, EffectMode> = {
  '1': 'particle',
  '2': 'xray',
  '3': 'airbrush',
  '4': 'thermal',
  '5': 'skeleton',
  '6': 'vascular',
  '7': 'ultrasonic',
  '8': 'fracture',
  '9': 'hologram',
  '0': 'nightvision',
  m: 'magnetic',
  l: 'flashlight',
  s: 'scanline',
  g: 'ghost',
  b: 'blend',
};

export const DEFAULT_SETTINGS: AppSettings = {
  activeMode: 'particle',
  controlMode: 'manual',
  mirror: true,
  quality: 'balanced',
  intensity: 1,
  pinchStart: 0.23,
  pinchEnd: 0.31,
  brushSize: 34,
  brushOpacity: 0.34,
  paintFade: 0.985,
  showDebug: false,
  showParams: true,
  showLandmarks: true,
  includeHudInExport: true,
};

export const QUALITY_LABEL: Record<PerformanceQuality, string> = {
  high: 'High',
  balanced: 'Balanced',
  performance: 'Performance',
};
