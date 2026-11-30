import { ArrowLeft, FileText, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ReceiptCard } from '../components/ReceiptCard';
import {
  formatDateTime,
  formatMoney,
  getTransactionTypeLabel,
  translations,
} from '../i18n/translations';
import { atmApi } from '../services/atmApi';
import type { Language, PageRoute, TransactionReceipt } from '../types/atm';

interface ReceiptsPageProps {
  lang: Language;
  initialSelectedId?: string | null;
  onNavigate: (route: PageRoute) => void;
}

export function ReceiptsPage({ lang, initialSelectedId, onNavigate }: ReceiptsPageProps) {
  const t = translations[lang];
  const [filter, setFilter] = useState<'all' | 'deposit' | 'withdrawal' | 'quick_cash'>('all');
  const [query, setQuery] = useState('');
  const [transactions, setTransactions] = useState<TransactionReceipt[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await atmApi.getTransactions(filter, query);
        if (!active) return;
        setTransactions(res.transactions);
        if (initialSelectedId && res.transactions.some((tx) => tx.id === initialSelectedId)) {
          setSelectedId(initialSelectedId);
        } else if (
          res.transactions.length > 0 &&
          (!selectedId || !res.transactions.some((tx) => tx.id === selectedId))
        ) {
          setSelectedId(res.transactions[0].id);
        } else if (res.transactions.length === 0) {
          setSelectedId(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [filter, query, initialSelectedId]);

  const selectedReceipt = transactions.find((tx) => tx.id === selectedId) ?? null;

  const filterTabs: { id: typeof filter; label: string }[] = [
    { id: 'all', label: t.filterAll },
    { id: 'deposit', label: t.filterDeposits },
    { id: 'withdrawal', label: t.filterWithdrawals },
    { id: 'quick_cash', label: t.filterQuickCash },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.receiptsTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.receiptsSubtitle}</p>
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

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print shadow-sm">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                  : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#526078] dark:text-[#AAB7C9] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchReceiptsPlaceholder}
            className="w-full ps-10 pe-4 py-2 text-xs text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left transaction list */}
        <div className="lg:col-span-5 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] overflow-hidden no-print shadow-sm">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-16 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43] animate-pulse"
                />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">{t.noTransactionsYet}</p>
              <button
                type="button"
                onClick={() => onNavigate('deposit')}
                className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290]"
              >
                {t.makeFirstTransaction}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50] max-h-[540px] overflow-y-auto">
              {transactions.map((tx) => {
                const isSelected = tx.id === selectedId;
                const isDeposit = tx.type === 'deposit';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedId(tx.id)}
                    className={`w-full text-start px-5 py-4 transition-colors flex items-center justify-between gap-4 ${
                      isSelected
                        ? 'bg-[#25D6A0]/12 dark:bg-[#25D6A0]/12'
                        : 'hover:bg-[#F4F7FB] dark:hover:bg-[#1A2B43]/60'
                    }`}
                  >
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
                    <span
                      className={`font-mono text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
                        isDeposit
                          ? 'text-[#16A879] dark:text-[#25D6A0]'
                          : 'text-[#142238] dark:text-[#F4F7FB]'
                      }`}
                    >
                      {isDeposit ? '+' : '-'}
                      {formatMoney(tx.amount, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Receipt Preview */}
        <div className="lg:col-span-7">
          {selectedReceipt ? (
            <ReceiptCard key={selectedReceipt.id} receipt={selectedReceipt} lang={lang} />
          ) : (
            <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-10 text-center space-y-2 shadow-sm">
              <FileText className="w-8 h-8 text-[#526078]/40 dark:text-[#AAB7C9]/40 mx-auto" />
              <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">{t.selectReceiptPrompt}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
