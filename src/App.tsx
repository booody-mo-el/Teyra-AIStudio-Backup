import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppShell } from './components/AppShell';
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
import { ApiClientError, atmApi, setApiToken, setOnUnauthorized } from './services/atmApi';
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

function readIntroSeen(): boolean {
  if (hasIntroPreviewParam()) {
    return false;
  }
  try {
    return sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  if (hasIntroPreviewParam()) {
    return;
  }
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Ignore storage write restrictions
  }
}

export default function App() {
  const [lang, setLangState] = useState<Language>(readStoredLanguage);
  const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);
  const [showIntro, setShowIntro] = useState<boolean>(() => !readIntroSeen());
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

  const handleIntroComplete = useCallback(() => {
    markIntroSeen();
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroReplayKey((k) => k + 1);
    setShowIntro(true);
  }, []);

  const refreshOverviewData = useCallback(async () => {
    setOverviewError(null);
    try {
      const [ovRes, txRes] = await Promise.all([
        atmApi.getOverview(),
        atmApi.getTransactions(),
      ]);
      setAccount(ovRes.account);
      setRecentTransactions(txRes.transactions);
    } catch (err) {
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
    markIntroSeen();
    setShowIntro(false);
    setSessionNotice(null);
    setOverviewError(null);
    setApiToken(session.token);
    setAccount(session.account);
    setRoute('overview');
    setSelectedReceiptId(null);
    try {
      const txRes = await atmApi.getTransactions();
      setRecentTransactions(txRes.transactions);
    } catch (err) {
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

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {showIntro && (
          <IntroErrorBoundary key={`intro-eb-${introReplayKey}`} onFail={handleIntroComplete}>
            <TeyraIntro
              key={`teyra-intro-${introReplayKey}`}
              lang={lang}
              onComplete={handleIntroComplete}
            />
          </IntroErrorBoundary>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!account ? (
          <motion.div
            key="login-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.32, ease: TEYRA_EASE }}
          >
            <LoginPage
              lang={lang}
              theme={theme}
              introActive={showIntro}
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
    </MotionConfig>
  );
}
