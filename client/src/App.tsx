import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { capturePng, type CaptureSources } from './capture';
import { DEFAULT_DISPLAY_SIZE, DEFAULT_SETTINGS, HAND_CONNECTIONS, KEYBOARD_MODE_MAP, MODE_DEFS } from './constants';
import { classifyHands } from './gestures';
import { computeEffectWindow, defaultWindow, midpoint } from './geometry';
import { autoDowngradeQuality, qualityToDetectionStride } from './performance';
import { startCompositedRecording, type RecordingSession } from './recorder';
import { BUILT_IN_PRESETS, loadSettings, loadUserPresets, resetSettings, saveSettings, saveUserPresets } from './storage';
import { closeLandmarker, createHandLandmarker, setupCamera, stopCamera } from './tracking';
import type { AppSettings, EffectMode, EffectWindowState, GestureState, HandMetrics, Point, RuntimeStatus, UserPreset } from './types';
import { DebugPanel } from './components/DebugPanel';
import { GestureGuide } from './components/GestureGuide';
import { LoadingOverlay } from './components/LoadingOverlay';
import { ModeDock } from './components/ModeDock';
import { NotificationStack } from './components/NotificationStack';
import { ParameterPanel } from './components/ParameterPanel';
import { PresetPanel } from './components/PresetPanel';
import { StatusPanel } from './components/StatusPanel';
import { EffectWindowCanvas } from './three/EffectWindow';

