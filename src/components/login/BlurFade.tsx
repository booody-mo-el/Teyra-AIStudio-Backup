import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { TEYRA_EASE } from '../motion/TeyraMotion';

type Direction = 'up' | 'down' | 'left' | 'right' | 'none';

interface BlurFadeProps {
  children: ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  offset?: number;
  direction?: Direction;
  blur?: string;
  active?: boolean;
}

/**
 * Adapted from 21st.dev / Magic UI BlurFade component by Dillion Verma.
 * Staggered compositor opacity + blur + directional settle synchronized with Teyra intro exit.
 */
export function BlurFade({
  children,
  className = '',
  duration = 0.44,
  delay = 0,
  offset = 10,
  direction = 'up',
  blur = '6px',
  active = true,
}: BlurFadeProps) {
  const reduced = Boolean(useReducedMotion());

  if (reduced) {
    return (
      <div className={className} style={{ opacity: active ? 1 : 0 }}>
        {children}
      </div>
    );
  }

  const hiddenOffset =
    direction === 'up'
      ? { y: offset, x: 0 }
      : direction === 'down'
        ? { y: -offset, x: 0 }
        : direction === 'left'
          ? { x: offset, y: 0 }
          : direction === 'right'
            ? { x: -offset, y: 0 }
            : { x: 0, y: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, filter: `blur(${blur})`, ...hiddenOffset }}
      animate={
        active
          ? { opacity: 1, filter: 'blur(0px)', x: 0, y: 0 }
          : { opacity: 0, filter: `blur(${blur})`, ...hiddenOffset }
      }
      transition={{
        duration,
        delay: active ? delay : 0,
        ease: TEYRA_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
