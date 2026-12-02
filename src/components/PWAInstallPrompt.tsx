import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Plus,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Language, ThemeMode } from '../types/atm';
import { TeyraLogo } from './TeyraLogo';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

interface PWAInstallPromptProps {
  lang: Language;
  theme: ThemeMode;
  introComplete: boolean;
}

// Versioned key: users who dismissed the earlier, non-working prompt should still
// receive this corrected installation invitation.
const DISMISSED_KEY = 'teyra_pwa_install_dismissed_v3';
const DISMISS_FOR = 7 * 24 * 60 * 60 * 1000;

function isInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function wasRecentlyDismissed(): boolean {
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY) || 0);
    return dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_FOR;
  } catch {
    return false;
  }
}

export function PWAInstallPrompt({ lang, theme, introComplete }: PWAInstallPromptProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [visible, setVisible] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const isArabic = lang === 'ar';
  const isDark = theme === 'dark';

  useEffect(() => {
    if (isInstalled()) {
      setInstalled(true);
      return;
    }

    setIsIOS(
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    );

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setInstructionsOpen(false);
      setDeferredPrompt(null);
    };

    // Register immediately, including while the cinematic intro is playing, so
    // browsers cannot dispatch beforeinstallprompt before we start listening.
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const iosDevice = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    // iOS has no beforeinstallprompt event. Always show the custom invitation
    // on a fresh Safari visit, even if the user dismissed an earlier version.
    // Other platforms keep the 7-day dismissal preference.
    if (!introComplete || installed || (wasRecentlyDismissed() && !iosDevice)) return;

    // Wait until the intro has fully left the screen, then reveal the invitation.
    const timer = window.setTimeout(() => {
      if (!isInstalled()) setVisible(true);
    }, 1100);

    return () => window.clearTimeout(timer);
  }, [introComplete, installed]);

  useEffect(() => {
    if (introComplete && deferredPrompt && !installed && !wasRecentlyDismissed()) {
      setVisible(true);
    }
  }, [introComplete, deferredPrompt, installed]);

  const dismiss = () => {
    setVisible(false);
    setInstructionsOpen(false);
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Keep the prompt functional when browser storage is unavailable.
    }
  };

  const install = async () => {
    if (!deferredPrompt) {
      // iOS Safari and browsers that do not expose beforeinstallprompt use
      // the browser's native Add to Home Screen menu instead.
      setInstructionsOpen(true);
      return;
    }

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setVisible(false);
      } else {
        setInstructionsOpen(true);
      }
    } catch {
      setInstructionsOpen(true);
    }
  };

  if (installed) return null;

  const surface = isDark
    ? 'border-white/10 bg-[#101D30]/95 text-[#F4F7FB] shadow-[0_28px_90px_-28px_rgba(0,0,0,0.8)]'
    : 'border-[#DCE4ED] bg-white/95 text-[#142238] shadow-[0_24px_70px_-24px_rgba(11,18,32,0.32)]';
  const muted = isDark ? 'text-[#AAB7C9]' : 'text-[#526078]';

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="dialog"
          aria-modal="false"
          aria-labelledby="teyra-install-title"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -26, y: -12, rotateX: 10, scale: 0.94 }}
          animate={{ opacity: 1, x: 0, y: 0, rotateX: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -16, y: -8, scale: 0.97 }}
          transition={reducedMotion ? { duration: 0.15 } : { type: 'spring', stiffness: 210, damping: 23, mass: 0.9 }}
          style={{ transformPerspective: 1000, transformOrigin: 'top left' }}
          className={`fixed left-4 top-4 sm:left-6 sm:top-6 z-[100] w-[calc(100vw-2rem)] sm:w-[370px] overflow-hidden rounded-[25px] border backdrop-blur-2xl ${surface}`}
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#25D6A0] to-transparent" />
          <div className="p-5 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#25D6A0]/25 bg-gradient-to-br from-[#0B1220] via-[#142238] to-[#087E65] shadow-[0_10px_30px_-12px_rgba(37,214,160,0.65)]">
                <TeyraLogo size="md" showWordmark={false} onDark />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#25D6A0]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>TEYRA · APP</span>
                </div>
                <h2 id="teyra-install-title" className="text-base font-bold tracking-tight sm:text-lg">
                  {isArabic ? 'ثبّت تطبيق Teyra' : 'Install Teyra App'}
                </h2>
                <p className={`mt-1 text-xs leading-relaxed sm:text-[13px] ${muted}`}>
                  {isArabic
                    ? 'تجربة أسرع وأسهل، وتطبيق Teyra مباشرة على جهازك.'
                    : 'A faster, seamless experience with Teyra on your device.'}
                </p>
              </div>
              <button
                type="button"
                onClick={dismiss}
                aria-label={isArabic ? 'إغلاق' : 'Dismiss'}
                className={`-me-1 -mt-1 rounded-full p-2 transition-colors ${isDark ? 'text-[#AAB7C9] hover:bg-white/10' : 'text-[#526078] hover:bg-[#F4F7FB]'}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className={`mt-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[11px] ${isDark ? 'border-white/10 bg-white/[0.035] text-[#AAB7C9]' : 'border-[#DCE4ED] bg-[#F4F7FB]/80 text-[#526078]'}`}>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#25B889]" />
              <span>{isArabic ? 'تثبيت آمن بأيقونة Teyra الرسمية.' : 'Install securely with the official Teyra app icon.'}</span>
            </div>

            <button
              type="button"
              onClick={install}
              className="group mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#087E65] via-[#18B98B] to-[#62DCEB] px-4 py-3 text-sm font-bold text-[#071522] shadow-[0_10px_26px_-12px_rgba(37,214,160,0.75)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-12px_rgba(37,214,160,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D6A0] focus-visible:ring-offset-2"
            >
              <Download className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              <span>{isArabic ? 'Install — تثبيت التطبيق' : 'Install app'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <AnimatePresence>
              {instructionsOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -5 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -5 }}
                  className={`mt-3 overflow-hidden rounded-xl border p-3 text-xs leading-relaxed ${isDark ? 'border-[#25D6A0]/20 bg-[#25D6A0]/[0.06]' : 'border-[#25D6A0]/30 bg-[#25D6A0]/[0.07]'}`}
                >
                  <div className="mb-2 flex items-center gap-2 font-bold text-[#087E65] dark:text-[#25D6A0]">
                    <Smartphone className="h-4 w-4" />
                    <span>{isArabic ? 'إضافة Teyra إلى الشاشة الرئيسية' : 'Add Teyra to your Home Screen'}</span>
                  </div>
                  {isIOS ? (
                    <p className={muted}>
                      {isArabic
                        ? 'في Safari: اضغط زر المشاركة، ثم اختر «إضافة إلى الشاشة الرئيسية»، وبعدها اضغط «إضافة».'
                        : 'In Safari, tap Share, choose “Add to Home Screen”, then tap “Add”.'}
                    </p>
                  ) : (
                    <p className={muted}>
                      {isArabic
                        ? 'افتح قائمة المتصفح (⋮)، ثم اختر Install app أو Add to Home screen.'
                        : 'Open your browser menu (⋮), then choose “Install app” or “Add to Home screen”.'}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#087E65] dark:text-[#62DCEB]">
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isArabic ? 'ستظهر أيقونة Teyra على جهازك.' : 'The Teyra icon will appear on your device.'}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <p className={`mt-3 text-center text-[10px] ${muted}`}>
              {isArabic ? 'يمكنك تثبيت التطبيق الآن أو لاحقًا.' : 'Install now or whenever you are ready.'}
            </p>
          </div>
          <div className="h-1 w-full bg-gradient-to-r from-[#087E65] via-[#25D6A0] to-[#32B5FF]" />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
