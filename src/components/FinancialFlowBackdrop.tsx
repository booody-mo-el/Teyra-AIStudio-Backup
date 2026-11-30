import { motion, useReducedMotion } from 'motion/react';
import { TEYRA_EASE } from './motion/TeyraMotion';

interface FinancialFlowBackdropProps {
  variant?: 'vault' | 'balance';
  rtl?: boolean;
}

const VAULT_PATHS = [
  'M -12 150 C 78 135, 130 58, 224 44 C 296 34, 348 76, 420 52',
  'M -12 192 C 95 182, 165 118, 255 104 C 318 94, 366 120, 420 98',
  'M 40 232 C 138 198, 212 162, 310 156 C 358 152, 392 168, 420 154',
];

const BALANCE_PATHS = [
  'M 120 190 C 210 170, 290 95, 410 74 C 485 60, 540 86, 612 58',
  'M 190 220 C 275 190, 355 142, 465 128 C 535 118, 575 135, 612 115',
];

export function FinancialFlowBackdrop({
  variant = 'vault',
  rtl = false,
}: FinancialFlowBackdropProps) {
  const reduced = useReducedMotion();
  const paths = variant === 'vault' ? VAULT_PATHS : BALANCE_PATHS;
  const viewBox = variant === 'vault' ? '0 0 400 240' : '0 0 600 220';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${rtl ? '-scale-x-100' : ''}`}
    >
      <svg
        viewBox={viewBox}
        preserveAspectRatio="none"
        className={`w-full h-full ${variant === 'vault' ? 'opacity-70' : 'opacity-35 dark:opacity-50'}`}
        fill="none"
      >
        <defs>
          <linearGradient id={`flowGrad-${variant}-a`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#25D6A0" stopOpacity="0" />
            <stop offset="48%" stopColor="#25D6A0" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#62DCEB" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={`flowGrad-${variant}-b`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#32B5FF" stopOpacity="0" />
            <stop offset="52%" stopColor="#62DCEB" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8366F2" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {paths.map((d, idx) => (
          <g key={idx}>
            {/* Base hairline pathway */}
            <motion.path
              d={d}
              stroke={`url(#flowGrad-${variant}-${idx % 2 === 0 ? 'a' : 'b'})`}
              strokeWidth={idx === 0 ? 1.8 : 1.2}
              initial={reduced ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.9, delay: idx * 0.12, ease: TEYRA_EASE }
              }
            />

            {/* Traveling subtle light pulse ribbon */}
            {!reduced && (
              <motion.path
                d={d}
                stroke={idx % 2 === 0 ? '#25D6A0' : '#62DCEB'}
                strokeWidth={idx === 0 ? 2.2 : 1.5}
                strokeLinecap="round"
                strokeDasharray="44 360"
                initial={{ strokeDashoffset: 380, opacity: 0.65 }}
                animate={{ strokeDashoffset: -60, opacity: [0, 0.75, 0] }}
                transition={{
                  duration: 3.6 + idx * 0.5,
                  delay: 0.4 + idx * 0.45,
                  repeat: Infinity,
                  repeatDelay: 2.2,
                  ease: 'easeInOut',
                }}
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
