import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type { Language, PageRoute, ThemeMode } from '../types/atm';

interface SettingsPageProps {
  lang: Language;
  theme: ThemeMode;
  onSetLanguage: (nextLang: Language) => void;
  onSetTheme: (nextTheme: ThemeMode) => void;
  onNavigate: (route: PageRoute) => void;
}

export function SettingsPage({
  lang,
  theme,
  onSetLanguage,
  onSetTheme,
  onNavigate,
}: SettingsPageProps) {
  const t = translations[lang];
  const [activeTab, setActiveTab] = useState<'pin' | 'preferences' | 'policies'>('pin');

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!/^\d{4}$/.test(newPin)) {
      setErrorMsg(t.errors.INVALID_PIN_FORMAT);
      return;
    }
    if (newPin !== confirmPin) {
      setErrorMsg(t.errors.PIN_MISMATCH);
      return;
    }
    if (newPin === currentPin) {
      setErrorMsg(t.errors.SAME_PIN);
      return;
    }

    setSubmitting(true);
    try {
      await atmApi.changePin(currentPin, newPin, confirmPin);
      setSuccessMsg(t.pinUpdatedSuccess);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(translateError(err.payload, lang));
      } else {
        setErrorMsg(t.errors.INTERNAL_ERROR);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const sanitizePin = (val: string) => val.replace(/\D/g, '').slice(0, 4);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.settingsTitle}
          </h1>
          <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.settingsSubtitle}</p>
        </div>
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.backToOverview}</span>
        </motion.button>
      </div>

      <div className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('pin')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'pin'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabSecurityPin}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preferences')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'preferences'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabPreferences}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('policies')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'policies'
                ? 'bg-white dark:bg-[#142238] text-[#142238] dark:text-[#F4F7FB] shadow-sm'
                : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
            }`}
          >
            {t.tabPolicies}
          </button>
        </div>

        {activeTab === 'pin' && (
          <form onSubmit={handlePinSubmit} className="space-y-5 max-w-md">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowPins((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]"
              >
                {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPins ? t.hidePinText : t.showPinText}</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="current-pin"
                className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-2"
              >
                {t.currentPinLabel}
              </label>
              <input
                id="current-pin"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={currentPin}
                onChange={(e) => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setCurrentPin(sanitizePin(e.target.value));
                }}
                placeholder="••••"
                dir="ltr"
                className="w-full px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-pin"
                className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-2"
              >
                {t.newPinLabel}
              </label>
              <input
                id="new-pin"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setNewPin(sanitizePin(e.target.value));
                }}
                placeholder="••••"
                dir="ltr"
                className="w-full px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-pin"
                className="block text-sm font-semibold text-[#142238] dark:text-[#F4F7FB] mb-2"
              >
                {t.confirmPinLabel}
              </label>
              <input
                id="confirm-pin"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setConfirmPin(sanitizePin(e.target.value));
                }}
                placeholder="••••"
                dir="ltr"
                className="w-full px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
              />
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#16A879]/10 border border-[#16A879]/30 text-[#087E65] dark:text-[#25D6A0] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={
                submitting ||
                currentPin.length !== 4 ||
                newPin.length !== 4 ||
                confirmPin.length !== 4
              }
              className="px-6 py-3 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {submitting ? t.updatingPin : t.updatePinBtn}
            </motion.button>
          </form>
        )}

        {activeTab === 'preferences' && (
          <div className="space-y-8 max-w-lg">
            {/* Theme Selector */}
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-[#62DCEB] shrink-0 mt-0.5" />
                ) : (
                  <Sun className="w-5 h-5 text-[#087E65] shrink-0 mt-0.5" />
                )}
                <div>
                  <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {t.themeSectionTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                    {t.themeSectionDesc}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onSetTheme('light')}
                  className={`p-4 rounded-xl border text-start transition-all flex items-center gap-3 ${
                    theme === 'light'
                      ? 'border-[#25D6A0] bg-[#25D6A0]/12 ring-1 ring-[#25D6A0]'
                      : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                  }`}
                >
                  <Sun className="w-4 h-4 text-[#E9A23B]" />
                  <span className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                    {t.lightMode}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSetTheme('dark')}
                  className={`p-4 rounded-xl border text-start transition-all flex items-center gap-3 ${
                    theme === 'dark'
                      ? 'border-[#25D6A0] bg-[#25D6A0]/12 ring-1 ring-[#25D6A0]'
                      : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                  }`}
                >
                  <Moon className="w-4 h-4 text-[#62DCEB]" />
                  <span className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                    {t.darkMode}
                  </span>
                </button>
              </div>
            </div>

            {/* Language Selector */}
            <div className="pt-6 border-t border-[#DCE4ED] dark:border-[#2A3A50] space-y-4">
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-[#087E65] dark:text-[#25D6A0] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {t.languageSectionTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                    {t.languageSectionDesc}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onSetLanguage('en')}
                  className={`p-4 rounded-xl border text-start transition-all ${
                    lang === 'en'
                      ? 'border-[#25D6A0] bg-[#25D6A0]/12 ring-1 ring-[#25D6A0]'
                      : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                    {t.englishLabel}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onSetLanguage('ar')}
                  className={`p-4 rounded-xl border text-start transition-all ${
                    lang === 'ar'
                      ? 'border-[#25D6A0] bg-[#25D6A0]/12 ring-1 ring-[#25D6A0]'
                      : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                    {t.arabicLabel}
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'policies' && (
          <div className="divide-y divide-[#DCE4ED] dark:divide-[#2A3A50]">
            <div className="pb-5 flex items-start gap-3">
              <Shield className="w-5 h-5 text-[#087E65] dark:text-[#25D6A0] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                  {t.policyDailyLimitTitle}
                </h2>
                <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                  {t.policyDailyLimitDesc}
                </p>
              </div>
            </div>
            <div className="pt-5 flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#3998D8] dark:text-[#62DCEB] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                  {t.policyPinLockTitle}
                </h2>
                <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                  {t.policyPinLockDesc}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
