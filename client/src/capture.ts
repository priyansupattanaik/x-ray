import type { EffectMode, EffectWindowState } from './types';

export interface CaptureSources {
  video: HTMLVideoElement;
  shaderCanvas: HTMLCanvasElement | null;
  paintCanvas: HTMLCanvasElement | null;
  landmarkCanvas: HTMLCanvasElement | null;
  window: EffectWindowState;
  mode: EffectMode;
  mirror: boolean;
  includeHud: boolean;
  width: number;
  height: number;
}

function drawMirrored(ctx: CanvasRenderingContext2D, source: CanvasImageSource, width: number, height: number, mirror: boolean, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, width, height);
  ctx.restore();
}

export function drawComposition(ctx: CanvasRenderingContext2D, sources: CaptureSources): void {
  const { width, height, mirror } = sources;
  ctx.clearRect(0, 0, width, height);
  drawMirrored(ctx, sources.video, width, height, mirror, 1);
  if (sources.shaderCanvas) drawMirrored(ctx, sources.shaderCanvas, width, height, mirror, 0.94);
  if (sources.paintCanvas) drawMirrored(ctx, sources.paintCanvas, width, height, mirror, 1);
  if (sources.landmarkCanvas) drawMirrored(ctx, sources.landmarkCanvas, width, height, mirror, 1);

  ctx.save();
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.strokeStyle = 'rgba(39, 216, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  sources.window.points.forEach((corner, index) => {
    const x = corner.x * width;
    const y = corner.y * height;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  if (sources.includeHud) {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 15, 11, 0.78)';
    ctx.fillRect(14, 14, 260, 34);
    ctx.strokeStyle = 'rgba(198, 188, 148, 0.72)';
    ctx.strokeRect(14.5, 14.5, 259, 33);
    ctx.fillStyle = '#8df7a3';
    ctx.font = '13px Segoe UI, sans-serif';
    ctx.fillText(`ANALOG SCANNER | ${sources.mode.toUpperCase()}`, 26, 36);
    ctx.restore();
  }
}

export function capturePng(sources: CaptureSources): void {
  const canvas = document.createElement('canvas');
  canvas.width = sources.width;
  canvas.height = sources.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create capture canvas.');
  drawComposition(ctx, sources);
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = `xray-${sources.mode}-${Date.now()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
