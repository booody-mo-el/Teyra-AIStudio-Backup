import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

interface LuminousRibbonsProps {
  reducedMotion?: boolean;
  compact?: boolean;
}

interface RibbonConfig {
  points: THREE.Vector3[];
  width: number;
  speed: number;
  phase: number;
  colorA: string;
  colorB: string;
  baseOpacity: number;
  pulseOpacity: number;
}

interface StreakSeed {
  curveIndex: number;
  offset: number;
  speed: number;
  length: number;
  palette: 'mint' | 'cyan' | 'aqua';
}

const RIBBON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uPhase;
  uniform float uBaseOpacity;
  uniform float uPulseOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec2 vUv;

  void main() {
    // Traveling luminous wave along ribbon path (vUv.x)
    float head = fract(uTime * uSpeed + uPhase);
    float dist = fract(vUv.x - head);
    float pulse = smoothstep(0.0, 0.14, dist) * (1.0 - smoothstep(0.14, 0.62, dist));

    // Soft cross-ribbon edge feathering (vUv.y) and smooth tip fades
    float crossFade = sin(vUv.y * 3.14159265);
    crossFade = pow(max(0.0, crossFade), 0.75);
    float tipFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));

    vec3 color = mix(uColorA, uColorB, vUv.x);
    color += vec3(0.45, 0.92, 0.96) * pulse * 0.28;

    float alpha = (uBaseOpacity + pulse * uPulseOpacity) * crossFade * tipFade;
    gl_FragColor = vec4(color, alpha);
  }
