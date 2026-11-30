import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
} from 'motion/react';
import { useRef, type MouseEvent, type ReactNode } from 'react';

export const TEYRA_EASE = [0.16, 1, 0.3, 1] as const;

export const TEYRA_SPRING = {
  type: 'spring' as const,
  stiffness: 280,
  damping: 28,
  mass: 0.85,
};

export const TEYRA_TACTILE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
};

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  className = '',
  staggerDelay = 0.055,
}: StaggerContainerProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduced ? 0 : staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className = '', ...rest }: StaggerItemProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: reduced
            ? { duration: 0.01 }
            : { duration: 0.38, ease: TEYRA_EASE },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface SpotlightSurfaceProps {
  children: ReactNode;
  className?: string;
  glowColor?: string;
  secondaryGlowColor?: string;
}

const SPOTLIGHT_SPRING = {
  stiffness: 220,
  damping: 28,
  mass: 0.55,
} as const;

const OPACITY_SPRING = {
  stiffness: 180,
  damping: 26,
} as const;

/**
 * Spring-smoothed cursor-responsive specular spotlight and perimeter edge sheen
 * for key fintech hero surfaces. Uses MotionValues so pointer tracking never
 * triggers React re-renders.
 */
export function SpotlightSurface({
  children,
  className = '',
  glowColor = 'rgba(37, 214, 160, 0.13)',
  secondaryGlowColor = 'rgba(98, 220, 235, 0.07)',
}: SpotlightSurfaceProps) {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(240);
  const rawY = useMotionValue(120);
  const rawOpacity = useMotionValue(0);

  const smoothX = useSpring(rawX, SPOTLIGHT_SPRING);
  const smoothY = useSpring(rawY, SPOTLIGHT_SPRING);
  const smoothOpacity = useSpring(rawOpacity, OPACITY_SPRING);

  const surfaceSpotlight = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, ${glowColor}, ${secondaryGlowColor} 38%, transparent 72%)`;
  const borderSpotlight = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, rgba(37, 214, 160, 0.38), rgba(98, 220, 235, 0.20) 44%, transparent 75%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    rawX.set(e.clientX - rect.left);
    rawY.set(e.clientY - rect.top);
    rawOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rawOpacity.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
    >
      {!reduced && (
        <>
          {/* Spring-tracked ambient specular pool */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: smoothOpacity,
              background: surfaceSpotlight,
            }}
          />

          {/* Precision 1px perimeter border illumination */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1px]"
            style={{
              opacity: smoothOpacity,
              background: borderSpotlight,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        </>
      )}
      {children}
    </div>
  );
}
