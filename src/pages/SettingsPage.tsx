import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Globe,
  Lock,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import {
  StaggerContainer,
  StaggerItem,
  TEYRA_EASE,
  TEYRA_SPRING,
} from '../components/motion/TeyraMotion';
import { translations, translateError } from '../i18n/translations';
import { ApiClientError, atmApi } from '../services/atmApi';
import type { AccountOverview, Language, PageRoute, ThemeMode } from '../types/atm';

interface SettingsPageProps {
  lang: Language;
  theme: ThemeMode;
  account: AccountOverview;
  onAccountUpdated: (account: AccountOverview) => void;
  onSetLanguage: (nextLang: Language) => void;
  onSetTheme: (nextTheme: ThemeMode) => void;
  onReplayIntro: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function SettingsPage({
  lang,
  theme,
  account,
  onAccountUpdated,
  onSetLanguage,
  onSetTheme,
  onReplayIntro,
  onNavigate,
}: SettingsPageProps) {
  const t = translations[lang];
  const reduced = Boolean(useReducedMotion());
  const [activeTab, setActiveTab] = useState<'pin' | 'preferences' | 'policies'>('pin');

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [holderNameEn, setHolderNameEn] = useState(account.holderNameEn);
  const [holderNameAr, setHolderNameAr] = useState(account.holderNameAr);
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);

  const handleCardholderNameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(null);

    const nextHolderNameEn = holderNameEn.trim();
    const nextHolderNameAr = holderNameAr.trim();
    if (!nextHolderNameEn || !nextHolderNameAr) {
      setNameError(t.cardholderNameRequired);
      return;
    }

