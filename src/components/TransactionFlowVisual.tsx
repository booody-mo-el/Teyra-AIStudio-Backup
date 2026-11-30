import { CheckCircle2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { formatMoney, translations } from '../i18n/translations';
import type { Language } from '../types/atm';
import { TEYRA_EASE, TEYRA_SPRING } from './motion/TeyraMotion';
import { TeyraLogo } from './TeyraLogo';

interface TransactionFlowVisualProps {
  mode: 'deposit' | 'withdraw';
  amount: number;
  lang: Language;
}

const INBOUND_STREAMS = [
  'M 18 28 C 92 28, 134 58, 174 64',
  'M 18 64 C 84 64, 132 64, 174 64',
  'M 18 100 C 92 100, 134 70, 174 64',
  'M 382 28 C 308 28, 266 58, 226 64',
  'M 382 64 C 316 64, 268 64, 226 64',
  'M 382 100 C 308 100, 266 70, 226 64',
];

const OUTBOUND_STREAMS = [
  'M 226 64 C 266 58, 308 28, 382 28',
  'M 226 64 C 268 64, 316 64, 382 64',
  'M 226 64 C 266 70, 308 100, 382 100',
  'M 174 64 C 134 58, 92 28, 18 28',
  'M 174 64 C 132 64, 84 64, 18 64',
  'M 174 64 C 134 70, 92 100, 18 100',
];

export function TransactionFlowVisual({ mode, amount, lang }: TransactionFlowVisualProps) {
  const t = translations[lang];
  const reduced = useReducedMotion();
  const isDeposit = mode === 'deposit';
  const streamPaths = isDeposit ? INBOUND_STREAMS : OUTBOUND_STREAMS;

  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
      className="relative overflow-hidden rounded-[22px] teyra-vault-gradient border border-[#2A3A50] p-6 text-[#F4F7FB] shadow-lg"
    >
      {/* Top holographic hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2]"
      />

      {/* Directional Luminous Ribbon Streams (zero spheres/bubbles) */}
      <div className="relative h-28 w-full flex items-center justify-center mb-4">
        <svg
          viewBox="0 0 400 128"
          className="w-full h-full max-w-md overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="depositRibbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#087E65" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#25D6A0" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#62DCEB" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="withdrawRibbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#62DCEB" stopOpacity="1" />
              <stop offset="50%" stopColor="#32B5FF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#8366F2" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {/* Subtle guide channels */}
          {streamPaths.map((d, idx) => (
            <motion.path
              key={`guide-${idx}`}
              d={d}
              fill="none"
              stroke={
                isDeposit
                  ? idx % 2 === 0
                    ? 'rgba(37, 214, 160, 0.24)'
                    : 'rgba(98, 220, 235, 0.22)'
                  : idx % 2 === 0
                    ? 'rgba(50, 181, 255, 0.24)'
                    : 'rgba(131, 102, 242, 0.22)'
              }
              strokeWidth="1.5"
              initial={reduced ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.65, delay: idx * 0.04, ease: TEYRA_EASE }
              }
            />
          ))}

          {/* Luminous traveling light streams moving inward (Deposit) or outward (Withdraw) */}
          {!reduced &&
            streamPaths.map((d, idx) => (
              <motion.path
                key={`pulse-${idx}`}
                d={d}
                fill="none"
                stroke={
                  isDeposit
                    ? 'url(#depositRibbonGrad)'
                    : 'url(#withdrawRibbonGrad)'
                }
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="36 160"
                initial={{ strokeDashoffset: 190, opacity: 0 }}
                animate={{
                  strokeDashoffset: -30,
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 1.45,
                  delay: (idx % 3) * 0.16,
                  repeat: 2,
                  ease: TEYRA_EASE,
                }}
              />
            ))}
        </svg>

        {/* Central Teyra architectural vault node */}
        <motion.div
          initial={reduced ? undefined : { scale: 0.78, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={reduced ? { duration: 0.01 } : { ...TEYRA_SPRING, delay: 0.08 }}
          className="relative z-10 w-14 h-14 rounded-2xl bg-[#142238] border border-white/20 shadow-xl flex items-center justify-center"
        >
          <TeyraLogo size="md" showWordmark={false} onDark />
        </motion.div>
      </div>

      {/* Confirmation Details Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/15">
        <div className="flex items-center gap-3">
          <motion.div
            initial={reduced ? undefined : { scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={reduced ? { duration: 0.01 } : { ...TEYRA_SPRING, delay: 0.14 }}
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDeposit
                ? 'bg-[#25D6A0] text-[#0B1220]'
                : 'bg-[#62DCEB] text-[#0B1220]'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
          </motion.div>
          <div>
            <p className="text-sm font-bold text-[#F4F7FB]">{t.newTransactionSuccess}</p>
            <p className="text-xs text-[#AAB7C9] mt-0.5">
              {isDeposit ? t.depositFlowActive : t.withdrawFlowActive}
            </p>
          </div>
        </div>

        <motion.div
          initial={reduced ? undefined : { opacity: 0, x: lang === 'ar' ? -12 : 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reduced ? { duration: 0.01 } : { duration: 0.35, delay: 0.18, ease: TEYRA_EASE }}
          className={`font-mono text-xl font-bold tabular-nums shrink-0 ${
            isDeposit ? 'text-[#25D6A0]' : 'text-[#62DCEB]'
          }`}
          dir="ltr"
        >
          {isDeposit ? '+' : '-'}
          {formatMoney(amount, lang)}
        </motion.div>
      </div>
    </motion.div>
  );
}
