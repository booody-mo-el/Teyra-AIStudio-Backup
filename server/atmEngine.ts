import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AccountOverview,
  AccountSummary,
  ConversionResult,
  CurrencyCode,
  CurrencyRate,
  DailyCashFlowPoint,
  PublicAccountCard,
  TransactionReceipt,
  TransactionType,
} from '../src/types/atm.ts';

export const DAILY_WITHDRAWAL_LIMIT_EGP = 30000;
export const MAX_PIN_ATTEMPTS = 3;
export const MAX_SINGLE_DEPOSIT_EGP = 500000;

interface StoredAccount {
  accountId: string;
  maskedCard: string;
  holderNameEn: string;
  holderNameAr: string;
  accountType: 'checking' | 'savings';
  pinHash: string;
  balance: number;
  failedAttempts: number;
  isLocked: boolean;
  lockedAt: string | null;
}

interface StoredState {
  accounts: StoredAccount[];
  transactions: TransactionReceipt[];
}

interface SessionRecord {
  accountId: string;
  createdAt: number;
  expiresAt: number;
}

export class AtmError extends Error {
  status: number;
  errorCode: string;
  meta?: Record<string, unknown>;

  constructor(
    status: number,
    errorCode: string,
    message: string,
    meta?: Record<string, unknown>,
  ) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
    this.meta = meta;
  }
}

const CURRENCY_RATES: CurrencyRate[] = [
  { code: 'EGP', nameEn: 'Egyptian Pound', nameAr: 'الجنيه المصري', symbol: 'EGP', rateToEgp: 1 },
  { code: 'USD', nameEn: 'US Dollar', nameAr: 'الدولار الأمريكي', symbol: '$', rateToEgp: 49.5 },
  { code: 'EUR', nameEn: 'Euro', nameAr: 'اليورو الأوروبي', symbol: '€', rateToEgp: 52.8 },
  { code: 'GBP', nameEn: 'British Pound', nameAr: 'الجنيه الإسترليني', symbol: '£', rateToEgp: 62.4 },
  { code: 'SAR', nameEn: 'Saudi Riyal', nameAr: 'الريال السعودي', symbol: 'SAR', rateToEgp: 13.2 },
  { code: 'AED', nameEn: 'UAE Dirham', nameAr: 'الدرهم الإماراتي', symbol: 'AED', rateToEgp: 13.48 },
  { code: 'KWD', nameEn: 'Kuwaiti Dinar', nameAr: 'الدينار الكويتي', symbol: 'KWD', rateToEgp: 161.2 },
];

const MODULE_DIR = import.meta.dirname ?? process.cwd();
const CWD_STORE_PATH = path.join(path.resolve(process.cwd(), 'data'), 'atm-store.json');
const MODULE_STORE_PATH = path.join(path.resolve(MODULE_DIR, '..', 'data'), 'atm-store.json');
const STORE_PATH = fs.existsSync(CWD_STORE_PATH)
  ? CWD_STORE_PATH
  : fs.existsSync(MODULE_STORE_PATH)
    ? MODULE_STORE_PATH
    : CWD_STORE_PATH;
const SESSION_TTL_MS = 1000 * 60 * 60 * 4;

