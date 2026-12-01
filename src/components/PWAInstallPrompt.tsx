import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const DISMISS_KEY = 'teyra_pwa_prompt_dismissed_at';
const DISMISS_FOR = 7 * 24 * 60 * 60 * 1000;

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function PWAInstallPrompt({ lang, enabled }: { lang: 'ar' | 'en'; enabled: boolean }) {
  const reduced = Boolean(useReducedMotion());
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installed, setInstalled] = useState(false);
  const ar = lang === 'ar';

  useEffect(() => {
    if (isStandalone()) return;
    setIos(isIOS());

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    let timer = 0;
    if (enabled) {
      try {
        const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
        if (Date.now() - dismissedAt > DISMISS_FOR) {
          timer = window.setTimeout(() => setVisible(true), 1200);
        }
      } catch {
        timer = window.setTimeout(() => setVisible(true), 1200);
      }
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [enabled]);

  const dismiss = () => {
    setVisible(false);
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* storage may be unavailable */ }
  };

  const install = async () => {
    if (!deferredPrompt) {
      setHelpOpen(true);
      return;
    }
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
        setVisible(false);
      }
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  return (
    <AnimatePresence>
      {visible && !installed && (
        <motion.aside
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96, rotateX: 9 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
          exit={{ opacity: 0, y: 18, scale: 0.97 }}
          transition={{ duration: reduced ? 0.16 : 0.55, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformPerspective: 1000 }}
          dir={ar ? 'rtl' : 'ltr'}
          role="dialog"
          aria-label={ar ? 'تثبيت تطبيق تيرا' : 'Install Teyra'}
          className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:end-6 sm:bottom-6 z-[80] sm:w-[390px] max-w-[calc(100vw-24px)]"
        >
          <div className="relative overflow-hidden rounded-[26px] border border-[#62DCEB]/25 bg-[#0B1220] text-white shadow-[0_24px_80px_rgba(4,12,24,.42)]">
            <div className="pointer-events-none absolute -top-24 -end-16 h-56 w-56 rounded-full bg-[#25D6A0]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -start-12 h-52 w-52 rounded-full bg-[#62DCEB]/15 blur-3xl" />
            <button onClick={dismiss} aria-label={ar ? 'إغلاق' : 'Close'} className="absolute top-3 end-3 z-10 rounded-full border border-white/10 bg-white/5 p-2 text-white/65 transition hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>

            <div className="relative p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={reduced ? undefined : { y: [0, -5, 0], rotateY: [0, 12, 0], rotateX: [0, -7, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[21px] border border-[#62DCEB]/35 bg-gradient-to-br from-[#1E4D50] via-[#123D3B] to-[#142238] shadow-[0_12px_34px_rgba(37,214,160,.2)]"
                >
                  <span className="absolute inset-1 rounded-[17px] border border-white/10" />
                  <span className="text-[31px] font-black tracking-[-.12em] text-[#72F2CB]">T<span className="text-[#62DCEB]">.</span></span>
                  <span className="absolute -top-1 -end-1 h-4 w-4 rounded-full border-[3px] border-[#0B1220] bg-[#62DCEB] shadow-[0_0_18px_#62DCEB]" />
                </motion.div>
                <div className="min-w-0 pe-5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[.22em] text-[#62DCEB]">TEYRA · YOUR MONEY, IN MOTION</p>
                  <h2 className="text-lg font-bold tracking-tight text-white">{ar ? 'خذ تيرا معك' : 'Take Teyra with you'}</h2>
                  <p className="mt-1 text-xs leading-5 text-[#B7C8D5]">{ar ? 'ثبّت التطبيق للوصول السريع وتجربة أكثر سلاسة.' : 'Install the app for faster access and a seamless experience.'}</p>
                </div>
              </div>

              <div className="my-5 flex items-center gap-2">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#25D6A0]/50 to-transparent" />
                <span className="text-[9px] font-semibold uppercase tracking-[.2em] text-white/35">{ar ? 'مصمم ليكون معك' : 'Made to move with you'}</span>
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#62DCEB]/40 to-transparent" />
              </div>

              <div className="flex gap-2">
                <button onClick={install} disabled={installing} className="group relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#25D6A0] px-4 py-3 text-sm font-bold text-[#08251F] shadow-[0_8px_24px_rgba(37,214,160,.2)] transition hover:-translate-y-0.5 hover:bg-[#4BE5B5] disabled:opacity-70">
                  <span className="absolute inset-y-0 -start-1/2 w-1/3 -skew-x-12 bg-white/30 transition-transform duration-700 group-hover:translate-x-[480%]" />
                  {installed ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                  <span>{installed ? (ar ? 'تم التثبيت' : 'Installed') : installing ? (ar ? 'جارٍ التثبيت…' : 'Installing…') : (ar ? 'تثبيت التطبيق' : 'Install app')}</span>
                </button>
                <button onClick={() => setHelpOpen((v) => !v)} className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white/80 transition hover:bg-white/10">
                  {ar ? 'كيف؟' : 'How?'}
                </button>
              </div>

              <AnimatePresence>
                {helpOpen && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.05] p-3 text-xs leading-6 text-[#C6D5E0]">
                      {ios ? (
                        <p>{ar ? 'على iPhone أو iPad: اضغط مشاركة في Safari، ثم اختر «إضافة إلى الشاشة الرئيسية»، وبعدها اضغط إضافة.' : 'On iPhone or iPad: tap Share in Safari, choose “Add to Home Screen”, then tap Add.'}</p>
                      ) : deferredPrompt ? (
                        <p>{ar ? 'اضغط «تثبيت التطبيق» ثم وافق على رسالة المتصفح.' : 'Tap “Install app”, then confirm the browser installation prompt.'}</p>
                      ) : (
                        <p>{ar ? 'افتح قائمة المتصفح (⋮) ثم اختر Install app أو Add to Home Screen إذا كان الخيار متاحًا.' : 'Open your browser menu (⋮) and choose Install app or Add to Home Screen if available.'}</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="mt-3 text-center text-[10px] text-white/35">{ar ? 'تجربة آمنة وسريعة · لا حاجة للبحث في المتجر' : 'A quicker, app-like experience · No app-store search needed'}</p>
            </div>
            <div className="h-[2px] bg-gradient-to-r from-[#25D6A0] via-[#62DCEB] to-[#8366F2]" />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}