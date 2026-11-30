import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { translations } from '../../i18n/translations';
import type { Language } from '../../types/atm';
import { TEYRA_EASE } from '../motion/TeyraMotion';
import { TeyraLogo } from '../TeyraLogo';
import { BarBuiltDigits, type BarDigitsPhase } from './BarBuiltDigits';

interface TeyraIntroProps {
  lang: Language;
  onComplete: () => void;
}

export function TeyraIntro({ lang, onComplete }: TeyraIntroProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<BarDigitsPhase>('opening');
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearAllTimers();
    onComplete();
  }, [clearAllTimers, onComplete]);

  const handleSkip = useCallback(() => {
    if (completedRef.current) return;
    clearAllTimers();
    setPhase('exit');
    const id = window.setTimeout(finishIntro, reduced ? 10 : 320);
    timersRef.current.push(id);
  }, [clearAllTimers, finishIntro, reduced]);

  // 4-Scene Cinematic Timeline (~4.5s standard, ~1.8s crossfade under prefers-reduced-motion)
  useEffect(() => {
    clearAllTimers();

    if (reduced) {
      setPhase('reveal');
      const tBrand = window.setTimeout(() => setPhase('brand'), 750);
      const tExit = window.setTimeout(() => setPhase('exit'), 1550);
      const tDone = window.setTimeout(() => finishIntro(), 1800);
      timersRef.current = [tBrand, tExit, tDone];
      return clearAllTimers;
    }

    const tReveal = window.setTimeout(() => setPhase('reveal'), 1150);
    const tBrand = window.setTimeout(() => setPhase('brand'), 2500);
    const tExit = window.setTimeout(() => setPhase('exit'), 3880);
    const tDone = window.setTimeout(() => finishIntro(), 4560);

    timersRef.current = [tReveal, tBrand, tExit, tDone];
    return clearAllTimers;
  }, [reduced, clearAllTimers, finishIntro]);

  // Allow Escape key to skip intro immediately
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSkip]);

  const isBrandStage = phase === 'brand';
  const isExiting = phase === 'exit';

  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden select-none pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.brand}
    >
      {/* Split horizontal architectural reveal panels (Scene 4 transition to website) */}
      <motion.div
        aria-hidden="true"
        initial={{ y: '0%' }}
        animate={{ y: isExiting ? '-100%' : '0%' }}
        transition={reduced ? { duration: 0.2 } : { duration: 0.64, ease: TEYRA_EASE }}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#0B1220] border-b border-[#25D6A0]/35"
      >
        <div className="absolute inset-0 bg-[radial-gradient(65%_90%_at_25%_100%,rgba(8,126,101,0.22),transparent_65%),radial-gradient(55%_80%_at_78%_80%,rgba(50,181,255,0.14),transparent_65%)]" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        initial={{ y: '0%' }}
        animate={{ y: isExiting ? '100%' : '0%' }}
        transition={reduced ? { duration: 0.2 } : { duration: 0.64, ease: TEYRA_EASE }}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0B1220] border-t border-[#62DCEB]/35"
      >
        <div className="absolute inset-0 bg-[radial-gradient(65%_90%_at_75%_0%,rgba(98,220,235,0.16),transparent_65%),radial-gradient(55%_80%_at_25%_20%,rgba(131,102,242,0.12),transparent_65%)]" />
      </motion.div>

      {/* Scene 1 Opening Emerald/Cyan Light Sweep */}
      {!reduced && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '165%', opacity: [0, 0.75, 0] }}
          transition={{ duration: 1.45, ease: TEYRA_EASE }}
          className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#25D6A0]/18 to-transparent -skew-x-12"
        />
      )}

      {/* Center Stage */}
      <motion.div
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{ duration: 0.26, ease: TEYRA_EASE }}
        className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6"
      >
        {/* Scene 1 & 2: Bar-Built 404 Composition */}
        <motion.div
          animate={{
            opacity: isBrandStage || isExiting ? 0 : 1,
            y: isBrandStage && !reduced ? -10 : 0,
            scale: isBrandStage && !reduced ? 0.96 : 1,
          }}
          transition={{ duration: 0.36, ease: TEYRA_EASE }}
          className="w-full flex flex-col items-center justify-center"
        >
          <motion.div
            initial={reduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={reduced ? { duration: 0.1 } : { duration: 0.65, ease: TEYRA_EASE }}
            className="w-40 sm:w-56 h-[1px] mb-8 bg-gradient-to-r from-transparent via-[#25D6A0]/70 to-transparent"
          />

          <BarBuiltDigits value="404" phase={phase} />

          <motion.div
            initial={reduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={
              reduced ? { duration: 0.1 } : { duration: 0.65, delay: 0.1, ease: TEYRA_EASE }
            }
            className="w-56 sm:w-72 h-[1px] mt-8 bg-gradient-to-r from-transparent via-[#62DCEB]/60 to-transparent"
          />
        </motion.div>

        {/* Scene 3: Brand Reveal (teyra. + tagline) */}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
          animate={
            isBrandStage
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: isExiting || reduced ? 0 : 12, scale: reduced ? 1 : 0.97 }
          }
          transition={{ duration: 0.44, ease: TEYRA_EASE }}
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center pointer-events-none"
        >
          <div className="scale-125 sm:scale-150 mb-5">
            <TeyraLogo size="lg" onDark />
          </div>

          <motion.p
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={isBrandStage ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={
              reduced ? { duration: 0.15 } : { duration: 0.42, delay: 0.12, ease: TEYRA_EASE }
            }
            className="text-base sm:text-xl font-medium text-[#E9FFF8] tracking-wide"
          >
            {t.tagline}
          </motion.p>

          <motion.div
            initial={reduced ? { scaleX: 1 } : { scaleX: 0 }}
            animate={isBrandStage ? { scaleX: 1 } : { scaleX: 0 }}
            transition={
              reduced ? { duration: 0.15 } : { duration: 0.5, delay: 0.2, ease: TEYRA_EASE }
            }
            className="mt-5 w-44 h-[2px] rounded-full bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2]"
          />
        </motion.div>
      </motion.div>

      {/* Subtle Skip Intro Control */}
      <motion.button
        type="button"
        onClick={handleSkip}
        initial={{ opacity: 0 }}
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{ duration: 0.24, delay: 0.2 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        className="absolute bottom-6 end-6 z-20 px-4 py-2 text-xs font-medium text-[#AAB7C9] hover:text-[#E9FFF8] bg-[#142238]/85 border border-white/15 hover:border-[#25D6A0]/55 rounded-xl transition-colors whitespace-nowrap"
      >
        {t.skipIntro}
      </motion.button>
    </div>
  );
}
