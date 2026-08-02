# X-Ray Hand Tracker

Local-only React + Vite + TypeScript webcam hand tracker using MediaPipe hand landmarks, Three.js/WebGL shaders, Canvas overlays, and an Analog Medical Scanner Console interface.

## What it is

This is an artistic gesture-controlled scanner. It is not medical software, not a diagnostic device, and does not infer anatomy. Webcam frames stay in the browser; the app only downloads the MediaPipe WASM/runtime and hand landmark model from public CDNs.

## UI theme

The interface is styled as a physical diagnostic machine: brushed metal casing, inset glass viewport, raised buttons, mechanical switch controls, LED status lamps, preset cartridges, fader-like sliders, engraved labels, and an engineer-style service panel.

## Prerequisites

- Node.js 18+
- pnpm
- A modern browser with webcam access, such as Chrome or Edge

## Install

```bash
pnpm install
```

## Run locally

```bash
pnpm dev
```

Open the local URL shown in the terminal, usually `http://localhost:5173`.

## Build and preview

```bash
pnpm run build
pnpm run preview
```

## Controls

- `1` Particle
- `2` X-Ray
- `3` Airbrush
- `4` Thermal
- `5` Skeleton
- `6` Vascular
- `7` Ultrasonic
- `8` Fracture
- `9` Hologram
- `0` Night Vision
- `m` Magnetic
- `l` Flashlight
- `s` Scanline
- `g` Ghost
- `b` Blend
- `a` Toggle Auto/Manual control
- `f` Freeze/unfreeze scanner control
- `c` Capture composed PNG
- `r` Start/stop composed WebM recording
- `d` Toggle debug service panel
- `p` Toggle parameter panel
- `x` Clear paint

## Clickable controls

- Mode buttons select a mode and switch to Manual control.
- Auto/Manual switch controls whether gestures may change modes.
- Freeze locks scanner window and mode movement.
- Capture downloads a composed PNG.
- Record starts/stops composed WebM recording where supported.
- Calibration faders adjust intensity, pinch thresholds, brush size, opacity, and paint persistence.
- Mechanical switches control mirror, quality, landmarks, export label, and debug panel.
- Preset cartridges load built-in or custom settings.

## Gesture behavior

- Auto mode lets gestures suggest and switch modes with debounce.
- Manual mode makes clicked or keyboard-selected modes persistent; gestures still control window placement and brush position where useful.
- One-hand pinch activates Airbrush in Auto mode.
- Two-hand pinch activates X-Ray in Auto mode.
- Two open hands activate Thermal in Auto mode.
- Pointing activates Flashlight in Auto mode.
- Peace sign activates Ghost in Auto mode.
- Fist toggles Freeze with debounce.

## Airbrush painting

- In Auto mode, one-hand pinch paints persistent spray trails.
- In Manual Airbrush mode, hold the mouse or touch pointer down to spray.
- Paint persistence controls fade speed.
- Clear Paint removes accumulated trails.
- Capture and recording include the paint layer.

## Capture and recording

Capture draws the mirrored video, shader canvas, paint layer, landmarks if enabled, scanner window, and optional export label into a PNG. Recording uses a composed canvas stream and downloads WebM when the browser supports `MediaRecorder` and canvas capture.

## Presets and storage

Settings persist in `localStorage`, including selected mode, Auto/Manual control, mirror, quality, calibration values, panel visibility, and presets. Built-in presets include Medical X-Ray, Thermal Scan, Ghost Scanner, Hologram Mesh, Night Ops, and Airbrush Lab.

## Mirroring and alignment

MediaPipe landmarks and scanner windows stay in raw normalized webcam coordinates. The visible video, shader layer, paint canvas, landmark canvas, and SVG overlay use the same CSS `scaleX(-1)` mirror transform for selfie view. Export composition applies the same mirror strategy when drawing to PNG or WebM.

## Troubleshooting

- Camera denied: reload and allow camera permission in browser site settings.
- Model blocked: allow requests to `cdn.jsdelivr.net` and `storage.googleapis.com`.
- GPU unavailable: the app retries CPU tracking and reports the active delegate in the status and debug panels.
- Low FPS: use Performance quality, close other camera apps, and improve lighting.
- Poor tracking: use even lighting, keep hands visible, and avoid extreme motion blur.
- Recording unavailable: use Chrome or Edge; `MediaRecorder` support varies by browser.

## Local-only policy

No Express server, Docker, hosting config, deployment scripts, or cloud storage are part of this project. The supported commands are:

```bash
pnpm dev
pnpm run check
pnpm run build
pnpm run preview
pnpm run format
```
