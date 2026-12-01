import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  FileText,
  RefreshCw,
  Search,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  StaggerContainer,
  StaggerItem,
  TEYRA_EASE,
  TEYRA_SPRING,
} from '../components/motion/TeyraMotion';
import { ReceiptCard } from '../components/ReceiptCard';
import {
  formatDateTime,
  formatMoney,
  getTransactionTypeLabel,
  translations,
  translateError,
} from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type { ApiErrorPayload, Language, PageRoute, TransactionReceipt } from '../types/atm';

interface ReceiptsPageProps {
  lang: Language;
  initialSelectedId?: string | null;
  onNavigate: (route: PageRoute) => void;
}

export function ReceiptsPage({ lang, initialSelectedId, onNavigate }: ReceiptsPageProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [filter, setFilter] = useState<'all' | 'deposit' | 'withdrawal' | 'quick_cash'>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [transactions, setTransactions] = useState<TransactionReceipt[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [loading, setLoading] = useState(true);
  const [errorPayload, setErrorPayload] = useState<ApiErrorPayload | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const pendingInitialIdRef = useRef<string | null>(initialSelectedId ?? null);

  useEffect(() => {
    pendingInitialIdRef.current = initialSelectedId ?? null;
  }, [initialSelectedId]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query]);

  const retryLoad = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setErrorPayload(null);
      try {
        const res = await atmApi.getTransactions(filter, debouncedQuery);
        if (!active) return;
        const list = Array.isArray(res.transactions) ? res.transactions : [];
        setTransactions(list);
        const pendingInitial = pendingInitialIdRef.current;
        if (pendingInitial && list.some((tx) => tx.id === pendingInitial)) {
          pendingInitialIdRef.current = null;
          setSelectedId(pendingInitial);
        } else {
          setSelectedId((prev) => {
            if (list.length === 0) return null;
            if (prev && list.some((tx) => tx.id === prev)) return prev;
            return list[0].id;
          });
        }
      } catch (err) {
        if (!active) return;
        setTransactions([]);
        setSelectedId(null);
        if (err instanceof ApiClientError) {
          setErrorPayload(err.payload);
        } else {
          setErrorPayload({
            errorCode: 'NETWORK_ERROR',
            message: 'Could not load transaction receipts.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [filter, debouncedQuery, reloadNonce]);

  const selectedReceipt = transactions.find((tx) => tx.id === selectedId) ?? null;
  const hasActiveFilter = filter !== 'all' || query.trim().length > 0;

  const filterTabs: { id: typeof filter; label: string }[] = [
    { id: 'all', label: t.filterAll },
    { id: 'deposit', label: t.filterDeposits },
    { id: 'withdrawal', label: t.filterWithdrawals },
    { id: 'quick_cash', label: t.filterQuickCash },
  ];

  return (
    <StaggerContainer className="space-y-8">
      <StaggerItem className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
            {t.receiptsTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.receiptsSubtitle}</p>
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

      {/* Hairline Filters & Search Toolbar (Not another giant card box) */}
      <StaggerItem className="pb-5 border-b border-[#DCE4ED] dark:border-[#2A3A50] flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl w-fit">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#0B1220] dark:text-[#F4F7FB]'
                    : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="receipts-filter-pill"
                    transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                    className="absolute inset-0 bg-[#25D6A0]/20 dark:bg-[#1A2B43] rounded-lg"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#526078] dark:text-[#AAB7C9] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchReceiptsPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 text-xs text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all"
          />
        </div>
      </StaggerItem>

      {errorPayload ? (
        <div className="teyra-surface-card rounded-2xl p-8 text-center space-y-4 border-[#E45D65]/40">
          <AlertTriangle className="w-8 h-8 text-[#E45D65] mx-auto" />
          <p className="text-sm font-medium text-[#E45D65]">
            {translateError(errorPayload, lang)}
          </p>
          <button
            type="button"
            onClick={retryLoad}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.retry}</span>
          </button>
        </div>
      ) : (
        <StaggerItem className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Ledger Selection List */}
          <div className="lg:col-span-5 teyra-surface-card rounded-2xl overflow-hidden no-print">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-16 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43]"
                  />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">
                  {hasActiveFilter ? t.noMatchingTransactions : t.noTransactionsYet}
                </p>
                {hasActiveFilter ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0]"
                  >
                    {t.clearFilters}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('deposit')}
                    className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290]"
                  >
                    {t.makeFirstTransaction}
                  </button>
                )}
              </div>
            ) : (
              <div className="relative divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50] max-h-[560px] overflow-y-auto">
                {transactions.map((tx, idx) => {
                  const isSelected = tx.id === selectedId;
                  const isDeposit = tx.type === 'deposit';
                  const isQuick = tx.type === 'quick_cash';
                  return (
                    <motion.button
                      key={tx.id}
                      initial={reduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduced ? { duration: 0.01 } : { duration: 0.2, delay: idx * 0.025, ease: TEYRA_EASE }
                      }
                      type="button"
                      onClick={() => setSelectedId(tx.id)}
                      className={`relative w-full text-start px-5 py-4 transition-colors flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'bg-[#25D6A0]/10 dark:bg-[#25D6A0]/12'
                          : 'hover:bg-[#F4F7FB] dark:hover:bg-[#1A2B43]/55'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isDeposit
                              ? 'bg-[#25D6A0]/15 text-[#087E65] dark:text-[#25D6A0]'
                              : isQuick
                                ? 'bg-[#8366F2]/15 text-[#5C43C4] dark:text-[#8366F2]'
                                : 'bg-[#32B5FF]/15 text-[#0A6CB8] dark:text-[#32B5FF]'
                          }`}
                        >
                          {isDeposit ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : isQuick ? (
                            <Banknote className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] truncate">
                            {getTransactionTypeLabel(tx.type, lang)}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-xs text-[#526078] dark:text-[#AAB7C9]">
                            <span className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB]">
                              {tx.referenceCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{formatDateTime(tx.createdAt, lang)}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
                          isDeposit
                            ? 'text-[#16A879] dark:text-[#25D6A0]'
                            : 'text-[#142238] dark:text-[#F4F7FB]'
                        }`}
                        dir="ltr"
                      >
                        {isDeposit ? '+' : '-'}
                        {formatMoney(tx.amount, lang)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Document Receipt Preview */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {selectedReceipt ? (
                <ReceiptCard key={selectedReceipt.id} receipt={selectedReceipt} lang={lang} />
              ) : (
                <motion.div
                  key="empty-receipt"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="teyra-surface-card rounded-2xl p-12 text-center space-y-2"
                >
                  <FileText className="w-8 h-8 text-[#526078]/40 dark:text-[#AAB7C9]/40 mx-auto" />
                  <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">
                    {t.selectReceiptPrompt}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </StaggerItem>
      )}
    </StaggerContainer>
  );
}
