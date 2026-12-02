import crypto from 'node:crypto';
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
const SESSION_TTL_MS = 1000 * 60 * 60 * 4;

interface AccountRow {
  account_id: string;
  masked_card: string;
  holder_name_en: string;
  holder_name_ar: string;
  account_type: 'checking' | 'savings';
  pin_hash: string;
  balance: number;
  failed_attempts: number;
  is_locked: number;
  locked_at: string | null;
}

interface TransactionRow {
  id: string;
  reference_code: string;
  account_id: string;
  masked_card: string;
  holder_name_en: string;
  holder_name_ar: string;
  type: TransactionType;
  amount: number;
  currency: 'EGP';
  balance_before: number;
  balance_after: number;
  daily_withdrawn_after: number;
  daily_limit: number;
  terminal_id: string;
  location_en: string;
  location_ar: string;
  created_at: string;
}

interface SessionRow {
  token_hash: string;
  account_id: string;
  created_at: number;
  expires_at: number;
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

// Preserved exact PIN hashes from data/atm-store.json for initial non-destructive seeding only
const SEED_ACCOUNTS = [
  {
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    accountType: 'checking',
    pinHash:
      'f23b93aba08635efe86fcf5838d413ea:74af95e6d355cca35a9845fc38e89971a2da683487fd5021e3ba66ee90663117b97d199f28d3b5a0491ca6b65bd50ef1d4dc2a63a5db5e716ea418ecc52a32de',
    balance: 85000,
  },
  {
    accountId: '1002',
    maskedCard: '5412 •••• •••• 3188',
    holderNameEn: 'Nadia Mansour',
    holderNameAr: 'نادية منصور',
    accountType: 'savings',
    pinHash:
      '035399b06b6efb96d0e34b86ba201de3:221863c152562d5a7b93b5a2893007925958ad9fc26ca7046b036bc95307aeea3067121bbf857f48af5550040b19d4df549af61cd0c940bad6153b88a9d8f1c2',
    balance: 142500,
  },
] as const;

const SEED_TRANSACTIONS = [
  {
    id: 'tx-seed-101',
    referenceCode: 'TYR-1041-A82C',
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    type: 'deposit',
    amount: 45000,
    balanceBefore: 35000,
    balanceAfter: 80000,
    dailyWithdrawnAfter: 0,
    terminalId: 'TYR-SIM-042',
    locationEn: 'Teyra Demo Terminal 02, Cairo',
    locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
    createdAt: '2026-11-25T10:15:00.000Z',
  },
  {
    id: 'tx-seed-102',
    referenceCode: 'TYR-2094-F31D',
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    type: 'withdrawal',
    amount: 6000,
    balanceBefore: 80000,
    balanceAfter: 74000,
    dailyWithdrawnAfter: 6000,
    terminalId: 'TYR-SIM-019',
    locationEn: 'Teyra Demo Hub — Maadi, Cairo',
    locationAr: 'مركز تييرا التجريبي — المعادي، القاهرة',
    createdAt: '2026-11-26T14:42:00.000Z',
  },
  {
    id: 'tx-seed-103',
    referenceCode: 'TYR-3380-C90E',
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    type: 'quick_cash',
    amount: 2000,
    balanceBefore: 74000,
    balanceAfter: 72000,
    dailyWithdrawnAfter: 2000,
    terminalId: 'TYR-SIM-042',
    locationEn: 'Teyra Demo Terminal 02, Cairo',
    locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
    createdAt: '2026-11-28T16:10:00.000Z',
  },
  {
    id: 'tx-seed-104',
    referenceCode: 'TYR-4821-B12F',
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    type: 'deposit',
    amount: 15000,
    balanceBefore: 72000,
    balanceAfter: 87000,
    dailyWithdrawnAfter: 0,
    terminalId: 'TYR-SIM-008',
    locationEn: 'Teyra Demo Hub — New Cairo',
    locationAr: 'مركز تييرا التجريبي — القاهرة الجديدة',
    createdAt: '2026-11-29T11:05:00.000Z',
  },
  {
    id: 'tx-seed-105',
    referenceCode: 'TYR-5190-D44A',
    accountId: '1001',
    maskedCard: '4532 •••• •••• 9904',
    holderNameEn: 'Yassin El-Masry',
    holderNameAr: 'ياسين المصري',
    type: 'quick_cash',
    amount: 2000,
    balanceBefore: 87000,
    balanceAfter: 85000,
    dailyWithdrawnAfter: 2000,
    terminalId: 'TYR-SIM-042',
    locationEn: 'Teyra Demo Terminal 02, Cairo',
    locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
    createdAt: '2026-11-30T09:20:00.000Z',
  },
  {
    id: 'tx-seed-201',
    referenceCode: 'TYR-6012-E77B',
    accountId: '1002',
    maskedCard: '5412 •••• •••• 3188',
    holderNameEn: 'Nadia Mansour',
    holderNameAr: 'نادية منصور',
    type: 'deposit',
    amount: 25000,
    balanceBefore: 117500,
    balanceAfter: 142500,
    dailyWithdrawnAfter: 0,
    terminalId: 'TYR-SIM-011',
    locationEn: 'Teyra Demo Hub — Alexandria',
    locationAr: 'مركز تييرا التجريبي — الإسكندرية',
    createdAt: '2026-11-27T13:30:00.000Z',
  },
] as const;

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

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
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

function generateReferenceCode(): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = Date.now().toString().slice(-4);
  return `TYR-${stamp}-${rand}`;
}

