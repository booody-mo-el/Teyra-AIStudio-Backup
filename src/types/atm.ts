export type Language = 'en' | 'ar';

export type ThemeMode = 'light' | 'dark';

export type CurrencyCode = 'EGP' | 'USD' | 'EUR' | 'GBP' | 'SAR' | 'AED' | 'KWD';

export type TransactionType = 'deposit' | 'withdrawal' | 'quick_cash';

export type PageRoute =
  | 'login'
  | 'overview'
  | 'deposit'
  | 'withdraw'
  | 'receipts'
  | 'summary'
  | 'currency'
  | 'settings';

export interface PublicAccountCard {
  accountId: string;
  maskedCard: string;
  holderNameEn: string;
  holderNameAr: string;
  accountType: 'checking' | 'savings';
  isLocked: boolean;
  failedAttempts: number;
  maxAttempts: number;
}

export interface AccountOverview {
  accountId: string;
  maskedCard: string;
  holderNameEn: string;
  holderNameAr: string;
  accountType: 'checking' | 'savings';
  currency: 'EGP';
  balance: number;
  dailyLimit: number;
  dailyWithdrawnToday: number;
  remainingDailyLimit: number;
  isLocked: boolean;
  totalTransactions: number;
  lastTransactionAt: string | null;
}

export interface TransactionReceipt {
  id: string;
  referenceCode: string;
  accountId: string;
  maskedCard: string;
  holderNameEn: string;
  holderNameAr: string;
  type: TransactionType;
  amount: number;
  currency: 'EGP';
  balanceBefore: number;
  balanceAfter: number;
  dailyWithdrawnAfter: number;
  dailyLimit: number;
  terminalId: string;
  locationEn: string;
  locationAr: string;
  createdAt: string;
}

export interface DailyCashFlowPoint {
  date: string;
  deposits: number;
  withdrawals: number;
}

export interface AccountSummary {
  accountId: string;
  balance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalStandardWithdrawals: number;
  totalQuickCash: number;
  netCashFlow: number;
  transactionCount: number;
  depositCount: number;
  withdrawalCount: number;
  quickCashCount: number;
  averageTransaction: number;
  largestDeposit: number;
  largestWithdrawal: number;
  dailyLimit: number;
  dailyWithdrawnToday: number;
  remainingDailyLimit: number;
  dailySeries: DailyCashFlowPoint[];
}

export interface CurrencyRate {
  code: CurrencyCode;
  nameEn: string;
  nameAr: string;
  symbol: string;
  rateToEgp: number;
}

export interface ConversionResult {
  amount: number;
  from: CurrencyCode;
  to: CurrencyCode;
  convertedAmount: number;
  exchangeRate: number;
  inverseRate: number;
  timestamp: string;
}

export interface AuthSessionResponse {
  token: string;
  account: AccountOverview;
}

export interface ApiErrorPayload {
  errorCode: string;
  message: string;
  attemptsRemaining?: number;
  isLocked?: boolean;
  remainingDailyLimit?: number;
  balance?: number;
}
