import { AlertTriangle, ArrowLeft, ArrowLeftRight, Info, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { AnimatedMoney } from '../components/AnimatedNumber';
import { CurrencyExchangePath } from '../components/CurrencyExchangePath';
import { StaggerContainer, StaggerItem, TEYRA_EASE } from '../components/motion/TeyraMotion';
import { formatMoney, translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type {
  AccountOverview,
  ApiErrorPayload,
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
  const reduced = Boolean(useReducedMotion());
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [amount, setAmount] = useState<string>('1000');
  const [from, setFrom] = useState<CurrencyCode>('EGP');
  const [to, setTo] = useState<CurrencyCode>('USD');
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [loadingRates, setLoadingRates] = useState(true);
  const [converting, setConverting] = useState(false);
  const [ratesError, setRatesError] = useState<ApiErrorPayload | null>(null);
  const [conversionError, setConversionError] = useState<ApiErrorPayload | null>(null);
  const [swapCount, setSwapCount] = useState(0);

  const loadRates = useCallback(async () => {
    setLoadingRates(true);
    setRatesError(null);
    try {
      const res = await atmApi.getCurrencyRates();
      setRates(res.rates);
    } catch (err) {
      setRates([]);
      setResult(null);
      if (err instanceof ApiClientError) {
        setRatesError(err.payload);
      } else {
        setRatesError({
          errorCode: 'NETWORK_ERROR',
          message: 'Failed to load exchange rates.',
        });
      }
    } finally {
      setLoadingRates(false);
    }
  }, []);

  useEffect(() => {
    void loadRates();
  }, [loadRates]);

  useEffect(() => {
    if (rates.length === 0) return;

    const numeric = Number(amount);
    if (amount.trim() === '' || !Number.isFinite(numeric) || numeric < 0) {
      setResult(null);
      setConverting(false);
      setConversionError(
        amount.trim() === ''
          ? null
          : { errorCode: 'INVALID_AMOUNT', message: 'Enter a valid amount.' },
      );
      return;
    }

    let active = true;
    const run = async () => {
      setConverting(true);
      setConversionError(null);
      try {
        const res = await atmApi.convertCurrency(numeric, from, to);
        if (active) setResult(res.conversion);
      } catch (err) {
        if (!active) return;
        setResult(null);
        if (err instanceof ApiClientError) {
          setConversionError(err.payload);
        } else {
          setConversionError({
            errorCode: 'NETWORK_ERROR',
            message: 'Conversion request failed.',
          });
        }
      } finally {
        if (active) setConverting(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [amount, from, to, rates.length]);

  const handleSwap = () => {
    setSwapCount((c) => c + 1);
    setFrom(to);
    setTo(from);
  };

  const handleUseBalance = () => {
    setFrom('EGP');
    setAmount(String(account.balance));
  };

  const foreignRates = rates.filter((r) => r.code !== 'EGP');

  return (
    <StaggerContainer className="space-y-8">
      <StaggerItem className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
            {t.currencyTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.currencySubtitle}</p>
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

      {ratesError ? (
        <div className="teyra-surface-card rounded-2xl p-10 text-center space-y-4 border-[#E45D65]/40">
          <AlertTriangle className="w-9 h-9 text-[#E45D65] mx-auto" />
          <p className="text-sm font-medium text-[#E45D65]">{translateError(ratesError, lang)}</p>
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.97 }}
            type="button"
            onClick={() => void loadRates()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.retry}</span>
          </motion.button>
        </div>
      ) : (
        <>
          {/* Two-Column FX Workbench */}
          <StaggerItem className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 teyra-surface-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE4ED] dark:border-[#2A3A50]">
                <div className="flex items-center gap-2 text-xs text-[#526078] dark:text-[#AAB7C9]">
                  <Info className="w-4 h-4 text-[#8366F2] shrink-0" />
                  <span>{t.simulatedRatesNotice}</span>
                </div>
                <motion.button
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  type="button"
                  onClick={handleUseBalance}
                  className="px-3.5 py-1.5 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-lg hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.useFullBalance}
                </motion.button>
              </div>

              <div className="space-y-4">
                <div>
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
                    className="w-full px-4 py-3.5 font-mono text-2xl font-bold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-end">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="from-currency"
                      className="block text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-2"
                    >
                      {t.fromCurrency}
                    </label>
                    <select
                      id="from-currency"
                      value={from}
                      disabled={loadingRates}
                      onChange={(e) => setFrom(e.target.value as CurrencyCode)}
                      className="w-full px-3.5 py-3 text-sm font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0]"
                    >
                      {rates.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.code} — {lang === 'ar' ? r.nameAr : r.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-1 flex justify-center">
                    <motion.button
                      animate={reduced ? undefined : { rotate: swapCount * 180 }}
                      whileTap={reduced ? undefined : { scale: 0.94 }}
                      transition={{ duration: 0.28, ease: TEYRA_EASE }}
                      type="button"
                      onClick={handleSwap}
                      disabled={loadingRates}
                      aria-label={t.swapCurrencies}
                      className="w-full sm:w-11 h-11 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <ArrowLeftRight className="w-4 h-4 text-[#087E65] dark:text-[#62DCEB]" />
                    </motion.button>
                  </div>

                  <div className="sm:col-span-5">
                    <label
                      htmlFor="to-currency"
                      className="block text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] mb-2"
                    >
                      {t.toCurrency}
                    </label>
                    <select
                      id="to-currency"
                      value={to}
                      disabled={loadingRates}
                      onChange={(e) => setTo(e.target.value as CurrencyCode)}
                      className="w-full px-3.5 py-3 text-sm font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0]"
                    >
                      {rates.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.code} — {lang === 'ar' ? r.nameAr : r.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {conversionError && (
                  <motion.div
                    initial={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: TEYRA_EASE }}
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{translateError(conversionError, lang)}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <CurrencyExchangePath
                from={from}
                to={to}
                exchangeRate={result?.exchangeRate}
                transitionKey={`${from}-${to}-${amount}-${swapCount}`}
              />
            </div>

            {/* Right Column: Obsidian FX Quote Readout */}
            <aside className="lg:col-span-5 teyra-vault-gradient text-[#F4F7FB] rounded-2xl p-6 sm:p-8 border border-[#22344D] flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-[#62DCEB]">
                  {t.convertedResultLabel}
                  {converting ? ` · ${t.calculatingConversion}` : ''}
                </p>
                <div className="mt-3 font-mono text-3xl sm:text-4xl font-bold text-[#25D6A0] tabular-nums">
                  {result ? (
                    <AnimatedMoney
                      value={result.convertedAmount}
                      lang={lang}
                      currencyCode={result.to}
                    />
                  ) : (
                    '—'
                  )}
                </div>
              </div>

              <div className="divide-y divide-white/10 text-xs sm:text-sm">
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <span className="text-[#AAB7C9]">{t.availableBalance}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatMoney(account.balance, lang)}
                  </span>
                </div>
                {result && (
                  <>
                    <div className="py-3.5 flex items-center justify-between gap-4">
                      <span className="text-[#AAB7C9]">{t.exchangeRateLabel}</span>
                      <span className="font-mono text-[#62DCEB] tabular-nums" dir="ltr">
                        1 {result.from} = {result.exchangeRate} {result.to}
                      </span>
                    </div>
                    <div className="py-3.5 flex items-center justify-between gap-4">
                      <span className="text-[#AAB7C9]">{t.inverseRateLabel}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        1 {result.to} = {result.inverseRate} {result.from}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </aside>
          </StaggerItem>

          {/* Unified Hairline Balance Equivalents Grid */}
          <StaggerItem className="teyra-surface-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE4ED] dark:border-[#2A3A50] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                {t.balanceEquivalentsTitle}
              </h2>
              <span className="text-xs text-[#526078] dark:text-[#AAB7C9]">
                {t.simulatedRatesNotice}
              </span>
            </div>

            {loadingRates ? (
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43]" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#DCE4ED] dark:divide-[#2A3A50]">
                {foreignRates.map((rate) => {
                  const equivalent = account.balance / rate.rateToEgp;
                  const active = to === rate.code;
                  return (
                    <button
                      key={rate.code}
                      type="button"
                      onClick={() => setTo(rate.code)}
                      className={`text-start p-5 sm:p-6 border-b border-[#DCE4ED] dark:border-[#2A3A50] transition-colors space-y-2 ${
                        active
                          ? 'bg-[#8366F2]/10'
                          : 'hover:bg-[#F4F7FB]/80 dark:hover:bg-[#1A2B43]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-[#526078] dark:text-[#AAB7C9]">
                        <span className="font-bold text-[#142238] dark:text-[#F4F7FB]">
                          {rate.code}
                        </span>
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
                    </button>
                  );
                })}
              </div>
            )}
          </StaggerItem>
        </>
      )}
    </StaggerContainer>
  );
}
