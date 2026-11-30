import {
  AlertTriangle,
  Check,
  CreditCard,
  Delete,
  Globe,
  Info,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Unlock,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { TeyraLogo } from '../components/TeyraLogo';
import { translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type { AuthSessionResponse, Language, PublicAccountCard, ThemeMode } from '../types/atm';

interface LoginPageProps {
  lang: Language;
  theme: ThemeMode;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onAuthenticated: (session: AuthSessionResponse) => void;
}

export function LoginPage({
  lang,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onAuthenticated,
}: LoginPageProps) {
  const t = translations[lang];
  const [accounts, setAccounts] = useState<PublicAccountCard[]>([]);
  const [selectedId, setSelectedId] = useState<string>('1001');
  const [pin, setPin] = useState<string>('');
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [unlocking, setUnlocking] = useState<boolean>(false);
  const [errorPayload, setErrorPayload] = useState<ApiClientError['payload'] | null>(null);
  const [imageError, setImageError] = useState<boolean>(false);

  const loadAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const data = await atmApi.getPublicAccounts();
      setAccounts(data.accounts);
      if (data.accounts.length > 0 && !data.accounts.some((a) => a.accountId === selectedId)) {
        setSelectedId(data.accounts[0].accountId);
      }
    } catch {
      // Keep graceful state
    } finally {
      setLoadingAccounts(false);
    }
  };

  useEffect(() => {
    void loadAccounts();
  }, []);

  const selectedAccount = accounts.find((a) => a.accountId === selectedId) ?? null;
  const isLocked = selectedAccount?.isLocked ?? false;

  const handleDigit = (digit: string) => {
    if (isLocked || submitting) return;
    setErrorPayload(null);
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

    try {
      const session = await atmApi.login(selectedAccount.accountId, pin);
      setPin('');
      onAuthenticated(session);
    } catch (err) {
      setPin('');
      if (err instanceof ApiClientError) {
        setErrorPayload(err.payload);
        await loadAccounts();
      } else {
        setErrorPayload({
          errorCode: 'INTERNAL_ERROR',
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
      }
    } finally {
      setUnlocking(false);
    }
  };

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] text-[#142238] dark:text-[#F4F7FB] flex flex-col transition-colors duration-200">
      <header className="w-full border-b border-[#DCE4ED] dark:border-[#2A3A50] bg-white dark:bg-[#142238] transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <TeyraLogo size="lg" />

          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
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
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 flex flex-col justify-center gap-6">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left brand story & architectural panel */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative rounded-[20px] overflow-hidden border border-[#DCE4ED] dark:border-[#2A3A50] bg-[#142238] min-h-[380px] flex flex-col justify-end"
          >
            {!imageError ? (
              <img
                src="/src/assets/images/fintech_vault_hero_1796075666786.jpg"
                alt={t.welcomeTitle}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-[#142238]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/95 via-[#0B1220]/55 to-[#0B1220]/20" />

            <div className="relative z-10 p-8 text-[#F4F7FB] space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#62DCEB] mb-2">{t.brandSub}</p>
                <h1
                  className="text-3xl font-bold tracking-tight text-[#F4F7FB] leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  {t.welcomeTitle}
                </h1>
                <p className="mt-3 text-sm text-[#AAB7C9] leading-relaxed">{t.welcomeSubtitle}</p>
              </div>

              <div className="pt-4 border-t border-white/15 space-y-2.5">
                {t.securityFeatures.map((feat) => (
                  <div key={feat} className="flex items-start gap-2.5 text-xs text-[#F4F7FB]/90">
                    <ShieldCheck className="w-4 h-4 text-[#25D6A0] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right ATM Terminal Login Panel */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 sm:p-8 flex flex-col justify-between shadow-sm"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Demo disclosure line */}
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#3998D8]/10 border border-[#3998D8]/25 text-xs text-[#142238] dark:text-[#F4F7FB]">
                <Info className="w-4 h-4 text-[#3998D8] shrink-0 mt-0.5" />
                <span>{t.simulationDisclaimer}</span>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-3">
                  {t.selectAccount}
                </label>

                {loadingAccounts ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="h-24 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43] animate-pulse" />
                    <div className="h-24 rounded-xl bg-[#EDF2F8] dark:bg-[#1A2B43] animate-pulse" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {accounts.map((acc) => {
                      const active = acc.accountId === selectedId;
                      return (
                        <motion.button
                          key={acc.accountId}
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.99 }}
                          type="button"
                          onClick={() => {
                            setSelectedId(acc.accountId);
                            setPin('');
                            setErrorPayload(null);
                          }}
                          className={`text-start p-4 rounded-xl border transition-all ${
                            active
                              ? 'border-[#25D6A0] bg-[#25D6A0]/10 dark:bg-[#25D6A0]/10 ring-1 ring-[#25D6A0]'
                              : 'border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB]/50 dark:bg-[#1A2B43]/60 hover:border-[#087E65]/50 dark:hover:border-[#62DCEB]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                              <CreditCard className="w-4 h-4 text-[#526078] dark:text-[#62DCEB] shrink-0" />
                              <span>{lang === 'ar' ? acc.holderNameAr : acc.holderNameEn}</span>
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
                          <div className="mt-2 flex items-center gap-2 text-xs">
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

              {isLocked ? (
                <div className="p-5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 space-y-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-[#E45D65] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                        {t.lockedNoticeTitle}
                      </h2>
                      <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                        {t.lockedNoticeBody}
                      </p>
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleUnlockDemo}
                    disabled={unlocking}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>{unlocking ? t.unlockingDemo : t.unlockDemoBtn}</span>
                  </motion.button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="pin-input"
                        className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-2"
                      >
                        {t.enterPin}
                      </label>
                      <input
                        id="pin-input"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="off"
                        value={pin}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                          setErrorPayload(null);
                          setPin(digits);
                        }}
                        placeholder={t.pinPlaceholder}
                        dir="ltr"
                        className="w-full px-4 py-3.5 text-center font-mono text-2xl tracking-[0.6em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] transition-all tabular-nums"
                      />
                      <div className="mt-3 flex justify-center gap-2.5" dir="ltr">
                        {[0, 1, 2, 3].map((idx) => (
                          <motion.span
                            key={idx}
                            animate={{
                              scale: idx < pin.length ? 1.15 : 1,
                            }}
                            transition={{ duration: 0.15 }}
                            className={`w-3 h-3 rounded-full border transition-colors ${
                              idx < pin.length
                                ? 'bg-[#25D6A0] border-[#25D6A0]'
                                : 'bg-transparent border-[#DCE4ED] dark:border-[#2A3A50]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {errorPayload && (
                      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{translateError(errorPayload, lang)}</span>
                      </div>
                    )}

                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={submitting || pin.length !== 4 || !selectedAccount}
                      className="w-full py-3 px-5 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {submitting ? t.authenticating : t.signInBtn}
                    </motion.button>

                    <div className="pt-2 border-t border-[#DCE4ED] dark:border-[#2A3A50] text-xs text-[#526078] dark:text-[#AAB7C9]">
                      <span className="font-semibold text-[#142238] dark:text-[#F4F7FB]">
                        {t.demoHintTitle}:
                      </span>{' '}
                      <span>{t.demoHintBody}</span>
                    </div>
                  </div>

                  {/* Tactile ATM Keypad */}
                  <div
                    className="grid grid-cols-3 gap-2.5 p-3.5 bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl"
                    dir="ltr"
                  >
                    {keypadDigits.map((digit) => (
                      <motion.button
                        key={digit}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => handleDigit(digit)}
                        className="h-12 font-mono text-lg font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] transition-colors tabular-nums"
                      >
                        {digit}
                      </motion.button>
                    ))}
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={handleClear}
                      className="h-12 text-xs font-semibold text-[#526078] dark:text-[#AAB7C9] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#62DCEB] transition-colors"
                    >
                      {t.clearPin}
                    </motion.button>
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={() => handleDigit('0')}
                      className="h-12 font-mono text-lg font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] transition-colors tabular-nums"
                    >
                      0
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={handleBackspace}
                      aria-label={t.backspace}
                      className="h-12 flex items-center justify-center text-[#526078] dark:text-[#AAB7C9] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#62DCEB] transition-colors"
                    >
                      <Delete className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              )}
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
