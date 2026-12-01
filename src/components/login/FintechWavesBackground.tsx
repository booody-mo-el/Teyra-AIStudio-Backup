import { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../../types/atm';

interface FintechWavesBackgroundProps {
  theme: ThemeMode;
  paused?: boolean;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Adapted from 21st.dev @zelray/fintech-waves shader pattern, recolored strictly to Teyra palette
const FRAGMENT_SHADER = `
  precision mediump float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_isDark;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      val += amp * noise(p);
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / max(u_resolution.xy, vec2(1.0));
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 st = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    // Subtle pointer pull
    vec2 m = (u_mouse - 0.5) * 0.14;
    float t = u_time * 0.14;

    // Flowing fintech ribbon distortion
    float n1 = fbm(st * 1.9 + vec2(t * 0.7, -t * 0.35) + m);
    float n2 = fbm(st * 2.6 + vec2(-t * 0.45, n1 * 1.35));

    // Three layered smooth sinusoidal fintech waves
    float w1 = sin(st.x * 2.7 + n1 * 3.1 - t * 1.3) * 0.22;
    float waveBand1 = exp(-abs(st.y - w1 + 0.08) * 4.8);

    float w2 = cos(st.x * 2.1 - n2 * 2.8 + t * 0.95) * 0.26;
    float waveBand2 = exp(-abs(st.y - w2 - 0.12) * 4.2);

    float w3 = sin(st.x * 3.4 + n2 * 2.2 - t * 1.65) * 0.18;
    float waveBand3 = exp(-abs(st.y - w3 + 0.22) * 6.0);

    // Teyra Brand Palette
    vec3 midnightNavy = vec3(0.043, 0.071, 0.125); // #0B1220
    vec3 deepEmerald  = vec3(0.031, 0.494, 0.396); // #087E65
    vec3 electricMint = vec3(0.145, 0.839, 0.627); // #25D6A0
    vec3 iceCyan      = vec3(0.384, 0.863, 0.922); // #62DCEB
    vec3 aquaBlue     = vec3(0.196, 0.710, 1.000); // #32B5FF
    vec3 violet       = vec3(0.514, 0.400, 0.949); // #8366F2

    // Dark theme shader composition
    vec3 darkBg = midnightNavy;
    darkBg = mix(darkBg, vec3(0.06, 0.115, 0.205), clamp(n1 * 0.75, 0.0, 1.0));
    darkBg += deepEmerald * waveBand1 * 0.46;
    darkBg += mix(electricMint, iceCyan, uv.x) * pow(waveBand1, 2.2) * 0.24;
    darkBg += mix(aquaBlue, iceCyan, n2) * waveBand2 * 0.22;
    darkBg += mix(violet, aquaBlue, uv.y) * waveBand3 * 0.16;

    // Subtle edge vignette for crisp foreground legibility
    float vignette = smoothstep(1.25, 0.25, length(st));
    darkBg *= mix(0.76, 1.0, vignette);

    // Light theme shader composition (crisp ice canvas #F4F7FB with translucent mint/cyan/aqua waves)
    vec3 lightCanvas = vec3(0.957, 0.969, 0.984); // #F4F7FB
    vec3 lightCool   = vec3(0.902, 0.941, 0.976); // #E6F0F9
    vec3 lightBg = mix(lightCanvas, lightCool, clamp(n1 * 0.85, 0.0, 1.0));
    lightBg = mix(lightBg, mix(electricMint, iceCyan, 0.6), waveBand1 * 0.17);
    lightBg = mix(lightBg, mix(aquaBlue, iceCyan, 0.45), waveBand2 * 0.13);
    lightBg = mix(lightBg, mix(violet, deepEmerald, 0.7), waveBand3 * 0.09);

    vec3 color = mix(lightBg, darkBg, u_isDark);
    gl_FragColor = vec4(color, 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext)) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Full-screen WebGL Fintech Waves shader background inspired by 21st.dev @zelray/fintech-waves,
 * strictly adapted to Teyra's color system with software-GL pacing, visibility pause, and CSS fallback.
 */
export function FintechWavesBackground({ theme, paused = false }: FintechWavesBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true,
  );

  const themeTargetRef = useRef(theme === 'dark' ? 1 : 0);
  const themeCurrentRef = useRef(theme === 'dark' ? 1 : 0);
  const reducedMotionRef = useRef(readPrefersReducedMotion());
  const pausedRef = useRef(paused || !tabVisible);
  const mouseTargetRef = useRef({ x: 0.5, y: 0.5 });
  const mouseCurrentRef = useRef({ x: 0.5, y: 0.5 });
  const resumeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeTargetRef.current = theme === 'dark' ? 1 : 0;
  }, [theme]);

  useEffect(() => {
    pausedRef.current = paused || !tabVisible;
    if (!pausedRef.current && !reducedMotionRef.current) {
      resumeLoopRef.current?.();
    }
  }, [paused, tabVisible]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
      if (!mq.matches && !pausedRef.current) {
        resumeLoopRef.current?.();
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      mouseTargetRef.current.x = e.clientX / Math.max(1, window.innerWidth);
      mouseTargetRef.current.y = 1 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) {
      setWebglReady(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uIsDark = gl.getUniformLocation(program, 'u_isDark');

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const nextH = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (nextW !== width || nextH !== height) {
        width = nextW;
        height = nextH;
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };
    resize();

    const startTime = performance.now();
    let elapsedAtPause = 1.4;
    let frameId = 0;
    let timeoutId = 0;
    let disposed = false;
    let loopActive = false;

    const drawFrame = (timeSec: number) => {
      if (disposed) return;
      resize();
      // Smooth theme & mouse transitions
      themeCurrentRef.current += (themeTargetRef.current - themeCurrentRef.current) * 0.14;
      mouseCurrentRef.current.x += (mouseTargetRef.current.x - mouseCurrentRef.current.x) * 0.08;
      mouseCurrentRef.current.y += (mouseTargetRef.current.y - mouseCurrentRef.current.y) * 0.08;

      gl.uniform2f(uRes, width, height);
      gl.uniform1f(uTime, timeSec);
      gl.uniform2f(uMouse, mouseCurrentRef.current.x, mouseCurrentRef.current.y);
      gl.uniform1f(uIsDark, themeCurrentRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const scheduleNext = () => {
      if (disposed || reducedMotionRef.current) {
        loopActive = false;
        return;
      }
      loopActive = true;
      if (isSoftwareGl) {
        timeoutId = window.setTimeout(tick, 90);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      if (!pausedRef.current && !reducedMotionRef.current) {
        elapsedAtPause = (performance.now() - startTime) * 0.001;
        drawFrame(elapsedAtPause);
      }
      scheduleNext();
    };

    resumeLoopRef.current = () => {
      if (!disposed && !loopActive && !reducedMotionRef.current) {
        scheduleNext();
      }
    };

    // Always draw crisp initial frame immediately
    drawFrame(1.4);
    if (!reducedMotionRef.current) {
      scheduleNext();
    }

    const onResize = () => {
      resize();
      if (reducedMotionRef.current || pausedRef.current) {
        drawFrame(reducedMotionRef.current ? 1.4 : elapsedAtPause);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      setWebglReady(false);
    };

    window.addEventListener('resize', onResize);
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    return () => {
      disposed = true;
      resumeLoopRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {webglReady ? (
        <canvas ref={canvasRef} className="w-full h-full block" />
      ) : (
        /* Graceful zero-WebGL gradient + bezier waves fallback */
        <div
          className={`w-full h-full transition-colors duration-300 ${
            theme === 'dark'
              ? 'bg-[#0B1220] bg-[radial-gradient(85%_60%_at_18%_25%,rgba(8,126,101,0.34),transparent_65%),radial-gradient(75%_55%_at_85%_75%,rgba(50,181,255,0.2),transparent_65%),radial-gradient(60%_50%_at_65%_20%,rgba(131,102,242,0.14),transparent_65%)]'
              : 'bg-[#F4F7FB] bg-[radial-gradient(85%_60%_at_18%_25%,rgba(37,214,160,0.18),transparent_65%),radial-gradient(75%_55%_at_85%_75%,rgba(98,220,235,0.22),transparent_65%),radial-gradient(60%_50%_at_65%_20%,rgba(50,181,255,0.12),transparent_65%)]'
          }`}
        />
      )}

      {/* Subtle architectural coordinate grid inspired by 21st.dev Financial Hero */}
      <div
        className={`absolute inset-0 ${
          theme === 'dark' ? 'opacity-[0.065]' : 'opacity-[0.045]'
        }`}
        style={{
          backgroundImage:
            theme === 'dark'
              ? 'linear-gradient(to right, rgba(98,220,235,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(98,220,235,0.45) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(20,34,56,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,34,56,0.4) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 35%, transparent 100%)',
        }}
      />
    </div>
  );
}
