import { ArrowLeft, ArrowLeftRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { formatMoney, translations } from '../i18n/translations';
import { atmApi } from '../services/atmApi';
import type {
  AccountOverview,
  ConversionResult,
  CurrencyCode,
  CurrencyRate,
  Language,
  PageRoute,
} from '../types/atm';

interface CurrencyPageProps {
  lang: Language;
  account: AccountOverview;
  onNavigate: (route: PageRoute) => void;
}

export function CurrencyPage({ lang, account, onNavigate }: CurrencyPageProps) {
  const t = translations[lang];
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [amount, setAmount] = useState<string>('1000');
  const [from, setFrom] = useState<CurrencyCode>('EGP');
  const [to, setTo] = useState<CurrencyCode>('USD');
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await atmApi.getCurrencyRates();
        if (!active) return;
        setRates(res.rates);
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric < 0) {
      setResult(null);
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const res = await atmApi.convertCurrency(numeric, from, to);
        if (active) setResult(res.conversion);
      } catch {
        // Ignore transient input edge cases
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [amount, from, to]);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleUseBalance = () => {
    setFrom('EGP');
    setAmount(String(account.balance));
  };

  const foreignRates = rates.filter((r) => r.code !== 'EGP');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.currencyTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.currencySubtitle}</p>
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

      {/* Converter Panel */}
      <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
              {t.availableBalance}
            </p>
            <p className="font-mono text-lg font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
              {formatMoney(account.balance, lang)}
            </p>
          </div>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleUseBalance}
            className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0"
          >
            {t.useFullBalance}
          </motion.button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="convert-amount"
              className="block text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-2"
            >
              {t.amountToConvert}
            </label>
            <input
              id="convert-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              dir="ltr"
              className="w-full px-4 py-3 font-mono text-lg font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="from-currency"
              className="block text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-2"
            >
              {t.fromCurrency}
            </label>
            <select
              id="from-currency"
              value={from}
              onChange={(e) => setFrom(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-3 text-sm font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0]"
            >
              {rates.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} — {lang === 'ar' ? r.nameAr : r.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex justify-center">
            <motion.button
              whileHover={{ rotate: 180 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.22 }}
              type="button"
              onClick={handleSwap}
              aria-label={t.swapCurrencies}
              className="w-full md:w-auto px-4 py-3 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeftRight className="w-4 h-4 text-[#087E65] dark:text-[#62DCEB]" />
              <span className="md:hidden">{t.swapCurrencies}</span>
            </motion.button>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="to-currency"
              className="block text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-2"
            >
              {t.toCurrency}
            </label>
            <select
              id="to-currency"
              value={to}
              onChange={(e) => setTo(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-3 text-sm font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0]"
            >
              {rates.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} — {lang === 'ar' ? r.nameAr : r.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Result Box */}
        <div className="pt-6 border-t border-[#DCE4ED] dark:border-[#2A3A50] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#526078] dark:text-[#AAB7C9]">
              {t.convertedResultLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-bold text-[#087E65] dark:text-[#25D6A0] tabular-nums">
              {result ? formatMoney(result.convertedAmount, lang, result.to) : '—'}
            </p>
          </div>

          {result && (
            <div className="text-xs text-[#526078] dark:text-[#AAB7C9] space-y-1 sm:text-end">
              <p className="font-mono tabular-nums text-[#142238] dark:text-[#62DCEB]">
                {t.exchangeRateLabel}: 1 {result.from} = {result.exchangeRate} {result.to}
              </p>
              <p className="font-mono tabular-nums">
                {t.inverseRateLabel}: 1 {result.to} = {result.inverseRate} {result.from}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Multi-currency Balance Equivalents */}
      <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 space-y-4 shadow-sm">
        <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
          {t.balanceEquivalentsTitle}
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {foreignRates.map((rate) => {
              const equivalent = account.balance / rate.rateToEgp;
              return (
                <div
                  key={rate.code}
                  className="p-4 rounded-xl border border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/70 dark:bg-[#1A2B43]/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-[#526078] dark:text-[#AAB7C9]">
                    <span className="font-bold text-[#142238] dark:text-[#F4F7FB]">{rate.code}</span>
                    <span className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB]">
                      1 {rate.code} = {rate.rateToEgp} EGP
                    </span>
                  </div>
                  <p className="font-mono text-xl font-bold text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                    {formatMoney(equivalent, lang, rate.code)}
                  </p>
                  <p className="text-xs text-[#526078] dark:text-[#AAB7C9]">
                    {lang === 'ar' ? rate.nameAr : rate.nameEn}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