const EMPTY_GESTURE: GestureState = {
  hands: [],
  pinchCount: 0,
  suggestedMode: 'particle',
  primaryGesture: 'No hands',
  confidence: 0,
};

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const landmarkCanvasRef = useRef<HTMLCanvasElement>(null);
  const paintCanvasRef = useRef<HTMLCanvasElement>(null);
  const shaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<import('@mediapipe/tasks-vision').HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const paintRafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const frameCounterRef = useRef(0);
  const fpsWindowRef = useRef({ time: performance.now(), frames: 0 });
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const gestureRef = useRef<GestureState>(EMPTY_GESTURE);
  const previousHandsRef = useRef<HandMetrics[]>([]);
  const activeModeRef = useRef<EffectMode>('particle');
  const windowRef = useRef<EffectWindowState>(defaultWindow('particle', 1));
  const brushRef = useRef<Point>({ x: 0.5, y: 0.5 });
  const pointerRef = useRef<Point>({ x: 0.5, y: 0.5 });
  const pointerPaintingRef = useRef(false);
  const frozenRef = useRef(false);
  const lastFistToggleRef = useRef(0);
  const lastGestureModeRef = useRef<EffectMode>('particle');
  const gestureModeSinceRef = useRef(0);
  const recordingRef = useRef<RecordingSession | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [displaySize, setDisplaySize] = useState(DEFAULT_DISPLAY_SIZE);
  const [status, setStatus] = useState<RuntimeStatus>({ camera: 'idle', model: 'idle', delegate: null, message: 'Waiting to initialize.', fps: 0, frameCount: 0 });
  const [gesture, setGesture] = useState<GestureState>(EMPTY_GESTURE);
  const [isFrozen, setIsFrozen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [customPresets, setCustomPresets] = useState<UserPreset[]>(() => loadUserPresets());

  const ready = status.camera === 'ready' && status.model === 'ready';
  const detectionStride = qualityToDetectionStride(settings.quality);
  const allPresets = useMemo(() => [...BUILT_IN_PRESETS, ...customPresets], [customPresets]);

  useEffect(() => {
    settingsRef.current = settings;
    activeModeRef.current = settings.activeMode;
    windowRef.current = { ...windowRef.current, mode: settings.activeMode, intensity: settings.intensity };
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    frozenRef.current = isFrozen;
  }, [isFrozen]);

  const notify = useCallback((message: string) => {
    setNotifications((current) => [...current.slice(-3), message]);
    window.setTimeout(() => setNotifications((current) => current.filter((item) => item !== message)), 2600);
  }, []);

  const computeDisplaySize = useCallback((videoWidth: number, videoHeight: number) => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const videoAspect = videoWidth / videoHeight;
    const viewportAspect = viewportWidth / viewportHeight;
    const height = viewportAspect > videoAspect ? viewportHeight : viewportWidth / videoAspect;
    const width = height * videoAspect;
    setDisplaySize({ w: Math.floor(width), h: Math.floor(height) });
  }, []);

  const resizeCanvases = useCallback(() => {
    const canvases = [landmarkCanvasRef.current, paintCanvasRef.current];
    canvases.forEach((canvas) => {
      if (!canvas) return;
      if (canvas.width !== displaySize.w || canvas.height !== displaySize.h) {
        canvas.width = displaySize.w;
        canvas.height = displaySize.h;
      }
    });
  }, [displaySize]);

  useEffect(() => {
    resizeCanvases();
  }, [resizeCanvases]);

  useEffect(() => {
    let cancelled = false;
    const video = videoRef.current;
    if (!video) return undefined;

    const start = async () => {
      try {
        setError(null);
        setStatus((current) => ({ ...current, camera: 'loading', model: 'loading', message: 'Requesting camera and loading MediaPipe model.' }));
        const [camera, model] = await Promise.all([setupCamera(video), createHandLandmarker(settingsRef.current.quality)]);
        if (cancelled) {
          stopCamera(camera.stream);
          closeLandmarker(model.landmarker);
          return;
        }
        streamRef.current = camera.stream;
        landmarkerRef.current = model.landmarker;
        computeDisplaySize(camera.width, camera.height);
        setStatus((current) => ({
          ...current,
          camera: 'ready',
          model: 'ready',
          delegate: model.delegate,
          message: model.delegate === 'CPU' ? 'GPU unavailable, CPU tracking active.' : 'Camera and GPU hand tracking active.',
        }));
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : 'Unknown startup error.';
        setError(message);
        setStatus((current) => ({ ...current, camera: current.camera === 'ready' ? 'ready' : 'error', model: 'error', message }));
      }
    };

    start();
    return () => {
      cancelled = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      closeLandmarker(landmarkerRef.current);
      landmarkerRef.current = null;
      stopCamera(streamRef.current);
      streamRef.current = null;
    };
  }, [computeDisplaySize]);

  useEffect(() => {
    const handleResize = () => {
      const video = videoRef.current;
      if (!video) return;
      computeDisplaySize(video.videoWidth || 1280, video.videoHeight || 720);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [computeDisplaySize]);

  const drawLandmarks = useCallback((hands: HandMetrics[]) => {
    const canvas = landmarkCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!settingsRef.current.showLandmarks) return;
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(95, 226, 255, 0.78)';
    ctx.fillStyle = 'rgba(216, 251, 255, 0.92)';
    hands.forEach((hand) => {
      HAND_CONNECTIONS.forEach(([a, b]) => {
        const start = hand.landmarks[a];
        const end = hand.landmarks[b];
        ctx.beginPath();
        ctx.moveTo(start.x * canvas.width, start.y * canvas.height);
        ctx.lineTo(end.x * canvas.width, end.y * canvas.height);
        ctx.stroke();
      });
      hand.landmarks.forEach((point, index) => {
        ctx.beginPath();
        ctx.arc(point.x * canvas.width, point.y * canvas.height, index % 4 === 0 ? 3.4 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }, []);

  const resolveAutoMode = useCallback((suggested: EffectMode, now: number): EffectMode => {
    if (suggested !== lastGestureModeRef.current) {
      lastGestureModeRef.current = suggested;
      gestureModeSinceRef.current = now;
      return activeModeRef.current;
    }
    if (now - gestureModeSinceRef.current >= 420) return suggested;
    return activeModeRef.current;
  }, []);

  const processFrame = useCallback((rawHands: NormalizedLandmark[][]) => {
    const now = performance.now();
    const nextGesture = classifyHands(rawHands, previousHandsRef.current, {
      pinchStart: settingsRef.current.pinchStart,
      pinchEnd: settingsRef.current.pinchEnd,
      modeHoldMs: 420,
    });
    previousHandsRef.current = nextGesture.hands;
    gestureRef.current = nextGesture;
    setGesture(nextGesture);
    drawLandmarks(nextGesture.hands);

    const fist = nextGesture.hands.some((hand) => hand.isFist);
    if (fist && now - lastFistToggleRef.current > 1100) {
      lastFistToggleRef.current = now;
      setIsFrozen((value) => !value);
      notify('Freeze toggled by fist');
    }

    let nextMode = activeModeRef.current;
    if (settingsRef.current.controlMode === 'auto' && !frozenRef.current) {
      nextMode = resolveAutoMode(nextGesture.suggestedMode, now);
      if (nextMode !== activeModeRef.current) {
        activeModeRef.current = nextMode;
        setSettings((current) => ({ ...current, activeMode: nextMode }));
      }
    }

    const activeHands = nextGesture.hands;
    if (activeHands[0]) {
      const brush = activeHands[0].isPinching ? midpoint(activeHands[0].landmarks[4], activeHands[0].landmarks[8]) : activeHands[0].center;
      brushRef.current = brush;
    } else {
      brushRef.current = pointerRef.current;
    }

    windowRef.current = computeEffectWindow(nextMode, nextGesture, windowRef.current, settingsRef.current.intensity, frozenRef.current, pointerRef.current);
  }, [drawLandmarks, notify, resolveAutoMode]);

  useEffect(() => {
    if (!ready || rafRef.current !== null) return undefined;
    const loop = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;
      if (video && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
        frameCounterRef.current += 1;
        if (frameCounterRef.current % detectionStride === 0) {
          lastVideoTimeRef.current = video.currentTime;
          try {
            const results = landmarker.detectForVideo(video, performance.now());
            processFrame(results.landmarks ?? []);
          } catch {
            setStatus((current) => ({ ...current, message: 'A tracking frame failed and was skipped.' }));
          }
        }
        const fpsWindow = fpsWindowRef.current;
        fpsWindow.frames += 1;
        const now = performance.now();
        if (now - fpsWindow.time > 600) {
          const fps = Math.round((fpsWindow.frames * 1000) / (now - fpsWindow.time));
          fpsWindowRef.current = { time: now, frames: 0 };
          setStatus((current) => ({ ...current, fps, frameCount: frameCounterRef.current }));
          const downgraded = autoDowngradeQuality(settingsRef.current.quality, fps);
          if (downgraded !== settingsRef.current.quality) {
            setSettings((current) => ({ ...current, quality: downgraded }));
            notify(`Quality adjusted to ${downgraded}`);
          }
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [detectionStride, notify, processFrame, ready]);

  const paintActive = useMemo(() => {
    if (settings.controlMode === 'manual' && settings.activeMode === 'airbrush') return pointerPaintingRef.current;
    return settings.controlMode === 'auto' && gesture.suggestedMode === 'airbrush' && gesture.pinchCount === 1;
  }, [gesture.pinchCount, gesture.suggestedMode, settings.activeMode, settings.controlMode]);

  useEffect(() => {
    const paintLoop = () => {
      const canvas = paintCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = `rgba(0,0,0,${Math.max(0.001, 1 - settingsRef.current.paintFade)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        const shouldPaint = (settingsRef.current.controlMode === 'manual' && settingsRef.current.activeMode === 'airbrush' && pointerPaintingRef.current) ||
          (settingsRef.current.controlMode === 'auto' && gestureRef.current.suggestedMode === 'airbrush' && gestureRef.current.pinchCount === 1);
        if (shouldPaint && !frozenRef.current) {
          drawSpray(ctx, brushRef.current, canvas.width, canvas.height, settingsRef.current.brushSize, settingsRef.current.brushOpacity);
        }
      }
      paintRafRef.current = requestAnimationFrame(paintLoop);
    };
    paintRafRef.current = requestAnimationFrame(paintLoop);
    return () => {
      if (paintRafRef.current !== null) cancelAnimationFrame(paintRafRef.current);
      paintRafRef.current = null;
    };
  }, []);

  const getCaptureSources = useCallback((): CaptureSources => {
    const video = videoRef.current;
    if (!video) throw new Error('Video is not ready for capture.');
    return {
      video,
      shaderCanvas: shaderCanvasRef.current,
      paintCanvas: paintCanvasRef.current,
      landmarkCanvas: settingsRef.current.showLandmarks ? landmarkCanvasRef.current : null,
      window: windowRef.current,
      mode: activeModeRef.current,
      mirror: settingsRef.current.mirror,
      includeHud: settingsRef.current.includeHudInExport,
      width: displaySize.w,
      height: displaySize.h,
    };
  }, [displaySize.h, displaySize.w]);

  const handleCapture = useCallback(() => {
    try {
      capturePng(getCaptureSources());
      notify('PNG capture saved');
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Capture failed');
    }
  }, [getCaptureSources, notify]);

  const toggleRecording = useCallback(() => {
    if (recordingRef.current) {
      recordingRef.current.stop();
      recordingRef.current = null;
      setIsRecording(false);
      setRecordingTime(0);
      notify('Recording stopped');
      return;
    }
    try {
      recordingRef.current = startCompositedRecording(getCaptureSources);
      setIsRecording(true);
      setRecordingTime(0);
      notify('Recording started');
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Recording failed');
    }
  }, [getCaptureSources, notify]);

  useEffect(() => {
    if (!isRecording) return undefined;
    const started = Date.now();
    const interval = window.setInterval(() => setRecordingTime(Math.floor((Date.now() - started) / 1000)), 250);
    return () => window.clearInterval(interval);
  }, [isRecording]);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
  }, []);

  const selectMode = useCallback((mode: EffectMode) => {
    setSettings((current) => ({ ...current, activeMode: mode, controlMode: 'manual' }));
    activeModeRef.current = mode;
    notify(`${mode} selected`);
  }, [notify]);

  const toggleControlMode = useCallback(() => {
    setSettings((current) => ({ ...current, controlMode: current.controlMode === 'auto' ? 'manual' : 'auto' }));
    notify('Control mode changed');
  }, [notify]);

  const toggleFreeze = useCallback(() => {
    setIsFrozen((value) => !value);
    notify('Freeze toggled');
  }, [notify]);

  const clearPaint = useCallback(() => {
    const canvas = paintCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    notify('Paint cleared');
  }, [notify]);

  const resetAll = useCallback(() => {
    const next = resetSettings();
    setSettings(next);
    activeModeRef.current = next.activeMode;
    clearPaint();
    notify('Settings reset');
  }, [clearPaint, notify]);

  const savePreset = useCallback(() => {
    const name = `Custom ${new Date().toLocaleTimeString()}`;
    const nextPreset: UserPreset = { id: `custom-${Date.now()}`, name, settings };
    const next = [...customPresets, nextPreset];
    setCustomPresets(next);
    saveUserPresets(next);
    notify('Preset saved');
  }, [customPresets, notify, settings]);

  const deletePreset = useCallback((presetId: string) => {
    const next = customPresets.filter((preset) => preset.id !== presetId);
    setCustomPresets(next);
    saveUserPresets(next);
    notify('Preset deleted');
  }, [customPresets, notify]);

  const loadPreset = useCallback((preset: UserPreset) => {
    setSettings(preset.settings);
    activeModeRef.current = preset.settings.activeMode;
    notify(`${preset.name} loaded`);
  }, [notify]);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const visualX = (event.clientX - rect.left) / rect.width;
      const visualY = (event.clientY - rect.top) / rect.height;
      pointerRef.current = {
        x: settingsRef.current.mirror ? 1 - Math.max(0, Math.min(1, visualX)) : Math.max(0, Math.min(1, visualX)),
        y: Math.max(0, Math.min(1, visualY)),
      };
      if (settingsRef.current.controlMode === 'manual' && (settingsRef.current.activeMode === 'airbrush' || settingsRef.current.activeMode === 'flashlight')) {
        brushRef.current = pointerRef.current;
        windowRef.current = computeEffectWindow(settingsRef.current.activeMode, gestureRef.current, windowRef.current, settingsRef.current.intensity, frozenRef.current, pointerRef.current);
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    const onPointerDown = () => {
      pointerPaintingRef.current = true;
    };
    const onPointerUp = () => {
      pointerPaintingRef.current = false;
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const mappedMode = KEYBOARD_MODE_MAP[key];
      if (mappedMode) {
        selectMode(mappedMode);
        return;
      }
      if (key === 'a') toggleControlMode();
      else if (key === 'f') toggleFreeze();
      else if (key === 'c') handleCapture();
      else if (key === 'r') toggleRecording();
      else if (key === 'd') setSettings((current) => ({ ...current, showDebug: !current.showDebug }));
      else if (key === 'p') setSettings((current) => ({ ...current, showParams: !current.showParams }));
      else if (key === 'x') clearPaint();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearPaint, handleCapture, selectMode, toggleControlMode, toggleFreeze, toggleRecording]);

  return (
    <div className="app-shell">
      <div ref={containerRef} className="scanner-stage" style={{ width: displaySize.w, height: displaySize.h }}>
        <div className="console-screw screw-tl" />
        <div className="console-screw screw-tr" />
        <div className="console-screw screw-bl" />
        <div className="console-screw screw-br" />
        <div className="viewport-frame" />
        <div className="glass-reflection" />
        <video ref={videoRef} className="video-bg" autoPlay playsInline muted style={{ transform: settings.mirror ? 'scaleX(-1)' : 'none' }} />
        <EffectWindowCanvas videoRef={videoRef} windowRef={windowRef} brushRef={brushRef} quality={settings.quality} mirror={settings.mirror} onCanvasReady={(canvas) => { shaderCanvasRef.current = canvas; }} />
        <canvas ref={paintCanvasRef} className="paint-canvas" style={{ transform: settings.mirror ? 'scaleX(-1)' : 'none' }} width={displaySize.w} height={displaySize.h} />
        <canvas ref={landmarkCanvasRef} className="overlay-canvas" style={{ transform: settings.mirror ? 'scaleX(-1)' : 'none' }} width={displaySize.w} height={displaySize.h} />
        <WindowSvgOverlay effectWindow={windowRef.current} mirror={settings.mirror} displaySize={displaySize} />
        <StatusPanel status={status} activeMode={settings.activeMode} controlMode={settings.controlMode} quality={settings.quality} isFrozen={isFrozen} isRecording={isRecording} recordingTime={recordingTime} onToggleControl={toggleControlMode} onToggleFreeze={toggleFreeze} onToggleRecording={toggleRecording} onCapture={handleCapture} />
        <ModeDock modes={MODE_DEFS} currentMode={settings.activeMode} suggestedMode={gesture.suggestedMode} controlMode={settings.controlMode} onModeSelect={selectMode} />
        <ParameterPanel settings={settings} onSettingsChange={updateSettings} onClearPaint={clearPaint} onReset={resetAll} onSavePreset={savePreset} />
        <PresetPanel presets={allPresets} onLoad={loadPreset} onDelete={deletePreset} />
        <GestureGuide gesture={gesture} />
        {settings.showDebug && <DebugPanel gesture={gesture} status={status} detectionStride={detectionStride} paintActive={paintActive} />}
        <NotificationStack messages={notifications} />
        <LoadingOverlay ready={ready} error={error} status={status} onReload={() => window.location.reload()} />
      </div>
    </div>
  );
}

function WindowSvgOverlay({ effectWindow, mirror, displaySize }: { effectWindow: EffectWindowState; mirror: boolean; displaySize: { w: number; h: number } }) {
  const points = effectWindow.points.map((corner) => `${corner.x * displaySize.w},${corner.y * displaySize.h}`).join(' ');
  return (
    <svg className="svg-overlay" viewBox={`0 0 ${displaySize.w} ${displaySize.h}`} style={{ transform: mirror ? 'scaleX(-1)' : 'none' }}>
      <polygon points={points} fill="none" stroke="rgba(39,216,255,0.84)" strokeWidth="1.8" />
      {effectWindow.points.map((corner, index) => <circle key={index} cx={corner.x * displaySize.w} cy={corner.y * displaySize.h} r="4" fill="rgba(216,251,255,0.88)" />)}
    </svg>
  );
}

function drawSpray(ctx: CanvasRenderingContext2D, brush: Point, width: number, height: number, size: number, opacity: number): void {
  const x = brush.x * width;
  const y = brush.y * height;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
  gradient.addColorStop(0, `rgba(73, 245, 210, ${opacity})`);
  gradient.addColorStop(0.48, `rgba(45, 198, 255, ${opacity * 0.42})`);
  gradient.addColorStop(1, 'rgba(45, 198, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(216, 251, 255, ${Math.min(0.9, opacity + 0.16)})`;
  const specks = Math.max(8, Math.floor(size / 2));
  for (let i = 0; i < specks; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * size;
    ctx.fillRect(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.5, 1.5);
  }
}

export default App;
