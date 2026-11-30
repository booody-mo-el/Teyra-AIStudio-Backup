import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import type { ReactNode } from 'react';
import { TEYRA_TACTILE_SPRING } from '../motion/TeyraMotion';

interface ShimmerButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  className?: string;
  variant?: 'mint' | 'dark';
}

/**
 * Adapted from 21st.dev / Magic UI ShimmerButton component by Dillion Verma.
 * Adds a traveling luminous mint/cyan sweep across the primary CTA surface.
 */
export function ShimmerButton({
  children,
  className = '',
  variant = 'mint',
  disabled,
  ...props
}: ShimmerButtonProps) {
  const reduced = Boolean(useReducedMotion());

  const surfaceStyles =
    variant === 'mint'
      ? 'bg-gradient-to-r from-[#25D6A0] via-[#34DFAC] to-[#62DCEB] text-[#0B1220] hover:brightness-[1.03] shadow-[0_10px_28px_-12px_rgba(37,214,160,0.6)]'
      : 'bg-[#142238] text-[#F4F7FB] border border-[#2A3A50] hover:bg-[#1A2B43]';

  return (
    <motion.button
      whileTap={reduced || disabled ? undefined : { scale: 0.985 }}
      transition={TEYRA_TACTILE_SPRING}
      disabled={disabled}
      className={`group relative inline-flex items-center justify-center overflow-hidden rounded-xl font-bold transition-all disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D6A0] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B1220] ${surfaceStyles} ${className}`}
      {...props}
    >
      {/* Traveling Shimmer Sweep */}
      {!reduced && !disabled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent teyra-shimmer-sweep"
        />
      )}

      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}