`;

/**
 * Builds a smooth wide horizontal/tilted curved ribbon BufferGeometry along a CatmullRomCurve3.
 */
function buildRibbonGeometry(curve: THREE.CatmullRomCurve3, width: number, segments: number): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const side = new THREE.Vector3();
  const upHint = new THREE.Vector3(0, 0.85, 0.52).normalize();

  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    curve.getPointAt(u, pt);
    // Use tangent x upHint so ribbon lies gracefully toward the viewer
    side.crossVectors(frames.tangents[i], upHint).normalize();
    if (side.lengthSq() < 0.001) {
      side.set(0, 1, 0);
    }

    const halfW = width * (0.45 + 0.55 * Math.sin(u * Math.PI));
    const idx = i * 6;
    positions[idx] = pt.x - side.x * halfW;
    positions[idx + 1] = pt.y - side.y * halfW;
    positions[idx + 2] = pt.z - side.z * halfW;

    positions[idx + 3] = pt.x + side.x * halfW;
    positions[idx + 4] = pt.y + side.y * halfW;
    positions[idx + 5] = pt.z + side.z * halfW;

    const uvIdx = i * 4;
    uvs[uvIdx] = u;
    uvs[uvIdx + 1] = 0;
    uvs[uvIdx + 2] = u;
    uvs[uvIdx + 3] = 1;

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _xAxis = new THREE.Vector3(1, 0, 0);

export function LuminousRibbons({ reducedMotion = false, compact = false }: LuminousRibbonsProps) {
  const mintStreaksRef = useRef<THREE.InstancedMesh>(null);
  const cyanStreaksRef = useRef<THREE.InstancedMesh>(null);
  const aquaStreaksRef = useRef<THREE.InstancedMesh>(null);

  const { ribbonMeshes, filamentMeshes, curves, mintSeeds, cyanSeeds, aquaSeeds } = useMemo(() => {
    const configs: RibbonConfig[] = [
      {
        points: [
          new THREE.Vector3(-4.2, -0.85, -1.6),
          new THREE.Vector3(-1.8, 0.55, -0.75),
          new THREE.Vector3(0.75, 0.1, -0.45),
          new THREE.Vector3(3.9, -0.45, -1.45),
        ],
        width: 0.28,
        speed: 0.14,
        phase: 0.08,
        colorA: '#087E65',
        colorB: '#25D6A0',
        baseOpacity: 0.12,
        pulseOpacity: 0.36,
      },
      {
        points: [
          new THREE.Vector3(-4.0, 0.95, -1.8),
          new THREE.Vector3(-1.25, -0.3, -0.9),
          new THREE.Vector3(1.15, -0.58, -0.55),
          new THREE.Vector3(4.1, 0.55, -1.65),
        ],
        width: 0.24,
        speed: 0.11,
        phase: 0.42,
        colorA: '#32B5FF',
        colorB: '#62DCEB',
        baseOpacity: 0.1,
        pulseOpacity: 0.34,
      },
      {
        points: [
          new THREE.Vector3(-3.6, -1.25, -1.2),
          new THREE.Vector3(-0.7, 0.92, -1.25),
          new THREE.Vector3(1.65, 0.72, -0.95),
          new THREE.Vector3(3.7, -1.05, -1.55),
        ],
        width: 0.18,
        speed: 0.16,
        phase: 0.74,
        colorA: '#62DCEB',
        colorB: '#8366F2',
        baseOpacity: 0.08,
        pulseOpacity: 0.3,
      },
      {
        points: [
          new THREE.Vector3(-3.8, 0.18, -2.0),
          new THREE.Vector3(-1.05, 1.12, -1.45),
          new THREE.Vector3(1.4, -0.18, -1.2),
          new THREE.Vector3(3.8, 0.9, -1.85),
        ],
        width: 0.16,
        speed: 0.125,
        phase: 0.24,
        colorA: '#25D6A0',
        colorB: '#32B5FF',
        baseOpacity: 0.08,
        pulseOpacity: 0.28,
      },
    ];

    const activeConfigs = compact ? configs.slice(0, 3) : configs;
    const curveList = activeConfigs.map((c) => new THREE.CatmullRomCurve3(c.points));

    // Wide translucent gradient ribbons
    const ribbons = activeConfigs.map((cfg, i) => {
      const geometry = buildRibbonGeometry(curveList[i], cfg.width, 84);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: cfg.speed },
          uPhase: { value: cfg.phase },
          uBaseOpacity: { value: cfg.baseOpacity },
          uPulseOpacity: { value: cfg.pulseOpacity },
          uColorA: { value: new THREE.Color(cfg.colorA) },
          uColorB: { value: new THREE.Color(cfg.colorB) },
        },
        vertexShader: RIBBON_VERTEX_SHADER,
        fragmentShader: RIBBON_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      return { geometry, material };
    });

    // Fine crisp illuminated core lines riding through each ribbon
    const filaments = activeConfigs.map((cfg, i) => {
      const geometry = new THREE.TubeGeometry(curveList[i], 84, 0.0085, 6, false);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: cfg.speed },
          uPhase: { value: cfg.phase },
          uBaseOpacity: { value: 0.14 },
          uPulseOpacity: { value: 0.65 },
          uColorA: { value: new THREE.Color(cfg.colorA) },
          uColorB: { value: new THREE.Color(cfg.colorB) },
        },
        vertexShader: RIBBON_VERTEX_SHADER,
        fragmentShader: RIBBON_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      return { geometry, material };
    });

    // Controlled tangent-aligned micro light dashes (zero spheres)
    const totalStreaks = compact ? 14 : 24;
    const mint: StreakSeed[] = [];
    const cyan: StreakSeed[] = [];
    const aqua: StreakSeed[] = [];
    for (let i = 0; i < totalStreaks; i += 1) {
      const palette: StreakSeed['palette'] =
        i % 3 === 0 ? 'mint' : i % 3 === 1 ? 'cyan' : 'aqua';
      const seed: StreakSeed = {
        curveIndex: i % curveList.length,
        offset: (i * 0.173) % 1,
        speed: 0.075 + (i % 4) * 0.015,
        length: 0.1 + (i % 3) * 0.035,
        palette,
      };
      if (palette === 'mint') mint.push(seed);
      else if (palette === 'cyan') cyan.push(seed);
      else aqua.push(seed);
    }

    return {
      ribbonMeshes: ribbons,
      filamentMeshes: filaments,
      curves: curveList,
      mintSeeds: mint,
      cyanSeeds: cyan,
      aquaSeeds: aqua,
    };
  }, [compact]);

  useEffect(() => {
    return () => {
      for (const r of ribbonMeshes) {
        r.geometry.dispose();
        r.material.dispose();
      }
      for (const f of filamentMeshes) {
        f.geometry.dispose();
        f.material.dispose();
      }
    };
  }, [ribbonMeshes, filamentMeshes]);

  const updateStreaks = (
    mesh: THREE.InstancedMesh | null,
    seeds: StreakSeed[],
    t: number,
  ) => {
    if (!mesh || seeds.length === 0) return;
    for (let i = 0; i < seeds.length; i += 1) {
      const s = seeds[i];
      const u = (s.offset + t * s.speed) % 1;
      const curve = curves[s.curveIndex];
      curve.getPointAt(u, _pos);
      curve.getTangentAt(u, _tan).normalize();

      _dummy.position.copy(_pos);
      _dummy.quaternion.setFromUnitVectors(_xAxis, _tan);
      // Fade scale smoothly near ribbon ends
      const edgeFade = Math.sin(u * Math.PI);
      _dummy.scale.set(s.length * (0.4 + 0.6 * edgeFade), 0.011, 0.011);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  useFrame((state) => {
    const t = reducedMotion ? 0.32 : state.clock.getElapsedTime();
    for (const r of ribbonMeshes) {
      r.material.uniforms.uTime.value = t;
    }
    for (const f of filamentMeshes) {
      f.material.uniforms.uTime.value = t;
    }
    updateStreaks(mintStreaksRef.current, mintSeeds, t);
    updateStreaks(cyanStreaksRef.current, cyanSeeds, t);
    updateStreaks(aquaStreaksRef.current, aquaSeeds, t);
  });

  return (
    <group>
      {ribbonMeshes.map((item, idx) => (
        <mesh key={`ribbon-${idx}`} geometry={item.geometry} material={item.material} />
      ))}

      {filamentMeshes.map((item, idx) => (
        <mesh key={`filament-${idx}`} geometry={item.geometry} material={item.material} />
      ))}

      {mintSeeds.length > 0 && (
        <instancedMesh
          ref={mintStreaksRef}
          args={[undefined, undefined, mintSeeds.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#25D6A0" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </instancedMesh>
      )}

      {cyanSeeds.length > 0 && (
        <instancedMesh
          ref={cyanStreaksRef}
          args={[undefined, undefined, cyanSeeds.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#62DCEB" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </instancedMesh>
      )}

      {aquaSeeds.length > 0 && (
        <instancedMesh
          ref={aquaStreaksRef}
          args={[undefined, undefined, aquaSeeds.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#32B5FF" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
        </instancedMesh>
      )}
    </group>
  );
}
