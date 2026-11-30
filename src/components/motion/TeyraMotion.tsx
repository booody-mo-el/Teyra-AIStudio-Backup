import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';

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
}

/**
 * Cursor-responsive subtle specular spotlight for key fintech hero surfaces.
 * Uses compositor-friendly opacity + radial gradient without layout shifts.
 */
export function SpotlightSurface({
  children,
  className = '',
  glowColor = 'rgba(37, 214, 160, 0.11)',
}: SpotlightSurfaceProps) {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    setSpot({ x, y, active: true });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
      className={`relative overflow-hidden ${className}`}
    >
      {!reduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 72%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
