import { AlertCircle, ArrowLeft, ArrowUpRight, Banknote } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { ConfirmTransactionModal } from '../components/ConfirmTransactionModal';
import { ReceiptCard } from '../components/ReceiptCard';
import { formatMoney, formatShortNumber, translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type { AccountOverview, Language, PageRoute, TransactionReceipt } from '../types/atm';

interface WithdrawPageProps {
  lang: Language;
  account: AccountOverview;
  onBalanceUpdated: (updated: AccountOverview, receipt: TransactionReceipt) => void;
  onNavigate: (route: PageRoute) => void;
}

const QUICK_CASH_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export function WithdrawPage({
  lang,
  account,
  onBalanceUpdated,
  onNavigate,
}: WithdrawPageProps) {
  const t = translations[lang];
  const [mode, setMode] = useState<'quick_cash' | 'withdrawal'>('quick_cash');
  const [amountInput, setAmountInput] = useState<string>('');
  const [pendingQuickAmount, setPendingQuickAmount] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<TransactionReceipt | null>(null);

  const activeAmount =
    mode === 'quick_cash' ? (pendingQuickAmount ?? 0) : Number(amountInput);
  const isValidAmount = Number.isFinite(activeAmount) && activeAmount > 0;

  const validateWithdrawal = (amount: number): string | null => {
    if (!Number.isFinite(amount) || amount <= 0) {
      return t.errors.INVALID_AMOUNT;
    }
    if (amount > account.balance) {
      return t.insufficientFundsHint;
    }
    if (amount > account.remainingDailyLimit) {
      return `${t.exceedsDailyLimitHint} (${t.remainingTodayShort}: ${formatMoney(
        account.remainingDailyLimit,
        lang,
      )})`;
    }
    return null;
  };

  const handleQuickCashSelect = (amount: number) => {
    setFormError(null);
    setModalError(null);
    setPendingQuickAmount(amount);
    const err = validateWithdrawal(amount);
    if (err) {
      setFormError(err);
      return;
    }
    setConfirmOpen(true);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setModalError(null);
    const amount = Number(amountInput);
    const err = validateWithdrawal(amount);
    if (err) {
      setFormError(err);
      return;
    }
    setConfirmOpen(true);
  };

  const handleExecuteWithdraw = async () => {
    setSubmitting(true);
    setModalError(null);
    try {
      const res = await atmApi.withdraw(activeAmount, mode === 'quick_cash');
      onBalanceUpdated(res.account, res.receipt);
      setConfirmOpen(false);
      setCompletedReceipt(res.receipt);
      setAmountInput('');
      setPendingQuickAmount(null);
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
            {t.withdrawTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.withdrawSubtitle}</p>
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

      {/* Balance and Daily Limit Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 shadow-sm">
        <div>
          <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
            {t.availableBalance}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
            {formatMoney(account.balance, lang)}
          </p>
        </div>
        <div className="sm:border-s sm:border-[#DCE4ED] dark:sm:border-[#2A3A50] sm:ps-6">
          <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
            {t.dailyLimitNotice}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#087E65] dark:text-[#25D6A0] tabular-nums">
            {formatMoney(account.remainingDailyLimit, lang)}
          </p>
          <p className="mt-0.5 text-xs text-[#526078] dark:text-[#AAB7C9]">
            {t.usedToday}: {formatMoney(account.dailyWithdrawnToday, lang)} · {t.ofLimit}
          </p>
        </div>
      </div>

      {/* Segmented Mode Tabs */}
      <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="inline-flex p-1 bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('quick_cash');
              setFormError(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              mode === 'quick_cash'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabQuickCash}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('withdrawal');
              setFormError(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              mode === 'withdrawal'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabCustomWithdraw}
          </button>
        </div>

        {mode === 'quick_cash' ? (
          <div className="space-y-5">
            <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">{t.quickCashSubtitle}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {QUICK_CASH_AMOUNTS.map((amount) => {
                const disabledByLimit =
                  amount > account.balance || amount > account.remainingDailyLimit;
                return (
                  <motion.button
                    key={amount}
                    whileHover={disabledByLimit ? undefined : { y: -2 }}
                    whileTap={disabledByLimit ? undefined : { scale: 0.97 }}
                    type="button"
                    onClick={() => handleQuickCashSelect(amount)}
                    className={`p-5 rounded-xl border text-start transition-colors flex flex-col justify-between gap-2 ${
                      disabledByLimit
                        ? 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB] dark:bg-[#0B1220]/50 text-[#526078]/60 dark:text-[#AAB7C9]/40 cursor-not-allowed'
                        : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/50 dark:bg-[#1A2B43]/60 hover:border-[#25D6A0] text-[#142238] dark:text-[#F4F7FB]'
                    }`}
                  >
                    <Banknote className="w-5 h-5 text-[#087E65] dark:text-[#25D6A0]" />
                    <span className="font-mono text-lg font-bold tabular-nums">
                      {formatShortNumber(amount, lang)} {t.egp}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={handleCustomSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="withdraw-amount"
                className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-2"
              >
                {t.withdrawAmountLabel}
              </label>
              <input
                id="withdraw-amount"
                type="number"
                step="0.01"
                min="1"
                value={amountInput}
                onChange={(e) => {
                  setFormError(null);
                  setAmountInput(e.target.value);
                }}
                placeholder={t.customAmountPlaceholder}
                dir="ltr"
                className="w-full px-4 py-3.5 font-mono text-xl font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all tabular-nums"
              />
            </div>

            <div className="flex justify-end">
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="submit"
                disabled={!amountInput}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>{t.continueToWithdrawConfirm}</span>
              </motion.button>
            </div>
          </form>
        )}

        {formError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}
      </div>

      <ConfirmTransactionModal
        open={confirmOpen}
        lang={lang}
        type={mode === 'quick_cash' ? 'quick_cash' : 'withdrawal'}
        amount={isValidAmount ? activeAmount : 0}
        currentBalance={account.balance}
        remainingDailyLimit={account.remainingDailyLimit}
        submitting={submitting}
        errorMessage={modalError}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleExecuteWithdraw}
      />
    </div>
  );
}