    setSavingName(true);
    try {
      const response = await atmApi.updateCardholderName(nextHolderNameEn, nextHolderNameAr);
      onAccountUpdated(response.account);
      setHolderNameEn(response.account.holderNameEn);
      setHolderNameAr(response.account.holderNameAr);
      setNameSuccess(t.cardholderNameSaved);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setNameError(translateError(err.payload, lang));
      } else {
        setNameError(t.errors.INTERNAL_ERROR);
      }
    } finally {
      setSavingName(false);
    }
  };

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!/^\d{4}$/.test(currentPin) || !/^\d{4}$/.test(newPin)) {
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

  const tabs: { id: 'pin' | 'preferences' | 'policies'; label: string }[] = [
    { id: 'pin', label: t.tabSecurityPin },
    { id: 'preferences', label: t.tabPreferences },
    { id: 'policies', label: t.tabPolicies },
  ];

  return (
    <StaggerContainer className="max-w-4xl mx-auto space-y-8">
      <StaggerItem className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB]">
            {t.settingsTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526078] dark:text-[#AAB7C9]">{t.settingsSubtitle}</p>
        </div>
        <motion.button
          whileTap={reduced ? undefined : { scale: 0.97 }}
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#142238] dark:text-[#F4F7FB] bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#1A2B43] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.backToOverview}</span>
        </motion.button>
      </StaggerItem>

      <StaggerItem className="teyra-surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F7FB] dark:bg-[#0B1220] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl w-fit">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#142238] dark:text-[#F4F7FB]'
                    : 'text-[#526078] dark:text-[#AAB7C9] hover:text-[#142238] dark:hover:text-[#F4F7FB]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-tab-pill"
                    transition={reduced ? { duration: 0.01 } : TEYRA_SPRING}
                    className="absolute inset-0 bg-white dark:bg-[#1A2B43] rounded-lg shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'pin' && (
            <motion.form
              key="settings-pin"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: TEYRA_EASE }}
              onSubmit={(e) => e.preventDefault()}
              className="space-y-5 max-w-md"
            >
              <div className="rounded-xl border border-[#DCE4ED] dark:border-[#2A3A50] bg-[#F4F7FB] dark:bg-[#0B1220]/75 p-4 text-sm text-[#526078] dark:text-[#AAB7C9]">
                تغيير الـ PIN متاح للمسؤول فقط من صفحة Admin. المستخدم العادي لا يمكنه تغييره.
              </div>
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
                  className="block text-sm font-bold text-[#142238] dark:text-[#F4F7FB] mb-2"
                >
                  {t.currentPinLabel}
                </label>
                <input
                  id="current-pin"
                  disabled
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
                  className="w-full px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="new-pin"
                  className="block text-sm font-bold text-[#142238] dark:text-[#F4F7FB] mb-2"
                >
                  {t.newPinLabel}
                </label>
                <input
                  id="new-pin"
                  disabled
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
                  className="w-full px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-pin"
                  className="block text-sm font-bold text-[#142238] dark:text-[#F4F7FB] mb-2"
                >
                  {t.confirmPinLabel}
                </label>
                <input
                  id="confirm-pin"
                  disabled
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
                  className="w-full px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0] tabular-nums"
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
                whileTap={reduced ? undefined : { scale: 0.985 }}
                type="submit"
                disabled={
                  true ||
                  submitting ||
                  currentPin.length !== 4 ||
                  newPin.length !== 4 ||
                  confirmPin.length !== 4
                }
                className="px-6 py-3 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {submitting ? t.updatingPin : t.updatePinBtn}
              </motion.button>
            </motion.form>
          )}

          {activeTab === 'preferences' && (
            <motion.div
              key="settings-prefs"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: TEYRA_EASE }}
              className="space-y-8 max-w-xl"
            >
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
                  <motion.button
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    type="button"
                    onClick={() => onSetTheme('light')}
                    className={`p-4 rounded-xl border text-start transition-all flex items-center justify-between gap-3 ${
                      theme === 'light'
                        ? 'border-[#25D6A0] bg-[#25D6A0]/10'
                        : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Sun className="w-4 h-4 text-[#E9A23B]" />
                      <span className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                        {t.lightMode}
                      </span>
                    </span>
                    {theme === 'light' && (
                      <Check className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0]" />
                    )}
                  </motion.button>

                  <motion.button
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    type="button"
                    onClick={() => onSetTheme('dark')}
                    className={`p-4 rounded-xl border text-start transition-all flex items-center justify-between gap-3 ${
                      theme === 'dark'
                        ? 'border-[#25D6A0] bg-[#25D6A0]/10'
                        : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Moon className="w-4 h-4 text-[#62DCEB]" />
                      <span className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                        {t.darkMode}
                      </span>
                    </span>
                    {theme === 'dark' && (
                      <Check className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0]" />
                    )}
                  </motion.button>
                </div>
              </div>

              {/* Cardholder Name Editor */}
              <form onSubmit={handleCardholderNameSubmit} className="pt-6 border-t border-[#DCE4ED] dark:border-[#2A3A50] space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {t.cardholderNameTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                    {t.cardholderNameDesc}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-2">
                    <span className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">{t.cardholderNameEnglish}</span>
                    <input
                      type="text"
                      maxLength={40}
                      required
                      value={holderNameEn}
                      onChange={(e) => { setHolderNameEn(e.target.value); setNameError(null); setNameSuccess(null); }}
                      dir="ltr"
                      className="w-full px-4 py-3 text-sm text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0]"
                    />
                  </label>
                  <label className="block space-y-2">
                    <span className="text-xs font-semibold text-[#526078] dark:text-[#AAB7C9]">{t.cardholderNameArabic}</span>
                    <input
                      type="text"
                      maxLength={40}
                      required
                      value={holderNameAr}
                      onChange={(e) => { setHolderNameAr(e.target.value); setNameError(null); setNameSuccess(null); }}
                      dir="rtl"
                      className="w-full px-4 py-3 text-sm text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#0B1220]/75 border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D6A0]"
                    />
                  </label>
                </div>
                {nameError && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E45D65]/10 border border-[#E45D65]/30 text-[#E45D65] text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{nameError}</span>
                  </div>
                )}
                {nameSuccess && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#16A879]/10 border border-[#16A879]/30 text-[#087E65] dark:text-[#25D6A0] text-xs">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{nameSuccess}</span>
                  </div>
                )}
                <motion.button
                  whileTap={reduced ? undefined : { scale: 0.985 }}
                  type="submit"
                  disabled={savingName || !holderNameEn.trim() || !holderNameAr.trim()}
                  className="px-6 py-3 text-sm font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {savingName ? t.savingCardholderName : t.saveCardholderName}
                </motion.button>
              </form>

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
                  <motion.button
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    type="button"
                    onClick={() => onSetLanguage('en')}
                    className={`p-4 rounded-xl border text-start transition-all flex items-center justify-between ${
                      lang === 'en'
                        ? 'border-[#25D6A0] bg-[#25D6A0]/10'
                        : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                    }`}
                  >
                    <span className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                      {t.englishLabel}
                    </span>
                    {lang === 'en' && (
                      <Check className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0]" />
                    )}
                  </motion.button>

                  <motion.button
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    type="button"
                    onClick={() => onSetLanguage('ar')}
                    className={`p-4 rounded-xl border text-start transition-all flex items-center justify-between ${
                      lang === 'ar'
                        ? 'border-[#25D6A0] bg-[#25D6A0]/10'
                        : 'border-[#DCE4ED] dark:border-[#2A3A50] hover:border-[#25D6A0]/60'
                    }`}
                  >
                    <span className="text-sm font-semibold text-[#142238] dark:text-[#F4F7FB]">
                      {t.arabicLabel}
                    </span>
                    {lang === 'ar' && (
                      <Check className="w-4 h-4 text-[#087E65] dark:text-[#25D6A0]" />
                    )}
                  </motion.button>
                </div>
              </div>

              {/* Replay 404 Cinematic Intro */}
              <div className="pt-6 border-t border-[#DCE4ED] dark:border-[#2A3A50] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Film className="w-5 h-5 text-[#8366F2] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
                      {t.replayIntroTitle}
                    </h2>
                    <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                      {t.replayIntroDesc}
                    </p>
                  </div>
                </div>
                <motion.button
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  type="button"
                  onClick={onReplayIntro}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors whitespace-nowrap shrink-0"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{t.replayIntroBtn}</span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {activeTab === 'policies' && (
            <motion.div
              key="settings-policies"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: TEYRA_EASE }}
              className="divide-y divide-[#DCE4ED] dark:divide-[#2A3A50]"
            >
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
                <Lock className="w-5 h-5 text-[#32B5FF] dark:text-[#62DCEB] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {t.policyPinLockTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[#526078] dark:text-[#AAB7C9]">
                    {t.policyPinLockDesc}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </StaggerItem>
    </StaggerContainer>
  );
}
