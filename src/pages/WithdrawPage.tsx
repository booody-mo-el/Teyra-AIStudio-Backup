import { AlertCircle, ArrowLeft, ArrowUpRight, Banknote } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { AnimatedMoney } from '../components/AnimatedNumber';
import { ConfirmTransactionModal } from '../components/ConfirmTransactionModal';
import {
  StaggerContainer,
  StaggerItem,
  TEYRA_EASE,
  TEYRA_SPRING,
} from '../components/motion/TeyraMotion';
import { ReceiptCard } from '../components/ReceiptCard';
import { TransactionFlowVisual } from '../components/TransactionFlowVisual';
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
  const reduced = Boolean(useReducedMotion());
  const [mode, setMode] = useState<'quick_cash' | 'withdrawal'>('quick_cash');
  const [amountInput, setAmountInput] = useState<string>('');
  const [pendingQuickAmount, setPendingQuickAmount] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<TransactionReceipt | null>(null);

  const rawCustom = Number(amountInput);
  const customNumeric =
    amountInput.trim() !== '' && Number.isFinite(rawCustom)
      ? Math.round(rawCustom * 100) / 100
      : NaN;
  const activeAmount =
    mode === 'quick_cash' ? (pendingQuickAmount ?? 0) : customNumeric;
  const isValidAmount = Number.isFinite(activeAmount) && activeAmount > 0;

  const exceedsBalanceLive =
    mode === 'withdrawal' && Number.isFinite(customNumeric) && customNumeric > account.balance;
  const exceedsDailyLimitLive =
    mode === 'withdrawal' &&
    Number.isFinite(customNumeric) &&
    customNumeric <= account.balance &&
    customNumeric > account.remainingDailyLimit;

  const previewAmount =
    mode === 'withdrawal' && Number.isFinite(customNumeric) && customNumeric > 0
      ? customNumeric
      : 0;

  const usedPercentAfter = Math.min(
    100,
    Math.round(((account.dailyWithdrawnToday + previewAmount) / account.dailyLimit) * 100),
  );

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
    const err = validateWithdrawal(customNumeric);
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

  return (
    <AnimatePresence mode="wait">
      {completedReceipt ? (
        <motion.div
          key="withdraw-receipt-view"
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={reduced ? { duration: 0.01 } : { duration: 0.28, ease: TEYRA_EASE }}
          className="max-w-3xl mx-auto space-y-6"
        >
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
              whileTap={reduced ? undefined : { scale: 0.97 }}
              type="button"
              onClick={() => setCompletedReceipt(null)}
              className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
            >
              {t.makeAnother}
            </motion.button>
          </div>

          <TransactionFlowVisual mode="withdraw" amount={completedReceipt.amount} lang={lang} />

          <ReceiptCard receipt={completedReceipt} lang={lang} highlightSuccess />
        </motion.div>
      ) : (
        <motion.div
          key="withdraw-form-view"
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={reduced ? { duration: 0.01 } : { duration: 0.24, ease: TEYRA_EASE }}
        >
          <StaggerContainer className="space-y-8">
            <StaggerItem className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
                  {t.withdrawTitle}
                </h1>
                <p className="mt-1.5 text-sm text-[#526078] dark:text-[#AAB7C9]">
                  {t.withdrawSubtitle}
                </p>
              </div>
              <motion.button
                whileTap={reduced ? undefined : { scale: 0.97 }}
                type="button"
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{t.backToOverview}</span>
              </motion.button>
            </StaggerItem>

            {/* Asymmetric 2-Column Withdrawal Workbench */}
            <StaggerItem className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Quick Cash & Custom Amount */}
              <div className="lg:col-span-7 teyra-surface-card rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="inline-flex p-1 bg-[#F4F7FB] dark:bg-[#0B1220] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('quick_cash');
                      setFormError(null);
                      setModalError(null);
                      setPendingQuickAmount(null);
                    }}
                    className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      mode === 'quick_cash'
                        ? 'text-[#142238] dark:text-[#F4F7FB]'
                        : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
                    }`}
                  >
                    {mode === 'quick_cash' && (
                      <motion.span
                        layoutId="withdraw-mode-pill"
                        transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                        className="absolute inset-0 bg-white dark:bg-[#1A2B43] rounded-lg shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{t.tabQuickCash}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('withdrawal');
                      setFormError(null);
                      setModalError(null);
                      setPendingQuickAmount(null);
                    }}
                    className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      mode === 'withdrawal'
                        ? 'text-[#142238] dark:text-[#F4F7FB]'
                        : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
                    }`}
                  >
                    {mode === 'withdrawal' && (
                      <motion.span
                        layoutId="withdraw-mode-pill"
                        transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                        className="absolute inset-0 bg-white dark:bg-[#1A2B43] rounded-lg shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{t.tabCustomWithdraw}</span>
                  </button>
                </div>

                {mode === 'quick_cash' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">
                      {t.quickCashSubtitle}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {QUICK_CASH_AMOUNTS.map((amount) => {
                        const disabledByLimit =
                          amount > account.balance || amount > account.remainingDailyLimit;
                        return (
                          <motion.button
                            key={amount}
                            whileTap={disabledByLimit || reduced ? undefined : { scale: 0.97 }}
                            type="button"
                            onClick={() => handleQuickCashSelect(amount)}
                            className={`p-5 rounded-xl border text-start transition-colors flex flex-col justify-between gap-3 ${
                              disabledByLimit
                                ? 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB] dark:bg-[#0B1220]/40 text-[#526078]/60 dark:text-[#AAB7C9]/40 cursor-not-allowed'
                                : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-transparent hover:border-[#32B5FF] text-[#142238] dark:text-[#F4F7FB]'
                            }`}
                          >
                            <Banknote
                              className={`w-5 h-5 ${
                                disabledByLimit
                                  ? 'text-[#526078]/40 dark:text-[#AAB7C9]/30'
                                  : 'text-[#0A6CB8] dark:text-[#32B5FF]'
                              }`}
                            />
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
                        className="block text-sm font-bold text-[#142238] dark:text-[#F4F7FB] mb-2.5"
                      >
                        {t.withdrawAmountLabel}
                      </label>
                      <div className="relative flex items-center">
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
                          className="w-full px-4 py-4 pe-16 font-mono text-2xl sm:text-3xl font-bold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#32B5FF] transition-all tabular-nums"
                        />
                        <span className="absolute end-4 font-mono text-xs font-bold text-[#0A6CB8] dark:text-[#32B5FF]">
                          {t.egp}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <motion.button
                        whileTap={reduced ? undefined : { scale: 0.985 }}
                        type="submit"
                        disabled={!amountInput}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                        <span>{t.continueToWithdrawConfirm}</span>
                      </motion.button>
                    </div>
                  </form>
                )}

                <AnimatePresence>
                  {(formError || exceedsBalanceLive || exceedsDailyLimitLive) && (
                    <motion.div
                      initial={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: TEYRA_EASE }}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        {formError ??
                          (exceedsBalanceLive
                            ? t.insufficientFundsHint
                            : `${t.exceedsDailyLimitHint} (${t.remainingTodayShort}: ${formatMoney(
                                account.remainingDailyLimit,
                                lang,
                              )})`)}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Right: Daily Cap Guardrail & Balance Summary */}
              <aside className="lg:col-span-5 teyra-vault-gradient text-[#F4F7FB] rounded-2xl p-6 sm:p-8 border border-[#22344D] space-y-6">
                <div>
                  <p className="text-xs font-semibold text-[#62DCEB]">{t.dailyLimitNotice}</p>
                  <div className="mt-2 font-mono text-3xl sm:text-4xl font-bold text-[#25D6A0] tabular-nums">
                    <AnimatedMoney value={account.remainingDailyLimit} lang={lang} />
                  </div>
                  <p className="mt-1.5 text-xs text-[#AAB7C9]">
                    {t.usedToday}: {formatMoney(account.dailyWithdrawnToday, lang)} · {t.ofLimit}
                  </p>
                </div>

                {/* Live Daily Cap Gauge */}
                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <motion.div
                      animate={{ scaleX: Math.max(0.02, usedPercentAfter / 100) }}
                      transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                      style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
                      className={`h-full w-full rounded-full ${
                        exceedsDailyLimitLive || exceedsBalanceLive
                          ? 'bg-[#F27A6E]'
                          : usedPercentAfter >= 80
                            ? 'bg-[#E9A23B]'
                            : 'bg-gradient-to-r from-[#32B5FF] to-[#62DCEB]'
                      }`}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-[#AAB7C9] tabular-nums">
                    <span>0 EGP</span>
                    <span>{usedPercentAfter}%</span>
                    <span>30,000 EGP</span>
                  </div>
                </div>

                <div className="divide-y divide-white/10 text-sm">
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-[#AAB7C9]">{t.availableBalance}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMoney(account.balance, lang)}
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-[#AAB7C9]">{t.newBalanceLabel}</span>
                    <span className="font-mono font-bold text-[#62DCEB] tabular-nums">
                      {formatMoney(Math.max(0, account.balance - previewAmount), lang)}
                    </span>
                  </div>
                </div>
              </aside>
            </StaggerItem>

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
          </StaggerContainer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
