import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';
import { TEYRA_EASE } from './motion/TeyraMotion';

interface FinancialFlowBackdropProps {
  variant?: 'vault' | 'balance';
  rtl?: boolean;
}

interface PathwaySpec {
  d: string;
  dash: string;
  startOffset: number;
  endOffset: number;
  duration: number;
  delay: number;
  repeatDelay: number;
  node?: { cx: number; cy: number };
}

const VAULT_PATHS: PathwaySpec[] = [
  {
    d: 'M -16 154 C 78 136, 132 54, 224 42 C 296 32, 348 76, 424 50',
    dash: '52 420',
    startOffset: 440,
    endOffset: -80,
    duration: 3.8,
    delay: 0.35,
    repeatDelay: 2.0,
    node: { cx: 224, cy: 42 },
  },
  {
    d: 'M -16 196 C 95 184, 165 116, 255 102 C 318 92, 366 122, 424 96',
    dash: '44 420',
    startOffset: 430,
    endOffset: -80,
    duration: 4.4,
    delay: 1.05,
    repeatDelay: 2.4,
    node: { cx: 255, cy: 102 },
  },
  {
    d: 'M 44 234 C 142 198, 214 162, 310 156 C 358 152, 392 168, 424 152',
    dash: '38 400',
    startOffset: 400,
    endOffset: -70,
    duration: 4.1,
    delay: 1.65,
    repeatDelay: 2.6,
  },
];

const BALANCE_PATHS: PathwaySpec[] = [
  {
    d: 'M 140 198 C 230 174, 305 92, 418 70 C 492 56, 548 82, 616 52',
    dash: '58 520',
    startOffset: 540,
    endOffset: -90,
    duration: 4.2,
    delay: 0.3,
    repeatDelay: 1.9,
    node: { cx: 418, cy: 70 },
  },
  {
    d: 'M 205 224 C 288 192, 362 138, 468 124 C 536 114, 578 134, 616 112',
    dash: '46 500',
    startOffset: 520,
    endOffset: -90,
    duration: 4.8,
    delay: 1.1,
    repeatDelay: 2.3,
    node: { cx: 468, cy: 124 },
  },
  {
    d: 'M 278 228 C 356 206, 434 176, 518 168 C 564 164, 592 174, 616 164',
    dash: '36 460',
    startOffset: 480,
    endOffset: -80,
    duration: 4.5,
    delay: 1.85,
    repeatDelay: 2.5,
  },
];

export function FinancialFlowBackdrop({
  variant = 'vault',
  rtl = false,
}: FinancialFlowBackdropProps) {
  const reduced = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, '');
  const paths = variant === 'vault' ? VAULT_PATHS : BALANCE_PATHS;
  const viewBox = variant === 'vault' ? '0 0 400 240' : '0 0 600 220';

  const gradAId = `teyra-flow-${uid}-a`;
  const gradBId = `teyra-flow-${uid}-b`;
  const glowId = `teyra-flow-${uid}-glow`;
  const fadeMaskId = `teyra-flow-${uid}-fade`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${rtl ? '-scale-x-100' : ''}`}
    >
      <svg
        viewBox={viewBox}
        preserveAspectRatio="none"
        className={`w-full h-full ${variant === 'vault' ? 'opacity-80' : 'opacity-45 dark:opacity-60'}`}
        fill="none"
      >
        <defs>
          <linearGradient id={gradAId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#25D6A0" stopOpacity="0" />
            <stop offset="44%" stopColor="#25D6A0" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#62DCEB" stopOpacity="0.18" />
          </linearGradient>

          <linearGradient id={gradBId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#32B5FF" stopOpacity="0" />
            <stop offset="50%" stopColor="#62DCEB" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#8366F2" stopOpacity="0.22" />
          </linearGradient>

          {/* Soft readability fade mask so balance text side stays quiet and ultra-sharp */}
          <linearGradient id={fadeMaskId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity={variant === 'balance' ? '0.08' : '0.45'} />
            <stop offset="38%" stopColor="white" stopOpacity={variant === 'balance' ? '0.42' : '0.85'} />
            <stop offset="100%" stopColor="white" stopOpacity="1" />
          </linearGradient>

          <mask id={`${fadeMaskId}-mask`}>
            <rect width="100%" height="100%" fill={`url(#${fadeMaskId})`} />
          </mask>

          <filter id={glowId} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
          </filter>
        </defs>

        <g mask={`url(#${fadeMaskId}-mask)`}>
          {paths.map((spec, idx) => {
            const isEven = idx % 2 === 0;
            const pulseColor = isEven ? '#25D6A0' : '#62DCEB';
            return (
              <g key={spec.d}>
                {/* Base hairline pathway */}
                <motion.path
                  d={spec.d}
                  stroke={`url(#${isEven ? gradAId : gradBId})`}
                  strokeWidth={idx === 0 ? 1.6 : 1.15}
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.9, delay: idx * 0.12, ease: TEYRA_EASE }
                  }
                />

                {/* Soft blurred tracer halo behind active light pulse */}
                {!reduced && (
                  <motion.path
                    d={spec.d}
                    stroke={pulseColor}
                    strokeWidth={idx === 0 ? 4.2 : 3.0}
                    strokeLinecap="round"
                    strokeDasharray={spec.dash}
                    filter={`url(#${glowId})`}
                    initial={{ strokeDashoffset: spec.startOffset, opacity: 0 }}
                    animate={{
                      strokeDashoffset: spec.endOffset,
                      opacity: [0, 0.42, 0.42, 0],
                    }}
                    transition={{
                      duration: spec.duration,
                      delay: spec.delay,
                      repeat: Infinity,
                      repeatDelay: spec.repeatDelay,
                      ease: 'easeInOut',
                    }}
                  />
                )}

                {/* Crisp core luminous light pulse */}
                {!reduced && (
                  <motion.path
                    d={spec.d}
                    stroke={pulseColor}
                    strokeWidth={idx === 0 ? 2.1 : 1.5}
                    strokeLinecap="round"
                    strokeDasharray={spec.dash}
                    initial={{ strokeDashoffset: spec.startOffset, opacity: 0 }}
                    animate={{
                      strokeDashoffset: spec.endOffset,
                      opacity: [0, 0.85, 0.85, 0],
                    }}
                    transition={{
                      duration: spec.duration,
                      delay: spec.delay,
                      repeat: Infinity,
                      repeatDelay: spec.repeatDelay,
                      ease: 'easeInOut',
                    }}
                  />
                )}

                {/* Subtle conduit anchor node */}
                {spec.node && (
                  <motion.circle
                    cx={spec.node.cx}
                    cy={spec.node.cy}
                    r={idx === 0 ? 2.1 : 1.6}
                    fill={pulseColor}
                    initial={reduced ? false : { opacity: 0, scale: 0.6 }}
                    animate={
                      reduced
                        ? { opacity: 0.45, scale: 1 }
                        : { opacity: [0.25, 0.72, 0.25], scale: [0.92, 1.15, 0.92] }
                    }
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : {
                            duration: 3.2,
                            delay: spec.delay + 0.3,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }
                    }
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