function mapTransactionRow(row: TransactionRow): TransactionReceipt {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    accountId: row.account_id,
    maskedCard: row.masked_card,
    holderNameEn: row.holder_name_en,
    holderNameAr: row.holder_name_ar,
    type: row.type,
    amount: roundMoney(row.amount),
    currency: 'EGP',
    balanceBefore: roundMoney(row.balance_before),
    balanceAfter: roundMoney(row.balance_after),
    dailyWithdrawnAfter: roundMoney(row.daily_withdrawn_after),
    dailyLimit: roundMoney(row.daily_limit),
    terminalId: row.terminal_id,
    locationEn: row.location_en,
    locationAr: row.location_ar,
    createdAt: row.created_at,
  };
}

let initializedDbs = new WeakSet<D1Database>();
let initializingDbs = new WeakMap<D1Database, Promise<void>>();

export async function ensureSchemaAndSeed(db: D1Database): Promise<void> {
  if (initializedDbs.has(db)) return;
  const inflight = initializingDbs.get(db);
  if (inflight) {
    await inflight;
    return;
  }

  const promise = (async () => {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS accounts (
          account_id TEXT PRIMARY KEY,
          masked_card TEXT NOT NULL,
          holder_name_en TEXT NOT NULL,
          holder_name_ar TEXT NOT NULL,
          account_type TEXT NOT NULL CHECK (account_type IN ('checking', 'savings')),
          pin_hash TEXT NOT NULL,
          balance REAL NOT NULL,
          failed_attempts INTEGER NOT NULL DEFAULT 0,
          is_locked INTEGER NOT NULL DEFAULT 0,
          locked_at TEXT
        )`,
      )
      .run();

    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY,
          reference_code TEXT NOT NULL,
          account_id TEXT NOT NULL REFERENCES accounts(account_id),
          masked_card TEXT NOT NULL,
          holder_name_en TEXT NOT NULL,
          holder_name_ar TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'quick_cash')),
          amount REAL NOT NULL,
          currency TEXT NOT NULL DEFAULT 'EGP',
          balance_before REAL NOT NULL,
          balance_after REAL NOT NULL,
          daily_withdrawn_after REAL NOT NULL,
          daily_limit REAL NOT NULL,
          terminal_id TEXT NOT NULL,
          location_en TEXT NOT NULL,
          location_ar TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`,
      )
      .run();

    await db
      .prepare(
        `CREATE INDEX IF NOT EXISTS idx_transactions_account_created
         ON transactions(account_id, created_at DESC)`,
      )
      .run();

    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          account_id TEXT NOT NULL REFERENCES accounts(account_id),
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL
        )`,
      )
      .run();

    await db
      .prepare(`CREATE INDEX IF NOT EXISTS idx_sessions_account ON sessions(account_id)`)
      .run();

    await db
      .prepare(`CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)`)
      .run();

    // Non-destructive seed: only inserts initial demo accounts & transactions if accounts table is empty.
    const existing = await db.prepare('SELECT COUNT(*) AS count FROM accounts').first<{ count: number }>();
    if ((existing?.count ?? 0) === 0) {
      const statements: D1PreparedStatement[] = [];
      for (const acc of SEED_ACCOUNTS) {
        statements.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO accounts (
                account_id, masked_card, holder_name_en, holder_name_ar,
                account_type, pin_hash, balance, failed_attempts, is_locked, locked_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, NULL)`,
            )
            .bind(
              acc.accountId,
              acc.maskedCard,
              acc.holderNameEn,
              acc.holderNameAr,
              acc.accountType,
              acc.pinHash,
              acc.balance,
            ),
        );
      }

      for (const tx of SEED_TRANSACTIONS) {
        statements.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO transactions (
                id, reference_code, account_id, masked_card, holder_name_en, holder_name_ar,
                type, amount, currency, balance_before, balance_after,
                daily_withdrawn_after, daily_limit, terminal_id, location_en, location_ar, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'EGP', ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
              tx.id,
              tx.referenceCode,
              tx.accountId,
              tx.maskedCard,
              tx.holderNameEn,
              tx.holderNameAr,
              tx.type,
              tx.amount,
              tx.balanceBefore,
              tx.balanceAfter,
              tx.dailyWithdrawnAfter,
              DAILY_WITHDRAWAL_LIMIT_EGP,
              tx.terminalId,
              tx.locationEn,
              tx.locationAr,
              tx.createdAt,
            ),
        );
      }
      await db.batch(statements);
    }

    initializedDbs.add(db);
  })();

  initializingDbs.set(db, promise);
  try {
    await promise;
  } finally {
    initializingDbs.delete(db);
  }
}

