import { drawComposition, type CaptureSources } from './capture';

export interface RecordingSession {
  canvas: HTMLCanvasElement;
  recorder: MediaRecorder;
  stop: () => void;
}

export function startCompositedRecording(getSources: () => CaptureSources): RecordingSession {
  if (!('MediaRecorder' in window)) {
    throw new Error('MediaRecorder is not supported in this browser. Try Chrome or Edge.');
  }

  const first = getSources();
  const canvas = document.createElement('canvas');
  canvas.width = first.width;
  canvas.height = first.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create recording canvas.');

  let running = true;
  const render = () => {
    if (!running) return;
    const sources = getSources();
    if (canvas.width !== sources.width || canvas.height !== sources.height) {
      canvas.width = sources.width;
      canvas.height = sources.height;
    }
    drawComposition(ctx, sources);
    requestAnimationFrame(render);
  };
  render();

  const stream = canvas.captureStream(30);
  const chunks: Blob[] = [];
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  recorder.onstop = () => {
    running = false;
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `xray-recording-${Date.now()}.webm`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  recorder.start(250);

  return {
    canvas,
    recorder,
    stop: () => {
      running = false;
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
    },
  };
}
