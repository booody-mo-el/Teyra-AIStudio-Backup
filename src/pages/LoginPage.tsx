import {
  AlertTriangle,
  ArrowRight,
  Check,
  CreditCard,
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
import { AnimatedPinPad } from '../components/login/AnimatedPinPad';
import { BlurFade } from '../components/login/BlurFade';
import { BorderBeam } from '../components/login/BorderBeam';
import { FintechWavesBackground } from '../components/login/FintechWavesBackground';
import { ShimmerButton } from '../components/login/ShimmerButton';
import { TeyraGlassCard } from '../components/login/TeyraGlassCard';
import { TEYRA_EASE, TEYRA_TACTILE_SPRING } from '../components/motion/TeyraMotion';
import { TeyraLogo } from '../components/TeyraLogo';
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
  // Static demo-card presentation keeps the selector visible even when the
  // public accounts endpoint is unavailable. Authentication is STILL verified
  // by the server in handleSubmit; these objects never grant access by themselves.
  const demoAccounts: PublicAccountCard[] = [
    {
      accountId: '1001',
      maskedCard: '4532 •••• •••• 9904',
      holderNameEn: 'Yassin El-Masry',
      holderNameAr: 'ياسين المصري',
      accountType: 'checking',
      isLocked: false,
      failedAttempts: 0,
      maxAttempts: 3,
    },
    {
      accountId: '1002',
      maskedCard: '5412 •••• •••• 3188',
      holderNameEn: 'Nadia Mansour',
      holderNameAr: 'نادية منصور',
      accountType: 'savings',
      isLocked: false,
      failedAttempts: 0,
      maxAttempts: 3,
    },
  ];
  const [accounts, setAccounts] = useState<PublicAccountCard[]>(demoAccounts);
  const [selectedId, setSelectedId] = useState<string>('1001');
  const [pin, setPin] = useState<string>('');
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(false);
  const [accountsError, setAccountsError] = useState<ApiErrorPayload | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [unlocking, setUnlocking] = useState<boolean>(false);
  const [errorPayload, setErrorPayload] = useState<ApiErrorPayload | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState<number>(0);

  const loadAccounts = useCallback(async () => {
    setAccountsError(null);
    try {
      const data = await atmApi.getPublicAccounts();
      if (!Array.isArray(data?.accounts)) {
        throw new Error('Invalid accounts response from the terminal.');
      }
      // Always keep the original two demo cards visible. Merge server-owned lock
      // and attempt state when available, but never let a partial API response
      // remove one of the selectable cards.
      const availableAccounts = demoAccounts.map((demoAccount) => {
        const serverAccount = data.accounts.find(
          (account) => account?.accountId === demoAccount.accountId,
        );
        return serverAccount ? { ...demoAccount, ...serverAccount } : demoAccount;
      });
      setAccounts(availableAccounts);
      setSelectedId((current) =>
        availableAccounts.some((account) => account.accountId === current)
          ? current
          : availableAccounts[0]?.accountId ?? '1001',
      );
    } catch {
      // Keep the two visible demo cards as a presentation fallback.
      // Do not fake authentication: the PIN is checked by atmApi.login below.
      setAccounts(demoAccounts);
      setAccountsError(null);
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const selectedAccount = accounts.find((a) => a.accountId === selectedId) ?? null;
  const isLocked = selectedAccount?.isLocked ?? false;
  const heroReady = !introActive;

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

  const handlePinChange = (nextPin: string) => {
    if (isLocked || submitting || !selectedAccount) return;
    setErrorPayload(null);
    onClearSessionNotice?.();
    setPin(nextPin);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || isLocked || submitting) return;
    if (!/^\\d{4}$/.test(pin)) {
      setErrorPayload({
        errorCode: 'INVALID_PIN_FORMAT',
        message: 'PIN must be exactly 4 digits.',
      });
      return;
    }
    setSubmitting(true);
    setErrorPayload(null);
    onClearSessionNotice?.();

    try {
      const session = await atmApi.login(selectedAccount.accountId, pin);
      setPin('');
      onAuthenticated(session);
    } catch (err) {
      setPin('');
      setErrorShakeKey((k) => k + 1);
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

  const activeBannerError = errorPayload ?? sessionNotice ?? null;

  const renderHeadline = () => {
    if (lang === 'ar') {
      return (
        <>
          <span>حرّك أموالك. </span>
          <span className="bg-gradient-to-r from-[#087E65] via-[#25D6A0] to-[#32B5FF] dark:from-[#25D6A0] dark:via-[#62DCEB] dark:to-[#32B5FF] bg-clip-text text-transparent">
            انطلق للأمام.
          </span>
        </>
      );
    }
    return (
      <>
        <span>Move money. </span>
        <span className="bg-gradient-to-r from-[#087E65] via-[#25D6A0] to-[#32B5FF] dark:from-[#25D6A0] dark:via-[#62DCEB] dark:to-[#32B5FF] bg-clip-text text-transparent">
          Move forward.
        </span>
      </>
    );
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F4F7FB] dark:bg-[#0B1220] text-[#142238] dark:text-[#F4F7FB] flex flex-col transition-colors duration-200">
      {/* 1. Single-Context WebGL Fintech Waves Shader (21st.dev @zelray/fintech-waves adapted to Teyra palette) */}
      <FintechWavesBackground theme={theme} paused={introActive} />

      {/* 2. Clean Minimal Top Bar */}
      <header className="relative z-10 w-full border-b border-[#DCE4ED]/80 dark:border-white/10 bg-[#F4F7FB]/92 dark:bg-[#0B1220]/88 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-8">
          <TeyraLogo size="lg" onDark={theme === 'dark'} />

          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={TEYRA_TACTILE_SPRING}
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
              className="p-2.5 text-[#526078] dark:text-[#AAB7C9] bg-white/90 dark:bg-[#142238]/90 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E9A23B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#142238]" />
              )}
            </motion.button>

            <motion.button
              whileTap={reduced ? undefined : { scale: 0.97 }}
              transition={TEYRA_TACTILE_SPRING}
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white/90 dark:bg-[#142238]/90 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0]" />
              <span>{t.switchLanguage}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* 3. Full-Screen Financial Hero + Compact Authentication Composition (21st.dev @lavikatiyar/hero-section inspired) */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-10 lg:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Column: Typographic Presentation + Deliberate Glass Card + Security Strip */}
          <section className="lg:col-span-7 flex flex-col gap-6 sm:gap-7">
            <BlurFade active={heroReady} delay={0.04} direction="up" offset={10}>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#087E65] dark:text-[#62DCEB]">
                <span>{t.brandSub}</span>
                <span aria-hidden="true" className="text-[#526078]/40 dark:text-[#AAB7C9]/40">
                  ·
                </span>
                <span className="font-medium text-[#526078] dark:text-[#AAB7C9]">
                  {t.simulationBadge}
                </span>
              </div>
            </BlurFade>

            <BlurFade active={heroReady} delay={0.11} direction="up" offset={14}>
              <h1
                className="font-display font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB] leading-[1.06]"
                style={{
                  fontSize: 'clamp(2.25rem, 4.1vw, 3.6rem)',
                  textWrap: 'balance',
                }}
              >
                {renderHeadline()}
              </h1>
            </BlurFade>

            <BlurFade active={heroReady} delay={0.18} direction="up" offset={12}>
              <p className="text-sm sm:text-base text-[#526078] dark:text-[#AAB7C9] max-w-xl leading-relaxed">
                {t.welcomeSubtitle}
              </p>
            </BlurFade>

            {/* Deliberately Sized, Non-Overlapping Glass ATM Card */}
            <BlurFade active={heroReady} delay={0.24} direction="up" offset={14}>
              <div className="pt-1">
                <TeyraGlassCard lang={lang} account={selectedAccount} />
              </div>
            </BlurFade>

            {/* Hairline Security Highlights */}
            <BlurFade active={heroReady} delay={0.3} direction="up" offset={10}>
              <div className="pt-4 border-t border-[#DCE4ED]/90 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
                {t.securityFeatures.map((feat) => (
                  <div
                    key={feat}
                    className="flex items-start gap-2.5 text-xs text-[#526078] dark:text-[#AAB7C9]"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{feat}</span>
                  </div>
                ))}
              </div>
            </BlurFade>
          </section>

          {/* Right Column: Compact Terminal Authentication Card with BorderBeam */}
          <section className="lg:col-span-5 flex justify-center lg:justify-end">
            <BlurFade
              active={heroReady}
              delay={0.16}
              direction="up"
              offset={16}
              className="w-full max-w-[440px]"
            >
              <div className="relative rounded-2xl bg-white/95 dark:bg-[#142238]/95 border border-[#DCE4ED] dark:border-[#2A3A50] p-6 sm:p-7 shadow-[0_22px_60px_-24px_rgba(11,18,32,0.35)] dark:shadow-[0_24px_64px_-22px_rgba(0,0,0,0.75)]">
                <BorderBeam />

                <form onSubmit={handleSubmit} className="relative z-10 space-y-5">
                  {/* Account Selector */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-xs font-bold text-[#142238] dark:text-[#F4F7FB]">
                        {t.selectAccount}
                      </span>
                      {loadingAccounts && (
                        <span className="text-[11px] text-[#526078] dark:text-[#AAB7C9]">
                          {t.loadingAccountsMsg}
                        </span>
                      )}
                    </div>

                    {loadingAccounts ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="h-[74px] rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43]" />
                        <div className="h-[74px] rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43]" />
                      </div>
                    ) : accountsError ? (
                      <div className="p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-start gap-2 text-xs text-[#E45D65]">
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
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {accounts.map((acc) => {
                          const active = acc.accountId === selectedId;
                          return (
                            <motion.button
                              key={acc.accountId}
                              whileTap={reduced ? undefined : { scale: 0.985 }}
                              transition={TEYRA_TACTILE_SPRING}
                              type="button"
                              onClick={() => {
                                setSelectedId(acc.accountId);
                                setPin('');
                                setErrorPayload(null);
                                onClearSessionNotice?.();
                              }}
                              className={`text-start p-3 rounded-xl border transition-colors ${
                                active
                                  ? 'border-[#25D6A0] bg-[#25D6A0]/10 dark:bg-[#25D6A0]/12'
                                  : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/60 dark:bg-[#0B1220]/45 hover:border-[#087E65]/45 dark:hover:border-[#62DCEB]/45'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#142238] dark:text-[#F4F7FB] min-w-0">
                                  <CreditCard
                                    className={`w-3.5 h-3.5 shrink-0 ${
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
                                  <Check className="w-3.5 h-3.5 text-[#087E65] dark:text-[#25D6A0] shrink-0" />
                                )}
                              </div>

                              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                                <span
                                  className="font-mono text-[#526078] dark:text-[#AAB7C9] tabular-nums"
                                  dir="ltr"
                                >
                                  #{acc.accountId}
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

                  {/* PIN Authentication or Lock Recovery */}
                  {isLocked ? (
                    <div className="p-4 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 space-y-4">
                      <div className="flex items-start gap-3">
                        <Lock className="w-5 h-5 text-[#E45D65] shrink-0 mt-0.5" />
                        <div>
                          <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                            {t.lockedNoticeTitle}
                          </h2>
                          <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
                            {t.lockedNoticeBody}
                          </p>
                        </div>
                      </div>

                      <ShimmerButton
                        type="button"
                        onClick={handleUnlockDemo}
                        disabled={unlocking}
                        className="w-full py-2.5 px-4 text-xs"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>{unlocking ? t.unlockingDemo : t.unlockDemoBtn}</span>
                      </ShimmerButton>
                    </div>
                  ) : (
                    <>
                      <AnimatedPinPad
                        lang={lang}
                        pin={pin}
                        disabled={!selectedAccount || loadingAccounts || submitting}
                        hasError={Boolean(activeBannerError)}
                        errorKey={errorShakeKey}
                        onPinChange={handlePinChange}
                        onDigitPress={handleDigit}
                        onBackspace={handleBackspace}
                        onClear={handleClear}
                      />

                      <AnimatePresence>
                        {activeBannerError && (
                          <motion.div
                            initial={reduced ? { opacity: 1 } : { opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2, ease: TEYRA_EASE }}
                            className="flex items-start gap-2 p-3 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs"
                          >
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{translateError(activeBannerError, lang)}</span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <ShimmerButton
                        type="submit"
                        disabled={submitting || pin.length !== 4 || !selectedAccount}
                        className="w-full py-3 px-5 text-sm"
                      >
                        <span>{submitting ? t.authenticating : t.signInBtn}</span>
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </ShimmerButton>

                      <p className="text-[11px] text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
                        <span className="font-semibold text-[#142238] dark:text-[#F4F7FB]">
                          {t.demoHintTitle}:
                        </span>{' '}
                        <span className="font-mono">{t.demoHintBody}</span>
                      </p>
                    </>
                  )}

                  {/* Quiet Educational Simulation Notice */}
                  <div className="pt-3.5 border-t border-[#DCE4ED] dark:border-[#2A3A50] flex items-start gap-2 text-[11px] text-[#526078] dark:text-[#AAB7C9]">
                    <Info className="w-3.5 h-3.5 text-[#32B5FF] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{t.simulationDisclaimer}</span>
                  </div>
                </form>
              </div>
            </BlurFade>
          </section>
        </div>
      </main>
    </div>
  );
}
