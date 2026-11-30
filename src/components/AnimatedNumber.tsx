import { animate, useMotionValue, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { formatMoney, formatShortNumber } from '../i18n/translations';
import type { Language } from '../types/atm';

interface AnimatedMoneyProps {
  value: number;
  lang: Language;
  currencyCode?: string;
  className?: string;
}

export function AnimatedMoney({
  value,
  lang,
  currencyCode = 'EGP',
  className = '',
}: AnimatedMoneyProps) {
  const reduced = useReducedMotion();
  const motionVal = useMotionValue(value);
  const [displayVal, setDisplayVal] = useState(value);

  useEffect(() => {
    if (reduced) {
      motionVal.set(value);
      setDisplayVal(value);
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayVal(latest);
      },
    });
    return () => controls.stop();
  }, [value, motionVal, reduced]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {formatMoney(displayVal, lang, currencyCode)}
    </span>
  );
}

interface AnimatedCountProps {
  value: number;
  lang: Language;
  className?: string;
}

export function AnimatedCount({ value, lang, className = '' }: AnimatedCountProps) {
  const reduced = useReducedMotion();
  const motionVal = useMotionValue(value);
  const [displayVal, setDisplayVal] = useState(value);

  useEffect(() => {
    if (reduced) {
      motionVal.set(value);
      setDisplayVal(value);
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayVal(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [value, motionVal, reduced]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {formatShortNumber(displayVal, lang)}
    </span>
  );
}
