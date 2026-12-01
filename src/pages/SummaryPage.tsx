import { AlertTriangle, ArrowLeft, Download, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { AnimatedCount, AnimatedMoney } from '../components/AnimatedNumber';
import {
  StaggerContainer,
  StaggerItem,
  TEYRA_EASE,
  TEYRA_SPRING,
} from '../components/motion/TeyraMotion';
import {
  formatMoney,
  formatShortDate,
  formatShortNumber,
  getTransactionTypeLabel,
  translations,
  translateError,
} from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type {
  AccountSummary,
  ApiErrorPayload,
  Language,
  PageRoute,
  TransactionReceipt,
} from '../types/atm';

interface SummaryPageProps {
  lang: Language;
  onNavigate: (route: PageRoute) => void;
}

export function SummaryPage({ lang, onNavigate }: SummaryPageProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [activeTab, setActiveTab] = useState<'analytics' | 'breakdown'>('analytics');
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [transactions, setTransactions] = useState<TransactionReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorPayload, setErrorPayload] = useState<ApiErrorPayload | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setErrorPayload(null);
    try {
      const [sumRes, txRes] = await Promise.all([
        atmApi.getSummary(),
        atmApi.getTransactions(),
      ]);
      setSummary(sumRes.summary);
      setTransactions(txRes.transactions);
    } catch (err) {
      setSummary(null);
      setTransactions([]);
      if (err instanceof ApiClientError) {
        setErrorPayload(err.payload);
      } else {
        setErrorPayload({
          errorCode: 'NETWORK_ERROR',
          message: 'Failed to load account summary.',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleExportCsv = () => {
    if (transactions.length === 0) return;
    const escapeCsvCell = (raw: string): string => {
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = [
      'Reference',
      'Date',
      'Type',
      'Amount_EGP',
      'Balance_Before_EGP',
      'Balance_After_EGP',
      'Terminal_ID',
    ];
    const rows = transactions.map((tx) => [
      tx.referenceCode,
      tx.createdAt,
      getTransactionTypeLabel(tx.type, lang),
      tx.amount.toFixed(2),
      tx.balanceBefore.toFixed(2),
      tx.balanceAfter.toFixed(2),
      tx.terminalId,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `teyra-simulation-${summary?.accountId ?? 'account'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-[#EDF2F8] dark:bg-[#1A2B43] rounded-xl" />
        <div className="h-28 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-2xl" />
        <div className="h-80 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-2xl" />
      </div>
    );
  }

  if (errorPayload || !summary) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.summaryTitle}
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43]"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t.backToOverview}</span>
          </button>
        </div>

        <div className="teyra-surface-card rounded-2xl p-10 text-center space-y-4 border-[#E45D65]/40">
          <AlertTriangle className="w-9 h-9 text-[#E45D65] mx-auto" />
          <p className="text-sm font-medium text-[#E45D65]">
            {translateError(errorPayload, lang)}
          </p>
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.97 }}
            type="button"
            onClick={() => void loadSummary()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.retry}</span>
          </motion.button>
        </div>
      </div>
    );
  }

  const maxChartVal = Math.max(
    1000,
    ...summary.dailySeries.flatMap((d) => [d.deposits, d.withdrawals]),
  );

  const rawTotalVolume = summary.totalDeposited + summary.totalWithdrawn;
  const depositPct =
    rawTotalVolume > 0 ? Math.round((summary.totalDeposited / rawTotalVolume) * 100) : 0;
  const standardWithdrawalPct =
    rawTotalVolume > 0
      ? Math.round((summary.totalStandardWithdrawals / rawTotalVolume) * 100)
      : 0;
  const quickCashPct =
    rawTotalVolume > 0 ? Math.max(0, 100 - depositPct - standardWithdrawalPct) : 0;

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const depLen = (depositPct / 100) * ringCirc;
  const witLen = (standardWithdrawalPct / 100) * ringCirc;
  const qcLen = (quickCashPct / 100) * ringCirc;

  return (
    <StaggerContainer className="space-y-8">
      <StaggerItem className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
            {t.summaryTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.summarySubtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.97 }}
            type="button"
            onClick={handleExportCsv}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportCsv}</span>
          </motion.button>
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.97 }}
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t.backToOverview}</span>
          </motion.button>
        </div>
      </StaggerItem>

      {/* Unified 4-Column Hairline KPI Ribbon (Single surface instead of 4 generic cloned boxes) */}
      <StaggerItem className="teyra-surface-card rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#DCE4ED] dark:divide-[#2A3A50]">
        <div className="p-6">
          <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">
            {t.totalDeposited}
          </p>
          <p
            className="mt-2 font-mono text-2xl font-bold text-[#16A879] dark:text-[#25D6A0] tabular-nums"
            dir="ltr"
          >
            +<AnimatedMoney value={summary.totalDeposited} lang={lang} />
          </p>
          <p className="mt-1.5 text-xs text-[#526078] dark:text-[#AAB7C9]">
            <AnimatedCount value={summary.depositCount} lang={lang} /> {t.filterDeposits}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">
            {t.totalWithdrawn}
          </p>
          <p
            className="mt-2 font-mono text-2xl font-bold text-[#0A6CB8] dark:text-[#32B5FF] tabular-nums"
            dir="ltr"
          >
            -<AnimatedMoney value={summary.totalWithdrawn} lang={lang} />
          </p>
          <p className="mt-1.5 text-xs text-[#526078] dark:text-[#AAB7C9]">
            <AnimatedCount
              value={summary.withdrawalCount + summary.quickCashCount}
              lang={lang}
            />{' '}
            {t.filterWithdrawals}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">
            {t.netCashFlow}
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              summary.netCashFlow >= 0
                ? 'text-[#16A879] dark:text-[#25D6A0]'
                : 'text-[#E45D65]'
            }`}
            dir="ltr"
          >
            {summary.netCashFlow >= 0 ? '+' : ''}
            <AnimatedMoney value={summary.netCashFlow} lang={lang} />
          </p>
          <p className="mt-1.5 text-xs text-[#526078] dark:text-[#AAB7C9]">
            <AnimatedCount value={summary.transactionCount} lang={lang} /> {t.totalOperations}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">
            {t.averageTransaction}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#5C43C4] dark:text-[#8366F2] tabular-nums">
            <AnimatedMoney value={summary.averageTransaction} lang={lang} />
          </p>
          <p className="mt-1.5 text-xs text-[#526078] dark:text-[#AAB7C9]">
            {t.remainingLimit}: {formatShortNumber(summary.remainingDailyLimit, lang)} {t.egp}
          </p>
        </div>
      </StaggerItem>

      {/* Nested Analytics / Breakdown Workbench */}
      <StaggerItem className="teyra-surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="inline-flex p-1 bg-[#F4F7FB] dark:bg-[#0B1220] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'analytics'
                ? 'text-[#142238] dark:text-[#F4F7FB]'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {activeTab === 'analytics' && (
              <motion.span
                layoutId="summary-tab-pill"
                transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                className="absolute inset-0 bg-white dark:bg-[#1A2B43] rounded-lg shadow-sm"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{t.tabAnalytics}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('breakdown')}
            className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'breakdown'
                ? 'text-[#142238] dark:text-[#F4F7FB]'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {activeTab === 'breakdown' && (
              <motion.span
                layoutId="summary-tab-pill"
                transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                className="absolute inset-0 bg-white dark:bg-[#1A2B43] rounded-lg shadow-sm"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{t.tabBreakdown}</span>
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'analytics' ? (
            <motion.div
              key="tab-analytics"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.24, ease: TEYRA_EASE }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* 7-Day Cash Flow Bar Chart */}
              <div className="lg:col-span-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {t.sevenDayChartTitle}
                  </h2>
                  <div className="flex items-center gap-4 text-xs text-[#526078] dark:text-[#AAB7C9]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#25D6A0]" />
                      <span>{t.depositsLegend}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#32B5FF]" />
                      <span>{t.withdrawalsLegend}</span>
                    </span>
                  </div>
                </div>

                <div className="relative pt-4">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-4 bottom-9 flex flex-col justify-between pointer-events-none"
                  >
                    {[1, 0.5, 0].map((tick) => (
                      <div key={tick} className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-[#526078]/70 dark:text-[#AAB7C9]/60 tabular-nums w-11 text-end">
                          {formatShortNumber(Math.round(maxChartVal * tick), lang)}
                        </span>
                        <div className="flex-1 border-b border-dashed border-[#DCE4ED] dark:border-[#2A3A50]/80" />
                      </div>
                    ))}
                  </div>

                  <div className="ps-14 relative h-60 pb-3 z-10">
                    {summary.dailySeries.length > 1 && (
                      <svg
                        viewBox="0 0 700 176"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-x-0 top-0 h-44 w-full z-20"
                        aria-hidden="true"
                      >
                        <motion.path
                          d={summary.dailySeries
                            .map((pt, i) => {
                              const x = (i + 0.5) * (700 / summary.dailySeries.length);
                              const total = Math.max(pt.deposits, pt.withdrawals);
                              const y = 164 - Math.round((total / maxChartVal) * 144);
                              return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                            })
                            .join(' ')}
                          fill="none"
                          stroke="#62DCEB"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.7"
                          initial={reduced ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={
                            reduced
                              ? { duration: 0.01 }
                              : { duration: 0.9, delay: 0.15, ease: TEYRA_EASE }
                          }
                        />
                      </svg>
                    )}

                    <div className="grid grid-cols-7 gap-2.5 items-end h-full relative z-10">
                      {summary.dailySeries.map((point, idx) => {
                        const depH = Math.round((point.deposits / maxChartVal) * 100);
                        const witH = Math.round((point.withdrawals / maxChartVal) * 100);
                        const isHovered = hoveredDay === idx;
                        return (
                          <div
                            key={point.date}
                            onMouseEnter={() => setHoveredDay(idx)}
                            onMouseLeave={() => setHoveredDay(null)}
                            className={`relative h-full flex flex-col justify-end items-center gap-2 rounded-xl transition-colors ${
                              isHovered ? 'bg-[#F4F7FB]/80 dark:bg-[#1A2B43]/50' : ''
                            }`}
                          >
                            <AnimatePresence>
                              {isHovered && (
                                <motion.div
                                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 2 }}
                                  transition={{ duration: 0.16 }}
                                  className="absolute -top-3 z-20 px-2.5 py-1.5 rounded-xl bg-[#142238] dark:bg-[#0B1220] border border-[#2A3A50] text-[#F4F7FB] text-[11px] font-mono tabular-nums whitespace-nowrap shadow-lg pointer-events-none"
                                  dir="ltr"
                                >
                                  <div className="text-[#25D6A0]">
                                    +{formatShortNumber(point.deposits, lang)}
                                  </div>
                                  <div className="text-[#32B5FF]">
                                    -{formatShortNumber(point.withdrawals, lang)}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <div className="w-full flex items-end justify-center gap-1.5 h-44">
                              <motion.div
                                initial={reduced ? false : { scaleY: 0 }}
                                animate={{ scaleY: 1 }}
                                transition={
                                  reduced
                                    ? { duration: 0.01 }
                                    : {
                                        duration: 0.55,
                                        delay: idx * 0.055,
                                        ease: TEYRA_EASE,
                                      }
                                }
                                style={{
                                  height: `${point.deposits > 0 ? Math.max(8, depH) : 2}%`,
                                  opacity: point.deposits > 0 ? 1 : 0.2,
                                  transformOrigin: 'bottom',
                                }}
                                className="w-3.5 sm:w-4 rounded-t-md bg-gradient-to-t from-[#087E65] to-[#25D6A0]"
                              />
                              <motion.div
                                initial={reduced ? false : { scaleY: 0 }}
                                animate={{ scaleY: 1 }}
                                transition={
                                  reduced
                                    ? { duration: 0.01 }
                                    : {
                                        duration: 0.55,
                                        delay: idx * 0.055 + 0.07,
                                        ease: TEYRA_EASE,
                                      }
                                }
                                style={{
                                  height: `${point.withdrawals > 0 ? Math.max(8, witH) : 2}%`,
                                  opacity: point.withdrawals > 0 ? 1 : 0.2,
                                  transformOrigin: 'bottom',
                                }}
                                className="w-3.5 sm:w-4 rounded-t-md bg-gradient-to-t from-[#0A6CB8] to-[#32B5FF]"
                              />
                            </div>
                            <span className="text-[11px] text-[#526078] dark:text-[#AAB7C9] whitespace-nowrap">
                              {formatShortDate(point.date, lang)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Operation Mix Ring & Distribution */}
              <div className="lg:col-span-4 space-y-5 lg:border-s lg:border-[#DCE4ED] dark:lg:border-[#2A3A50] lg:ps-8">
                <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                  {t.channelMixTitle}
                </h2>

                <div className="flex items-center justify-center py-2">
                  <div className="relative w-36 h-36">
                    <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                      <circle
                        cx="60"
                        cy="60"
                        r={ringRadius}
                        fill="none"
                        stroke="currentColor"
                        className="text-[#EDF2F8] dark:text-[#1A2B43]"
                        strokeWidth="11"
                      />
                      <motion.circle
                        cx="60"
                        cy="60"
                        r={ringRadius}
                        fill="none"
                        stroke="#25D6A0"
                        strokeWidth="11"
                        strokeLinecap="round"
                        initial={reduced ? false : { strokeDasharray: `0 ${ringCirc}` }}
                        animate={{ strokeDasharray: `${depLen} ${ringCirc}` }}
                        transition={reduced ? { duration: 0.01 } : { duration: 0.75, ease: TEYRA_EASE }}
                      />
                      {standardWithdrawalPct > 0 && (
                        <motion.circle
                          cx="60"
                          cy="60"
                          r={ringRadius}
                          fill="none"
                          stroke="#32B5FF"
                          strokeWidth="11"
                          strokeDashoffset={-depLen}
                          initial={reduced ? false : { strokeDasharray: `0 ${ringCirc}` }}
                          animate={{ strokeDasharray: `${witLen} ${ringCirc}` }}
                          transition={
                            reduced
                              ? { duration: 0.01 }
                              : { duration: 0.65, delay: 0.18, ease: TEYRA_EASE }
                          }
                        />
                      )}
                      {quickCashPct > 0 && (
                        <motion.circle
                          cx="60"
                          cy="60"
                          r={ringRadius}
                          fill="none"
                          stroke="#8366F2"
                          strokeWidth="11"
                          strokeDashoffset={-(depLen + witLen)}
                          initial={reduced ? false : { strokeDasharray: `0 ${ringCirc}` }}
                          animate={{ strokeDasharray: `${qcLen} ${ringCirc}` }}
                          transition={
                            reduced
                              ? { duration: 0.01 }
                              : { duration: 0.55, delay: 0.34, ease: TEYRA_EASE }
                          }
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-xl font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                        {summary.transactionCount}
                      </span>
                      <span className="text-[10px] text-[#526078] dark:text-[#AAB7C9]">
                        {t.totalOperations}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#526078] dark:text-[#AAB7C9]">{t.typeDeposit}</span>
                      <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                        {depositPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDF2F8] dark:bg-[#1A2B43] overflow-hidden">
                      <motion.div
                        initial={reduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.02, depositPct / 100) }}
                        transition={reduced ? { duration: 0.01 } : { duration: 0.55, ease: TEYRA_EASE }}
                        style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
                        className="h-full w-full bg-[#25D6A0] rounded-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#526078] dark:text-[#AAB7C9]">
                        {t.standardWithdrawals}
                      </span>
                      <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                        {standardWithdrawalPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDF2F8] dark:bg-[#1A2B43] overflow-hidden">
                      <motion.div
                        initial={reduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.02, standardWithdrawalPct / 100) }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.55, delay: 0.08, ease: TEYRA_EASE }
                        }
                        style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
                        className="h-full w-full bg-[#32B5FF] rounded-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#526078] dark:text-[#AAB7C9]">
                        {t.quickCashWithdrawals}
                      </span>
                      <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                        {quickCashPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDF2F8] dark:bg-[#1A2B43] overflow-hidden">
                      <motion.div
                        initial={reduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.02, quickCashPct / 100) }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.55, delay: 0.16, ease: TEYRA_EASE }
                        }
                        style={{ transformOrigin: lang === 'ar' ? 'right' : 'left' }}
                        className="h-full w-full bg-[#8366F2] rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="tab-breakdown"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.24, ease: TEYRA_EASE }}
              className="divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50] text-sm"
            >
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.availableBalance}</span>
                <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(summary.balance, lang)}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.largestDeposit}</span>
                <span className="font-mono font-semibold text-[#16A879] dark:text-[#25D6A0] tabular-nums">
                  {formatMoney(summary.largestDeposit, lang)}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.largestWithdrawal}</span>
                <span className="font-mono font-semibold text-[#0A6CB8] dark:text-[#32B5FF] tabular-nums">
                  {formatMoney(summary.largestWithdrawal, lang)}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.standardWithdrawals}</span>
                <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(summary.totalStandardWithdrawals, lang)}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.quickCashWithdrawals}</span>
                <span className="font-mono font-semibold text-[#5C43C4] dark:text-[#8366F2] tabular-nums">
                  {formatMoney(summary.totalQuickCash, lang)}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#526078] dark:text-[#AAB7C9]">{t.dailyLimitTitle}</span>
                <span className="font-mono font-semibold text-[#087E65] dark:text-[#62DCEB] tabular-nums">
                  {formatMoney(summary.dailyWithdrawnToday, lang)} /{' '}
                  {formatMoney(summary.dailyLimit, lang)}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </StaggerItem>
    </StaggerContainer>
  );
}
