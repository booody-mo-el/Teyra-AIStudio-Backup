import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Coins,
  Eye,
  EyeOff,
  FileText,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { AnimatedCount, AnimatedMoney } from '../components/AnimatedNumber';
import { FinancialFlowBackdrop } from '../components/FinancialFlowBackdrop';
import {
  SpotlightSurface,
  StaggerContainer,
  StaggerItem,
  TEYRA_EASE,
} from '../components/motion/TeyraMotion';
import { TeyraVaultCard } from '../components/TeyraVaultCard';
import {
  formatDateTime,
  formatMoney,
  getTransactionTypeLabel,
  translations,
  translateError,
} from '../i18n/translations';
import type {
  AccountOverview,
  ApiErrorPayload,
  Language,
  PageRoute,
  TransactionReceipt,
} from '../types/atm';

interface OverviewPageProps {
  lang: Language;
  account: AccountOverview;
  recentTransactions: TransactionReceipt[];
  refreshError?: ApiErrorPayload | null;
  onRetryRefresh?: () => void;
  onNavigate: (route: PageRoute, receiptId?: string) => void;
}

export function OverviewPage({
  lang,
  account,
  recentTransactions,
  refreshError,
  onRetryRefresh,
  onNavigate,
}: OverviewPageProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [hideBalance, setHideBalance] = useState(false);

  const usedPercent = Math.min(
    100,
    Math.round((account.dailyWithdrawnToday / account.dailyLimit) * 100),
  );

  const quickActions: {
    route: PageRoute;
    title: string;
    desc: string;
    icon: typeof ArrowDownLeft;
    tone: string;
  }[] = [
    {
      route: 'deposit',
      title: t.navDeposit,
      desc: t.actionDepositDesc,
      icon: ArrowDownLeft,
      tone: 'text-[#087E65] dark:text-[#25D6A0]',
    },
    {
      route: 'withdraw',
      title: t.navWithdraw,
      desc: t.actionWithdrawDesc,
      icon: ArrowUpRight,
      tone: 'text-[#0A6CB8] dark:text-[#32B5FF]',
    },
    {
      route: 'currency',
      title: t.navCurrency,
      desc: t.actionConvertDesc,
      icon: Coins,
      tone: 'text-[#5C43C4] dark:text-[#8366F2]',
    },
    {
      route: 'receipts',
      title: t.navReceipts,
      desc: t.actionReceiptsDesc,
      icon: Receipt,
      tone: 'text-[#C44D43] dark:text-[#F27A6E]',
    },
  ];

  return (
    <StaggerContainer className="space-y-8">
      {refreshError && (
        <div className="p-4 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#E45D65]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{translateError(refreshError, lang)}</span>
          </div>
          {onRetryRefresh && (
            <button
              type="button"
              onClick={onRetryRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1220] bg-[#25D6A0] rounded-lg hover:bg-[#1fc290] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.retry}</span>
            </button>
          )}
        </div>
      )}

      {/* Editorial Page Intro */}
      <StaggerItem className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#087E65] dark:text-[#62DCEB]">
            {lang === 'ar' ? account.holderNameAr : account.holderNameEn}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
            {t.navOverview}
          </h1>
        </div>
        <p className="text-xs text-[#526078] dark:text-[#AAB7C9]">{t.overviewSubtitle}</p>
      </StaggerItem>

      {/* Hero Asymmetric Composition: Interactive Balance Canvas + 3D Teyra Vault Card */}
      <StaggerItem className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <SpotlightSurface
          glowColor="rgba(37, 214, 160, 0.13)"
          secondaryGlowColor="rgba(98, 220, 235, 0.08)"
          className="lg:col-span-7 teyra-surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-8"
        >
          <FinancialFlowBackdrop variant="balance" rtl={lang === 'ar'} />

          {/* Protective readability scrim behind balance typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FFFFFF]/85 via-[#FFFFFF]/40 to-transparent dark:from-[#142238]/85 dark:via-[#142238]/35 dark:to-transparent rtl:bg-gradient-to-l"
          />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">
                {t.availableBalance}
              </p>
              <div className="mt-2.5 min-h-[2.75rem] sm:min-h-[3.25rem] flex items-center font-mono text-4xl sm:text-[2.75rem] xl:text-[3rem] font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB] tabular-nums leading-none">
                <AnimatePresence mode="wait" initial={false}>
                  {hideBalance ? (
                    <motion.span
                      key="balance-hidden"
                      initial={reduced ? false : { opacity: 0, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, filter: 'blur(0px)' }}
                      exit={reduced ? undefined : { opacity: 0, filter: 'blur(4px)' }}
                      transition={{ duration: 0.18, ease: TEYRA_EASE }}
                    >
                      •••••••• EGP
                    </motion.span>
                  ) : (
                    <motion.span
                      key="balance-visible"
                      initial={reduced ? false : { opacity: 0, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, filter: 'blur(0px)' }}
                      exit={reduced ? undefined : { opacity: 0, filter: 'blur(4px)' }}
                      transition={{ duration: 0.18, ease: TEYRA_EASE }}
                    >
                      <AnimatedMoney value={account.balance} lang={lang} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-[#526078] dark:text-[#AAB7C9]">
                <span>
                  {account.accountType === 'checking' ? t.checkingAccount : t.savingsAccount}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB]"
                  dir="ltr"
                >
                  {account.maskedCard}
                </span>
              </div>
            </div>

            <motion.button
              whileTap={reduced ? undefined : { scale: 0.97 }}
              type="button"
              onClick={() => setHideBalance((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB]/90 dark:bg-[#1A2B43]/90 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#223654] hover:border-[#25D6A0]/50 transition-colors whitespace-nowrap shrink-0"
            >
              {hideBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{hideBalance ? t.showBalance : t.hideBalance}</span>
            </motion.button>
          </div>

          {/* Hairline-separated Daily Withdrawal Limit Gauge (viewport-triggered) */}
          <div className="relative z-10 pt-6 border-t border-[#DCE4ED] dark:border-[#2A3A50] space-y-3">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-bold text-[#142238] dark:text-[#F4F7FB]">
                {t.dailyLimitTitle}
              </span>
              <span className="font-mono text-xs text-[#526078] dark:text-[#AAB7C9] tabular-nums">
                {formatMoney(account.dailyWithdrawnToday, lang)} /{' '}
                {formatMoney(account.dailyLimit, lang)}
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-[#E8EFF7] dark:bg-[#101C2F] ring-1 ring-inset ring-[#DCE4ED]/80 dark:ring-white/8 overflow-hidden">
              <motion.div
                initial={reduced ? false : { scaleX: 0 }}
                whileInView={{ scaleX: Math.max(0.02, usedPercent / 100) }}
                viewport={{ once: true, amount: 0.35 }}
                transition={reduced ? { duration: 0.01 } : { duration: 0.78, ease: TEYRA_EASE }}
                style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
                className={`relative h-full w-full rounded-full ${
                  usedPercent >= 90
                    ? 'bg-gradient-to-r from-[#E9A23B] to-[#F27A6E]'
                    : usedPercent >= 70
                      ? 'bg-gradient-to-r from-[#25D6A0] to-[#E9A23B]'
                      : 'bg-gradient-to-r from-[#25D6A0] to-[#62DCEB]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/40"
                />
              </motion.div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#526078] dark:text-[#AAB7C9]">
              <span>
                {t.remainingLimit}:{' '}
                <strong className="font-mono text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(account.remainingDailyLimit, lang)}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB] font-semibold">
                <AnimatedCount value={usedPercent} lang={lang} />%
              </span>
            </div>
          </div>
        </SpotlightSurface>

        {/* Advanced 3D Interactive Teyra Vault Card */}
        <TeyraVaultCard account={account} lang={lang} className="lg:col-span-5 h-full" />
      </StaggerItem>

      {/* Unified Terminal Services Ribbon (Single-surface hairline grid instead of 4 generic cloned boxes) */}
      <StaggerItem>
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
              {t.quickActions}
            </h2>
          </div>

          <div className="teyra-surface-card rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#DCE4ED] dark:divide-[#2A3A50]">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.route}
                  whileTap={reduced ? undefined : { scale: 0.99 }}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="group text-start p-5 sm:p-6 hover:bg-[#F4F7FB]/85 dark:hover:bg-[#1A2B43]/65 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-5 h-5 ${item.tone}`} />
                    <ArrowRight className="w-4 h-4 text-[#526078] dark:text-[#AAB7C9] group-hover:text-[#142238] dark:group-hover:text-[#F4F7FB] transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>
      </StaggerItem>

      {/* Recent Activity Ledger */}
      <StaggerItem>
        <section className="teyra-surface-card rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE4ED] dark:border-[#2A3A50] flex items-center justify-between gap-4">
            <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
              {t.recentTransactions}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('receipts')}
              className="text-xs font-semibold text-[#087E65] dark:text-[#25D6A0] hover:underline whitespace-nowrap shrink-0"
            >
              {t.viewAllReceipts}
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">{t.noTransactionsYet}</p>
              <button
                type="button"
                onClick={() => onNavigate('deposit')}
                className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
              >
                {t.makeFirstTransaction}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE4ED] dark:border-[#2A3A50] text-xs text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB]/70 dark:bg-[#1A2B43]/50">
                    <th className="py-3 px-6 text-start font-semibold">{t.typeColumn}</th>
                    <th className="py-3 px-4 text-start font-semibold">{t.referenceColumn}</th>
                    <th className="py-3 px-4 text-start font-semibold">{t.dateColumn}</th>
                    <th className="py-3 px-4 text-end font-semibold">{t.amountColumn}</th>
                    <th className="py-3 px-6 text-end font-semibold">{t.receiptAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50]">
                  {recentTransactions.slice(0, 5).map((tx) => {
                    const isDeposit = tx.type === 'deposit';
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-[#F4F7FB]/80 dark:hover:bg-[#1A2B43]/50 transition-colors"
                      >
                        <td className="py-3.5 px-6 font-semibold text-[#142238] dark:text-[#F4F7FB] whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            {isDeposit ? (
                              <ArrowDownLeft className="w-3.5 h-3.5 text-[#16A879] dark:text-[#25D6A0] shrink-0" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#32B5FF] shrink-0" />
                            )}
                            <span>{getTransactionTypeLabel(tx.type, lang)}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#087E65] dark:text-[#62DCEB] tabular-nums whitespace-nowrap">
                          {tx.referenceCode}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#526078] dark:text-[#AAB7C9] whitespace-nowrap">
                          {formatDateTime(tx.createdAt, lang)}
                        </td>
                        <td
                          className={`py-3.5 px-4 font-mono font-bold text-end tabular-nums whitespace-nowrap ${
                            isDeposit
                              ? 'text-[#16A879] dark:text-[#25D6A0]'
                              : 'text-[#142238] dark:text-[#F4F7FB]'
                          }`}
                          dir="ltr"
                        >
                          {isDeposit ? '+' : '-'}
                          {formatMoney(tx.amount, lang)}
                        </td>
                        <td className="py-3.5 px-6 text-end whitespace-nowrap">
                          <motion.button
                            whileTap={reduced ? undefined : { scale: 0.96 }}
                            type="button"
                            onClick={() => onNavigate('receipts', tx.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-transparent border border-[#DCE4ED] dark:border-[#2A3A50] rounded-lg hover:border-[#25D6A0] transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{t.receiptAction}</span>
                          </motion.button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </StaggerItem>
    </StaggerContainer>
  );
}
