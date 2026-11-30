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
import { motion, useMotionTemplate, useReducedMotion, useSpring } from 'motion/react';
import { useState, type MouseEvent } from 'react';
import { AnimatedCount, AnimatedMoney } from '../components/AnimatedNumber';
import { FinancialFlowBackdrop } from '../components/FinancialFlowBackdrop';
import {
  SpotlightSurface,
  StaggerContainer,
  StaggerItem,
  TEYRA_EASE,
  TEYRA_SPRING,
} from '../components/motion/TeyraMotion';
import { TeyraLogo } from '../components/TeyraLogo';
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
  // Spring values keep pointer tracking off React's render cycle.
  const rotateX = useSpring(0, TEYRA_SPRING);
  const rotateY = useSpring(0, TEYRA_SPRING);
  const pointerX = useSpring(50, { stiffness: 180, damping: 26 });
  const pointerY = useSpring(50, { stiffness: 180, damping: 26 });
  const glareOpacity = useSpring(0, { stiffness: 220, damping: 28 });
  const cardGlare = useMotionTemplate`radial-gradient(260px circle at ${pointerX}% ${pointerY}%, rgba(98, 220, 235, 0.19), transparent 72%)`;

  const usedPercent = Math.min(
    100,
    Math.round((account.dailyWithdrawnToday / account.dailyLimit) * 100),
  );

  const handleCardMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    rotateX.set(-ny * 6);
    rotateY.set(nx * 8);
    pointerX.set(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
    pointerY.set(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100);
    glareOpacity.set(1);
  };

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

      {/* Hero Asymmetric Composition: Open Balance Canvas + Teyra Vault Card */}
      <StaggerItem className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <SpotlightSurface className="lg:col-span-7 teyra-surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-8">
          <FinancialFlowBackdrop variant="balance" rtl={lang === 'ar'} />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">
                {t.availableBalance}
              </p>
              <div className="mt-2.5 font-mono text-4xl sm:text-[2.75rem] font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB] tabular-nums leading-none">
                {hideBalance ? (
                  '•••••••• EGP'
                ) : (
                  <AnimatedMoney value={account.balance} lang={lang} />
                )}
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
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#223654] transition-colors whitespace-nowrap shrink-0"
            >
              {hideBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{hideBalance ? t.showBalance : t.hideBalance}</span>
            </motion.button>
          </div>

          {/* Hairline-separated Daily Withdrawal Limit Gauge */}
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
            <div className="h-2 w-full rounded-full bg-[#EDF2F8] dark:bg-[#1A2B43] overflow-hidden">
              <motion.div
                initial={reduced ? false : { scaleX: 0 }}
                animate={{ scaleX: Math.max(0.02, usedPercent / 100) }}
                transition={reduced ? { duration: 0.01 } : { duration: 0.65, ease: TEYRA_EASE }}
                style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
                className={`h-full w-full rounded-full ${
                  usedPercent >= 90
                    ? 'bg-gradient-to-r from-[#E9A23B] to-[#F27A6E]'
                    : usedPercent >= 70
                      ? 'bg-gradient-to-r from-[#25D6A0] to-[#E9A23B]'
                      : 'bg-gradient-to-r from-[#25D6A0] to-[#62DCEB]'
                }`}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#526078] dark:text-[#AAB7C9]">
              <span>
                {t.remainingLimit}:{' '}
                <strong className="font-mono text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(account.remainingDailyLimit, lang)}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB] font-semibold">
                {usedPercent}%
              </span>
            </div>
          </div>
        </SpotlightSurface>

        {/* Interactive Parallax Teyra Vault Card */}
        <motion.div
          onMouseMove={handleCardMouseMove}
          onMouseLeave={() => {
            rotateX.set(0);
            rotateY.set(0);
            glareOpacity.set(0);
          }}
          style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
          className="lg:col-span-5 relative overflow-hidden teyra-vault-gradient text-[#F4F7FB] rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[240px] border border-[#22344D] shadow-lg"
        >
          <FinancialFlowBackdrop variant="vault" rtl={lang === 'ar'} />
          {!reduced && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1] mix-blend-screen"
              style={{ background: cardGlare, opacity: glareOpacity }}
            />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2]"
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div>
              <TeyraLogo size="sm" onDark />
              <p className="text-xs text-[#62DCEB] font-medium mt-1.5">
                {account.accountType === 'checking' ? t.checkingAccount : t.savingsAccount}
              </p>
            </div>
            <span className="text-[11px] font-mono tracking-wider text-[#62DCEB]/85 uppercase">
              {t.brand}
            </span>
          </div>

          <div className="relative z-10 my-5">
            <div className="w-10 h-7 rounded-md border border-[#25D6A0]/45 bg-gradient-to-br from-[#25D6A0]/30 to-[#087E65]/40 mb-3" />
            <p
              className="font-mono text-lg sm:text-xl tracking-widest text-[#F4F7FB] tabular-nums"
              dir="ltr"
            >
              {account.maskedCard}
            </p>
          </div>

          <div className="relative z-10 flex items-end justify-between text-xs pt-3 border-t border-white/10">
            <div>
              <p className="text-[#AAB7C9]">{t.cardHolder}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F4F7FB]">
                {lang === 'ar' ? account.holderNameAr : account.holderNameEn}
              </p>
            </div>
            <div className="text-end">
              <p className="text-[#AAB7C9]">{t.totalOperations}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#25D6A0]">
                <AnimatedCount value={account.totalTransactions} lang={lang} />
              </p>
            </div>
          </div>
        </motion.div>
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
