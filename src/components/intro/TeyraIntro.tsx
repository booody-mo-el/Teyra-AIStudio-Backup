import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { translations } from '../../i18n/translations';
import type { Language } from '../../types/atm';
import { TEYRA_EASE } from '../motion/TeyraMotion';
import { TeyraLogo } from '../TeyraLogo';
import { BarBuiltDigits, type BarDigitsPhase } from './BarBuiltDigits';

interface TeyraIntroProps {
  lang: Language;
  onPhaseChange?: (phase: BarDigitsPhase) => void;
  onComplete: (reason: 'completed' | 'skipped') => void;
}

export function TeyraIntro({ lang, onPhaseChange, onComplete }: TeyraIntroProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<BarDigitsPhase>(() => (reduced ? 'reveal' : 'opening'));
  const settledRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);
  const onPhaseChangeRef = useRef(onPhaseChange);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const updatePhase = useCallback((next: BarDigitsPhase) => {
    setPhase(next);
    onPhaseChangeRef.current?.(next);
  }, []);

  const settleIntro = useCallback(
    (reason: 'completed' | 'skipped') => {
      if (settledRef.current) return;
      settledRef.current = true;
      clearAllTimers();
      onCompleteRef.current(reason);
    },
    [clearAllTimers],
  );

  const handleSkip = useCallback(() => {
    if (settledRef.current) return;
    clearAllTimers();
    updatePhase('exit');
    settleIntro('skipped');
  }, [clearAllTimers, settleIntro, updatePhase]);

  // Synchronized 4-scene timeline:
  // Standard: opening (0-1150ms) -> reveal/sweep+hold (1150-2550ms) -> brand (2550-4050ms) -> exit curtains (4050-4760ms)
  // Reduced:  reveal (0-800ms) -> brand (800-1650ms) -> exit crossfade (1650-1920ms)
  useEffect(() => {
    if (settledRef.current) return;
    clearAllTimers();

    if (reduced) {
      updatePhase('reveal');
      const tBrand = window.setTimeout(() => {
        if (!settledRef.current) updatePhase('brand');
      }, 800);
      const tExit = window.setTimeout(() => {
        if (!settledRef.current) updatePhase('exit');
      }, 1650);
      const tDone = window.setTimeout(() => {
        settleIntro('completed');
      }, 1920);
      timersRef.current = [tBrand, tExit, tDone];
      return clearAllTimers;
    }

    updatePhase('opening');
    const tReveal = window.setTimeout(() => {
      if (!settledRef.current) updatePhase('reveal');
    }, 1150);
    const tBrand = window.setTimeout(() => {
      if (!settledRef.current) updatePhase('brand');
    }, 2550);
    const tExit = window.setTimeout(() => {
      if (!settledRef.current) updatePhase('exit');
    }, 4050);
    const tDone = window.setTimeout(() => {
      settleIntro('completed');
    }, 4760);

    timersRef.current = [tReveal, tBrand, tExit, tDone];
    return clearAllTimers;
  }, [reduced, clearAllTimers, settleIntro, updatePhase]);

  // Escape key triggers immediate Skip Intro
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
      {/* Scene 4: Split Horizontal Curtain Transition */}
      <motion.div
        aria-hidden="true"
        initial={{ y: '0%' }}
        animate={{ y: isExiting ? '-100%' : '0%' }}
        transition={reduced ? { duration: 0.22 } : { duration: 0.64, ease: TEYRA_EASE }}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#0B1220] border-b border-[#25D6A0]/35"
      >
        <div className="absolute inset-0 bg-[radial-gradient(65%_90%_at_25%_100%,rgba(8,126,101,0.22),transparent_65%),radial-gradient(55%_80%_at_78%_80%,rgba(50,181,255,0.14),transparent_65%)]" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        initial={{ y: '0%' }}
        animate={{ y: isExiting ? '100%' : '0%' }}
        transition={reduced ? { duration: 0.22 } : { duration: 0.64, ease: TEYRA_EASE }}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0B1220] border-t border-[#62DCEB]/35"
      >
        <div className="absolute inset-0 bg-[radial-gradient(65%_90%_at_75%_0%,rgba(98,220,235,0.16),transparent_65%),radial-gradient(55%_80%_at_25%_20%,rgba(131,102,242,0.12),transparent_65%)]" />
      </motion.div>

      {/* Scene 1: Opening Emerald/Cyan Light Sweep */}
      {!reduced && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '165%', opacity: [0, 0.78, 0] }}
          transition={{ duration: 1.4, ease: TEYRA_EASE }}
          className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#25D6A0]/20 to-transparent -skew-x-12"
        />
      )}

      {/* Center Stage */}
      <motion.div
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{ duration: 0.26, ease: TEYRA_EASE }}
        className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6"
      >
        {/* Scene 1 & 2: Bar-Built 404 Construction & Specular Sweep */}
        <motion.div
          animate={{
            opacity: isBrandStage || isExiting ? 0 : 1,
            y: isBrandStage && !reduced ? -10 : 0,
            scale: isBrandStage && !reduced ? 0.96 : 1,
          }}
          transition={{ duration: 0.34, ease: TEYRA_EASE }}
          className="w-full flex flex-col items-center justify-center"
        >
          <motion.div
            initial={reduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={reduced ? { duration: 0.1 } : { duration: 0.65, ease: TEYRA_EASE }}
            className="w-36 sm:w-56 h-[1px] mb-6 sm:mb-8 bg-gradient-to-r from-transparent via-[#25D6A0]/70 to-transparent"
          />

          <BarBuiltDigits value="404" phase={phase} />

          <motion.div
            initial={reduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={
              reduced ? { duration: 0.1 } : { duration: 0.65, delay: 0.1, ease: TEYRA_EASE }
            }
            className="w-48 sm:w-72 h-[1px] mt-6 sm:mt-8 bg-gradient-to-r from-transparent via-[#62DCEB]/60 to-transparent"
          />
        </motion.div>

        {/* Scene 3: Brand Reveal (teyra. + tagline) staggered cleanly after 404 collapse */}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
          animate={
            isBrandStage
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: isExiting || reduced ? 0 : 12, scale: reduced ? 1 : 0.97 }
          }
          transition={
            isBrandStage && !reduced
              ? { duration: 0.44, delay: 0.22, ease: TEYRA_EASE }
              : { duration: 0.24, ease: TEYRA_EASE }
          }
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center pointer-events-none"
        >
          <div className="scale-125 sm:scale-150 mb-5">
            <TeyraLogo size="lg" onDark />
          </div>

          <motion.p
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={isBrandStage ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={
              reduced
                ? { duration: 0.15 }
                : { duration: 0.42, delay: isBrandStage ? 0.36 : 0, ease: TEYRA_EASE }
            }
            className="text-base sm:text-xl font-medium text-[#E9FFF8] tracking-wide"
          >
            {t.tagline}
          </motion.p>

          <motion.div
            initial={reduced ? { scaleX: 1 } : { scaleX: 0 }}
            animate={isBrandStage ? { scaleX: 1 } : { scaleX: 0 }}
            transition={
              reduced
                ? { duration: 0.15 }
                : { duration: 0.48, delay: isBrandStage ? 0.46 : 0, ease: TEYRA_EASE }
            }
            className="mt-5 w-44 h-[2px] rounded-full bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2]"
          />
        </motion.div>
      </motion.div>

      {/* Skip Intro Button */}
      <motion.button
        type="button"
        onClick={handleSkip}
        initial={{ opacity: 0 }}
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{ duration: 0.22, delay: reduced ? 0 : 0.18 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        className="absolute bottom-6 end-6 z-20 px-4 py-2 text-xs font-medium text-[#AAB7C9] hover:text-[#E9FFF8] bg-[#142238]/90 border border-white/15 hover:border-[#25D6A0]/55 rounded-xl transition-colors whitespace-nowrap"
      >
        {t.skipIntro}
      </motion.button>
    </div>
  );
}
