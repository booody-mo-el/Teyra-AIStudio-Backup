import { AlertCircle, ArrowDownLeft, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { AnimatedMoney } from '../components/AnimatedNumber';
import { ConfirmTransactionModal } from '../components/ConfirmTransactionModal';
import { ReceiptCard } from '../components/ReceiptCard';
import { formatMoney, formatShortNumber, translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type { AccountOverview, Language, PageRoute, TransactionReceipt } from '../types/atm';

interface DepositPageProps {
  lang: Language;
  account: AccountOverview;
  onBalanceUpdated: (updated: AccountOverview, receipt: TransactionReceipt) => void;
  onNavigate: (route: PageRoute) => void;
}

const DEPOSIT_PRESETS = [500, 1000, 5000, 10000];

export function DepositPage({
  lang,
  account,
  onBalanceUpdated,
  onNavigate,
}: DepositPageProps) {
  const t = translations[lang];
  const [amountInput, setAmountInput] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<TransactionReceipt | null>(null);

  const parsedAmount = Number(amountInput);
  const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const projectedBalance = isValidAmount ? account.balance + parsedAmount : account.balance;

  const handleReview = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setModalError(null);
    if (!isValidAmount) {
      setFormError(t.errors.INVALID_AMOUNT);
      return;
    }
    if (parsedAmount > 500000) {
      setFormError(t.errors.DEPOSIT_LIMIT_EXCEEDED);
      return;
    }
    setConfirmOpen(true);
  };

  const handleExecuteDeposit = async () => {
    setSubmitting(true);
    setModalError(null);
    try {
      const res = await atmApi.deposit(parsedAmount);
      onBalanceUpdated(res.account, res.receipt);
      setConfirmOpen(false);
      setCompletedReceipt(res.receipt);
      setAmountInput('');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setModalError(translateError(err.payload, lang));
      } else {
        setModalError(t.errors.INTERNAL_ERROR);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (completedReceipt) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t.backToOverview}</span>
          </button>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setCompletedReceipt(null)}
            className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
          >
            {t.makeAnother}
          </motion.button>
        </div>
        <ReceiptCard receipt={completedReceipt} lang={lang} highlightSuccess />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.depositTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.depositSubtitle}</p>
        </div>
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.backToOverview}</span>
        </motion.button>
      </div>

      <form
        onSubmit={handleReview}
        className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 sm:p-8 space-y-6 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-[#DCE4ED] dark:border-[#2A3A50]">
          <div>
            <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
              {t.currentBalanceLabel}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
              {formatMoney(account.balance, lang)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
              {t.projectedBalance}
            </p>
            <p className="mt-1 text-2xl font-bold text-[#087E65] dark:text-[#25D6A0]">
              <AnimatedMoney value={projectedBalance} lang={lang} />
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-3">
            {t.presetAmounts}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DEPOSIT_PRESETS.map((preset) => (
              <motion.button
                key={preset}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => {
                  setFormError(null);
                  setAmountInput(String(preset));
                }}
                className={`py-3 px-4 rounded-xl border font-mono text-sm font-semibold tabular-nums transition-colors ${
                  Number(amountInput) === preset
                    ? 'border-[#25D6A0] bg-[#25D6A0]/15 text-[#087E65] dark:text-[#25D6A0]'
                    : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB] dark:bg-[#1A2B43] text-[#142238] dark:text-[#F4F7FB] hover:border-[#25D6A0]'
                }`}
              >
                +{formatShortNumber(preset, lang)} {t.egp}
              </motion.button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="deposit-amount"
            className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-2"
          >
            {t.depositAmountLabel}
          </label>
          <input
            id="deposit-amount"
            type="number"
            step="0.01"
            min="1"
            max="500000"
            value={amountInput}
            onChange={(e) => {
              setFormError(null);
              setAmountInput(e.target.value);
            }}
            placeholder={t.customAmountPlaceholder}
            dir="ltr"
            className="w-full px-4 py-3.5 font-mono text-xl font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all tabular-nums"
          />
          <p className="mt-2 text-xs text-[#526078] dark:text-[#AAB7C9]">{t.maxDepositNote}</p>
        </div>

        {formError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            type="submit"
            disabled={!amountInput}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{t.continueToConfirm}</span>
          </motion.button>
        </div>
      </form>

      <ConfirmTransactionModal
        open={confirmOpen}
        lang={lang}
        type="deposit"
        amount={isValidAmount ? parsedAmount : 0}
        currentBalance={account.balance}
        remainingDailyLimit={account.remainingDailyLimit}
        submitting={submitting}
        errorMessage={modalError}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleExecuteDeposit}
      />
    </div>
  );
}
