import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppShell } from './components/AppShell';
import type { BarDigitsPhase } from './components/intro/BarBuiltDigits';
import {
  IntroDevDiagnostic,
  type IntroDiagnosticState,
} from './components/intro/IntroDevDiagnostic';
import { TeyraIntro } from './components/intro/TeyraIntro';
import { TEYRA_EASE } from './components/motion/TeyraMotion';
import { CurrencyPage } from './pages/CurrencyPage';
import { DepositPage } from './pages/DepositPage';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReceiptsPage } from './pages/ReceiptsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SummaryPage } from './pages/SummaryPage';
import { WithdrawPage } from './pages/WithdrawPage';
import { ApiClientError, atmApi, getApiToken, setApiToken, setOnUnauthorized } from './services/atmApi';
import type {
  AccountOverview,
  ApiErrorPayload,
  AuthSessionResponse,
  Language,
  PageRoute,
  ThemeMode,
  TransactionReceipt,
} from './types/atm';

const LANG_STORAGE_KEY = 'teyra_atm_lang';
const THEME_STORAGE_KEY = 'teyra_atm_theme';
const INTRO_SESSION_KEY = 'teyra_intro_seen';

type IntroStatus = 'playing' | 'completed' | 'skipped';
type IntroTriggerReason = 'first-visit' | 'query-param' | 'settings-replay' | 'session-seen';

class IntroErrorBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

class AppErrorBoundary extends Component<
  { children: ReactNode; lang: Language; onResetSession: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Teyra UI error boundary caught:', error);
  }

  private handleRecover = () => {
    this.setState({ hasError: false });
    this.props.onResetSession();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    const isAr = this.props.lang === 'ar';
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] text-[#142238] dark:text-[#F4F7FB] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] p-7 text-center space-y-4 shadow-xl">
          <h1 className="text-lg font-bold">
            {isAr ? 'حدث خطأ غير متوقع في واجهة تييرا' : 'Unexpected Teyra Terminal Error'}
          </h1>
          <p className="text-xs text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
            {isAr
              ? 'تم حفظ حالة المحاكاة بأمان. يمكنك إعادة ضبط الجلسة والمتابعة فوراً.'
              : 'Your simulation state is safe. Reset the terminal session to return to the login screen.'}
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            className="px-5 py-2.5 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
          >
            {isAr ? 'العودة إلى شاشة الدخول' : 'Return to Login'}
          </button>
        </div>
      </div>
    );
  }
}

function readStoredLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Ignore storage read restrictions
  }
  return 'en';
}

function readStoredTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read restrictions
  }
  return 'light';
}

function hasIntroPreviewParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('intro') === '1';
  } catch {
    return false;
  }
}

function safeReadIntroSeen(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function safeMarkIntroSeen(): void {
  if (hasIntroPreviewParam()) {
    return;
  }
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Ignore storage write restrictions when sessionStorage is unavailable
  }
}

function resolveInitialIntroBoot(): {
  status: IntroStatus;
  triggerReason: IntroTriggerReason;
  requested: boolean;
} {
  if (hasIntroPreviewParam()) {
    return { status: 'playing', triggerReason: 'query-param', requested: true };
  }
  if (safeReadIntroSeen()) {
    return { status: 'completed', triggerReason: 'session-seen', requested: false };
  }
  return { status: 'playing', triggerReason: 'first-visit', requested: true };
}

