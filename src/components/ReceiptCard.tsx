import { Check, Copy, Printer } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import {
  formatDateTime,
  formatMoney,
  getTransactionTypeLabel,
  translations,
} from '../i18n/translations';
import type { Language, TransactionReceipt } from '../types/atm';
import { TeyraLogo } from './TeyraLogo';

interface ReceiptCardProps {
  receipt: TransactionReceipt;
  lang: Language;
  highlightSuccess?: boolean;
}

export function ReceiptCard({ receipt, lang, highlightSuccess = false }: ReceiptCardProps) {
  const t = translations[lang];
  const [copied, setCopied] = useState(false);
  const isDeposit = receipt.type === 'deposit';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receipt.referenceCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] overflow-hidden print-only-card shadow-sm"
    >
      <div className="px-6 py-5 border-b border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/80 dark:bg-[#1A2B43]/60 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#526078] dark:text-[#AAB7C9]">
            <TeyraLogo size="sm" />
            <span aria-hidden="true">·</span>
            <span>{t.officialReceipt}</span>
          </div>
          <h3 className="text-lg font-bold text-[#142238] dark:text-[#F4F7FB]">
            {getTransactionTypeLabel(receipt.type, lang)}
          </h3>
        </div>
        <div className="text-end">
          {highlightSuccess && (
            <p className="text-xs font-semibold text-[#16A879] dark:text-[#25D6A0] mb-0.5">
              {t.newTransactionSuccess}
            </p>
          )}
          <p
            className={`font-mono text-2xl font-bold tabular-nums ${
              isDeposit
                ? 'text-[#087E65] dark:text-[#25D6A0]'
                : 'text-[#142238] dark:text-[#F4F7FB]'
            }`}
          >
            {isDeposit ? '+' : '-'}
            {formatMoney(receipt.amount, lang)}
          </p>
        </div>
      </div>

      <div className="px-6 py-4 divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50]">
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

      <div className="px-6 py-4 bg-[#F4F7FB] dark:bg-[#1A2B43]/70 border-t border-[#DCE4ED] dark:border-[#2A3A50] flex flex-wrap items-center justify-between gap-3 no-print">
        <span className="text-xs text-[#526078] dark:text-[#AAB7C9]">{t.simulationBadge}</span>
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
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
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printReceipt}</span>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