function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPinHash(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const candidate = crypto.scryptSync(pin, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (candidate.length !== original.length) return false;
  return crypto.timingSafeEqual(candidate, original);
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseNumericAmount(rawAmount: unknown): number {
  if (typeof rawAmount === 'number') {
    return rawAmount;
  }
  if (typeof rawAmount === 'string') {
    const trimmed = rawAmount.trim();
    if (trimmed.length === 0) return Number.NaN;
    return Number(trimmed);
  }
  return Number.NaN;
}

function toDayKey(isoDate: string): string {
  return isoDate.slice(0, 10);
}

function todayDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoIso(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

function generateReferenceCode(): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = Date.now().toString().slice(-4);
  return `TYR-${stamp}-${rand}`;
}

function createInitialState(): StoredState {
  const account1: StoredAccount = {
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    accountType: 'checking',
    pinHash: hashPin('1234'),
    balance: 85000,
    failedAttempts: 0,
    isLocked: false,
    lockedAt: null,
  };

  const account2: StoredAccount = {
    accountId: '1002',
    maskedCard: '5412 •••• •••• 3188',
    holderNameEn: 'Nadia Mansour',
    holderNameAr: 'نادية منصور',
    accountType: 'savings',
    pinHash: hashPin('5678'),
    balance: 142500,
    failedAttempts: 0,
    isLocked: false,
    lockedAt: null,
  };

  const seededTransactions: TransactionReceipt[] = [
    {
      id: 'tx-seed-101',
      referenceCode: 'TYR-1041-A82C',
      accountId: '1001',
      maskedCard: account1.maskedCard,
      holderNameEn: account1.holderNameEn,
      holderNameAr: account1.holderNameAr,
      type: 'deposit',
      amount: 45000,
      currency: 'EGP',
      balanceBefore: 35000,
      balanceAfter: 80000,
      dailyWithdrawnAfter: 0,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-042',
      locationEn: 'Teyra Demo Terminal 02, Cairo',
      locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
      createdAt: daysAgoIso(5, 10, 15),
    },
    {
      id: 'tx-seed-102',
      referenceCode: 'TYR-2094-F31D',
      accountId: '1001',
      maskedCard: account1.maskedCard,
      holderNameEn: account1.holderNameEn,
      holderNameAr: account1.holderNameAr,
      type: 'withdrawal',
      amount: 6000,
      currency: 'EGP',
      balanceBefore: 80000,
      balanceAfter: 74000,
      dailyWithdrawnAfter: 6000,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-019',
      locationEn: 'Teyra Demo Hub — Maadi, Cairo',
      locationAr: 'مركز تييرا التجريبي — المعادي، القاهرة',
      createdAt: daysAgoIso(4, 14, 42),
    },
    {
      id: 'tx-seed-103',
      referenceCode: 'TYR-3380-C90E',
      accountId: '1001',
      maskedCard: account1.maskedCard,
      holderNameEn: account1.holderNameEn,
      holderNameAr: account1.holderNameAr,
      type: 'quick_cash',
      amount: 2000,
      currency: 'EGP',
      balanceBefore: 74000,
      balanceAfter: 72000,
      dailyWithdrawnAfter: 2000,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-042',
      locationEn: 'Teyra Demo Terminal 02, Cairo',
      locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
      createdAt: daysAgoIso(2, 16, 10),
    },
    {
      id: 'tx-seed-104',
      referenceCode: 'TYR-4821-B12F',
      accountId: '1001',
      maskedCard: account1.maskedCard,
      holderNameEn: account1.holderNameEn,
      holderNameAr: account1.holderNameAr,
      type: 'deposit',
      amount: 15000,
      currency: 'EGP',
      balanceBefore: 72000,
      balanceAfter: 87000,
      dailyWithdrawnAfter: 0,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-008',
      locationEn: 'Teyra Demo Hub — New Cairo',
      locationAr: 'مركز تييرا التجريبي — القاهرة الجديدة',
      createdAt: daysAgoIso(1, 11, 5),
    },
    {
      id: 'tx-seed-105',
      referenceCode: 'TYR-5190-D44A',
      accountId: '1001',
      maskedCard: account1.maskedCard,
      holderNameEn: account1.holderNameEn,
      holderNameAr: account1.holderNameAr,
      type: 'quick_cash',
      amount: 2000,
      currency: 'EGP',
      balanceBefore: 87000,
      balanceAfter: 85000,
      dailyWithdrawnAfter: 2000,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-042',
      locationEn: 'Teyra Demo Terminal 02, Cairo',
      locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
      createdAt: daysAgoIso(0, 9, 20),
    },
    {
      id: 'tx-seed-201',
      referenceCode: 'TYR-6012-E77B',
      accountId: '1002',
      maskedCard: account2.maskedCard,
      holderNameEn: account2.holderNameEn,
      holderNameAr: account2.holderNameAr,
      type: 'deposit',
      amount: 25000,
      currency: 'EGP',
      balanceBefore: 117500,
      balanceAfter: 142500,
      dailyWithdrawnAfter: 0,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-011',
      locationEn: 'Teyra Demo Hub — Alexandria',
      locationAr: 'مركز تييرا التجريبي — الإسكندرية',
      createdAt: daysAgoIso(3, 13, 30),
    },
  ];

  return {
    accounts: [account1, account2],
    transactions: seededTransactions,
  };
}

export class AtmEngine {
  private state: StoredState;
  private sessions: Map<string, SessionRecord> = new Map();
  private storePath: string;

  constructor(storePath?: string) {
    this.storePath = storePath ?? (process.env.TEYRA_STORE_PATH || STORE_PATH);
    this.state = this.loadOrInitState();
  }

  isReady(): boolean {
    return Array.isArray(this.state?.accounts) && this.state.accounts.length > 0;
  }

  private pruneExpiredSessions(now = Date.now()): void {
    for (const [token, record] of this.sessions.entries()) {
      if (now > record.expiresAt) {
        this.sessions.delete(token);
      }
    }
  }

  private loadOrInitState(): StoredState {
    try {
      if (fs.existsSync(this.storePath)) {
        const raw = fs.readFileSync(this.storePath, 'utf-8');
        const parsed = JSON.parse(raw) as StoredState;
        if (Array.isArray(parsed.accounts) && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh initial state if file cannot be read
    }
    const fresh = createInitialState();
    this.persist(fresh);
    return fresh;
  }

  private persist(nextState: StoredState = this.state): void {
    const payload = JSON.stringify(nextState, null, 2);
    try {
      const dir = path.dirname(this.storePath);
      fs.mkdirSync(dir, { recursive: true });
      const tempPath = `${this.storePath}.tmp.${process.pid}`;
      fs.writeFileSync(tempPath, payload, 'utf-8');
      fs.renameSync(tempPath, this.storePath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | undefined)?.code;
      if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
        const fallbackPath = path.join(os.tmpdir(), 'teyra-atm-store.json');
        if (this.storePath !== fallbackPath) {
          console.warn(
            `[teyra] Store path "${this.storePath}" is not writable (${code}); falling back to "${fallbackPath}".`,
          );
          this.storePath = fallbackPath;
          const tempPath = `${fallbackPath}.tmp.${process.pid}`;
          fs.writeFileSync(tempPath, payload, 'utf-8');
          fs.renameSync(tempPath, fallbackPath);
          return;
        }
      }
      throw err;
    }
  }

  private getAccountOrThrow(accountId: string): StoredAccount {
    const account = this.state.accounts.find((a) => a.accountId === accountId);
    if (!account) {
      throw new AtmError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
    }
    return account;
  }

  private getTodayWithdrawn(accountId: string): number {
    const today = todayDayKey();
    const total = this.state.transactions
      .filter(
        (tx) =>
          tx.accountId === accountId &&
          (tx.type === 'withdrawal' || tx.type === 'quick_cash') &&
          toDayKey(tx.createdAt) === today,
      )
      .reduce((sum, tx) => sum + tx.amount, 0);
    return roundMoney(total);
  }

  private buildOverview(account: StoredAccount): AccountOverview {
    const accountTxs = this.state.transactions
      .filter((tx) => tx.accountId === account.accountId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const dailyWithdrawnToday = this.getTodayWithdrawn(account.accountId);
    const remainingDailyLimit = roundMoney(
      Math.max(0, DAILY_WITHDRAWAL_LIMIT_EGP - dailyWithdrawnToday),
    );

    return {
      accountId: account.accountId,
      maskedCard: account.maskedCard,
      holderNameEn: account.holderNameEn,
      holderNameAr: account.holderNameAr,
      accountType: account.accountType,
      currency: 'EGP',
      balance: roundMoney(account.balance),
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      dailyWithdrawnToday,
      remainingDailyLimit,
      isLocked: account.isLocked,
      totalTransactions: accountTxs.length,
      lastTransactionAt: accountTxs[0]?.createdAt ?? null,
    };
  }

  listPublicAccounts(): PublicAccountCard[] {
    return this.state.accounts.map((acc) => ({
      accountId: acc.accountId,
      maskedCard: acc.maskedCard,
      holderNameEn: acc.holderNameEn,
      holderNameAr: acc.holderNameAr,
      accountType: acc.accountType,
      isLocked: acc.isLocked,
      failedAttempts: acc.failedAttempts,
      maxAttempts: MAX_PIN_ATTEMPTS,
    }));
  }

  authenticatePin(accountId: string, pin: string): { token: string; account: AccountOverview } {
    if (typeof accountId !== 'string' || typeof pin !== 'string') {
      throw new AtmError(400, 'INVALID_INPUT', 'Account ID and PIN are required.');
    }

    const account = this.getAccountOrThrow(accountId.trim());

    if (account.isLocked) {
      throw new AtmError(
        423,
        'ACCOUNT_LOCKED',
        'Account is locked after 3 incorrect PIN attempts.',
        { attemptsRemaining: 0, isLocked: true },
      );
    }

    if (!/^\d{4}$/.test(pin)) {
      throw new AtmError(400, 'INVALID_PIN_FORMAT', 'PIN must be exactly 4 digits.', {
        attemptsRemaining: Math.max(0, MAX_PIN_ATTEMPTS - account.failedAttempts),
        isLocked: account.isLocked,
      });
    }

    const valid = verifyPinHash(pin, account.pinHash);
    if (!valid) {
      account.failedAttempts += 1;
      if (account.failedAttempts >= MAX_PIN_ATTEMPTS) {
        account.isLocked = true;
        account.lockedAt = new Date().toISOString();
      }
      this.persist();

      if (account.isLocked) {
        throw new AtmError(
          423,
          'ACCOUNT_LOCKED',
          'Account is locked after 3 incorrect PIN attempts.',
          { attemptsRemaining: 0, isLocked: true },
        );
      }

      const attemptsRemaining = MAX_PIN_ATTEMPTS - account.failedAttempts;
      throw new AtmError(401, 'INVALID_PIN', 'Incorrect PIN.', {
        attemptsRemaining,
        isLocked: false,
      });
    }

    account.failedAttempts = 0;
    account.lockedAt = null;
    this.persist();

    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    this.pruneExpiredSessions(now);
    this.sessions.set(token, {
      accountId: account.accountId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });

    return {
      token,
      account: this.buildOverview(account),
    };
  }

  unlockDemoAccount(accountId: string): PublicAccountCard {
    const account = this.getAccountOrThrow(accountId);
    account.isLocked = false;
    account.failedAttempts = 0;
    account.lockedAt = null;
    this.persist();

    return {
      accountId: account.accountId,
      maskedCard: account.maskedCard,
      holderNameEn: account.holderNameEn,
      holderNameAr: account.holderNameAr,
      accountType: account.accountType,
      isLocked: account.isLocked,
      failedAttempts: account.failedAttempts,
      maxAttempts: MAX_PIN_ATTEMPTS,
    };
  }

  verifySession(token: string): string {
    const now = Date.now();
    const record = this.sessions.get(token);
    if (!record) {
      throw new AtmError(401, 'UNAUTHORIZED', 'Session expired or invalid.');
    }
    if (now > record.expiresAt) {
      this.sessions.delete(token);
      throw new AtmError(401, 'SESSION_EXPIRED', 'Your ATM session has expired.');
    }
    const account = this.state.accounts.find((a) => a.accountId === record.accountId);
    if (!account) {
      this.sessions.delete(token);
      throw new AtmError(401, 'UNAUTHORIZED', 'Session account no longer exists.');
    }
    if (account.isLocked) {
      this.sessions.delete(token);
      throw new AtmError(423, 'ACCOUNT_LOCKED', 'Account is locked.');
    }
    return record.accountId;
  }

  revokeSession(token: string): void {
    this.sessions.delete(token);
  }

  getOverview(accountId: string): AccountOverview {
    const account = this.getAccountOrThrow(accountId);
    return this.buildOverview(account);
  }

  updateCardholderName(accountId: string, holderNameEn: unknown, holderNameAr: unknown): AccountOverview {
    if (typeof holderNameEn !== 'string' || typeof holderNameAr !== 'string') {
      throw new AtmError(400, 'INVALID_INPUT', 'Both cardholder names are required.');
    }

    const nameEn = holderNameEn.trim();
    const nameAr = holderNameAr.trim();
    if (!nameEn || !nameAr || nameEn.length > 40 || nameAr.length > 40) {
      throw new AtmError(400, 'INVALID_CARDHOLDER_NAME', 'Cardholder names must be between 1 and 40 characters.');
    }

    const account = this.getAccountOrThrow(accountId);
    account.holderNameEn = nameEn;
    account.holderNameAr = nameAr;
    this.persist();
    return this.buildOverview(account);
  }

  deposit(
    accountId: string,
    rawAmount: unknown,
  ): { account: AccountOverview; receipt: TransactionReceipt } {
    const amount = parseNumericAmount(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Deposit amount must be greater than zero.');
    }
    const cleanAmount = roundMoney(amount);
    if (cleanAmount <= 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Deposit amount must be greater than zero.');
    }
    if (cleanAmount > MAX_SINGLE_DEPOSIT_EGP) {
      throw new AtmError(
        400,
        'DEPOSIT_LIMIT_EXCEEDED',
        `Maximum single ATM deposit is ${MAX_SINGLE_DEPOSIT_EGP} EGP.`,
      );
    }

    const account = this.getAccountOrThrow(accountId);
    const balanceBefore = roundMoney(account.balance);
    const balanceAfter = roundMoney(balanceBefore + cleanAmount);
    account.balance = balanceAfter;

    const receipt: TransactionReceipt = {
      id: `tx-${crypto.randomUUID()}`,
      referenceCode: generateReferenceCode(),
      accountId: account.accountId,
      maskedCard: account.maskedCard,
      holderNameEn: account.holderNameEn,
      holderNameAr: account.holderNameAr,
      type: 'deposit',
      amount: cleanAmount,
      currency: 'EGP',
      balanceBefore,
      balanceAfter,
      dailyWithdrawnAfter: this.getTodayWithdrawn(account.accountId),
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-042',
      locationEn: 'Teyra Demo Terminal 02, Cairo',
      locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
      createdAt: new Date().toISOString(),
    };

    this.state.transactions.unshift(receipt);
    this.persist();

    return {
      account: this.buildOverview(account),
      receipt,
    };
  }

  withdraw(
    accountId: string,
    rawAmount: unknown,
    isQuickCash: boolean = false,
  ): { account: AccountOverview; receipt: TransactionReceipt } {
    const amount = parseNumericAmount(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Withdrawal amount must be greater than zero.');
    }
    const cleanAmount = roundMoney(amount);
    if (cleanAmount <= 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Withdrawal amount must be greater than zero.');
    }

    const account = this.getAccountOrThrow(accountId);
    const currentBalance = roundMoney(account.balance);

    if (cleanAmount > currentBalance) {
      throw new AtmError(400, 'INSUFFICIENT_FUNDS', 'Insufficient account balance.', {
        balance: currentBalance,
      });
    }

    const withdrawnToday = this.getTodayWithdrawn(account.accountId);
    const remainingLimit = roundMoney(Math.max(0, DAILY_WITHDRAWAL_LIMIT_EGP - withdrawnToday));

    if (withdrawnToday + cleanAmount > DAILY_WITHDRAWAL_LIMIT_EGP) {
      throw new AtmError(
        400,
        'DAILY_LIMIT_EXCEEDED',
        `Daily withdrawal limit of ${DAILY_WITHDRAWAL_LIMIT_EGP} EGP exceeded.`,
        { remainingDailyLimit: remainingLimit },
      );
    }

    const balanceAfter = roundMoney(currentBalance - cleanAmount);
    account.balance = balanceAfter;
    const txType: TransactionType = isQuickCash ? 'quick_cash' : 'withdrawal';
    const dailyWithdrawnAfter = roundMoney(withdrawnToday + cleanAmount);

    const receipt: TransactionReceipt = {
      id: `tx-${crypto.randomUUID()}`,
      referenceCode: generateReferenceCode(),
      accountId: account.accountId,
      maskedCard: account.maskedCard,
      holderNameEn: account.holderNameEn,
      holderNameAr: account.holderNameAr,
      type: txType,
      amount: cleanAmount,
      currency: 'EGP',
      balanceBefore: currentBalance,
      balanceAfter,
      dailyWithdrawnAfter,
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      terminalId: 'TYR-SIM-042',
      locationEn: 'Teyra Demo Terminal 02, Cairo',
      locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
      createdAt: new Date().toISOString(),
    };

    this.state.transactions.unshift(receipt);
    this.persist();

    return {
      account: this.buildOverview(account),
      receipt,
    };
  }

  changePin(accountId: string, currentPin: string, newPin: string, confirmPin: string): void {
    if (
      typeof currentPin !== 'string' ||
      typeof newPin !== 'string' ||
      typeof confirmPin !== 'string'
    ) {
      throw new AtmError(400, 'INVALID_INPUT', 'All PIN fields are required.');
    }

    const account = this.getAccountOrThrow(accountId);

    if (!/^\d{4}$/.test(currentPin)) {
      throw new AtmError(400, 'INVALID_PIN_FORMAT', 'Current PIN must be exactly 4 digits.');
    }

    if (!verifyPinHash(currentPin, account.pinHash)) {
      throw new AtmError(401, 'INVALID_CURRENT_PIN', 'Current PIN is incorrect.');
    }

    if (!/^\d{4}$/.test(newPin)) {
      throw new AtmError(400, 'INVALID_PIN_FORMAT', 'New PIN must be exactly 4 digits.');
    }

    if (newPin !== confirmPin) {
      throw new AtmError(400, 'PIN_MISMATCH', 'New PIN and confirmation do not match.');
    }

    if (newPin === currentPin) {
      throw new AtmError(400, 'SAME_PIN', 'New PIN must be different from your current PIN.');
    }

    account.pinHash = hashPin(newPin);
    this.persist();
  }

  getTransactions(accountId: string, typeFilter?: string, query?: string): TransactionReceipt[] {
    this.getAccountOrThrow(accountId);
    const normalizedQuery = query?.trim().toLowerCase() ?? '';

    return this.state.transactions
      .filter((tx) => tx.accountId === accountId)
      .filter((tx) => {
        if (!typeFilter || typeFilter === 'all') return true;
        return tx.type === typeFilter;
      })
      .filter((tx) => {
        if (!normalizedQuery) return true;
        return (
          tx.referenceCode.toLowerCase().includes(normalizedQuery) ||
          tx.terminalId.toLowerCase().includes(normalizedQuery) ||
          tx.amount.toString().includes(normalizedQuery) ||
          tx.locationEn.toLowerCase().includes(normalizedQuery) ||
          tx.locationAr.includes(normalizedQuery)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getTransactionById(accountId: string, txId: string): TransactionReceipt {
    const tx = this.state.transactions.find(
      (item) => item.id === txId && item.accountId === accountId,
    );
    if (!tx) {
      throw new AtmError(404, 'RECEIPT_NOT_FOUND', 'Transaction receipt not found.');
    }
    return tx;
  }

  getAccountSummary(accountId: string): AccountSummary {
    const account = this.getAccountOrThrow(accountId);
    const txs = this.state.transactions.filter((tx) => tx.accountId === accountId);

    let totalDeposited = 0;
    let totalStandardWithdrawals = 0;
    let totalQuickCash = 0;
    let depositCount = 0;
    let withdrawalCount = 0;
    let quickCashCount = 0;
    let largestDeposit = 0;
    let largestWithdrawal = 0;

    for (const tx of txs) {
      if (tx.type === 'deposit') {
        totalDeposited += tx.amount;
        depositCount += 1;
        if (tx.amount > largestDeposit) largestDeposit = tx.amount;
      } else if (tx.type === 'withdrawal') {
        totalStandardWithdrawals += tx.amount;
        withdrawalCount += 1;
        if (tx.amount > largestWithdrawal) largestWithdrawal = tx.amount;
      } else if (tx.type === 'quick_cash') {
        totalQuickCash += tx.amount;
        quickCashCount += 1;
        if (tx.amount > largestWithdrawal) largestWithdrawal = tx.amount;
      }
    }

    const totalWithdrawn = roundMoney(totalStandardWithdrawals + totalQuickCash);
    const totalVolume = totalDeposited + totalWithdrawn;
    const dailyWithdrawnToday = this.getTodayWithdrawn(accountId);

    const seriesMap = new Map<string, DailyCashFlowPoint>();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      seriesMap.set(key, { date: key, deposits: 0, withdrawals: 0 });
    }

    for (const tx of txs) {
      const key = toDayKey(tx.createdAt);
      const point = seriesMap.get(key);
      if (point) {
        if (tx.type === 'deposit') {
          point.deposits = roundMoney(point.deposits + tx.amount);
        } else {
          point.withdrawals = roundMoney(point.withdrawals + tx.amount);
        }
      }
    }

    return {
      accountId: account.accountId,
      balance: roundMoney(account.balance),
      totalDeposited: roundMoney(totalDeposited),
      totalWithdrawn,
      totalStandardWithdrawals: roundMoney(totalStandardWithdrawals),
      totalQuickCash: roundMoney(totalQuickCash),
      netCashFlow: roundMoney(totalDeposited - totalWithdrawn),
      transactionCount: txs.length,
      depositCount,
      withdrawalCount,
      quickCashCount,
      averageTransaction: txs.length > 0 ? roundMoney(totalVolume / txs.length) : 0,
      largestDeposit: roundMoney(largestDeposit),
      largestWithdrawal: roundMoney(largestWithdrawal),
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      dailyWithdrawnToday,
      remainingDailyLimit: roundMoney(Math.max(0, DAILY_WITHDRAWAL_LIMIT_EGP - dailyWithdrawnToday)),
      dailySeries: Array.from(seriesMap.values()),
    };
  }

  getCurrencyRates(): CurrencyRate[] {
    return CURRENCY_RATES;
  }

  convertCurrency(rawAmount: unknown, from: CurrencyCode, to: CurrencyCode): ConversionResult {
    const amount = parseNumericAmount(rawAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Amount must be zero or a positive number.');
    }

    const fromRate = CURRENCY_RATES.find((r) => r.code === from);
    const toRate = CURRENCY_RATES.find((r) => r.code === to);

    if (!fromRate || !toRate) {
      throw new AtmError(400, 'UNSUPPORTED_CURRENCY', 'Unsupported currency code.');
    }

    const amountInEgp = amount * fromRate.rateToEgp;
    const convertedAmount = roundMoney(amountInEgp / toRate.rateToEgp);
    const exchangeRate = Number((fromRate.rateToEgp / toRate.rateToEgp).toFixed(6));
    const inverseRate = Number((toRate.rateToEgp / fromRate.rateToEgp).toFixed(6));

    return {
      amount: roundMoney(amount),
      from,
      to,
      convertedAmount,
      exchangeRate,
      inverseRate,
      timestamp: new Date().toISOString(),
    };
  }
}

export const atmEngine = new AtmEngine();
