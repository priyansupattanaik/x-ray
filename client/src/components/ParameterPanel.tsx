import type { AppSettings, PerformanceQuality } from '../types';
import { QUALITY_LABEL } from '../constants';

interface ParameterPanelProps {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onClearPaint: () => void;
  onReset: () => void;
  onSavePreset: () => void;
}

function setNumber(settings: AppSettings, key: keyof AppSettings, value: string): AppSettings {
  return { ...settings, [key]: Number(value) } as AppSettings;
}

export function ParameterPanel({ settings, onSettingsChange, onClearPaint, onReset, onSavePreset }: ParameterPanelProps) {
  const update = (next: Partial<AppSettings>) => onSettingsChange({ ...settings, ...next });
  const cycleQuality = () => {
    const next: PerformanceQuality = settings.quality === 'high' ? 'balanced' : settings.quality === 'balanced' ? 'performance' : 'high';
    update({ quality: next });
  };

  return (
    <aside className={`parameter-panel console-panel ${settings.showParams ? '' : 'collapsed'}`}>
      <div className="panel-kicker engraved">Calibration Faders</div>
      {settings.showParams && (
        <>
          <label>Intensity <input type="range" min="0.2" max="2.5" step="0.05" value={settings.intensity} onChange={(event) => onSettingsChange(setNumber(settings, 'intensity', event.target.value))} /></label>
          <label>Pinch start <input type="range" min="0.12" max="0.32" step="0.01" value={settings.pinchStart} onChange={(event) => onSettingsChange(setNumber(settings, 'pinchStart', event.target.value))} /></label>
          <label>Pinch end <input type="range" min="0.16" max="0.38" step="0.01" value={settings.pinchEnd} onChange={(event) => onSettingsChange(setNumber(settings, 'pinchEnd', event.target.value))} /></label>
          <label>Brush size <input type="range" min="8" max="96" step="1" value={settings.brushSize} onChange={(event) => onSettingsChange(setNumber(settings, 'brushSize', event.target.value))} /></label>
          <label>Brush opacity <input type="range" min="0.05" max="0.9" step="0.01" value={settings.brushOpacity} onChange={(event) => onSettingsChange(setNumber(settings, 'brushOpacity', event.target.value))} /></label>
          <label>Paint persistence <input type="range" min="0.9" max="0.998" step="0.001" value={settings.paintFade} onChange={(event) => onSettingsChange(setNumber(settings, 'paintFade', event.target.value))} /></label>
          <div className="toggle-grid">
            <button className={`switch-button ${settings.mirror ? 'on' : ''}`} onClick={() => update({ mirror: !settings.mirror })}>Mirror {settings.mirror ? 'On' : 'Off'}</button>
            <button className="switch-button" onClick={cycleQuality}>Quality {QUALITY_LABEL[settings.quality]}</button>
            <button className={`switch-button ${settings.showLandmarks ? 'on' : ''}`} onClick={() => update({ showLandmarks: !settings.showLandmarks })}>Landmarks {settings.showLandmarks ? 'On' : 'Off'}</button>
            <button className={`switch-button ${settings.includeHudInExport ? 'on' : ''}`} onClick={() => update({ includeHudInExport: !settings.includeHudInExport })}>Export Label {settings.includeHudInExport ? 'On' : 'Off'}</button>
            <button className={`switch-button ${settings.showDebug ? 'on amber' : ''}`} onClick={() => update({ showDebug: !settings.showDebug })}>Debug {settings.showDebug ? 'On' : 'Off'}</button>
            <button onClick={() => update({ showParams: false })}>Hide Panel</button>
          </div>
          <div className="action-row">
            <button onClick={onClearPaint}>Clear Paint</button>
            <button onClick={onSavePreset}>Save Preset</button>
            <button onClick={onReset}>Reset</button>
          </div>
        </>
      )}
      {!settings.showParams && <button onClick={() => update({ showParams: true })}>Show Parameters</button>}
    </aside>
  );
}