export class D1AtmEngine {
  private db: D1Database;

  constructor(db: D1Database) {
    this.db = db;
  }

  private async ready(): Promise<void> {
    await ensureSchemaAndSeed(this.db);
  }

  private async getAccountOrThrow(accountId: string): Promise<AccountRow> {
    const account = await this.db
      .prepare('SELECT * FROM accounts WHERE account_id = ?')
      .bind(accountId)
      .first<AccountRow>();
    if (!account) {
      throw new AtmError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
    }
    return account;
  }

  private async getTodayWithdrawn(accountId: string): Promise<number> {
    const today = todayDayKey();
    const row = await this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM transactions
         WHERE account_id = ?
           AND type IN ('withdrawal', 'quick_cash')
           AND substr(created_at, 1, 10) = ?`,
      )
      .bind(accountId, today)
      .first<{ total: number }>();
    return roundMoney(Number(row?.total ?? 0));
  }

  private async buildOverview(account: AccountRow): Promise<AccountOverview> {
    const stats = await this.db
      .prepare(
        `SELECT COUNT(*) AS totalTransactions, MAX(created_at) AS lastTransactionAt
         FROM transactions
         WHERE account_id = ?`,
      )
      .bind(account.account_id)
      .first<{ totalTransactions: number; lastTransactionAt: string | null }>();

    const dailyWithdrawnToday = await this.getTodayWithdrawn(account.account_id);
    const remainingDailyLimit = roundMoney(
      Math.max(0, DAILY_WITHDRAWAL_LIMIT_EGP - dailyWithdrawnToday),
    );

    return {
      accountId: account.account_id,
      maskedCard: account.masked_card,
      holderNameEn: account.holder_name_en,
      holderNameAr: account.holder_name_ar,
      accountType: account.account_type,
      currency: 'EGP',
      balance: roundMoney(account.balance),
      dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
      dailyWithdrawnToday,
      remainingDailyLimit,
      isLocked: account.is_locked === 1,
      totalTransactions: Number(stats?.totalTransactions ?? 0),
      lastTransactionAt: stats?.lastTransactionAt ?? null,
    };
  }

  async isHealthy(): Promise<boolean> {
    await this.ready();
    const row = await this.db.prepare('SELECT COUNT(*) AS count FROM accounts').first<{ count: number }>();
    return (row?.count ?? 0) > 0;
  }

  async listPublicAccounts(): Promise<PublicAccountCard[]> {
    await this.ready();
    const result = await this.db
      .prepare(
        `SELECT account_id, masked_card, holder_name_en, holder_name_ar,
                account_type, is_locked, failed_attempts
         FROM accounts
         ORDER BY account_id ASC`,
      )
      .all<Omit<AccountRow, 'pin_hash' | 'balance' | 'locked_at'>>();

    return (result.results ?? []).map((acc) => ({
      accountId: acc.account_id,
      maskedCard: acc.masked_card,
      holderNameEn: acc.holder_name_en,
      holderNameAr: acc.holder_name_ar,
      accountType: acc.account_type,
      isLocked: acc.is_locked === 1,
      failedAttempts: Number(acc.failed_attempts ?? 0),
      maxAttempts: MAX_PIN_ATTEMPTS,
    }));
  }

  async authenticatePin(
    accountId: unknown,
    pin: unknown,
  ): Promise<{ token: string; account: AccountOverview }> {
    await this.ready();
    if (typeof accountId !== 'string' || typeof pin !== 'string') {
      throw new AtmError(400, 'INVALID_INPUT', 'Account ID and PIN are required.');
    }

    const account = await this.getAccountOrThrow(accountId.trim());

    if (account.is_locked === 1) {
      throw new AtmError(
        423,
        'ACCOUNT_LOCKED',
        'Account is locked after 3 incorrect PIN attempts.',
        { attemptsRemaining: 0, isLocked: true },
      );
    }

    if (!/^\d{4}$/.test(pin)) {
      throw new AtmError(400, 'INVALID_PIN_FORMAT', 'PIN must be exactly 4 digits.', {
        attemptsRemaining: Math.max(0, MAX_PIN_ATTEMPTS - account.failed_attempts),
        isLocked: false,
      });
    }

    const valid = verifyPinHash(pin, account.pin_hash);
    if (!valid) {
      const nextFailed = account.failed_attempts + 1;
      const lockedNow = nextFailed >= MAX_PIN_ATTEMPTS;
      const lockedAt = lockedNow ? new Date().toISOString() : null;

      if (lockedNow) {
        await this.db.batch([
          this.db
            .prepare(
              `UPDATE accounts
               SET failed_attempts = ?, is_locked = 1, locked_at = ?
               WHERE account_id = ?`,
            )
            .bind(nextFailed, lockedAt, account.account_id),
          this.db.prepare('DELETE FROM sessions WHERE account_id = ?').bind(account.account_id),
        ]);
        throw new AtmError(
          423,
          'ACCOUNT_LOCKED',
          'Account is locked after 3 incorrect PIN attempts.',
          { attemptsRemaining: 0, isLocked: true },
        );
      }

      await this.db
        .prepare('UPDATE accounts SET failed_attempts = ? WHERE account_id = ?')
        .bind(nextFailed, account.account_id)
        .run();

      const attemptsRemaining = MAX_PIN_ATTEMPTS - nextFailed;
      throw new AtmError(401, 'INVALID_PIN', 'Incorrect PIN.', {
        attemptsRemaining,
        isLocked: false,
      });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(token);
    const now = Date.now();
    const expiresAt = now + SESSION_TTL_MS;

    await this.db.batch([
      this.db
        .prepare('UPDATE accounts SET failed_attempts = 0, locked_at = NULL WHERE account_id = ?')
        .bind(account.account_id),
      this.db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
      this.db
        .prepare(
          'INSERT INTO sessions (token_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
        )
        .bind(tokenHash, account.account_id, now, expiresAt),
    ]);

    const refreshedAccount: AccountRow = {
      ...account,
      failed_attempts: 0,
      locked_at: null,
    };

    return {
      token,
      account: await this.buildOverview(refreshedAccount),
    };
  }

  async unlockDemoAccount(accountId: string): Promise<PublicAccountCard> {
    await this.ready();
    const account = await this.getAccountOrThrow(accountId);
    await this.db
      .prepare('UPDATE accounts SET is_locked = 0, failed_attempts = 0, locked_at = NULL WHERE account_id = ?')
      .bind(account.account_id)
      .run();

    return {
      accountId: account.account_id,
      maskedCard: account.masked_card,
      holderNameEn: account.holder_name_en,
      holderNameAr: account.holder_name_ar,
      accountType: account.account_type,
      isLocked: false,
      failedAttempts: 0,
      maxAttempts: MAX_PIN_ATTEMPTS,
    };
  }

  async verifySession(token: string): Promise<string> {
    await this.ready();
    const tokenHash = hashSessionToken(token);
    const now = Date.now();
    const record = await this.db
      .prepare('SELECT token_hash, account_id, created_at, expires_at FROM sessions WHERE token_hash = ?')
      .bind(tokenHash)
      .first<SessionRow>();

    if (!record) {
      throw new AtmError(401, 'UNAUTHORIZED', 'Session expired or invalid.');
    }

    if (now > record.expires_at) {
      await this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      throw new AtmError(401, 'SESSION_EXPIRED', 'Your ATM session has expired.');
    }

    const account = await this.db
      .prepare('SELECT account_id, is_locked FROM accounts WHERE account_id = ?')
      .bind(record.account_id)
      .first<{ account_id: string; is_locked: number }>();

    if (!account) {
      await this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      throw new AtmError(401, 'UNAUTHORIZED', 'Session account no longer exists.');
    }

    if (account.is_locked === 1) {
      await this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      throw new AtmError(423, 'ACCOUNT_LOCKED', 'Account is locked.');
    }

    return account.account_id;
  }

  async revokeSession(token: string): Promise<void> {
    await this.ready();
    const tokenHash = hashSessionToken(token);
    await this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }

  async getOverview(accountId: string): Promise<AccountOverview> {
    await this.ready();
    const account = await this.getAccountOrThrow(accountId);
    return this.buildOverview(account);
  }

  async updateCardholderName(
    accountId: string,
    rawHolderNameEn: unknown,
    rawHolderNameAr: unknown,
  ): Promise<AccountOverview> {
    await this.ready();
    const holderNameEn = typeof rawHolderNameEn === 'string' ? rawHolderNameEn.trim() : '';
    const holderNameAr = typeof rawHolderNameAr === 'string' ? rawHolderNameAr.trim() : '';
    if (!holderNameEn || !holderNameAr || holderNameEn.length > 40 || holderNameAr.length > 40) {
      throw new AtmError(400, 'INVALID_INPUT', 'Enter valid English and Arabic cardholder names (1–40 characters).');
    }
    await this.getAccountOrThrow(accountId);
    await this.db.prepare(
      'UPDATE accounts SET holder_name_en = ?, holder_name_ar = ? WHERE account_id = ?',
    ).bind(holderNameEn, holderNameAr, accountId).run();
    const updatedAccount = await this.getAccountOrThrow(accountId);
    return this.buildOverview(updatedAccount);
  }


  async deposit(
    accountId: string,
    rawAmount: unknown,
  ): Promise<{ account: AccountOverview; receipt: TransactionReceipt }> {
    await this.ready();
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

    const account = await this.getAccountOrThrow(accountId);
    const balanceBefore = roundMoney(account.balance);
    const balanceAfter = roundMoney(balanceBefore + cleanAmount);
    const dailyWithdrawnAfter = await this.getTodayWithdrawn(account.account_id);
    const receiptId = `tx-${crypto.randomUUID()}`;
    const referenceCode = generateReferenceCode();
    const createdAt = new Date().toISOString();

    const batchRes = await this.db.batch([
      this.db
        .prepare(
          `INSERT INTO transactions (
            id, reference_code, account_id, masked_card, holder_name_en, holder_name_ar,
            type, amount, currency, balance_before, balance_after,
            daily_withdrawn_after, daily_limit, terminal_id, location_en, location_ar, created_at
          )
          SELECT ?, ?, account_id, masked_card, holder_name_en, holder_name_ar,
                 'deposit', ?, 'EGP', balance, ROUND(balance + ?, 2),
                 ?, ?, 'TYR-SIM-042', 'Teyra Demo Terminal 02, Cairo', 'جهاز تييرا التجريبي ٠٢، القاهرة', ?
          FROM accounts
          WHERE account_id = ? AND is_locked = 0`,
        )
        .bind(
          receiptId,
          referenceCode,
          cleanAmount,
          cleanAmount,
          dailyWithdrawnAfter,
          DAILY_WITHDRAWAL_LIMIT_EGP,
          createdAt,
          account.account_id,
        ),
      this.db
        .prepare('UPDATE accounts SET balance = ROUND(balance + ?, 2) WHERE account_id = ? AND is_locked = 0')
        .bind(cleanAmount, account.account_id),
    ]);

    if ((batchRes[1]?.meta?.changes ?? 0) !== 1) {
      throw new AtmError(423, 'ACCOUNT_LOCKED', 'Account is locked.');
    }

    const receiptRow = await this.db
      .prepare('SELECT * FROM transactions WHERE id = ? AND account_id = ?')
      .bind(receiptId, account.account_id)
      .first<TransactionRow>();

    const updatedAccount = await this.getAccountOrThrow(account.account_id);

    const receipt: TransactionReceipt = receiptRow
      ? mapTransactionRow(receiptRow)
      : {
          id: receiptId,
          referenceCode,
          accountId: account.account_id,
          maskedCard: account.masked_card,
          holderNameEn: account.holder_name_en,
          holderNameAr: account.holder_name_ar,
          type: 'deposit',
          amount: cleanAmount,
          currency: 'EGP',
          balanceBefore,
          balanceAfter,
          dailyWithdrawnAfter,
          dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
          terminalId: 'TYR-SIM-042',
          locationEn: 'Teyra Demo Terminal 02, Cairo',
          locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
          createdAt,
        };

    return {
      account: await this.buildOverview(updatedAccount),
      receipt,
    };
  }

  async withdraw(
    accountId: string,
    rawAmount: unknown,
    isQuickCash: boolean = false,
  ): Promise<{ account: AccountOverview; receipt: TransactionReceipt }> {
    await this.ready();
    const amount = parseNumericAmount(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Withdrawal amount must be greater than zero.');
    }
    const cleanAmount = roundMoney(amount);
    if (cleanAmount <= 0) {
      throw new AtmError(400, 'INVALID_AMOUNT', 'Withdrawal amount must be greater than zero.');
    }

    const account = await this.getAccountOrThrow(accountId);
    const currentBalance = roundMoney(account.balance);

    if (cleanAmount > currentBalance) {
      throw new AtmError(400, 'INSUFFICIENT_FUNDS', 'Insufficient account balance.', {
        balance: currentBalance,
      });
    }

    const withdrawnToday = await this.getTodayWithdrawn(account.account_id);
    const remainingLimit = roundMoney(Math.max(0, DAILY_WITHDRAWAL_LIMIT_EGP - withdrawnToday));

    if (withdrawnToday + cleanAmount > DAILY_WITHDRAWAL_LIMIT_EGP) {
      throw new AtmError(
        400,
        'DAILY_LIMIT_EXCEEDED',
        `Daily withdrawal limit of ${DAILY_WITHDRAWAL_LIMIT_EGP} EGP exceeded.`,
        { remainingDailyLimit: remainingLimit },
      );
    }

    const txType: TransactionType = isQuickCash ? 'quick_cash' : 'withdrawal';
    const dailyWithdrawnAfter = roundMoney(withdrawnToday + cleanAmount);
    const receiptId = `tx-${crypto.randomUUID()}`;
    const referenceCode = generateReferenceCode();
    const createdAt = new Date().toISOString();

    const batchRes = await this.db.batch([
      this.db
        .prepare(
          `INSERT INTO transactions (
            id, reference_code, account_id, masked_card, holder_name_en, holder_name_ar,
            type, amount, currency, balance_before, balance_after,
            daily_withdrawn_after, daily_limit, terminal_id, location_en, location_ar, created_at
          )
          SELECT ?, ?, account_id, masked_card, holder_name_en, holder_name_ar,
                 ?, ?, 'EGP', balance, ROUND(balance - ?, 2),
                 ?, ?, 'TYR-SIM-042', 'Teyra Demo Terminal 02, Cairo', 'جهاز تييرا التجريبي ٠٢، القاهرة', ?
          FROM accounts
          WHERE account_id = ? AND is_locked = 0 AND balance >= ?`,
        )
        .bind(
          receiptId,
          referenceCode,
          txType,
          cleanAmount,
          cleanAmount,
          dailyWithdrawnAfter,
          DAILY_WITHDRAWAL_LIMIT_EGP,
          createdAt,
          account.account_id,
          cleanAmount,
        ),
      this.db
        .prepare(
          `UPDATE accounts
           SET balance = ROUND(balance - ?, 2)
           WHERE account_id = ? AND is_locked = 0 AND balance >= ?`,
        )
        .bind(cleanAmount, account.account_id, cleanAmount),
    ]);

    if ((batchRes[1]?.meta?.changes ?? 0) !== 1) {
      throw new AtmError(400, 'INSUFFICIENT_FUNDS', 'Insufficient account balance.', {
        balance: currentBalance,
      });
    }

    const receiptRow = await this.db
      .prepare('SELECT * FROM transactions WHERE id = ? AND account_id = ?')
      .bind(receiptId, account.account_id)
      .first<TransactionRow>();

    const updatedAccount = await this.getAccountOrThrow(account.account_id);

    const receipt: TransactionReceipt = receiptRow
      ? mapTransactionRow(receiptRow)
      : {
          id: receiptId,
          referenceCode,
          accountId: account.account_id,
          maskedCard: account.masked_card,
          holderNameEn: account.holder_name_en,
          holderNameAr: account.holder_name_ar,
          type: txType,
          amount: cleanAmount,
          currency: 'EGP',
          balanceBefore: currentBalance,
          balanceAfter: roundMoney(currentBalance - cleanAmount),
          dailyWithdrawnAfter,
          dailyLimit: DAILY_WITHDRAWAL_LIMIT_EGP,
          terminalId: 'TYR-SIM-042',
          locationEn: 'Teyra Demo Terminal 02, Cairo',
          locationAr: 'جهاز تييرا التجريبي ٠٢، القاهرة',
          createdAt,
        };

    return {
      account: await this.buildOverview(updatedAccount),
      receipt,
    };
  }

  async changePin(
    accountId: string,
    currentPin: unknown,
    newPin: unknown,
    confirmPin: unknown,
  ): Promise<void> {
    await this.ready();
    if (
      typeof currentPin !== 'string' ||
      typeof newPin !== 'string' ||
      typeof confirmPin !== 'string'
    ) {
      throw new AtmError(400, 'INVALID_INPUT', 'All PIN fields are required.');
    }

    const account = await this.getAccountOrThrow(accountId);

    if (!/^\d{4}$/.test(currentPin)) {
      throw new AtmError(400, 'INVALID_PIN_FORMAT', 'Current PIN must be exactly 4 digits.');
    }

    if (!verifyPinHash(currentPin, account.pin_hash)) {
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

    const nextHash = hashPin(newPin);
    await this.db
      .prepare('UPDATE accounts SET pin_hash = ? WHERE account_id = ?')
      .bind(nextHash, account.account_id)
      .run();
  }

  async changeAccountPinAsAdmin(accountId: unknown, newPin: unknown): Promise<void> {
    await this.ready();
    if (typeof accountId !== 'string' || !accountId.trim()) {
      throw new AtmError(400, 'INVALID_INPUT', 'Account ID is required.');
    }
    if (typeof newPin !== 'string' || !/^\d{4}$/.test(newPin)) {
      throw new AtmError(400, 'INVALID_PIN_FORMAT', 'New PIN must be exactly 4 digits.');
    }
    const account = await this.getAccountOrThrow(accountId.trim());
    const nextHash = hashPin(newPin);
    await this.db
      .prepare('UPDATE accounts SET pin_hash = ?, failed_attempts = 0, is_locked = 0, locked_at = NULL WHERE account_id = ?')
      .bind(nextHash, account.account_id)
      .run();
    await this.db.prepare('DELETE FROM sessions WHERE account_id = ?').bind(account.account_id).run();
  }

  async getTransactions(
    accountId: string,
    typeFilter?: string,
    query?: string,
  ): Promise<TransactionReceipt[]> {
    await this.ready();
    await this.getAccountOrThrow(accountId);

    const hasTypeFilter = Boolean(typeFilter && typeFilter !== 'all');
    const sql = hasTypeFilter
      ? 'SELECT * FROM transactions WHERE account_id = ? AND type = ? ORDER BY created_at DESC'
      : 'SELECT * FROM transactions WHERE account_id = ? ORDER BY created_at DESC';

    const stmt = hasTypeFilter
      ? this.db.prepare(sql).bind(accountId, typeFilter)
      : this.db.prepare(sql).bind(accountId);

    const rows = (await stmt.all<TransactionRow>()).results ?? [];
    const normalizedQuery = query?.trim().toLowerCase() ?? '';

    return rows
      .map(mapTransactionRow)
      .filter((tx) => {
        if (!normalizedQuery) return true;
        return (
          tx.referenceCode.toLowerCase().includes(normalizedQuery) ||
          tx.terminalId.toLowerCase().includes(normalizedQuery) ||
          tx.amount.toString().includes(normalizedQuery) ||
          tx.locationEn.toLowerCase().includes(normalizedQuery) ||
          tx.locationAr.includes(normalizedQuery)
        );
      });
  }

  async getTransactionById(accountId: string, txId: string): Promise<TransactionReceipt> {
    await this.ready();
    const row = await this.db
      .prepare('SELECT * FROM transactions WHERE id = ? AND account_id = ?')
      .bind(txId, accountId)
      .first<TransactionRow>();
    if (!row) {
      throw new AtmError(404, 'RECEIPT_NOT_FOUND', 'Transaction receipt not found.');
    }
    return mapTransactionRow(row);
  }

  async getAccountSummary(accountId: string): Promise<AccountSummary> {
    await this.ready();
    const account = await this.getAccountOrThrow(accountId);
    const txs = (
      await this.db
        .prepare('SELECT * FROM transactions WHERE account_id = ?')
        .bind(accountId)
        .all<TransactionRow>()
    ).results ?? [];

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
    const dailyWithdrawnToday = await this.getTodayWithdrawn(accountId);

    const seriesMap = new Map<string, DailyCashFlowPoint>();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      seriesMap.set(key, { date: key, deposits: 0, withdrawals: 0 });
    }

    for (const tx of txs) {
      const key = toDayKey(tx.created_at);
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
      accountId: account.account_id,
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
