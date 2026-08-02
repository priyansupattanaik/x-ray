import type { RuntimeStatus } from '../types';

interface LoadingOverlayProps {
  ready: boolean;
  error: string | null;
  status: RuntimeStatus;
  onReload: () => void;
}

export function LoadingOverlay({ ready, error, status, onReload }: LoadingOverlayProps) {
  if (ready && !error) return null;
  return (
    <div className="loading-overlay">
      <div className={`loading-card console-panel ${error ? 'fault' : ''}`}>
        <div className="panel-kicker engraved">{error ? 'Fault Panel' : 'Scanner Boot'}</div>
        <h1>{error ? 'Startup blocked' : 'Initializing camera and hand tracker'}</h1>
        <p>{error ?? status.message}</p>
        <div className="load-grid">
          <span>Camera</span><strong>{status.camera}</strong>
          <span>Model</span><strong>{status.model}</strong>
          <span>Delegate</span><strong>{status.delegate ?? 'pending'}</strong>
        </div>
        {error && <button className="danger" onClick={onReload}>Reload</button>}
      </div>
    </div>
  );
}
