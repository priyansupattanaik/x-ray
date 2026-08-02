import type { EffectMode, ModeDef } from '../types';

interface ModeDockProps {
  modes: ModeDef[];
  currentMode: EffectMode;
  suggestedMode: EffectMode;
  controlMode: 'auto' | 'manual';
  onModeSelect: (mode: EffectMode) => void;
}

export function ModeDock({ modes, currentMode, suggestedMode, controlMode, onModeSelect }: ModeDockProps) {
  return (
    <aside className="mode-dock console-panel" aria-label="Mode selection">
      <div className="panel-kicker engraved">Mode Selector Bank</div>
      <div className="mode-list">
        {modes.map((mode) => {
          const active = currentMode === mode.id;
          const suggested = controlMode === 'auto' && suggestedMode === mode.id;
          return (
            <button
              key={mode.id}
              className={`mode-button ${active ? 'active' : ''} ${suggested ? 'suggested' : ''}`}
              style={{ '--mode-color': mode.color } as React.CSSProperties}
              onClick={() => onModeSelect(mode.id)}
              disabled={!mode.implemented}
              title={`${mode.label}: ${mode.description}`}
            >
              <i className={`mode-led ${active ? 'lit' : suggested ? 'suggested' : ''}`} />
              <span className="mode-shortcut">{mode.shortcut}</span>
              <span className="mode-copy">
                <span>{mode.label}</span>
                <small>{mode.gesture}</small>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
