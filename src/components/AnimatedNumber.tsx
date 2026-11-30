import { animate, useMotionValue } from 'motion/react';
import { useEffect, useState } from 'react';
import { formatMoney } from '../i18n/translations';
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
  const motionVal = useMotionValue(value);
  const [displayVal, setDisplayVal] = useState(value);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayVal(latest);
      },
    });
    return () => controls.stop();
  }, [value, motionVal]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {formatMoney(displayVal, lang, currencyCode)}
    </span>
  );
}
