import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useId, useRef, useState, type MouseEvent } from 'react';
import { translations } from '../i18n/translations';
import type { AccountOverview, Language } from '../types/atm';
import { AnimatedCount } from './AnimatedNumber';
import { FinancialFlowBackdrop } from './FinancialFlowBackdrop';
import { TEYRA_EASE } from './motion/TeyraMotion';
import { TeyraLogo } from './TeyraLogo';

interface TeyraVaultCardProps {
  account: AccountOverview;
  lang: Language;
  className?: string;
}

const TILT_SPRING = {
  stiffness: 210,
  damping: 24,
  mass: 0.65,
} as const;

const GLOW_SPRING = {
  stiffness: 250,
  damping: 30,
  mass: 0.5,
} as const;

/**
 * Interactive 3D Teyra Vault Card with spring-smoothed perspective tilt,
 * cursor-tracking specular reflection, layered inverse parallax depth,
 * metallic/chromatic edge highlights, and hover/entrance light sweep.
 */
export function TeyraVaultCard({ account, lang, className = '' }: TeyraVaultCardProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const chipGradId = `teyra-chip-${useId().replace(/:/g, '')}`;
  const cardRef = useRef<HTMLDivElement>(null);
  const [sweepKey, setSweepKey] = useState(1);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const spotX = useMotionValue(72);
  const spotY = useMotionValue(24);
  const hoverState = useMotionValue(0);

  const smoothX = useSpring(pointerX, TILT_SPRING);
  const smoothY = useSpring(pointerY, TILT_SPRING);
  const smoothSpotX = useSpring(spotX, GLOW_SPRING);
  const smoothSpotY = useSpring(spotY, GLOW_SPRING);
  const hoverProgress = useSpring(hoverState, { stiffness: 190, damping: 26 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [8.5, -8.5]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10.5, 10.5]);
  const cardScale = useTransform(hoverProgress, [0, 1], [1, 1.016]);

  // Layered depth parallax offsets
  const backdropX = useTransform(smoothX, [-0.5, 0.5], [10, -10]);
  const backdropY = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const contentX = useTransform(smoothX, [-0.5, 0.5], [-3, 3]);
  const contentY = useTransform(smoothY, [-0.5, 0.5], [-2.5, 2.5]);

  const specularOpacity = useTransform(hoverProgress, [0, 1], [0.14, 0.92]);
  const rimHighlightOpacity = useTransform(hoverProgress, [0, 1], [0.22, 0.95]);

  const ambientAura = useMotionTemplate`radial-gradient(420px circle at ${smoothSpotX}% ${smoothSpotY}%, rgba(37, 214, 160, 0.16), rgba(131, 102, 242, 0.08) 46%, transparent 74%)`;
  const specularGlare = useMotionTemplate`radial-gradient(290px circle at ${smoothSpotX}% ${smoothSpotY}%, rgba(255, 255, 255, 0.24), rgba(98, 220, 235, 0.12) 32%, transparent 66%)`;
  const chromaticEdgeGlow = useMotionTemplate`radial-gradient(240px circle at ${smoothSpotX}% ${smoothSpotY}%, rgba(255, 255, 255, 0.78), rgba(98, 220, 235, 0.62) 34%, rgba(37, 214, 160, 0.42) 56%, transparent 80%)`;

  const triggerSweep = () => {
    if (reduced) return;
    setSweepKey((prev) => prev + 1);
  };

  const handleMouseEnter = () => {
    if (reduced) return;
    hoverState.set(1);
    triggerSweep();
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5));
    pointerX.set(nx);
    pointerY.set(ny);
    spotX.set((nx + 0.5) * 100);
    spotY.set((ny + 0.5) * 100);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    spotX.set(72);
    spotY.set(24);
    hoverState.set(0);
  };

  const handleFocus = () => {
    if (reduced) return;
    hoverState.set(0.65);
    triggerSweep();
  };

  const handleBlur = () => {
    hoverState.set(0);
  };

  return (
    <div style={{ perspective: 1100 }} className={className}>
      <motion.div
        ref={cardRef}
        tabIndex={0}
        aria-label={`${t.brand} ${account.accountType === 'checking' ? t.checkingAccount : t.savingsAccount} ${account.maskedCard}`}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onPointerDown={triggerSweep}
        style={
          reduced
            ? undefined
            : {
                rotateX,
                rotateY,
                scale: cardScale,
                transformStyle: 'preserve-3d',
              }
        }
        className="relative h-full min-h-[248px] overflow-hidden teyra-vault-gradient text-[#F4F7FB] rounded-2xl p-6 sm:p-8 flex flex-col justify-between border border-[#22344D]/90 shadow-[0_22px_48px_-24px_rgba(8,14,26,0.85)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D6A0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F7FB] dark:focus-visible:ring-offset-[#0B1220] select-none"
      >
        {/* Layer 0: Subtle architectural surface sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(125deg, rgba(255,255,255,0.04) 0%, transparent 42%, rgba(98,220,235,0.04) 75%, transparent 100%)',
          }}
        />

        {/* Layer 1: Parallax luminous pathways inside the vault */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3"
          style={reduced ? undefined : { x: backdropX, y: backdropY }}
        >
          <FinancialFlowBackdrop variant="vault" rtl={lang === 'ar'} />
        </motion.div>

        {/* Layer 2: Ambient cursor-following chromatic depth glow */}
        {!reduced && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: ambientAura,
            }}
          />
        )}

        {/* Layer 3: Cursor-tracking specular reflection */}
        {!reduced && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              opacity: specularOpacity,
              background: specularGlare,
            }}
          />
        )}

        {/* Layer 4: Triggered optical light sweep across card surface */}
        {!reduced && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              key={sweepKey}
              initial={{ x: '-135%', opacity: 0 }}
              animate={{ x: '245%', opacity: [0, 0.95, 0.85, 0] }}
              transition={{ duration: 0.9, ease: TEYRA_EASE }}
              className="absolute -inset-y-12 w-[48%] -skew-x-[22deg]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(37, 214, 160, 0.08) 22%, rgba(255, 255, 255, 0.22) 50%, rgba(98, 220, 235, 0.14) 74%, transparent 100%)',
              }}
            />
          </div>
        )}

        {/* Layer 5a: Static brushed metallic chromatic edge highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1px]"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(98,220,235,0.24) 28%, rgba(37,214,160,0.22) 62%, rgba(131,102,242,0.26) 100%)',
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />

        {/* Layer 5b: Dynamic cursor-reactive chromatic rim highlight */}
        {!reduced && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1px]"
            style={{
              opacity: rimHighlightOpacity,
              background: chromaticEdgeGlow,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        )}

        {/* Top machined accent rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-[#25D6A0]/80 via-[#62DCEB]/85 to-[#8366F2]/75"
        />

        {/* Layer 6: Foreground typographic & hardware content with subtle counter-parallax */}
        <motion.div
          style={reduced ? undefined : { x: contentX, y: contentY }}
          className="relative z-20 flex flex-col justify-between h-full gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <TeyraLogo size="sm" onDark />
              <p className="text-xs text-[#62DCEB] font-medium mt-1.5">
                {account.accountType === 'checking' ? t.checkingAccount : t.savingsAccount}
              </p>
            </div>
            <span className="text-[11px] font-mono tracking-wider text-[#62DCEB]/90 uppercase">
              {t.brand}
            </span>
          </div>

          <div className="my-2">
            <div className="flex items-center justify-between mb-3.5" dir="ltr">
              {/* Precision Brushed EMV Chip */}
              <svg
                width="42"
                height="30"
                viewBox="0 0 42 30"
                fill="none"
                aria-hidden="true"
                className="rounded-md"
              >
                <defs>
                  <linearGradient id={chipGradId} x1="0" y1="0" x2="42" y2="30" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#62DCEB" stopOpacity="0.45" />
                    <stop offset="50%" stopColor="#25D6A0" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#087E65" stopOpacity="0.55" />
                  </linearGradient>
                </defs>
                <rect
                  x="0.75"
                  y="0.75"
                  width="40.5"
                  height="28.5"
                  rx="5.25"
                  fill={`url(#${chipGradId})`}
                  stroke="#62DCEB"
                  strokeOpacity="0.45"
                  strokeWidth="1.1"
                />
                <path
                  d="M14 1V29M28 1V29M1 10.5H14M1 19.5H14M28 10.5H41M28 19.5H41M14 15H28"
                  stroke="#E9FFF8"
                  strokeOpacity="0.32"
                  strokeWidth="0.9"
                />
              </svg>

              {/* Contactless NFC Wave */}
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="text-[#AAB7C9]/75"
              >
                <path
                  d="M8.5 15.5a5 5 0 0 0 0-7M12 18a8.5 8.5 0 0 0 0-12M15.5 20.5a12 12 0 0 0 0-17"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <p
              className="font-mono text-lg sm:text-xl tracking-widest text-[#F4F7FB] tabular-nums"
              dir="ltr"
            >
              {account.maskedCard}
            </p>
          </div>

          <div className="flex items-end justify-between text-xs pt-3.5 border-t border-white/12">
            <div>
              <p className="text-[#AAB7C9]">{t.cardHolder}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F4F7FB]">
                {lang === 'ar' ? account.holderNameAr : account.holderNameEn}
              </p>
            </div>
            <div className="text-end">
              <p className="text-[#AAB7C9]">{t.totalOperations}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#25D6A0]">
                <AnimatedCount value={account.totalTransactions} lang={lang} />
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
