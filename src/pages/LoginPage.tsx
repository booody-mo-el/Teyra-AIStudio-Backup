import {
  AlertTriangle,
  ArrowRight,
  Check,
  CreditCard,
  Delete,
  Globe,
  Info,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Unlock,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  TEYRA_EASE,
  TEYRA_SPRING,
  TEYRA_TACTILE_SPRING,
} from '../components/motion/TeyraMotion';
import { TeyraLogo } from '../components/TeyraLogo';
import { LazyTeyraScene } from '../components/three/LazyTeyraScene';
import { translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type {
  ApiErrorPayload,
  AuthSessionResponse,
  Language,
  PublicAccountCard,
  ThemeMode,
} from '../types/atm';

interface LoginPageProps {
  lang: Language;
  theme: ThemeMode;
  introActive?: boolean;
  sessionNotice?: ApiErrorPayload | null;
  onClearSessionNotice?: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onAuthenticated: (session: AuthSessionResponse) => void;
}

export function LoginPage({
  lang,
  theme,
  introActive = false,
  sessionNotice,
  onClearSessionNotice,
  onToggleLanguage,
  onToggleTheme,
  onAuthenticated,
}: LoginPageProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [accounts, setAccounts] = useState<PublicAccountCard[]>([]);
  const [selectedId, setSelectedId] = useState<string>('1001');
  const [pin, setPin] = useState<string>('');
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(true);
  const [accountsError, setAccountsError] = useState<ApiErrorPayload | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [unlocking, setUnlocking] = useState<boolean>(false);
  const [errorPayload, setErrorPayload] = useState<ApiErrorPayload | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    setIsMobileViewport(mq.matches);
    const onChange = () => setIsMobileViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    setAccountsError(null);
    try {
      const data = await atmApi.getPublicAccounts();
      setAccounts(data.accounts);
      setSelectedId((prev) =>
        data.accounts.length > 0 && !data.accounts.some((a) => a.accountId === prev)
          ? data.accounts[0].accountId
          : prev,
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setAccountsError(err.payload);
      } else {
        setAccountsError({
          errorCode: 'NETWORK_ERROR',
          message: 'Could not load demo accounts.',
        });
      }
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const selectedAccount = accounts.find((a) => a.accountId === selectedId) ?? null;
  const isLocked = selectedAccount?.isLocked ?? false;

  const handleDigit = (digit: string) => {
    if (isLocked || submitting || !selectedAccount) return;
    setErrorPayload(null);
    onClearSessionNotice?.();
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    if (submitting) return;
    setErrorPayload(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (submitting) return;
    setErrorPayload(null);
    setPin('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || isLocked || submitting) return;
    setSubmitting(true);
    setErrorPayload(null);
    onClearSessionNotice?.();

    try {
      const session = await atmApi.login(selectedAccount.accountId, pin);
      setPin('');
      onAuthenticated(session);
    } catch (err) {
      setPin('');
      if (err instanceof ApiClientError) {
        setErrorPayload(err.payload);
        if (err.status === 401 || err.status === 423) {
          void loadAccounts();
        }
      } else {
        setErrorPayload({
          errorCode: 'NETWORK_ERROR',
          message: 'Terminal connection error.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockDemo = async () => {
    if (!selectedAccount || unlocking) return;
    setUnlocking(true);
    setErrorPayload(null);
    try {
      await atmApi.unlockDemoAccount(selectedAccount.accountId);
      await loadAccounts();
      setPin('');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorPayload(err.payload);
      } else {
        setErrorPayload({
          errorCode: 'NETWORK_ERROR',
          message: 'Could not unlock demo account.',
        });
      }
    } finally {
      setUnlocking(false);
    }
  };

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const activeBannerError = errorPayload ?? sessionNotice ?? null;

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] text-[#142238] dark:text-[#F4F7FB] flex flex-col transition-colors duration-200">
      {/* Minimal Top Bar */}
      <header className="w-full border-b border-[#DCE4ED] dark:border-[#2A3A50] bg-white/95 dark:bg-[#142238]/95 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-8">
          <TeyraLogo size="lg" />

          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              whileTap={reduced ? undefined : { scale: 0.96 }}
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
              className="p-2.5 text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E9A23B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#142238]" />
              )}
            </motion.button>

            <motion.button
              whileTap={reduced ? undefined : { scale: 0.97 }}
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#223654] transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0]" />
              <span>{t.switchLanguage}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Editorial Two-Column Composition (Zero Overlap) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-8 lg:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Brand Typography -> Dedicated 3D Liquid Glass Stage -> Hairline Highlights */}
          <motion.section
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={introActive ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.48, ease: TEYRA_EASE }}
            className="lg:col-span-6 flex flex-col gap-6"
          >
            {/* 1. Editorial Headline & Copy (Cleanly above the 3D card stage) */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#087E65] dark:text-[#62DCEB]">
                <span>{t.brandSub}</span>
                <span aria-hidden="true" className="text-[#DCE4ED] dark:text-[#2A3A50]">
                  ·
                </span>
                <span className="text-[#526078] dark:text-[#AAB7C9] font-medium">
                  {t.simulationBadge}
                </span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB] leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)',
                  textWrap: 'balance',
                }}
              >
                {t.welcomeTitle}
              </h1>

              <p className="text-sm sm:text-base text-[#526078] dark:text-[#AAB7C9] max-w-xl leading-relaxed">
                {t.welcomeSubtitle}
              </p>
            </div>

            {/* 2. Dedicated 3D Liquid Glass Stage (Zero Text Overlapping the Card) */}
            <div className="space-y-2">
              <div className="relative h-[230px] sm:h-[260px] lg:h-[276px] w-full rounded-2xl overflow-hidden border border-[#22344D] bg-[#0B1220] shadow-lg">
                <LazyTeyraScene
                  compact={isMobileViewport}
                  maskedCard={selectedAccount?.maskedCard ?? '4532 •••• •••• 9904'}
                  holderName={selectedAccount?.holderNameEn ?? 'DEMO CARDHOLDER'}
                />
              </div>
              <p className="text-[11px] font-medium text-[#526078] dark:text-[#62DCEB]/85 px-1">
                {t.interactive3dLabel}
              </p>
            </div>

            {/* 3. Architectural Security Highlights (Hairline separated, no heavy boxes) */}
            <div className="pt-2 border-t border-[#DCE4ED] dark:border-[#2A3A50] grid grid-cols-1 sm:grid-cols-3 gap-4">
              {t.securityFeatures.map((feat) => (
                <div key={feat} className="flex items-start gap-2.5 text-xs text-[#526078] dark:text-[#AAB7C9]">
                  <ShieldCheck className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{feat}</span>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Right Column: Structured Terminal Authentication Panel */}
          <motion.section
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={introActive ? { opacity: 0, y: 16 } : { opacity: 1, y: 0 }}
            transition={
              reduced ? { duration: 0.01 } : { ...TEYRA_SPRING, delay: introActive ? 0 : 0.08 }
            }
            className="lg:col-span-6 teyra-surface-card rounded-2xl p-6 sm:p-8"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Quiet Simulation Disclosure */}
              <div className="flex items-start gap-2.5 pb-4 border-b border-[#DCE4ED] dark:border-[#2A3A50] text-xs text-[#526078] dark:text-[#AAB7C9]">
                <Info className="w-4 h-4 text-[#32B5FF] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{t.simulationDisclaimer}</span>
              </div>

              {/* Demo Account Selector */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <label className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {t.selectAccount}
                  </label>
                  {loadingAccounts && (
                    <span className="text-xs text-[#526078] dark:text-[#AAB7C9]">
                      {t.loadingAccountsMsg}
                    </span>
                  )}
                </div>

                {loadingAccounts ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="h-24 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43]" />
                    <div className="h-24 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43]" />
                  </div>
                ) : accountsError ? (
                  <div className="p-4 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-[#E45D65]">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{t.accountsLoadError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadAccounts()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1220] bg-[#25D6A0] rounded-lg hover:bg-[#1fc290] transition-colors shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{t.retry}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {accounts.map((acc) => {
                      const active = acc.accountId === selectedId;
                      return (
                        <motion.button
                          key={acc.accountId}
                          whileTap={reduced ? undefined : { scale: 0.99 }}
                          type="button"
                          onClick={() => {
                            setSelectedId(acc.accountId);
                            setPin('');
                            setErrorPayload(null);
                            onClearSessionNotice?.();
                          }}
                          className={`group text-start p-4 rounded-xl border transition-colors ${
                            active
                              ? 'border-[#25D6A0] bg-[#25D6A0]/8 dark:bg-[#25D6A0]/10'
                              : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-transparent hover:border-[#087E65]/45 dark:hover:border-[#62DCEB]/45'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                              <CreditCard
                                className={`w-4 h-4 shrink-0 ${
                                  active
                                    ? 'text-[#087E65] dark:text-[#25D6A0]'
                                    : 'text-[#526078] dark:text-[#AAB7C9]'
                                }`}
                              />
                              <span className="truncate">
                                {lang === 'ar' ? acc.holderNameAr : acc.holderNameEn}
                              </span>
                            </span>
                            {active && (
                              <Check className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0] shrink-0" />
                            )}
                          </div>

                          <p
                            className="mt-2 font-mono text-xs text-[#526078] dark:text-[#AAB7C9] tabular-nums"
                            dir="ltr"
                          >
                            {acc.maskedCard}
                          </p>

                          <div className="mt-2.5 flex items-center gap-2 text-xs">
                            <span className="text-[#526078] dark:text-[#AAB7C9]">
                              {acc.accountType === 'checking'
                                ? t.checkingAccount
                                : t.savingsAccount}
                            </span>
                            <span aria-hidden="true" className="text-[#DCE4ED] dark:text-[#2A3A50]">
                              ·
                            </span>
                            <span
                              className={
                                acc.isLocked
                                  ? 'text-[#E45D65] font-semibold'
                                  : 'text-[#16A879] dark:text-[#25D6A0] font-semibold'
                              }
                            >
                              {acc.isLocked ? t.accountLockedBadge : t.accountActiveBadge}
                            </span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* PIN Entry + Numeric Keypad or Lock Recovery */}
              {isLocked ? (
                <div className="p-5 rounded-xl bg-[#E45D65]/8 border border-[#E45D65]/30 space-y-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-[#E45D65] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                        {t.lockedNoticeTitle}
                      </h2>
                      <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                        {t.lockedNoticeBody}
                      </p>
                    </div>
                  </div>
                  <motion.button
                    whileTap={reduced ? undefined : { scale: 0.98 }}
                    type="button"
                    onClick={handleUnlockDemo}
                    disabled={unlocking}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>{unlocking ? t.unlockingDemo : t.unlockDemoBtn}</span>
                  </motion.button>
                </div>
              ) : (
                <div className="pt-2 border-t border-[#DCE4ED] dark:border-[#2A3A50] grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  {/* Left: PIN Input, 4-Slot Indicator, Submit & Credentials */}
                  <div className="md:col-span-6 space-y-4">
                    <div>
                      <label
                        htmlFor="pin-input"
                        className="block text-sm font-bold text-[#142238] dark:text-[#F4F7FB] mb-2"
                      >
                        {t.enterPin}
                      </label>
                      <input
                        id="pin-input"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="off"
                        disabled={!selectedAccount || loadingAccounts}
                        value={pin}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                          setErrorPayload(null);
                          onClearSessionNotice?.();
                          setPin(digits);
                        }}
                        placeholder={t.pinPlaceholder}
                        dir="ltr"
                        className="w-full px-4 py-3 text-center font-mono text-2xl tracking-[0.55em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all tabular-nums disabled:opacity-50"
                      />

                      {/* 4-cell Architectural Vault PIN Slots */}
                      <div className="mt-3 grid grid-cols-4 gap-2" dir="ltr">
                        {[0, 1, 2, 3].map((idx) => {
                          const filled = idx < pin.length;
                          return (
                            <motion.div
                              key={idx}
                              animate={
                                reduced
                                  ? undefined
                                  : { scaleY: filled ? 1.25 : 1 }
                              }
                              transition={TEYRA_TACTILE_SPRING}
                              className={`h-1.5 rounded-full transition-colors ${
                                filled
                                  ? 'bg-[#25D6A0]'
                                  : 'bg-[#DCE4ED] dark:bg-[#2A3A50]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <AnimatePresence>
                      {activeBannerError && (
                        <motion.div
                          initial={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: TEYRA_EASE }}
                          className="flex items-start gap-2.5 p-3 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs"
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{translateError(activeBannerError, lang)}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.button
                      whileTap={reduced ? undefined : { scale: 0.985 }}
                      type="submit"
                      disabled={submitting || pin.length !== 4 || !selectedAccount}
                      className="w-full py-3 px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <span>{submitting ? t.authenticating : t.signInBtn}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </motion.button>

                    <p className="text-xs text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
                      <span className="font-semibold text-[#142238] dark:text-[#F4F7FB]">
                        {t.demoHintTitle}:
                      </span>{' '}
                      <span className="font-mono text-[11px]">{t.demoHintBody}</span>
                    </p>
                  </div>

                  {/* Right: Sculpted 3x4 Tactile ATM Keypad (No nested box clutter) */}
                  <div className="md:col-span-6 grid grid-cols-3 gap-2.5" dir="ltr">
                    {keypadDigits.map((digit) => (
                      <motion.button
                        key={digit}
                        whileTap={reduced ? undefined : { scale: 0.94 }}
                        type="button"
                        onClick={() => handleDigit(digit)}
                        className="h-12 font-mono text-base font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB]/80 dark:bg-[#1A2B43]/80 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] hover:bg-white dark:hover:bg-[#1F3452] transition-colors tabular-nums"
                      >
                        {digit}
                      </motion.button>
                    ))}
                    <motion.button
                      whileTap={reduced ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={handleClear}
                      className="h-12 text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB]/60 dark:bg-[#0B1220]/60 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#62DCEB] hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors"
                    >
                      {t.clearPin}
                    </motion.button>
                    <motion.button
                      whileTap={reduced ? undefined : { scale: 0.94 }}
                      type="button"
                      onClick={() => handleDigit('0')}
                      className="h-12 font-mono text-base font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB]/80 dark:bg-[#1A2B43]/80 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] hover:bg-white dark:hover:bg-[#1F3452] transition-colors tabular-nums"
                    >
                      0
                    </motion.button>
                    <motion.button
                      whileTap={reduced ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={handleBackspace}
                      aria-label={t.backspace}
                      className="h-12 flex items-center justify-center text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB]/60 dark:bg-[#0B1220]/60 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#62DCEB] hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors"
                    >
                      <Delete className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              )}
            </form>
          </motion.section>
        </div>
      </main>
    </div>
  );
}
