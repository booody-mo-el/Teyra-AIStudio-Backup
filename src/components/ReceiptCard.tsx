import { Check, Copy, Printer } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  formatDateTime,
  formatMoney,
  getTransactionTypeLabel,
  translations,
} from '../i18n/translations';
import type { Language, TransactionReceipt } from '../types/atm';
import { TEYRA_SPRING } from './motion/TeyraMotion';
import { TeyraLogo } from './TeyraLogo';

interface ReceiptCardProps {
  receipt: TransactionReceipt;
  lang: Language;
  highlightSuccess?: boolean;
}

export function ReceiptCard({ receipt, lang, highlightSuccess = false }: ReceiptCardProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const isDeposit = receipt.type === 'deposit';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receipt.referenceCode);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      // Ignore clipboard failure in restricted frames
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const rows: { label: string; value: string; mono?: boolean; cyan?: boolean }[] = [
    { label: t.referenceLabel, value: receipt.referenceCode, mono: true, cyan: true },
    { label: t.timestampLabel, value: formatDateTime(receipt.createdAt, lang) },
    {
      label: t.cardHolder,
      value: lang === 'ar' ? receipt.holderNameAr : receipt.holderNameEn,
    },
    { label: t.cardNumber, value: receipt.maskedCard, mono: true },
    { label: t.terminalLabel, value: receipt.terminalId, mono: true, cyan: true },
    {
      label: t.locationLabel,
      value: lang === 'ar' ? receipt.locationAr : receipt.locationEn,
    },
    { label: t.balanceBeforeLabel, value: formatMoney(receipt.balanceBefore, lang), mono: true },
    { label: t.balanceAfterLabel, value: formatMoney(receipt.balanceAfter, lang), mono: true },
    {
      label: t.dailyUsedAfterLabel,
      value: `${formatMoney(receipt.dailyWithdrawnAfter, lang)} / ${formatMoney(
        receipt.dailyLimit,
        lang,
      )}`,
      mono: true,
    },
  ];

  return (
    <motion.article
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
      className="relative teyra-surface-card rounded-2xl overflow-hidden print-only-card"
    >
      <motion.div
        aria-hidden="true"
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={reduced ? { duration: 0.01 } : { duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
        className="h-[2px] w-full bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2] no-print"
      />

      {/* Document Slip Header */}
      <div className="px-6 sm:px-8 py-6 border-b border-dashed border-[#DCE4ED] dark:border-[#2A3A50] flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#526078] dark:text-[#AAB7C9]">
            <TeyraLogo size="sm" />
            <span aria-hidden="true">·</span>
            <span>{t.officialReceipt}</span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
            {getTransactionTypeLabel(receipt.type, lang)}
          </h3>
        </div>
        <div className="text-end">
          {highlightSuccess && (
            <p className="text-xs font-semibold text-[#16A879] dark:text-[#25D6A0] mb-1">
              {t.newTransactionSuccess}
            </p>
          )}
          <p
            className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
              isDeposit
                ? 'text-[#087E65] dark:text-[#25D6A0]'
                : 'text-[#142238] dark:text-[#32B5FF]'
            }`}
            dir="ltr"
          >
            {isDeposit ? '+' : '-'}
            {formatMoney(receipt.amount, lang)}
          </p>
        </div>
      </div>

      {/* Document Ledger Rows */}
      <div className="px-6 sm:px-8 py-3 divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50]">
        {rows.map((row) => (
          <div key={row.label} className="py-3 flex items-center justify-between gap-4 text-sm">
            <span className="text-[#526078] dark:text-[#AAB7C9] shrink-0">{row.label}</span>
            <span
              className={`text-end ${
                row.cyan
                  ? 'font-mono tabular-nums font-semibold text-[#087E65] dark:text-[#62DCEB]'
                  : row.mono
                    ? 'font-mono tabular-nums font-medium text-[#142238] dark:text-[#F4F7FB]'
                    : 'font-medium text-[#142238] dark:text-[#F4F7FB]'
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <div className="px-6 sm:px-8 py-4 bg-[#F4F7FB]/80 dark:bg-[#1A2B43]/60 border-t border-dashed border-[#DCE4ED] dark:border-[#2A3A50] flex flex-wrap items-center justify-between gap-3 no-print">
        <span className="text-xs text-[#526078] dark:text-[#AAB7C9]">{t.simulationBadge}</span>
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.97 }}
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#16A879] dark:text-[#25D6A0]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? t.copied : t.copyReference}</span>
          </motion.button>
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.97 }}
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printReceipt}</span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
