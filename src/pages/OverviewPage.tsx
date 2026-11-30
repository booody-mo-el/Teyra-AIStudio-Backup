import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Coins,
  Eye,
  EyeOff,
  FileText,
  Receipt,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { AnimatedMoney } from '../components/AnimatedNumber';
import { TeyraLogo } from '../components/TeyraLogo';
import {
  formatDateTime,
  formatMoney,
  getTransactionTypeLabel,
  translations,
} from '../i18n/translations';
import type { AccountOverview, Language, PageRoute, TransactionReceipt } from '../types/atm';

interface OverviewPageProps {
  lang: Language;
  account: AccountOverview;
  recentTransactions: TransactionReceipt[];
  onNavigate: (route: PageRoute, receiptId?: string) => void;
}

export function OverviewPage({
  lang,
  account,
  recentTransactions,
  onNavigate,
}: OverviewPageProps) {
  const t = translations[lang];
  const [hideBalance, setHideBalance] = useState(false);

  const usedPercent = Math.min(
    100,
    Math.round((account.dailyWithdrawnToday / account.dailyLimit) * 100),
  );

  const quickActions: {
    route: PageRoute;
    title: string;
    desc: string;
    icon: typeof ArrowDownLeft;
    tone: string;
  }[] = [
    {
      route: 'deposit',
      title: t.navDeposit,
      desc: t.actionDepositDesc,
      icon: ArrowDownLeft,
      tone: 'text-[#087E65] dark:text-[#25D6A0] bg-[#25D6A0]/15',
    },
    {
      route: 'withdraw',
      title: t.navWithdraw,
      desc: t.actionWithdrawDesc,
      icon: ArrowUpRight,
      tone: 'text-[#142238] dark:text-[#62DCEB] bg-[#62DCEB]/15',
    },
    {
      route: 'currency',
      title: t.navCurrency,
      desc: t.actionConvertDesc,
      icon: Coins,
      tone: 'text-[#142238] dark:text-[#F4F7FB] bg-[#EDF2F8] dark:bg-[#1A2B43]',
    },
    {
      route: 'receipts',
      title: t.navReceipts,
      desc: t.actionReceiptsDesc,
      icon: Receipt,
      tone: 'text-[#142238] dark:text-[#F4F7FB] bg-[#EDF2F8] dark:bg-[#1A2B43]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Balance + Demo Card Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#526078] dark:text-[#AAB7C9]">
                {t.availableBalance}
              </p>
              <div className="mt-2 font-mono text-3xl sm:text-4xl font-bold tracking-tight text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                {hideBalance ? (
                  '•••••••• EGP'
                ) : (
                  <AnimatedMoney value={account.balance} lang={lang} />
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#526078] dark:text-[#AAB7C9]">
                <span>
                  {account.accountType === 'checking' ? t.checkingAccount : t.savingsAccount}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB]" dir="ltr">
                  {account.maskedCard}
                </span>
              </div>
            </div>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setHideBalance((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:bg-[#EDF2F8] dark:hover:bg-[#223654] transition-colors whitespace-nowrap shrink-0"
            >
              {hideBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{hideBalance ? t.showBalance : t.hideBalance}</span>
            </motion.button>
          </div>

          {/* Daily Withdrawal Limit Progress */}
          <div className="pt-5 border-t border-[#DCE4ED] dark:border-[#2A3A50] space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#142238] dark:text-[#F4F7FB]">
                {t.dailyLimitTitle}
              </span>
              <span className="font-mono text-xs text-[#526078] dark:text-[#AAB7C9] tabular-nums">
                {formatMoney(account.dailyWithdrawnToday, lang)} /{' '}
                {formatMoney(account.dailyLimit, lang)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#EDF2F8] dark:bg-[#1A2B43] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${usedPercent}%` }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full rounded-full ${
                  usedPercent >= 90
                    ? 'bg-[#E45D65]'
                    : usedPercent >= 70
                      ? 'bg-[#E9A23B]'
                      : 'bg-[#25D6A0]'
                }`}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#526078] dark:text-[#AAB7C9]">
              <span>
                {t.remainingLimit}:{' '}
                <strong className="font-mono text-[#142238] dark:text-[#F4F7FB] tabular-nums">
                  {formatMoney(account.remainingDailyLimit, lang)}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-[#087E65] dark:text-[#62DCEB] font-semibold">
                {usedPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Sleek Teyra Demo Card Visual */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
          className="lg:col-span-5 bg-[#142238] dark:bg-[#1A2B43] text-[#F4F7FB] rounded-[20px] p-6 sm:p-7 flex flex-col justify-between min-h-[220px] border border-[#2A3A50] shadow-sm"
        >
          <div className="flex items-center justify-between">
            <TeyraLogo size="sm" onDark />
            <span className="text-xs text-[#62DCEB] font-medium">
              {account.accountType === 'checking' ? t.checkingAccount : t.savingsAccount}
            </span>
          </div>

          <div className="my-6">
            <div className="w-10 h-7 rounded-lg border border-[#25D6A0]/40 bg-[#25D6A0]/15 mb-4" />
            <p className="font-mono text-lg sm:text-xl tracking-widest text-[#F4F7FB] tabular-nums" dir="ltr">
              {account.maskedCard}
            </p>
          </div>

          <div className="flex items-end justify-between text-xs">
            <div>
              <p className="text-[#AAB7C9]">{t.cardHolder}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F4F7FB]">
                {lang === 'ar' ? account.holderNameAr : account.holderNameEn}
              </p>
            </div>
            <div className="text-end">
              <p className="text-[#AAB7C9]">{t.totalOperations}</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#25D6A0] tabular-nums">
                {account.totalTransactions}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Primary Terminal Services */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">{t.quickActions}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.route}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={() => onNavigate(item.route)}
                className="group text-start bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] p-5 hover:border-[#25D6A0] transition-colors flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className={`p-2.5 rounded-xl ${item.tone}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#526078] dark:text-[#AAB7C9] group-hover:text-[#087E65] dark:group-hover:text-[#25D6A0] transition-colors rtl:rotate-180" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#142238] dark:text-[#F4F7FB]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Recent Transactions Table */}
      <section className="bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-[20px] overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[#DCE4ED] dark:border-[#2A3A50] flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-[#142238] dark:text-[#F4F7FB]">
            {t.recentTransactions}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('receipts')}
            className="text-xs font-semibold text-[#087E65] dark:text-[#25D6A0] hover:underline whitespace-nowrap shrink-0"
          >
            {t.viewAllReceipts}
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-[#526078] dark:text-[#AAB7C9]">{t.noTransactionsYet}</p>
            <button
              type="button"
              onClick={() => onNavigate('deposit')}
              className="px-4 py-2 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
            >
              {t.makeFirstTransaction}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#DCE4ED] dark:border-[#2A3A50] text-xs text-[#526078] dark:text-[#AAB7C9] bg-[#F4F7FB]/80 dark:bg-[#1A2B43]/60">
                  <th className="py-3 px-6 text-start font-semibold">{t.typeColumn}</th>
                  <th className="py-3 px-4 text-start font-semibold">{t.referenceColumn}</th>
                  <th className="py-3 px-4 text-start font-semibold">{t.dateColumn}</th>
                  <th className="py-3 px-4 text-end font-semibold">{t.amountColumn}</th>
                  <th className="py-3 px-6 text-end font-semibold">{t.receiptAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4ED]/70 dark:divide-[#2A3A50]">
                {recentTransactions.slice(0, 5).map((tx) => {
                  const isDeposit = tx.type === 'deposit';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[#F4F7FB]/80 dark:hover:bg-[#1A2B43]/60 transition-colors"
                    >
                      <td className="py-3.5 px-6 font-semibold text-[#142238] dark:text-[#F4F7FB] whitespace-nowrap">
                        {getTransactionTypeLabel(tx.type, lang)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#087E65] dark:text-[#62DCEB] tabular-nums whitespace-nowrap">
                        {tx.referenceCode}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#526078] dark:text-[#AAB7C9] whitespace-nowrap">
                        {formatDateTime(tx.createdAt, lang)}
                      </td>
                      <td
                        className={`py-3.5 px-4 font-mono font-bold text-end tabular-nums whitespace-nowrap ${
                          isDeposit
                            ? 'text-[#16A879] dark:text-[#25D6A0]'
                            : 'text-[#142238] dark:text-[#F4F7FB]'
                        }`}
                      >
                        {isDeposit ? '+' : '-'}
                        {formatMoney(tx.amount, lang)}
                      </td>
                      <td className="py-3.5 px-6 text-end whitespace-nowrap">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => onNavigate('receipts', tx.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#142238] dark:text-[#F4F7FB] bg-[#F4F7FB] dark:bg-[#1A2B43] border border-[#DCE4ED] dark:border-[#2A3A50] rounded-xl hover:border-[#25D6A0] transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{t.receiptAction}</span>
                        </motion.button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
