import { ArrowLeft, Download } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  formatMoney,
  formatShortDate,
  formatShortNumber,
  getTransactionTypeLabel,
  translations,
} from '../i18n/translations';
import { atmApi } from '../services/atmApi';
import type { AccountSummary, Language, PageRoute, TransactionReceipt } from '../types/atm';

interface SummaryPageProps {
  lang: Language;
  onNavigate: (route: PageRoute) => void;
}

export function SummaryPage({ lang, onNavigate }: SummaryPageProps) {
  const t = translations[lang];
  const [activeTab, setActiveTab] = useState<'analytics' | 'breakdown'>('analytics');
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [transactions, setTransactions] = useState<TransactionReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [sumRes, txRes] = await Promise.all([
          atmApi.getSummary(),
          atmApi.getTransactions(),
        ]);
        if (!active) return;
        setSummary(sumRes.summary);
        setTransactions(txRes.transactions);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleExportCsv = () => {
    if (transactions.length === 0) return;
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
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n');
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

  if (loading || !summary) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-[#EDF2F8] dark:bg-[#1A2B43] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] animate-pulse"
            />
          ))}
        </div>
        <div className="h-80 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] animate-pulse" />
      </div>
    );
  }

  const maxChartVal = Math.max(
    1000,
    ...summary.dailySeries.flatMap((d) => [d.deposits, d.withdrawals]),
  );

  const totalVolume = Math.max(1, summary.totalDeposited + summary.totalWithdrawn);
  const depositPct = Math.round((summary.totalDeposited / totalVolume) * 100);
  const standardWithdrawalPct = Math.round(
    (summary.totalStandardWithdrawals / totalVolume) * 100,
  );
  const quickCashPct = Math.max(0, 100 - depositPct - standardWithdrawalPct);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.summaryTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.summarySubtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleExportCsv}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportCsv}</span>
          </motion.button>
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
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-5 shadow-sm">
          <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
            {t.totalDeposited}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#16A879] dark:text-[#25D6A0] tabular-nums">
            +{formatMoney(summary.totalDeposited, lang)}
          </p>
          <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9]">
            {summary.depositCount} {t.filterDeposits}
          </p>
        </div>

        <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-5 shadow-sm">
          <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
            {t.totalWithdrawn}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
            -{formatMoney(summary.totalWithdrawn, lang)}
          </p>
          <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9]">
            {summary.withdrawalCount + summary.quickCashCount} {t.filterWithdrawals}
          </p>
        </div>

        <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-5 shadow-sm">
          <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">{t.netCashFlow}</p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              summary.netCashFlow >= 0
                ? 'text-[#16A879] dark:text-[#25D6A0]'
                : 'text-[#E45D65]'
            }`}
          >
            {summary.netCashFlow >= 0 ? '+' : ''}
            {formatMoney(summary.netCashFlow, lang)}
          </p>
          <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9]">
            {summary.transactionCount} {t.totalOperations}
          </p>
        </div>

        <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-5 shadow-sm">
          <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
            {t.averageTransaction}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#142238] dark:text-[#62DCEB] tabular-nums">
            {formatMoney(summary.averageTransaction, lang)}
          </p>
          <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9]">
            {t.remainingLimit}: {formatShortNumber(summary.remainingDailyLimit, lang)} {t.egp}
          </p>
        </div>
      </div>

      {/* Nested Tabs */}
      <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 space-y-6 shadow-sm">
        <div className="inline-flex p-1 bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabAnalytics}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('breakdown')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'breakdown'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabBreakdown}
          </button>
        </div>

        {activeTab === 'analytics' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 7-Day Cash Flow Bar Chart */}
            <div className="lg:col-span-8 space-y-4">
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
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#142238] dark:bg-[#62DCEB]" />
                    <span>{t.withdrawalsLegend}</span>
                  </span>
                </div>
              </div>

              <div className="relative pt-4">
                <div className="grid grid-cols-7 gap-3 items-end h-56 border-b border-[#DCE4ED] dark:border-[#2A3A50] pb-3">
                  {summary.dailySeries.map((point, idx) => {
                    const depH = Math.round((point.deposits / maxChartVal) * 100);
                    const witH = Math.round((point.withdrawals / maxChartVal) * 100);
                    const isHovered = hoveredDay === idx;
                    return (
                      <div
                        key={point.date}
                        onMouseEnter={() => setHoveredDay(idx)}
                        onMouseLeave={() => setHoveredDay(null)}
                        className="relative h-full flex flex-col justify-end items-center gap-2 group"
                      >
                        {isHovered && (
                          <div className="absolute -top-2 z-20 px-2.5 py-1.5 rounded-xl bg-[#142238] dark:bg-[#0B1220] border border-[#2A3A50] text-[#F4F7FB] text-[11px] font-mono tabular-nums whitespace-nowrap shadow-lg pointer-events-none">
                            <div className="text-[#25D6A0]">
                              +{formatShortNumber(point.deposits, lang)}
                            </div>
                            <div className="text-[#62DCEB]">
                              -{formatShortNumber(point.withdrawals, lang)}
                            </div>
                          </div>
                        )}
                        <div className="w-full flex items-end justify-center gap-1.5 h-44">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{
                              height: `${point.deposits > 0 ? Math.max(8, depH) : 2}%`,
                            }}
                            transition={{
                              duration: 0.45,
                              delay: idx * 0.04,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="w-3 sm:w-4 rounded-t-md bg-[#25D6A0]"
                            style={{ opacity: point.deposits > 0 ? 1 : 0.2 }}
                          />
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{
                              height: `${point.withdrawals > 0 ? Math.max(8, witH) : 2}%`,
                            }}
                            transition={{
                              duration: 0.45,
                              delay: idx * 0.04 + 0.05,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="w-3 sm:w-4 rounded-t-md bg-[#142238] dark:bg-[#62DCEB]"
                            style={{ opacity: point.withdrawals > 0 ? 1 : 0.2 }}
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

            {/* Channel Mix */}
            <div className="lg:col-span-4 space-y-5 lg:border-s lg:border-[#DCE4ED] dark:lg:border-[#2A3A50] lg:ps-6">
              <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                {t.channelMixTitle}
              </h2>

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
                      initial={{ width: 0 }}
                      animate={{ width: `${depositPct}%` }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-[#25D6A0] rounded-full"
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
                      initial={{ width: 0 }}
                      animate={{ width: `${standardWithdrawalPct}%` }}
                      transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-[#3998D8] rounded-full"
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
                      initial={{ width: 0 }}
                      animate={{ width: `${quickCashPct}%` }}
                      transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-[#E9A23B] rounded-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50] text-sm">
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
              <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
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
              <span className="font-mono font-semibold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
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
          </div>
        )}
      </div>
    </div>
  );
}
