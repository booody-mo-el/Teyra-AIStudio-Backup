import { motion, useReducedMotion } from 'motion/react';
import { useId, useMemo } from 'react';
import { TEYRA_EASE } from '../motion/TeyraMotion';

export type BarDigitsPhase = 'opening' | 'reveal' | 'brand' | 'exit';

interface BarBuiltDigitsProps {
  value?: string;
  phase: BarDigitsPhase;
}

interface BarSegment {
  x: number;
  w: number;
}

type DigitMatrix = BarSegment[][];

// 18-row horizontal bar construction blueprints for bold architectural numerals
const DIGIT_BLUEPRINTS: Record<string, DigitMatrix> = {
  '4': [
    [{ x: 56, w: 36 }],
    [{ x: 46, w: 46 }],
    [{ x: 36, w: 22 }, { x: 68, w: 24 }],
    [{ x: 26, w: 22 }, { x: 68, w: 24 }],
    [{ x: 16, w: 22 }, { x: 68, w: 24 }],
    [{ x: 6, w: 22 }, { x: 68, w: 24 }],
    [{ x: 2, w: 22 }, { x: 68, w: 24 }],
    [{ x: 2, w: 22 }, { x: 68, w: 24 }],
    [{ x: 2, w: 22 }, { x: 68, w: 24 }],
    [{ x: 2, w: 102 }],
    [{ x: 2, w: 102 }],
    [{ x: 68, w: 24 }],
    [{ x: 68, w: 24 }],
    [{ x: 68, w: 24 }],
    [{ x: 68, w: 24 }],
    [{ x: 68, w: 24 }],
    [{ x: 68, w: 24 }],
    [{ x: 68, w: 24 }],
  ],
  '0': [
    [{ x: 22, w: 62 }],
    [{ x: 11, w: 84 }],
    [{ x: 4, w: 28 }, { x: 74, w: 28 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 2, w: 24 }, { x: 80, w: 24 }],
    [{ x: 4, w: 28 }, { x: 74, w: 28 }],
    [{ x: 11, w: 84 }],
    [{ x: 22, w: 62 }],
  ],
};

const DIGIT_WIDTH = 106;
const DIGIT_GAP = 30;
const ROW_PITCH = 9.5;
const BAR_HEIGHT = 6;

/**
 * Custom React + Motion bar-built digits implementation inspired by kinetic bar-slice numerals.
 * Uses SVG user-space x/width animations and useId() scoped mask/gradient IDs so bar origins
 * and masks render identically across all browsers and viewport sizes without collisions.
 */
