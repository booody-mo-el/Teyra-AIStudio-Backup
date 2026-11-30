import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Coins,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Receipt,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { translations } from '../i18n/translations';
import type { AccountOverview, Language, PageRoute, ThemeMode } from '../types/atm';
import { TEYRA_EASE, TEYRA_SPRING } from './motion/TeyraMotion';
import { TeyraLogo } from './TeyraLogo';

interface AppShellProps {
  lang: Language;
  theme: ThemeMode;
  account: AccountOverview;
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  lang,
  theme,
  account,
  activeRoute,
  onNavigate,
  onToggleLanguage,
  onToggleTheme,
  onLogout,
  children,
}: AppShellProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { route: PageRoute; label: string; icon: typeof LayoutDashboard }[] = [
    { route: 'overview', label: t.navOverview, icon: LayoutDashboard },
    { route: 'deposit', label: t.navDeposit, icon: ArrowDownLeft },
    { route: 'withdraw', label: t.navWithdraw, icon: ArrowUpRight },
    { route: 'receipts', label: t.navReceipts, icon: Receipt },
    { route: 'summary', label: t.navSummary, icon: BarChart3 },
    { route: 'currency', label: t.navCurrency, icon: Coins },
    { route: 'settings', label: t.navSettings, icon: Settings },
  ];

  const activeLabel = navItems.find((item) => item.route === activeRoute)?.label ?? t.navOverview;
  const slideOffset = reduced ? 0 : lang === 'ar' ? -18 : 18;

  const handleNavClick = (route: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] text-[#142238] dark:text-[#F4F7FB] flex transition-colors duration-200">
      {/* Desktop Architectural Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white dark:bg-[#142238] border-e border-[#DCE4ED] dark:border-[#2A3A50] no-print transition-colors duration-200">
        <div className="px-6 py-5 border-b border-[#DCE4ED] dark:border-[#2A3A50]">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D6A0] rounded-lg"
          >
            <TeyraLogo size="md" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavClick(item.route)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#087E65] dark:text-[#25D6A0] font-semibold'
                    : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="teyra-sidebar-active"
                    transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                    className="absolute inset-0 rounded-xl bg-[#25D6A0]/12 border border-[#25D6A0]/25"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`relative z-10 w-4 h-4 shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#087E65] dark:text-[#25D6A0]'
                      : 'text-[#526078] dark:text-[#AAB7C9]'
                  }`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Unboxed cardholder footer strip separated cleanly by hairline */}
        <div className="p-5 border-t border-[#DCE4ED] dark:border-[#2A3A50] space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#142238] dark:text-[#F4F7FB] truncate">
              {lang === 'ar' ? account.holderNameAr : account.holderNameEn}
            </p>
            <p
              className="font-mono text-[11px] text-[#526078] dark:text-[#62DCEB] tabular-nums"
              dir="ltr"
            >
              {account.maskedCard}
            </p>
          </div>
          <motion.button
            whileTap={reduced ? undefined : { scale: 0.985 }}
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#223654] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.signOut}</span>
          </motion.button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white/95 dark:bg-[#142238]/95 border-b border-[#DCE4ED] dark:border-[#2A3A50] px-4 sm:px-8 py-4 flex items-center justify-between gap-4 no-print transition-colors duration-200">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ms-2 text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB] rounded-xl"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#526078] dark:text-[#AAB7C9] whitespace-nowrap font-medium">
                {t.brand}
              </span>
              <span
                className="hidden sm:inline text-[#DCE4ED] dark:text-[#2A3A50]"
                aria-hidden="true"
              >
                /
              </span>
              <span className="font-bold text-[#142238] dark:text-[#F4F7FB] truncate">
                {activeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              whileTap={reduced ? undefined : { scale: 0.96 }}
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
              className="p-2 text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:text-[#142238] dark:hover:text-[#F4F7FB] transition-colors shrink-0"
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
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#223654] transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#087E65] dark:text-[#25D6A0]" />
              <span>{t.switchLanguage}</span>
            </motion.button>

            <motion.button
              whileTap={reduced ? undefined : { scale: 0.97 }}
              type="button"
              onClick={onLogout}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.signOut}</span>
            </motion.button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoute}
              initial={{ opacity: 0, x: slideOffset, y: reduced ? 0 : 6 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: -slideOffset, y: reduced ? 0 : -4 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.28, ease: TEYRA_EASE }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-[#DCE4ED] dark:border-[#2A3A50] text-xs text-[#526078] dark:text-[#AAB7C9] no-print">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              {t.brandWordmark} · {t.tagline}
            </span>
            <span>{t.simulationDisclaimer}</span>
          </div>
        </footer>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0B1220]/60"
            />
            <motion.aside
              initial={{ x: lang === 'ar' ? 280 : -280 }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? 280 : -280 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.24, ease: TEYRA_EASE }}
              className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#142238] h-full border-e border-[#DCE4ED] dark:border-[#2A3A50] flex flex-col"
            >
              <div className="px-5 py-4 border-b border-[#DCE4ED] dark:border-[#2A3A50] flex items-center justify-between">
                <TeyraLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={t.close}
                  className="p-2 text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB] rounded-xl"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm font-medium rounded-xl transition-colors ${
                        isActive
                          ? 'bg-[#25D6A0]/15 text-[#087E65] dark:text-[#25D6A0] font-semibold'
                          : 'text-[#526078] dark:text-[#AAB7C9] hover:bg-[#F4F7FB] dark:hover:bg-[#1A2B43]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
