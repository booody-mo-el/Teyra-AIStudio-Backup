import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';
import type { CurrencyCode } from '../types/atm';
import { TEYRA_EASE } from './motion/TeyraMotion';

interface CurrencyExchangePathProps {
  from: CurrencyCode;
  to: CurrencyCode;
  exchangeRate?: number;
  transitionKey: string;
}

export function CurrencyExchangePath({
  from,
  to,
  exchangeRate,
  transitionKey,
}: CurrencyExchangePathProps) {
  const reduced = useReducedMotion();
  const gradId = useId();

  return (
    <div
      className="relative rounded-xl border border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/80 dark:bg-[#0B1220]/70 px-4 py-3.5 overflow-hidden"
      dir="ltr"
    >
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] font-mono text-xs font-bold text-[#142238] dark:text-[#F4F7FB] shrink-0">
          {from}
        </div>

        <div className="relative flex-1 h-8 flex items-center justify-center">
          <svg
            viewBox="0 0 260 32"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#25D6A0" stopOpacity="0.35" />
                <stop offset="50%" stopColor="#62DCEB" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#8366F2" stopOpacity="0.45" />
              </linearGradient>
            </defs>

            {/* Primary exchange pathway */}
            <path
              d="M 4 16 C 72 4, 188 28, 256 16"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="1.5"
            />
            <path
              d="M 4 16 C 72 28, 188 4, 256 16"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="1.2"
              opacity="0.45"
            />

            {/* Directional light streak triggered cleanly on currency/amount changes */}
            {!reduced && (
              <motion.path
                key={transitionKey}
                d="M 4 16 C 72 4, 188 28, 256 16"
                fill="none"
                stroke="#25D6A0"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="46 220"
                initial={{ strokeDashoffset: 250, opacity: 0 }}
                animate={{ strokeDashoffset: -50, opacity: [0, 1, 0] }}
                transition={{ duration: 0.9, ease: TEYRA_EASE }}
              />
            )}
          </svg>

          {typeof exchangeRate === 'number' && (
            <span className="relative z-10 px-2.5 py-0.5 rounded-md bg-[#F4F7FB] dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] font-mono text-[11px] font-semibold text-[#087E65] dark:text-[#62DCEB] tabular-nums whitespace-nowrap">
              × {exchangeRate}
            </span>
          )}
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-[#142238] dark:bg-[#1A2B43] border border-[#2A3A50] font-mono text-xs font-bold text-[#25D6A0] shrink-0">
          {to}
        </div>
      </div>
    </div>
  );
}
