import React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MODE_TO_SHADER_VALUE } from '../constants';
import { qualityToPlaneSegments, qualityToShaderAmount } from '../performance';
import { FRAGMENT_SHADER, VERTEX_SHADER } from '../shaders';
import type { EffectWindowState, PerformanceQuality, Point } from '../types';

interface ShaderPlaneProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  windowRef: React.MutableRefObject<EffectWindowState>;
  brushRef: React.MutableRefObject<Point>;
  quality: PerformanceQuality;
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
}

function ShaderPlane({ videoRef, windowRef, brushRef, quality }: ShaderPlaneProps) {
  const meshRef = React.useRef<THREE.Mesh>(null);
  const textureRef = React.useRef<THREE.VideoTexture | null>(null);
  const { size } = useThree();

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.format = THREE.RGBAFormat;
    texture.flipY = false;
    textureRef.current = texture;
    return () => texture.dispose();
  }, [videoRef]);

  const material = React.useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      resolution: { value: new THREE.Vector2(960, 540) },
      time: { value: 0 },
      uMode: { value: 0 },
      uIntensity: { value: 1 },
      uBrush: { value: new THREE.Vector2(0.5, 0.5) },
      uQuality: { value: 0.72 },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  }), []);

  React.useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    const mesh = meshRef.current;
    const texture = textureRef.current;
    if (!mesh || !texture) return;
    texture.needsUpdate = true;
    const shaderMaterial = mesh.material as THREE.ShaderMaterial;
    const effectWindow = windowRef.current;
    shaderMaterial.uniforms.tDiffuse.value = texture;
    shaderMaterial.uniforms.time.value = state.clock.elapsedTime;
    shaderMaterial.uniforms.uMode.value = MODE_TO_SHADER_VALUE[effectWindow.mode];
    shaderMaterial.uniforms.uIntensity.value = effectWindow.intensity;
    shaderMaterial.uniforms.uBrush.value.set(brushRef.current.x, brushRef.current.y);
    shaderMaterial.uniforms.uQuality.value = qualityToShaderAmount(quality);
    shaderMaterial.uniforms.resolution.value.set(size.width, size.height);

    const position = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute;
    const positions = position.array as Float32Array;
    const corners = effectWindow.points;
    const tl = toClip(corners[0]);
    const tr = toClip(corners[1]);
    const br = toClip(corners[2]);
    const bl = toClip(corners[3]);

    for (let i = 0; i < positions.length / 3; i += 1) {
      const ux = uv.getX(i);
      const uy = uv.getY(i);
      const top = lerpPoint(tl, tr, ux);
      const bottom = lerpPoint(bl, br, ux);
      const target = lerpPoint(bottom, top, uy);
      positions[i * 3] = target.x;
      positions[i * 3 + 1] = target.y;
    }
    position.needsUpdate = true;
  });

  return (
    <mesh ref={meshRef} material={material}>
      <planeGeometry args={[2, 2, qualityToPlaneSegments(quality), qualityToPlaneSegments(quality)]} />
    </mesh>
  );
}

function toClip(point: Point): Point {
  return { x: point.x * 2 - 1, y: 1 - point.y * 2 };
}

function lerpPoint(a: Point, b: Point, amount: number): Point {
  return { x: a.x + (b.x - a.x) * amount, y: a.y + (b.y - a.y) * amount };
}

interface EffectWindowCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  windowRef: React.MutableRefObject<EffectWindowState>;
  brushRef: React.MutableRefObject<Point>;
  quality: PerformanceQuality;
  mirror: boolean;
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
}

export function EffectWindowCanvas({ videoRef, windowRef, brushRef, quality, mirror, onCanvasReady }: EffectWindowCanvasProps) {
  return (
    <div className="shader-canvas" style={{ transform: mirror ? 'scaleX(-1)' : 'none' }}>
      <Canvas
        orthographic
        camera={{ position: [0, 0, 1], zoom: 1, left: -1, right: 1, top: 1, bottom: -1 }}
        gl={{ alpha: true, antialias: quality !== 'performance', preserveDrawingBuffer: true }}
        onCreated={({ gl }) => onCanvasReady(gl.domElement)}
      >
        <ShaderPlane videoRef={videoRef} windowRef={windowRef} brushRef={brushRef} quality={quality} onCanvasReady={onCanvasReady} />
      </Canvas>
    </div>
  );
}
