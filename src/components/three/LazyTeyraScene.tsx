import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { TeyraLogo } from '../TeyraLogo';
import type { Teyra3DSceneProps } from './Teyra3DScene';

const Teyra3DScene = lazy(() => import('./Teyra3DScene'));

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface LazyTeyraSceneProps extends Teyra3DSceneProps {
  className?: string;
}

export function LazyTeyraScene({
  compact = false,
  maskedCard = '4532 •••• •••• 9904',
  holderName = 'DEMO CARDHOLDER',
  className = '',
}: LazyTeyraSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglAvailable, setWebglAvailable] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [tabVisible, setTabVisible] = useState<boolean>(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true,
  );

  useEffect(() => {
    setWebglAvailable(hasWebGLSupport());
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      setTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fallbackView = (
    <div className="w-full h-full relative overflow-hidden teyra-vault-gradient flex flex-col items-center justify-center p-6">
      {/* Flowing Bezier light ribbons SVG fallback (zero spheres/circles) */}
      <svg
        className="absolute inset-0 w-full h-full opacity-55 pointer-events-none"
        viewBox="0 0 420 420"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="teyraRibbon1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#087E65" stopOpacity="0" />
            <stop offset="45%" stopColor="#25D6A0" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#62DCEB" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="teyraRibbon2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#32B5FF" stopOpacity="0" />
            <stop offset="50%" stopColor="#62DCEB" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8366F2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M -20 265 C 90 120, 260 290, 440 135"
          stroke="url(#teyraRibbon1)"
          strokeWidth="3.5"
        />
        <path
          d="M -20 140 C 120 250, 270 95, 440 245"
          stroke="url(#teyraRibbon2)"
          strokeWidth="2.5"
        />
        <path
          d="M -20 315 C 140 215, 290 340, 440 195"
          stroke="url(#teyraRibbon2)"
          strokeWidth="1.5"
          opacity="0.7"
        />
      </svg>

      {/* Styled static liquid-glass fictional card fallback */}
      <div className="relative z-10 w-full max-w-[276px] rounded-2xl border border-white/20 bg-gradient-to-br from-[#142238]/92 via-[#1A2B43]/88 to-[#087E65]/35 p-4 text-[#F4F7FB] shadow-xl">
        <div className="flex items-center justify-between">
          <TeyraLogo size="sm" onDark />
          <span className="text-[10px] font-semibold tracking-wide text-[#62DCEB]">
            DEMO CARD
          </span>
        </div>
        <div className="mt-5 mb-3 w-8 h-5 rounded-md bg-gradient-to-br from-[#25D6A0] to-[#087E65] opacity-90" />
        <p className="font-mono text-sm tracking-wider tabular-nums" dir="ltr">
          {maskedCard}
        </p>
        <p className="mt-2 text-[11px] text-[#AAB7C9] truncate">{holderName}</p>
      </div>
    </div>
  );

  if (!webglAvailable || contextLost) {
    return (
      <div ref={containerRef} className={`w-full h-full ${className}`}>
        {fallbackView}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`w-full h-full ${className}`}>
      <SceneErrorBoundary fallback={fallbackView}>
        <Suspense fallback={fallbackView}>
          <Teyra3DScene
            compact={compact}
            maskedCard={maskedCard}
            holderName={holderName}
            paused={!isVisible || !tabVisible}
            onContextLostFallback={() => setContextLost(true)}
          />
        </Suspense>
      </SceneErrorBoundary>
    </div>
  );
}
