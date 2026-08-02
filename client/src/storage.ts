import { DEFAULT_SETTINGS, PRESETS_KEY, STORAGE_KEY } from './constants';
import type { AppSettings, UserPreset } from './types';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...parsed } as AppSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function resetSettings(): AppSettings {
  localStorage.removeItem(STORAGE_KEY);
  return DEFAULT_SETTINGS;
}

export function loadUserPresets(): UserPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveUserPresets(presets: UserPreset[]): void {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
}

export const BUILT_IN_PRESETS: UserPreset[] = [
  { id: 'medical-xray', name: 'Medical X-Ray', settings: { ...DEFAULT_SETTINGS, activeMode: 'xray', controlMode: 'manual', intensity: 1.15 } },
  { id: 'thermal-scan', name: 'Thermal Scan', settings: { ...DEFAULT_SETTINGS, activeMode: 'thermal', controlMode: 'manual', intensity: 1.2 } },
  { id: 'ghost-scanner', name: 'Ghost Scanner', settings: { ...DEFAULT_SETTINGS, activeMode: 'ghost', controlMode: 'manual', intensity: 0.9 } },
  { id: 'hologram-mesh', name: 'Hologram Mesh', settings: { ...DEFAULT_SETTINGS, activeMode: 'hologram', controlMode: 'manual', intensity: 1.0 } },
  { id: 'night-ops', name: 'Night Ops', settings: { ...DEFAULT_SETTINGS, activeMode: 'nightvision', controlMode: 'manual', intensity: 1.15 } },
  { id: 'airbrush-lab', name: 'Airbrush Lab', settings: { ...DEFAULT_SETTINGS, activeMode: 'airbrush', controlMode: 'manual', brushSize: 42, brushOpacity: 0.42 } },
];
