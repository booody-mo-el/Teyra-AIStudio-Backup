import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface AmbientEnvironmentProps {
  reducedMotion?: boolean;
}

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uReducedMotion;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float t = uTime * (1.0 - uReducedMotion) * 0.16;

    // Deep midnight navy canvas (#070E1B -> #0B1220)
    vec3 navyDeep = vec3(0.027, 0.055, 0.106);
    vec3 navyMid = vec3(0.047, 0.082, 0.149);
    vec3 base = mix(navyDeep, navyMid, smoothstep(0.0, 0.9, uv.y));

    // Drifting architectural light pools (Emerald, Ice Cyan, Aqua, subtle Violet)
    vec2 mintCenter = vec2(0.24 + sin(t * 0.9) * 0.06, 0.56 + cos(t * 0.7) * 0.04);
    vec2 cyanCenter = vec2(0.76 + cos(t * 0.8) * 0.05, 0.44 + sin(t * 0.6) * 0.05);
    vec2 violetCenter = vec2(0.52 + sin(t * 0.5) * 0.04, 0.82);

    float dMint = distance(uv, mintCenter);
    float dCyan = distance(uv, cyanCenter);
    float dViolet = distance(uv, violetCenter);

    // Subtle flowing diagonal illumination band
    float ribbonWave = sin(uv.x * 3.8 + uv.y * 2.2 - t * 1.4) * 0.5 + 0.5;
    float bandMask = exp(-pow((uv.y - (0.48 + sin(uv.x * 3.1 + t) * 0.08)) * 3.6, 2.0));

    vec3 mintGlow = vec3(0.031, 0.494, 0.396) * exp(-dMint * 2.9) * 0.52;
    vec3 cyanGlow = vec3(0.196, 0.710, 1.000) * exp(-dCyan * 3.2) * 0.34;
    vec3 violetGlow = vec3(0.514, 0.400, 0.949) * exp(-dViolet * 3.5) * 0.22;
    vec3 bandGlow = mix(vec3(0.145, 0.839, 0.627), vec3(0.384, 0.863, 0.922), uv.x)
                    * bandMask * ribbonWave * 0.11;

    vec3 col = base + mintGlow + cyanGlow + violetGlow + bandGlow;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const HORIZON_GRID_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vec2 cell = abs(fract(vUv * vec2(18.0, 10.0) - 0.5) - 0.5);
    float line = min(cell.x, cell.y);
    float mask = 1.0 - smoothstep(0.012, 0.042, line);

    float radialFade = smoothstep(0.65, 0.08, distance(vUv, vec2(0.5, 0.55)));
    vec3 lineColor = mix(vec3(0.145, 0.839, 0.627), vec3(0.384, 0.863, 0.922), vUv.x);
    gl_FragColor = vec4(lineColor, mask * radialFade * 0.14);
  }
`;

export function AmbientEnvironment({ reducedMotion = false }: AmbientEnvironmentProps) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const { backdropMat, gridMat } = useMemo(() => {
    const backdrop = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uReducedMotion: { value: reducedMotion ? 1 : 0 },
      },
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      depthWrite: false,
    });

    const grid = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: HORIZON_GRID_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });

    return { backdropMat: backdrop, gridMat: grid };
  }, []);

  useEffect(() => {
    backdropMat.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
  }, [reducedMotion, backdropMat]);

  useEffect(() => {
    return () => {
      backdropMat.dispose();
      gridMat.dispose();
    };
  }, [backdropMat, gridMat]);

  useFrame((state) => {
    if (!reducedMotion) {
      backdropMat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#0B1220', 0.064]} />

      {/* Balanced 3-point + emerald/aqua studio lighting */}
      <hemisphereLight args={['#62DCEB', '#087E65', 0.58]} />
      <directionalLight position={[4.5, 5.5, 5]} intensity={1.38} color="#F8FCFF" />
      <directionalLight position={[-4.5, -2.0, -2.5]} intensity={0.72} color="#25D6A0" />
      <pointLight position={[2.6, 1.8, 2.4]} intensity={1.05} distance={9} color="#32B5FF" />
      <pointLight position={[-2.2, 2.2, -1.8]} intensity={0.8} distance={8} color="#8366F2" />

      {/* Midnight navy animated gradient depth backdrop */}
      <mesh position={[0, 0, -4.6]} material={backdropMat} renderOrder={-2}>
        <planeGeometry args={[19, 13]} />
      </mesh>

      {/* Architectural horizon precision floor plane */}
      <mesh
        position={[0, -1.35, -0.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={gridMat}
        renderOrder={-1}
      >
        <planeGeometry args={[12, 7]} />
      </mesh>
    </>
  );
}
