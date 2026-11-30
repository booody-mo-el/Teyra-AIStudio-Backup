import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

interface TeyraWaterCardProps {
  position?: [number, number, number];
  scale?: number;
  maskedCard?: string;
  holderName?: string;
  interactiveTilt?: boolean;
  reducedMotion?: boolean;
  isSoftwareGl?: boolean;
}

const LIQUID_GLASS_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uRippleOrigin;
  uniform float uRippleTime;
  uniform float uReducedMotion;

  varying vec2 vUv;
  varying float vElevation;
  varying vec2 vNormalSlope;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float motionScale = 1.0 - uReducedMotion;
    float t = uTime * motionScale;

    // Gentle multi-octave liquid swells across the glass card surface
    float wave1 = sin(uv.x * 7.5 + t * 1.15) * cos(uv.y * 5.2 - t * 0.85);
    float wave2 = sin((uv.x * 0.7 + uv.y * 0.9) * 11.0 - t * 1.45) * 0.5;
    float pointerDist = distance(uv, uPointer);
    float pointerWake = sin(pointerDist * 18.0 - t * 2.2) * exp(-pointerDist * 4.2) * 0.45;

    // Radial click/tap ripple
    float rippleAge = max(0.0, uTime - uRippleTime);
    float rippleDist = distance(uv, uRippleOrigin);
    float rippleEnvelope = exp(-rippleAge * 2.2) * exp(-rippleDist * 4.5) * step(0.001, uRippleTime);
    float ripple = sin(rippleDist * 26.0 - rippleAge * 9.5) * rippleEnvelope * 1.4;

    float elevation = (wave1 * 0.009 + wave2 * 0.005 + pointerWake * 0.008 + ripple * 0.016) * motionScale;
    pos.z += elevation;

    // Approximate surface slope for fragment caustics & refraction
    float dx = cos(uv.x * 7.5 + t * 1.15) * cos(uv.y * 5.2 - t * 0.85) * 0.65
             + cos((uv.x * 0.7 + uv.y * 0.9) * 11.0 - t * 1.45) * 0.35;
    float dy = -sin(uv.x * 7.5 + t * 1.15) * sin(uv.y * 5.2 - t * 0.85) * 0.55
             + cos((uv.x * 0.7 + uv.y * 0.9) * 11.0 - t * 1.45) * 0.45;

    vElevation = elevation;
    vNormalSlope = vec2(dx, dy) * motionScale;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const LIQUID_GLASS_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uRippleOrigin;
  uniform float uRippleTime;
  uniform float uReducedMotion;

  varying vec2 vUv;
  varying float vElevation;
  varying vec2 vNormalSlope;

  void main() {
    float motionScale = 1.0 - uReducedMotion;
    float t = uTime * motionScale;

    // Pseudo-normal from liquid slope
    vec3 normal = normalize(vec3(-vNormalSlope.x * 0.45, -vNormalSlope.y * 0.45, 1.0));
    vec3 viewDir = normalize(vec3((vUv - 0.5) * 0.4, 1.0));

    // Fresnel liquid glass rim sheen
    float fresnel = pow(1.0 - max(0.0, dot(normal, viewDir)), 2.6);

    // Emerald, Ice Cyan, Aqua Blue, and subtle Violet caustic ribbons
    vec3 mint = vec3(0.145, 0.839, 0.627);     // #25D6A0
    vec3 cyan = vec3(0.384, 0.863, 0.922);     // #62DCEB
    vec3 aqua = vec3(0.196, 0.710, 1.000);     // #32B5FF
    vec3 violet = vec3(0.514, 0.400, 0.949);   // #8366F2

    float causticBand = sin(vUv.x * 6.0 + vUv.y * 4.0 + vNormalSlope.x * 2.2 + t * 0.7);
    float caustic = smoothstep(0.35, 0.98, causticBand * 0.5 + 0.5);

    // Cursor-tracking liquid specular reflection
    float pointerDist = distance(vUv, uPointer);
    float cursorSpec = exp(-pointerDist * 5.8) * 0.34;

    // Click ripple crest highlight
    float rippleAge = max(0.0, uTime - uRippleTime);
    float rippleDist = distance(vUv, uRippleOrigin);
    float rippleCrest = sin(rippleDist * 26.0 - rippleAge * 9.5) * 0.5 + 0.5;
    float rippleMask = exp(-rippleAge * 2.3) * exp(-rippleDist * 4.0) * step(0.001, uRippleTime);
    float rippleGlow = pow(rippleCrest, 3.0) * rippleMask * 0.55;

    // Diagonal glass sheen sweep
    float sheenCoord = (vUv.x * 0.78 + vUv.y * 0.42) - fract(t * 0.09) * 1.9 + 0.45;
    float diagonalSheen = exp(-pow(sheenCoord * 5.2, 2.0)) * 0.22;

    // Rounded rectangle alpha mask so glass sheet aligns cleanly with card bevel
    vec2 centered = abs(vUv - 0.5) * 2.0;
    vec2 corner = max(centered - vec2(0.92, 0.87), 0.0);
    float cornerDist = length(corner);
    float edgeMask = 1.0 - smoothstep(0.06, 0.09, cornerDist);

    vec3 iridescent = mix(mint, cyan, vUv.x * 0.7 + 0.15);
    iridescent = mix(iridescent, aqua, caustic * 0.55);
    iridescent = mix(iridescent, violet, fresnel * 0.45);

    float alpha = (0.08 + fresnel * 0.32 + caustic * 0.1 + cursorSpec * 0.55 + rippleGlow + diagonalSheen) * edgeMask;
    alpha = clamp(alpha, 0.0, 0.52);

    vec3 finalColor = iridescent * (0.65 + caustic * 0.55) + vec3(0.85, 0.98, 1.0) * (cursorSpec + diagonalSheen + rippleGlow * 0.75);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export function TeyraWaterCard({
  position = [0, 0, 0],
  scale = 1,
  maskedCard = '4532 •••• •••• 9904',
  holderName = 'DEMO CARDHOLDER',
  interactiveTilt = true,
  reducedMotion = false,
  isSoftwareGl = false,
}: TeyraWaterCardProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointerUvRef = useRef<THREE.Vector2>(new THREE.Vector2(0.5, 0.5));
  const targetPointerUvRef = useRef<THREE.Vector2>(new THREE.Vector2(0.5, 0.5));
  const { gl } = useThree();

  const cardFaceTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Deep obsidian slate metallic gradient base
      const grad = ctx.createLinearGradient(0, 0, 1024, 640);
      grad.addColorStop(0, '#0C1628');
      grad.addColorStop(0.5, '#13233C');
      grad.addColorStop(1, '#081220');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 640);

      // Subtle radial emerald & aqua atmosphere
      const glow1 = ctx.createRadialGradient(840, 130, 20, 840, 130, 360);
      glow1.addColorStop(0, 'rgba(98, 220, 235, 0.22)');
      glow1.addColorStop(0.55, 'rgba(37, 214, 160, 0.08)');
      glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, 1024, 640);

      const glow2 = ctx.createRadialGradient(180, 520, 10, 180, 520, 340);
      glow2.addColorStop(0, 'rgba(131, 102, 242, 0.14)');
      glow2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, 1024, 640);

      // Architectural open-circle flow geometry
      ctx.strokeStyle = 'rgba(37, 214, 160, 0.22)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(825, 155, 205, 0.35, Math.PI * 1.65);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(98, 220, 235, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(825, 155, 255, 0.85, Math.PI * 1.9);
      ctx.stroke();

      // Contactless NFC arcs
      ctx.strokeStyle = 'rgba(170, 183, 201, 0.55)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(250, 285, 14 + i * 11, -0.65, 0.65);
        ctx.stroke();
      }

      // Wordmark: teyra.
      ctx.fillStyle = '#F4F7FB';
      ctx.font = '700 56px Manrope, system-ui, sans-serif';
      ctx.fillText('teyra', 68, 108);
      ctx.fillStyle = '#25D6A0';
      ctx.fillText('.', 208, 108);

      // Simulation badge (strictly fictional demo data label)
      ctx.fillStyle = '#62DCEB';
      ctx.font = '600 20px Manrope, system-ui, sans-serif';
      ctx.fillText('DEMO SIMULATION CARD', 698, 96);

      // Masked fictional card number
      ctx.fillStyle = '#F4F7FB';
      ctx.font = '600 44px "JetBrains Mono", monospace';
      ctx.fillText(maskedCard, 68, 434);

      // Fictional label & holder name
      ctx.fillStyle = '#AAB7C9';
      ctx.font = '500 19px Manrope, system-ui, sans-serif';
      ctx.fillText('FICTIONAL DEMO ACCOUNT', 68, 515);

      ctx.fillStyle = '#F4F7FB';
      ctx.font = '600 27px Manrope, system-ui, sans-serif';
      ctx.fillText(holderName.toUpperCase(), 68, 558);

      // Bottom subtle mint-to-aqua hairline accent
      const stripe = ctx.createLinearGradient(0, 624, 1024, 624);
      stripe.addColorStop(0, '#25D6A0');
      stripe.addColorStop(0.55, '#62DCEB');
      stripe.addColorStop(1, '#8366F2');
      ctx.fillStyle = stripe;
      ctx.fillRect(0, 626, 1024, 14);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return texture;
  }, [maskedCard, holderName, gl]);

  const waterShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleOrigin: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleTime: { value: 0 },
        uReducedMotion: { value: reducedMotion ? 1 : 0 },
      },
      vertexShader: LIQUID_GLASS_VERTEX_SHADER,
      fragmentShader: LIQUID_GLASS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
  }, []);

  useEffect(() => {
    waterShaderMaterial.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
  }, [reducedMotion, waterShaderMaterial]);

  useEffect(() => {
    return () => {
      cardFaceTexture.dispose();
    };
  }, [cardFaceTexture]);

  useEffect(() => {
    return () => {
      waterShaderMaterial.dispose();
    };
  }, [waterShaderMaterial]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    waterShaderMaterial.uniforms.uTime.value = t;

    // Smoothly damp UV pointer on liquid surface
    pointerUvRef.current.x = THREE.MathUtils.damp(
      pointerUvRef.current.x,
      targetPointerUvRef.current.x,
      8,
      delta,
    );
    pointerUvRef.current.y = THREE.MathUtils.damp(
      pointerUvRef.current.y,
      targetPointerUvRef.current.y,
      8,
      delta,
    );
    waterShaderMaterial.uniforms.uPointer.value.copy(pointerUvRef.current);

    if (!groupRef.current) return;

    groupRef.current.position.set(position[0], position[1], position[2]);

    const pointerX = interactiveTilt && !reducedMotion ? state.pointer.x : 0;
    const pointerY = interactiveTilt && !reducedMotion ? state.pointer.y : 0;

    const targetRotY = -0.14 + pointerX * 0.28;
    const targetRotX = 0.06 - pointerY * 0.18;
    const targetRotZ = -0.02 + pointerX * 0.03;

    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      targetRotY,
      5.5,
      delta,
    );
    groupRef.current.rotation.x = THREE.MathUtils.damp(
      groupRef.current.rotation.x,
      targetRotX,
      5.5,
      delta,
    );
    groupRef.current.rotation.z = THREE.MathUtils.damp(
      groupRef.current.rotation.z,
      targetRotZ,
      5.5,
      delta,
    );
  });

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.uv) {
      targetPointerUvRef.current.copy(e.uv);
    }
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (reducedMotion || !e.uv) return;
    waterShaderMaterial.uniforms.uRippleOrigin.value.copy(e.uv);
    waterShaderMaterial.uniforms.uRippleTime.value = waterShaderMaterial.uniforms.uTime.value;
  };

  return (
    <group ref={groupRef} position={position} scale={scale} rotation={[0.06, -0.14, -0.02]}>
      {/* 1. Brushed titanium chassis */}
      <RoundedBox args={[2.42, 1.52, 0.058]} radius={0.095} smoothness={4}>
        <meshPhysicalMaterial
          color="#16253C"
          metalness={0.82}
          roughness={0.24}
          clearcoat={0.85}
          clearcoatRoughness={0.14}
          iridescence={isSoftwareGl ? 0 : 0.35}
          iridescenceIOR={1.3}
        />
      </RoundedBox>

      {/* 2. Fictional ATM card typography face */}
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[2.28, 1.41]} />
        <meshStandardMaterial
          map={cardFaceTexture}
          roughness={0.34}
          metalness={0.18}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* 3. Interactive Liquid Glass Water Surface Shader */}
      <mesh
        position={[0, 0, 0.033]}
        renderOrder={3}
        material={waterShaderMaterial}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
      >
        <planeGeometry args={[2.3, 1.43, isSoftwareGl ? 24 : 56, isSoftwareGl ? 16 : 36]} />
      </mesh>

      {/* 4. Raised brushed-emerald EMV chip */}
      <group position={[-0.78, 0.06, 0.034]}>
        <RoundedBox args={[0.32, 0.24, 0.014]} radius={0.025} smoothness={2}>
          <meshPhysicalMaterial
            color="#25D6A0"
            metalness={0.9}
            roughness={0.2}
            clearcoat={0.6}
          />
        </RoundedBox>
        <mesh position={[0, 0, 0.008]}>
          <ringGeometry args={[0.045, 0.06, 24]} />
          <meshStandardMaterial color="#087E65" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* 5. Holographic optical emblem on top-right */}
      <mesh position={[0.78, 0.22, 0.034]} renderOrder={4}>
        <torusGeometry args={[0.11, 0.012, 12, 36, Math.PI * 1.55]} />
        <meshPhysicalMaterial
          color="#62DCEB"
          metalness={0.75}
          roughness={0.14}
          iridescence={isSoftwareGl ? 0 : 0.9}
          emissive="#32B5FF"
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* 6. Precision metallic rear edge light accent */}
      <mesh position={[0, -0.73, -0.029]}>
        <boxGeometry args={[2.12, 0.024, 0.012]} />
        <meshStandardMaterial
          color="#62DCEB"
          metalness={0.65}
          roughness={0.2}
          emissive="#25D6A0"
          emissiveIntensity={0.28}
        />
      </mesh>
    </group>
  );
}