export default function App() {
  const [lang, setLangState] = useState<Language>(readStoredLanguage);
  const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);

  const [initialBoot] = useState(resolveInitialIntroBoot);
  const [introStatus, setIntroStatus] = useState<IntroStatus>(initialBoot.status);
  const [introTriggerReason, setIntroTriggerReason] = useState<IntroTriggerReason>(
    initialBoot.triggerReason,
  );
  const [introRequested, setIntroRequested] = useState<boolean>(initialBoot.requested);
  const [introPhase, setIntroPhase] = useState<BarDigitsPhase | 'idle'>(() =>
    initialBoot.status === 'playing' ? 'opening' : 'idle',
  );
  const [introReplayKey, setIntroReplayKey] = useState<number>(0);

  const [account, setAccount] = useState<AccountOverview | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<TransactionReceipt[]>([]);
  const [route, setRoute] = useState<PageRoute>('overview');
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<ApiErrorPayload | null>(null);
  const [overviewError, setOverviewError] = useState<ApiErrorPayload | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write restrictions
    }
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write restrictions
    }
  }, [theme]);

  useEffect(() => {
    setOnUnauthorized((code) => {
      setApiToken(null);
      setAccount(null);
      setRecentTransactions([]);
      setSelectedReceiptId(null);
      setRoute('overview');
      setSessionNotice({
        errorCode: code,
        message: 'Your session expired. Please sign in again.',
      });
    });
    return () => setOnUnauthorized(null);
  }, []);

  const handleIntroComplete = useCallback((reason: 'completed' | 'skipped') => {
    safeMarkIntroSeen();
    setIntroPhase('idle');
    setIntroStatus(reason);
  }, []);

  const handleIntroErrorFallback = useCallback(() => {
    safeMarkIntroSeen();
    setIntroPhase('idle');
    setIntroStatus('skipped');
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroRequested(true);
    setIntroTriggerReason('settings-replay');
    setIntroPhase('opening');
    setIntroReplayKey((k) => k + 1);
    setIntroStatus('playing');
  }, []);

  const refreshOverviewData = useCallback(async () => {
    const tokenAtStart = getApiToken();
    if (!tokenAtStart) return;
    setOverviewError(null);
    try {
      const [ovRes, txRes] = await Promise.all([
        atmApi.getOverview(),
        atmApi.getTransactions(),
      ]);
      if (getApiToken() !== tokenAtStart) return;
      setAccount(ovRes.account);
      setRecentTransactions(Array.isArray(txRes.transactions) ? txRes.transactions : []);
    } catch (err) {
      if (getApiToken() !== tokenAtStart) return;
      if (err instanceof ApiClientError) {
        setOverviewError(err.payload);
      } else {
        setOverviewError({
          errorCode: 'NETWORK_ERROR',
          message: 'Could not refresh account overview.',
        });
      }
    }
  }, []);

  const setLanguage = (nextLang: Language) => {
    setLangState(nextLang);
  };

  const toggleLanguage = () => {
    setLangState((prev) => (prev === 'en' ? 'ar' : 'en'));
  };

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleAuthenticated = async (session: AuthSessionResponse) => {
    safeMarkIntroSeen();
    setIntroStatus('completed');
    setIntroPhase('idle');
    setSessionNotice(null);
    setOverviewError(null);
    setApiToken(session.token);
    setAccount(session.account);
    setRoute('overview');
    setSelectedReceiptId(null);
    try {
      const txRes = await atmApi.getTransactions();
      if (getApiToken() !== session.token) return;
      setRecentTransactions(Array.isArray(txRes.transactions) ? txRes.transactions : []);
    } catch (err) {
      if (getApiToken() !== session.token) return;
      setRecentTransactions([]);
      if (err instanceof ApiClientError) {
        setOverviewError(err.payload);
      } else {
        setOverviewError({
          errorCode: 'NETWORK_ERROR',
          message: 'Could not load recent transactions.',
        });
      }
    }
  };

  const handleLogout = async () => {
    try {
      await atmApi.logout();
    } catch {
      // Ignore logout network error when clearing client session
    }
    setApiToken(null);
    setAccount(null);
    setRecentTransactions([]);
    setSelectedReceiptId(null);
    setOverviewError(null);
    setRoute('overview');
  };

  const handleNavigate = (nextRoute: PageRoute, receiptId?: string) => {
    setSelectedReceiptId(receiptId ?? null);
    setRoute(nextRoute);
    if (nextRoute === 'overview' && account) {
      void refreshOverviewData();
    }
  };

  const handleBalanceUpdated = (updated: AccountOverview, receipt: TransactionReceipt) => {
    setAccount(updated);
    setRecentTransactions((prev) => [receipt, ...prev]);
  };

  const isIntroPlaying = introStatus === 'playing';

  const diagnostic: IntroDiagnosticState = {
    requested: introRequested,
    triggerReason: introTriggerReason,
    mounted: isIntroPlaying,
    phase: introPhase,
    completed: introStatus === 'completed',
    skipped: introStatus === 'skipped',
  };

  return (
    <MotionConfig reducedMotion="user">
      {isIntroPlaying ? (
        /* Startup Screen Mode: Intro is the ONLY mounted application view (no LoginPage or WebGL behind it) */
        <IntroErrorBoundary key={`intro-eb-${introReplayKey}`} onFail={handleIntroErrorFallback}>
          <TeyraIntro
            key={`teyra-intro-${introReplayKey}`}
            lang={lang}
            onPhaseChange={setIntroPhase}
            onComplete={handleIntroComplete}
          />
        </IntroErrorBoundary>
      ) : (
        <AppErrorBoundary
          lang={lang}
          onResetSession={() => {
            setApiToken(null);
            setAccount(null);
            setRecentTransactions([]);
            setSelectedReceiptId(null);
            setOverviewError(null);
            setRoute('overview');
          }}
        >
          <AnimatePresence mode="wait">
            {!account ? (
              <motion.div
                key="login-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.28, ease: TEYRA_EASE }}
              >
                <LoginPage
                  lang={lang}
                  theme={theme}
                  sessionNotice={sessionNotice}
                  onClearSessionNotice={() => setSessionNotice(null)}
                  onToggleLanguage={toggleLanguage}
                  onToggleTheme={toggleTheme}
                  onAuthenticated={handleAuthenticated}
                />
              </motion.div>
            ) : (
              <motion.div
                key="authenticated-view"
                initial={{ opacity: 0, scale: 0.99, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.34, ease: TEYRA_EASE }}
              >
                <AppShell
                  lang={lang}
                  theme={theme}
                  account={account}
                  activeRoute={route}
                  onNavigate={(next) => handleNavigate(next)}
                  onToggleLanguage={toggleLanguage}
                  onToggleTheme={toggleTheme}
                  onLogout={handleLogout}
                >
                  {route === 'overview' && (
                    <OverviewPage
                      lang={lang}
                      account={account}
                      recentTransactions={recentTransactions}
                      refreshError={overviewError}
                      onRetryRefresh={() => void refreshOverviewData()}
                      onNavigate={handleNavigate}
                    />
                  )}

                  {route === 'deposit' && (
                    <DepositPage
                      lang={lang}
                      account={account}
                      onBalanceUpdated={handleBalanceUpdated}
                      onNavigate={handleNavigate}
                    />
                  )}

                  {route === 'withdraw' && (
                    <WithdrawPage
                      lang={lang}
                      account={account}
                      onBalanceUpdated={handleBalanceUpdated}
                      onNavigate={handleNavigate}
                    />
                  )}

                  {route === 'receipts' && (
                    <ReceiptsPage
                      lang={lang}
                      initialSelectedId={selectedReceiptId}
                      onNavigate={handleNavigate}
                    />
                  )}

                  {route === 'summary' && <SummaryPage lang={lang} onNavigate={handleNavigate} />}

                  {route === 'currency' && (
                    <CurrencyPage lang={lang} account={account} onNavigate={handleNavigate} />
                  )}

                  {route === 'settings' && (
                    <SettingsPage
                      lang={lang}
                      theme={theme}
                      onSetLanguage={setLanguage}
                      onSetTheme={setTheme}
                      onReplayIntro={handleReplayIntro}
                      onNavigate={handleNavigate}
                    />
                  )}
                </AppShell>
              </motion.div>
            )}
          </AnimatePresence>
        </AppErrorBoundary>
      )}

      {import.meta.env.DEV && <IntroDevDiagnostic diagnostic={diagnostic} />}
    </MotionConfig>
  );
}
