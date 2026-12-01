import { Delete } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useRef, type ChangeEvent, type ClipboardEvent, type KeyboardEvent } from 'react';
import { translations } from '../../i18n/translations';
import type { Language } from '../../types/atm';
import { TEYRA_TACTILE_SPRING } from '../motion/TeyraMotion';

interface AnimatedPinPadProps {
  lang: Language;
  pin: string;
  disabled?: boolean;
  hasError?: boolean;
  errorKey?: number;
  onPinChange: (nextPin: string) => void;
  onDigitPress: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}

/**
 * Adapted from 21st.dev animated OTP/PIN patterns (@uibrik/otp-input & @caliper-ui/otp-input)
 * customized for Teyra's 4-digit ATM security PIN with both keyboard input and tactile 3x4 keypad.
 */
export function AnimatedPinPad({
  lang,
  pin = '',
  disabled = false,
  hasError = false,
  errorKey = 0,
  onPinChange,
  onDigitPress,
  onBackspace,
  onClear,
}: AnimatedPinPadProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
    onPinChange(cleaned);
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted) {
      onPinChange(pasted);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClear();
    }
  };

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const activeIndex = Math.min(pin.length, 3);

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <label
            htmlFor="teyra-pin-input"
            className="text-xs font-bold text-[#142238] dark:text-[#F4F7FB]"
          >
            {t.enterPin}
          </label>
          <span className="font-mono text-[11px] tabular-nums text-[#526078] dark:text-[#AAB7C9]">
            {pin.length}/4
          </span>
        </div>

        {/* Accessible Native Input + Animated 4-Slot Visual Overlay */}
        <motion.div
          key={`pin-slots-${errorKey}`}
          animate={
            hasError && !reduced
              ? { x: [0, -7, 7, -5, 5, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.34 }}
          onClick={() => inputRef.current?.focus()}
          className="relative cursor-text"
          dir="ltr"
        >
          <input
            ref={inputRef}
            id="teyra-pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={4}
            disabled={disabled}
            value={pin}
            onChange={handleInputChange}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            aria-label={t.enterPin}
            className="peer absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />

          <div className="grid grid-cols-4 gap-2.5">
            {[0, 1, 2, 3].map((slotIdx) => {
              const filled = slotIdx < pin.length;
              const isCurrent = !disabled && slotIdx === activeIndex && pin.length < 4;

              return (
                <div
                  key={slotIdx}
                  className={`relative h-13 rounded-xl border flex items-center justify-center transition-colors ${
                    hasError
                      ? 'border-[#E45D65] bg-[#E45D65]/8 dark:bg-[#E45D65]/12'
                      : filled
                        ? 'border-[#25D6A0] bg-[#25D6A0]/10 dark:bg-[#25D6A0]/12'
                        : isCurrent
                          ? 'border-[#087E65]/70 dark:border-[#62DCEB]/80 bg-[#F4F7FB] dark:bg-[#0B1220]/80 peer-focus-visible:ring-2 peer-focus-visible:ring-[#25D6A0]'
                          : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/80 dark:bg-[#0B1220]/65'
                  }`}
                >
                  {filled ? (
                    <motion.span
                      initial={reduced ? { scale: 1 } : { scale: 0.35, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={TEYRA_TACTILE_SPRING}
                      className="w-2.5 h-2.5 rounded-full bg-[#142238] dark:bg-[#25D6A0]"
                    />
                  ) : (
                    <span
                      className={`w-4 h-[2px] rounded-full transition-colors ${
                        isCurrent
                          ? 'bg-[#25D6A0]'
                          : 'bg-[#DCE4ED] dark:bg-[#2A3A50]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Tactile 3x4 ATM Numeric Keypad */}
      <div className="grid grid-cols-3 gap-2" dir="ltr">
        {keypadDigits.map((digit) => (
          <motion.button
            key={digit}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            transition={TEYRA_TACTILE_SPRING}
            type="button"
            disabled={disabled}
            onClick={() => onDigitPress(digit)}
            className="h-11 font-mono text-base font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB]/85 dark:bg-[#1A2B43]/80 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] hover:bg-white dark:hover:bg-[#213654] transition-colors tabular-nums disabled:opacity-45"
          >
            {digit}
          </motion.button>
        ))}

        <motion.button
          whileTap={reduced ? undefined : { scale: 0.95 }}
          transition={TEYRA_TACTILE_SPRING}
          type="button"
          disabled={disabled}
          onClick={onClear}
          className="h-11 text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB]/65 dark:bg-[#0B1220]/70 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#62DCEB] hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors disabled:opacity-45"
        >
          {t.clearPin}
        </motion.button>

        <motion.button
          whileTap={reduced ? undefined : { scale: 0.94 }}
          transition={TEYRA_TACTILE_SPRING}
          type="button"
          disabled={disabled}
          onClick={() => onDigitPress('0')}
          className="h-11 font-mono text-base font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB]/85 dark:bg-[#1A2B43]/80 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] hover:bg-white dark:hover:bg-[#213654] transition-colors tabular-nums disabled:opacity-45"
        >
          0
        </motion.button>

        <motion.button
          whileTap={reduced ? undefined : { scale: 0.95 }}
          transition={TEYRA_TACTILE_SPRING}
          type="button"
          disabled={disabled}
          onClick={onBackspace}
          aria-label={t.backspace}
          className="h-11 flex items-center justify-center text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB]/65 dark:bg-[#0B1220]/70 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#62DCEB] hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors disabled:opacity-45"
        >
          <Delete className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  );
}
