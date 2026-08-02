import type { UserPreset } from '../types';

interface PresetPanelProps {
  presets: UserPreset[];
  onLoad: (preset: UserPreset) => void;
  onDelete: (presetId: string) => void;
}

export function PresetPanel({ presets, onLoad, onDelete }: PresetPanelProps) {
  return (
    <aside className="preset-panel console-panel">
      <div className="panel-kicker engraved">Preset Cartridges</div>
      <div className="preset-list">
        {presets.map((preset) => (
          <div key={preset.id} className="preset-row">
            <button onClick={() => onLoad(preset)}>{preset.name}</button>
            {!preset.id.includes('medical-') && !preset.id.includes('thermal-') && !preset.id.includes('ghost-') && !preset.id.includes('hologram-') && !preset.id.includes('night-') && !preset.id.includes('airbrush-') && (
              <button onClick={() => onDelete(preset.id)}>Delete</button>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
