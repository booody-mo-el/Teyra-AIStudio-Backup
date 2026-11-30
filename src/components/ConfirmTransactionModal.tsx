import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatMoney, getTransactionTypeLabel, translations } from '../i18n/translations';
import type { Language, TransactionType } from '../types/atm';

interface ConfirmTransactionModalProps {
  open: boolean;
  lang: Language;
  type: TransactionType;
  amount: number;
  currentBalance: number;
  remainingDailyLimit: number;
  submitting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmTransactionModal({
  open,
  lang,
  type,
  amount,
  currentBalance,
  remainingDailyLimit,
  submitting,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmTransactionModalProps) {
  const t = translations[lang];
  const isDeposit = type === 'deposit';
  const projectedBalance = isDeposit ? currentBalance + amount : currentBalance - amount;
  const projectedDailyRemaining = isDeposit
    ? remainingDailyLimit
    : Math.max(0, remainingDailyLimit - amount);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-tx-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[22px] shadow-2xl overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-[#DCE4ED] dark:border-[#2A3A50]">
              <div>
                <h2
                  id="confirm-tx-title"
                  className="text-lg font-bold text-[#142238] dark:text-[#F4F7FB]"
                >
                  {t.confirmTransactionTitle}
                </h2>
                <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                  {t.confirmTransactionSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                disabled={submitting}
                aria-label={t.close}
                className="p-2 -m-1 text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB] rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-[#DCE4ED]/70 dark:border-[#2A3A50]">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.operationTypeLabel}</span>
                <span className="font-semibold text-[#142238] dark:text-[#F4F7FB]">
                  {getTransactionTypeLabel(type, lang)}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#DCE4ED]/70 dark:border-[#2A3A50]">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.transactionAmountLabel}</span>
                <span
                  className={`font-mono text-base font-bold tabular-nums ${
                    isDeposit
                      ? 'text-[#087E65] dark:text-[#25D6A0]'
                      : 'text-[#142238] dark:text-[#F4F7FB]'
                  }`}
                >
                  {isDeposit ? '+' : '-'}
                  {formatMoney(amount, lang)}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#DCE4ED]/70 dark:border-[#2A3A50]">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.currentBalanceLabel}</span>
                <span className="font-mono text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(currentBalance, lang)}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#DCE4ED]/70 dark:border-[#2A3A50]">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.newBalanceLabel}</span>
                <span className="font-mono font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(projectedBalance, lang)}
                </span>
              </div>

              {!isDeposit && (
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#526078] dark:text-[#AAB7C9]">{t.dailyLimitImpactLabel}</span>
                  <span className="font-mono text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                    {formatMoney(projectedDailyRemaining, lang)}
                  </span>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#F4F7FB] dark:bg-[#1A2B43] border-t border-[#DCE4ED] dark:border-[#2A3A50]">
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onCancel}
                disabled={submitting}
                className="px-4 py-2.5 text-sm font-medium text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {t.cancel}
              </motion.button>
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onConfirm}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? t.processingTransaction : t.confirmAndExecute}</span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
