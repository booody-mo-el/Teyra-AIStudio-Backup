import { AlertCircle, ArrowDownLeft, ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { AnimatedMoney } from '../components/AnimatedNumber';
import { ConfirmTransactionModal } from '../components/ConfirmTransactionModal';
import { StaggerContainer, StaggerItem, TEYRA_EASE } from '../components/motion/TeyraMotion';
import { ReceiptCard } from '../components/ReceiptCard';
import { TransactionFlowVisual } from '../components/TransactionFlowVisual';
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
  const reduced = Boolean(useReducedMotion());
  const [amountInput, setAmountInput] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<TransactionReceipt | null>(null);

  const rawAmount = Number(amountInput);
  const parsedAmount =
    amountInput.trim() !== '' && Number.isFinite(rawAmount)
      ? Math.round(rawAmount * 100) / 100
      : NaN;
  const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const projectedBalance = isValidAmount
    ? Math.round((account.balance + parsedAmount) * 100) / 100
    : account.balance;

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

  return (
    <AnimatePresence mode="wait">
      {completedReceipt ? (
        <motion.div
          key="deposit-receipt-view"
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

          <TransactionFlowVisual mode="deposit" amount={completedReceipt.amount} lang={lang} />

          <ReceiptCard receipt={completedReceipt} lang={lang} highlightSuccess />
        </motion.div>
      ) : (
        <motion.div
          key="deposit-form-view"
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={reduced ? { duration: 0.01 } : { duration: 0.24, ease: TEYRA_EASE }}
        >
          <StaggerContainer className="space-y-8">
            <StaggerItem className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
                  {t.depositTitle}
                </h1>
                <p className="mt-1.5 text-sm text-[#526078] dark:text-[#AAB7C9]">
                  {t.depositSubtitle}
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

            {/* Asymmetric 2-Column Deposit Workbench */}
            <StaggerItem className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleReview}
                className="lg:col-span-7 teyra-surface-card rounded-2xl p-6 sm:p-8 space-y-6"
              >
                <div>
                  <label
                    htmlFor="deposit-amount"
                    className="block text-sm font-bold text-[#142238] dark:text-[#F4F7FB] mb-2.5"
                  >
                    {t.depositAmountLabel}
                  </label>
                  <div className="relative flex items-center">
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
                      className="w-full px-4 py-4 pe-16 font-mono text-2xl sm:text-3xl font-bold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all tabular-nums"
                    />
                    <span className="absolute end-4 font-mono text-xs font-bold text-[#087E65] dark:text-[#25D6A0]">
                      {t.egp}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#526078] dark:text-[#AAB7C9]">{t.maxDepositNote}</p>
                </div>

                <div className="pt-2 border-t border-[#DCE4ED] dark:border-[#2A3A50]">
                  <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-3">
                    {t.presetAmounts}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {DEPOSIT_PRESETS.map((preset) => {
                      const active = Number(amountInput) === preset;
                      return (
                        <motion.button
                          key={preset}
                          whileTap={reduced ? undefined : { scale: 0.97 }}
                          type="button"
                          onClick={() => {
                            setFormError(null);
                            setAmountInput(String(preset));
                          }}
                          className={`py-3 px-3 rounded-xl border font-mono text-sm font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-[#25D6A0] bg-[#25D6A0]/12 text-[#087E65] dark:text-[#25D6A0]'
                              : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-transparent text-[#142238] dark:text-[#F4F7FB] hover:border-[#25D6A0]'
                          }`}
                        >
                          +{formatShortNumber(preset, lang)}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence>
                  {formError && (
                    <motion.div
                      initial={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: TEYRA_EASE }}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex items-center justify-end pt-2">
                  <motion.button
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    type="submit"
                    disabled={!amountInput}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <ArrowDownLeft className="w-4 h-4" />
                    <span>{t.continueToConfirm}</span>
                  </motion.button>
                </div>
              </form>

              {/* Right Column: Live Vault Impact Ledger */}
              <aside className="lg:col-span-5 teyra-vault-gradient text-[#F4F7FB] rounded-2xl p-6 sm:p-8 border border-[#22344D] space-y-6">
                <div>
                  <p className="text-xs font-semibold text-[#62DCEB]">{t.projectedBalance}</p>
                  <div className="mt-2 font-mono text-3xl sm:text-4xl font-bold text-[#25D6A0] tabular-nums">
                    <AnimatedMoney value={projectedBalance} lang={lang} />
                  </div>
                </div>

                <div className="divide-y divide-white/10 text-sm">
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-[#AAB7C9]">{t.currentBalanceLabel}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMoney(account.balance, lang)}
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-[#AAB7C9]">{t.transactionAmountLabel}</span>
                    <span className="font-mono font-bold text-[#25D6A0] tabular-nums" dir="ltr">
                      +{formatMoney(isValidAmount ? parsedAmount : 0, lang)}
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-[#AAB7C9]">{t.cardNumber}</span>
                    <span className="font-mono text-xs text-[#62DCEB] tabular-nums" dir="ltr">
                      {account.maskedCard}
                    </span>
                  </div>
                </div>
              </aside>
            </StaggerItem>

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
          </StaggerContainer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
