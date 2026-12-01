import { Lock, Wifi } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState, type MouseEvent } from 'react';
import { translations } from '../../i18n/translations';
import type { Language, PublicAccountCard } from '../../types/atm';
import { TEYRA_SPRING } from '../motion/TeyraMotion';
import { TeyraLogo } from '../TeyraLogo';

interface TeyraGlassCardProps {
  lang: Language;
  account: PublicAccountCard | null;
  statusUnverified?: boolean;
}

/**
 * Interactive pointer-tilted Liquid Glass ATM Card for the Login hero composition.
 * Uses GPU-composited Motion 3D transforms and SVG/CSS reflections with zero extra WebGL contexts
 * and zero unprompted floating motion.
 */
export function TeyraGlassCard({
  lang,
  account,
  statusUnverified = false,
}: TeyraGlassCardProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [tilt, setTilt] = useState<{ rx: number; ry: number; sx: number; sy: number }>({
    rx: 0,
    ry: 0,
    sx: 72,
    sy: 24,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - ny) * 10,
      ry: (nx - 0.5) * 13,
      sx: nx * 100,
      sy: ny * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sx: 72, sy: 24 });
  };

  const holder = account
    ? lang === 'ar'
      ? account.holderNameAr
      : account.holderNameEn
    : lang === 'ar'
      ? 'صاحب البطاقة التجريبية'
      : 'DEMO CARDHOLDER';

  const maskedCard = account?.maskedCard ?? '4532 •••• •••• 9904';
  const accountTypeLabel =
    account?.accountType === 'savings' ? t.savingsAccount : t.checkingAccount;
  const isLocked = account?.isLocked ?? false;

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={reduced ? undefined : { rotateX: tilt.rx, rotateY: tilt.ry }}
      transition={TEYRA_SPRING}
      style={{ transformPerspective: 1050 }}
      className="relative w-full max-w-[404px] aspect-[1.6/1] rounded-2xl overflow-hidden border border-[#2A3E5E]/90 teyra-vault-gradient text-[#F4F7FB] p-5 sm:p-6 flex flex-col justify-between shadow-[0_24px_54px_-20px_rgba(8,22,42,0.72)] select-none"
    >
      {/* Top Mint-to-Cyan-to-Violet Precision Rim */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2]"
      />

      {/* Cursor-responsive Specular Glass Reflection */}
      {!reduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(280px circle at ${tilt.sx}% ${tilt.sy}%, rgba(98, 220, 235, 0.2), rgba(37, 214, 160, 0.06) 42%, transparent 72%)`,
          }}
        />
      )}

      {/* Architectural Open-Arc Geometry SVG (Zero spheres) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 250"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-50"
        fill="none"
      >
        <path
          d="M 255 -15 C 335 35, 360 125, 295 190"
          stroke="#25D6A0"
          strokeOpacity="0.24"
          strokeWidth="2.5"
        />
        <path
          d="M 290 -25 C 375 40, 392 150, 315 225"
          stroke="#62DCEB"
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />
        <path
          d="M -20 205 C 95 155, 200 235, 420 140"
          stroke="#32B5FF"
          strokeOpacity="0.16"
          strokeWidth="1.25"
        />
      </svg>

      {/* Row 1: Brand Wordmark + Account Type / Status */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div>
          <TeyraLogo size="sm" onDark />
          <p className="mt-1 text-[11px] font-medium text-[#62DCEB]">{accountTypeLabel}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
            isLocked
              ? 'text-[#F27A6E]'
              : statusUnverified
                ? 'text-[#AAB7C9]'
                : 'text-[#25D6A0]'
          }`}
        >
          {isLocked && <Lock className="w-3 h-3" />}
          <span>
            {isLocked
              ? t.accountLockedBadge
              : statusUnverified
                ? t.accountOfflineBadge
                : t.accountActiveBadge}
          </span>
        </span>
      </div>

      {/* Row 2: Brushed Emerald EMV Chip + Contactless Wave + Masked PAN */}
      <div className="relative z-10 space-y-3" dir="ltr">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-7 rounded-md border border-[#25D6A0]/50 bg-gradient-to-br from-[#25D6A0]/35 via-[#087E65]/55 to-[#142238]/90 flex items-center justify-center">
            <div className="w-5 h-3.5 border border-[#62DCEB]/40 rounded-[3px]" />
          </div>
          <Wifi className="w-4 h-4 rotate-90 text-[#AAB7C9]/75" />
        </div>

        <p className="font-mono text-lg sm:text-[1.2rem] font-semibold tracking-[0.16em] text-[#F4F7FB] tabular-nums">
          {maskedCard}
        </p>
      </div>

      {/* Row 3: Holder Name + Simulation Marker */}
      <div className="relative z-10 pt-2.5 border-t border-white/10 flex items-end justify-between gap-4 text-xs">
        <div className="min-w-0">
          <p className="text-[10px] text-[#AAB7C9]">{t.cardHolder}</p>
          <p className="mt-0.5 text-sm font-semibold text-[#F4F7FB] truncate">{holder}</p>
        </div>
        <span className="font-mono text-[10px] tracking-wider text-[#62DCEB]/85 shrink-0">
          {account ? `#${account.accountId}` : '#1001'}
        </span>
      </div>
    </motion.div>
  );
}
