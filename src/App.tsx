import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CurrencyPage } from './pages/CurrencyPage';
import { DepositPage } from './pages/DepositPage';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReceiptsPage } from './pages/ReceiptsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SummaryPage } from './pages/SummaryPage';
import { WithdrawPage } from './pages/WithdrawPage';
import { atmApi, setApiToken } from './services/atmApi';
import type {
  AccountOverview,
  AuthSessionResponse,
  Language,
  PageRoute,
  ThemeMode,
  TransactionReceipt,
} from './types/atm';

const LANG_STORAGE_KEY = 'teyra_atm_lang';
const THEME_STORAGE_KEY = 'teyra_atm_theme';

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

export default function App() {
  const [lang, setLangState] = useState<Language>(readStoredLanguage);
  const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);
  const [account, setAccount] = useState<AccountOverview | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<TransactionReceipt[]>([]);
  const [route, setRoute] = useState<PageRoute>('overview');
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);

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
    setApiToken(session.token);
    setAccount(session.account);
    setRoute('overview');
    setSelectedReceiptId(null);
    try {
      const txRes = await atmApi.getTransactions();
      setRecentTransactions(txRes.transactions);
    } catch {
      setRecentTransactions([]);
    }
  };

  const handleLogout = async () => {
    try {
      await atmApi.logout();
    } catch {
      // Ignore logout network error
    }
    setApiToken(null);
    setAccount(null);
    setRecentTransactions([]);
    setSelectedReceiptId(null);
    setRoute('overview');
  };

  const handleNavigate = (nextRoute: PageRoute, receiptId?: string) => {
    setSelectedReceiptId(receiptId ?? null);
    setRoute(nextRoute);
    if (nextRoute === 'overview' && account) {
      void Promise.all([atmApi.getOverview(), atmApi.getTransactions()])
        .then(([ovRes, txRes]) => {
          setAccount(ovRes.account);
          setRecentTransactions(txRes.transactions);
        })
        .catch(() => {
          // Keep current state if transient refresh fails
        });
    }
  };

  const handleBalanceUpdated = (updated: AccountOverview, receipt: TransactionReceipt) => {
    setAccount(updated);
    setRecentTransactions((prev) => [receipt, ...prev]);
  };

  if (!account) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={`login-${lang}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <LoginPage
            lang={lang}
            theme={theme}
            onToggleLanguage={toggleLanguage}
            onToggleTheme={toggleTheme}
            onAuthenticated={handleAuthenticated}
          />
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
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
          onNavigate={handleNavigate}
        />
      )}
    </AppShell>
  );
}
