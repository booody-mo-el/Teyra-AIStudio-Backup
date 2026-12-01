import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AmbientEnvironment } from './AmbientEnvironment';
import { LuminousRibbons } from './LuminousRibbons';
import { TeyraWaterCard } from './TeyraWaterCard';

export interface Teyra3DSceneProps {
  compact?: boolean;
  maskedCard?: string;
  holderName?: string;
  paused?: boolean;
  onContextLostFallback?: () => void;
}

function CameraParallax({
  basePos,
  reducedMotion,
}: {
  basePos: [number, number, number];
  reducedMotion: boolean;
}) {
  const { camera } = useThree();

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const targetX = basePos[0] + state.pointer.x * 0.16;
    const targetY = basePos[1] + state.pointer.y * 0.1;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.2, delta);
    camera.lookAt(0, 0.05, 0);
  });

  return null;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function Teyra3DScene({
  compact = false,
  maskedCard,
  holderName,
  paused = false,
  onContextLostFallback,
}: Teyra3DSceneProps) {
  const [isSoftwareGl] = useState<boolean>(() => detectSoftwareWebGL());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const contextLostHandlerRef = useRef<((e: Event) => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (canvasElRef.current && contextLostHandlerRef.current) {
        canvasElRef.current.removeEventListener('webglcontextlost', contextLostHandlerRef.current);
        contextLostHandlerRef.current = null;
        canvasElRef.current = null;
      }
    };
  }, []);

  const cameraBasePos: [number, number, number] = [0, 0.08, compact ? 4.35 : 3.95];

  return (
    <Canvas
      frameloop={paused || reducedMotion ? 'demand' : 'always'}
      dpr={isSoftwareGl ? 1 : [1, 1.75]}
      camera={{
        position: cameraBasePos,
        fov: 38,
      }}
      gl={{
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        if (canvasElRef.current && contextLostHandlerRef.current) {
          canvasElRef.current.removeEventListener('webglcontextlost', contextLostHandlerRef.current);
        }
        canvasElRef.current = canvas;
        const handleLost = (e: Event) => {
          e.preventDefault();
          onContextLostFallback?.();
        };
        contextLostHandlerRef.current = handleLost;
        canvas.addEventListener('webglcontextlost', handleLost, false);
      }}
      className="w-full h-full pointer-events-auto"
    >
      <AmbientEnvironment reducedMotion={reducedMotion} />
      <CameraParallax basePos={cameraBasePos} reducedMotion={reducedMotion || paused} />

      {/* Flowing emerald, cyan, aqua & violet light ribbons + digital streak paths */}
      <LuminousRibbons reducedMotion={reducedMotion} compact={compact} />

      {/* Centered Liquid Glass Teyra ATM Card in its dedicated viewport stage */}
      <TeyraWaterCard
        position={[0, 0.04, 0.36]}
        scale={compact ? 0.94 : 1.06}
        maskedCard={maskedCard}
        holderName={holderName}
        interactiveTilt={!compact}
        reducedMotion={reducedMotion}
        isSoftwareGl={isSoftwareGl}
      />
    </Canvas>
  );
}
