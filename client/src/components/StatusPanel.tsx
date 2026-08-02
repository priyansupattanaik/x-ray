import { APP_TITLE, QUALITY_LABEL } from '../constants';
import type { ControlMode, EffectMode, RuntimeStatus, PerformanceQuality } from '../types';

interface StatusPanelProps {
  status: RuntimeStatus;
  activeMode: EffectMode;
  controlMode: ControlMode;
  quality: PerformanceQuality;
  isFrozen: boolean;
  isRecording: boolean;
  recordingTime: number;
  onToggleControl: () => void;
  onToggleFreeze: () => void;
  onToggleRecording: () => void;
  onCapture: () => void;
}

export function StatusPanel({ status, activeMode, controlMode, quality, isFrozen, isRecording, recordingTime, onToggleControl, onToggleFreeze, onToggleRecording, onCapture }: StatusPanelProps) {
  const cameraLight = status.camera === 'ready' ? 'green' : status.camera === 'error' ? 'red' : 'amber';
  const modelLight = status.model === 'ready' ? 'green' : status.model === 'error' ? 'red' : 'amber';
  const recordLight = isRecording ? 'red' : 'off';

  return (
    <header className="status-panel console-panel">
      <div>
        <div className="title-line engraved">{APP_TITLE}</div>
        <div className="status-line">
          <span><i className={`led ${cameraLight}`} />Camera {status.camera}</span>
          <span><i className={`led ${modelLight}`} />Model {status.model}{status.delegate ? `/${status.delegate}` : ''}</span>
          <span><i className="led green" />FPS {status.fps}</span>
          <span>Frames {status.frameCount}</span>
          <span>Quality {QUALITY_LABEL[quality]}</span>
        </div>
      </div>
      <div className="status-actions">
        <button className={`switch-button ${controlMode === 'auto' ? 'on' : ''}`} onClick={onToggleControl}>{controlMode === 'auto' ? 'Auto' : 'Manual'}</button>
        <button className={`switch-button ${isFrozen ? 'on amber' : ''}`} onClick={onToggleFreeze}>{isFrozen ? 'Unfreeze' : 'Freeze'}</button>
        <button onClick={onCapture}>Capture</button>
        <button className={isRecording ? 'danger pressed' : ''} onClick={onToggleRecording}><i className={`led ${recordLight}`} />{isRecording ? `Stop ${recordingTime}s` : 'Record'}</button>
      </div>
      <div className="active-readout glass-readout">{activeMode.toUpperCase()}{isFrozen ? ' / FROZEN' : ''}</div>
    </header>
  );
}
