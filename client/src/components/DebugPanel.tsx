import type { GestureState, RuntimeStatus } from '../types';

interface DebugPanelProps {
  gesture: GestureState;
  status: RuntimeStatus;
  detectionStride: number;
  paintActive: boolean;
}

export function DebugPanel({ gesture, status, detectionStride, paintActive }: DebugPanelProps) {
  return (
    <aside className="debug-panel console-panel">
      <div className="panel-kicker engraved">Service Panel</div>
      <div>camera: {status.camera}</div>
      <div>model: {status.model}</div>
      <div>delegate: {status.delegate ?? 'none'}</div>
      <div>fps: {status.fps}</div>
      <div>frames: {status.frameCount}</div>
      <div>stride: {detectionStride}</div>
      <div>paint: {paintActive ? 'active' : 'idle'}</div>
      <div>hands: {gesture.hands.length}</div>
      {gesture.hands.map((hand) => (
        <div key={hand.id}>hand {hand.id}: pinch {hand.pinchDistance.toFixed(2)} vel {hand.smoothedVelocity.toFixed(3)} conf {Math.round(hand.confidenceScore * 100)}%</div>
      ))}
    </aside>
  );
}