export function BarBuiltDigits({ value = '404', phase }: BarBuiltDigitsProps) {
  const reduced = Boolean(useReducedMotion());
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const maskId = `teyra-bar-mask-${uid}`;
  const sweepId = `teyra-bar-sweep-${uid}`;

  const digits = useMemo(
    () => value.split('').filter((ch) => Boolean(DIGIT_BLUEPRINTS[ch])),
    [value],
  );

  const totalWidth = digits.length * DIGIT_WIDTH + Math.max(0, digits.length - 1) * DIGIT_GAP;
  const totalHeight = 17 * ROW_PITCH + BAR_HEIGHT;

  const flattenedBars = useMemo(() => {
    const items: {
      key: string;
      x: number;
      y: number;
      w: number;
      digitIdx: number;
      rowIdx: number;
      delay: number;
      fromRight: boolean;
      accentColor: string;
    }[] = [];

    const accentCycle = ['#25D6A0', '#62DCEB', '#32B5FF', '#8366F2'];

    digits.forEach((char, digitIdx) => {
      const matrix = DIGIT_BLUEPRINTS[char];
      const offsetX = digitIdx * (DIGIT_WIDTH + DIGIT_GAP);
      matrix.forEach((segments, rowIdx) => {
        segments.forEach((seg, segIdx) => {
          const fromRight = (rowIdx + digitIdx) % 2 === 1;
          items.push({
            key: `${digitIdx}-${rowIdx}-${segIdx}`,
            x: offsetX + seg.x,
            y: rowIdx * ROW_PITCH,
            w: seg.w,
            digitIdx,
            rowIdx,
            delay: digitIdx * 0.13 + rowIdx * 0.024 + segIdx * 0.018,
            fromRight,
            accentColor: accentCycle[(rowIdx + digitIdx) % accentCycle.length],
          });
        });
      });
    });

    return items;
  }, [digits]);

  const isCollapsing = phase === 'brand' || phase === 'exit';

  return (
    <div
      className="relative w-full max-w-[330px] sm:max-w-[500px] md:max-w-[580px] px-2 sm:px-4 select-none"
      style={{ filter: 'drop-shadow(0 10px 32px rgba(37, 214, 160, 0.16))' }}
      dir="ltr"
    >
      <svg
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        className="w-full h-auto block overflow-visible"
        role="img"
        aria-label={value}
      >
        <defs>
          <mask id={maskId}>
            <rect width={totalWidth} height={totalHeight} fill="black" />
            {flattenedBars.map((bar) => (
              <rect
                key={`mask-${bar.key}`}
                x={bar.x}
                y={bar.y}
                width={bar.w}
                height={BAR_HEIGHT}
                rx={1.6}
                fill="white"
              />
            ))}
          </mask>

          <linearGradient id={sweepId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#25D6A0" stopOpacity="0" />
            <stop offset="32%" stopColor="#25D6A0" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="68%" stopColor="#62DCEB" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#8366F2" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Faint precision matrix guide tracks behind the digits */}
        <g opacity={isCollapsing ? 0 : 0.15}>
          {digits.map((_, dIdx) => {
            const ox = dIdx * (DIGIT_WIDTH + DIGIT_GAP);
            return Array.from({ length: 18 }).map((__, rIdx) => (
              <rect
                key={`track-${dIdx}-${rIdx}`}
                x={ox}
                y={rIdx * ROW_PITCH + BAR_HEIGHT * 0.42}
                width={DIGIT_WIDTH}
                height={0.85}
                fill="#62DCEB"
              />
            ));
          })}
        </g>

        {/* Animated Horizontal Construction Bars using native SVG coordinates */}
        <g>
          {flattenedBars.map((bar) => (
            <motion.rect
              key={bar.key}
              y={bar.y}
              height={BAR_HEIGHT}
              rx={1.6}
              initial={
                reduced
                  ? { x: bar.x, width: bar.w, opacity: 1, fill: '#E9FFF8' }
                  : {
                      x: bar.fromRight ? bar.x + bar.w : bar.x,
                      width: 0,
                      opacity: 0.25,
                      fill: bar.accentColor,
                    }
              }
              animate={
                isCollapsing
                  ? {
                      x: bar.fromRight ? bar.x : bar.x + bar.w,
                      width: 0,
                      opacity: 0,
                      fill: bar.accentColor,
                    }
                  : {
                      x: bar.x,
                      width: bar.w,
                      opacity: 1,
                      fill: '#E9FFF8',
                    }
              }
              transition={
                reduced
                  ? { duration: 0.18 }
                  : isCollapsing
                    ? {
                        duration: 0.32,
                        delay: (17 - bar.rowIdx) * 0.011,
                        ease: TEYRA_EASE,
                      }
                    : {
                        x: { duration: 0.46, delay: bar.delay, ease: TEYRA_EASE },
                        width: { duration: 0.46, delay: bar.delay, ease: TEYRA_EASE },
                        opacity: { duration: 0.22, delay: bar.delay, ease: TEYRA_EASE },
                        fill: { duration: 0.48, delay: bar.delay + 0.14, ease: TEYRA_EASE },
                      }
              }
            />
          ))}
        </g>

        {/* Scene 2 Specular Light Sweep clipped strictly to the assembled 404 bars */}
        {!reduced && phase === 'reveal' && (
          <g mask={`url(#${maskId})`}>
            <motion.g
              initial={{ x: -150, opacity: 0.95 }}
              animate={{ x: totalWidth + 40, opacity: 0.95 }}
              transition={{ duration: 0.95, ease: TEYRA_EASE }}
            >
              <rect
                x={0}
                y={-16}
                width={140}
                height={totalHeight + 32}
                fill={`url(#${sweepId})`}
              />
            </motion.g>
          </g>
        )}
      </svg>
    </div>
  );
}
