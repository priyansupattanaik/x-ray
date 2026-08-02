import type { GestureState } from '../types';

interface GestureGuideProps {
  gesture: GestureState;
}

export function GestureGuide({ gesture }: GestureGuideProps) {
  const flags = [
    ['Hands', String(gesture.hands.length)],
    ['Pinches', String(gesture.pinchCount)],
    ['Gesture', gesture.primaryGesture],
    ['Confidence', `${Math.round(gesture.confidence * 100)}%`],
    ['Suggested', gesture.suggestedMode],
  ];

  return (
    <footer className="gesture-guide console-panel">
      {flags.map(([label, value]) => (
        <span key={label} className={label === 'Gesture' && value !== 'No hands' ? 'lit-plate' : ''}><i className={`led ${value !== '0' && value !== 'No hands' ? 'green' : 'off'}`} /><strong>{label}</strong>{value}</span>
      ))}
    </footer>
  );
}
