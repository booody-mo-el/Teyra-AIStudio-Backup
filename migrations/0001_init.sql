-- Teyra ATM D1 Schema & Non-Destructive Initial Seed
-- Preserves existing accounts, PIN hashes, balances, failed attempts, lock state, and transactions.

CREATE TABLE IF NOT EXISTS accounts (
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
);

CREATE TABLE IF NOT EXISTS transactions (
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
);

CREATE INDEX IF NOT EXISTS idx_transactions_account_created
  ON transactions(account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(account_id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_account ON sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Preserve exact demo accounts and PIN hashes from data/atm-store.json (never overwrite existing rows)
INSERT OR IGNORE INTO accounts (
  account_id,
  masked_card,
  holder_name_en,
  holder_name_ar,
  account_type,
  pin_hash,
  balance,
  failed_attempts,
  is_locked,
  locked_at
) VALUES
  (
    '1001',
    '4532 •••• •••• 9904',
    'Yassin El-Masry',
    'ياسين المصري',
    'checking',
    'f23b93aba08635efe86fcf5838d413ea:74af95e6d355cca35a9845fc38e89971a2da683487fd5021e3ba66ee90663117b97d199f28d3b5a0491ca6b65bd50ef1d4dc2a63a5db5e716ea418ecc52a32de',
    85000,
    0,
    0,
    NULL
  ),
  (
    '1002',
    '5412 •••• •••• 3188',
    'Nadia Mansour',
    'نادية منصور',
    'savings',
    '035399b06b6efb96d0e34b86ba201de3:221863c152562d5a7b93b5a2893007925958ad9fc26ca7046b036bc95307aeea3067121bbf857f48af5550040b19d4df549af61cd0c940bad6153b88a9d8f1c2',
    142500,
    0,
    0,
    NULL
  );

-- Preserve exact seeded transaction history (never overwrite existing rows)
INSERT OR IGNORE INTO transactions (
  id,
  reference_code,
  account_id,
  masked_card,
  holder_name_en,
  holder_name_ar,
  type,
  amount,
  currency,
  balance_before,
  balance_after,
  daily_withdrawn_after,
  daily_limit,
  terminal_id,
  location_en,
  location_ar,
  created_at
) VALUES
  (
    'tx-seed-101',
    'TYR-1041-A82C',
    '1001',
    '4532 •••• •••• 9904',
    'Yassin El-Masry',
    'ياسين المصري',
    'deposit',
    45000,
    'EGP',
    35000,
    80000,
    0,
    30000,
    'TYR-SIM-042',
    'Teyra Demo Terminal 02, Cairo',
    'جهاز تييرا التجريبي ٠٢، القاهرة',
    '2026-11-25T10:15:00.000Z'
  ),
  (
    'tx-seed-102',
    'TYR-2094-F31D',
    '1001',
    '4532 •••• •••• 9904',
    'Yassin El-Masry',
    'ياسين المصري',
    'withdrawal',
    6000,
    'EGP',
    80000,
    74000,
    6000,
    30000,
    'TYR-SIM-019',
    'Teyra Demo Hub — Maadi, Cairo',
    'مركز تييرا التجريبي — المعادي، القاهرة',
    '2026-11-26T14:42:00.000Z'
  ),
  (
    'tx-seed-103',
    'TYR-3380-C90E',
    '1001',
    '4532 •••• •••• 9904',
    'Yassin El-Masry',
    'ياسين المصري',
    'quick_cash',
    2000,
    'EGP',
    74000,
    72000,
    2000,
    30000,
    'TYR-SIM-042',
    'Teyra Demo Terminal 02, Cairo',
    'جهاز تييرا التجريبي ٠٢، القاهرة',
    '2026-11-28T16:10:00.000Z'
  ),
  (
    'tx-seed-104',
    'TYR-4821-B12F',
    '1001',
    '4532 •••• •••• 9904',
    'Yassin El-Masry',
    'ياسين المصري',
    'deposit',
    15000,
    'EGP',
    72000,
    87000,
    0,
    30000,
    'TYR-SIM-008',
    'Teyra Demo Hub — New Cairo',
    'مركز تييرا التجريبي — القاهرة الجديدة',
    '2026-11-29T11:05:00.000Z'
  ),
  (
    'tx-seed-105',
    'TYR-5190-D44A',
    '1001',
    '4532 •••• •••• 9904',
    'Yassin El-Masry',
    'ياسين المصري',
    'quick_cash',
    2000,
    'EGP',
    87000,
    85000,
    2000,
    30000,
    'TYR-SIM-042',
    'Teyra Demo Terminal 02, Cairo',
    'جهاز تييرا التجريبي ٠٢، القاهرة',
    '2026-11-30T09:20:00.000Z'
  ),
  (
    'tx-seed-201',
    'TYR-6012-E77B',
    '1002',
    '5412 •••• •••• 3188',
    'Nadia Mansour',
    'نادية منصور',
    'deposit',
    25000,
    'EGP',
    117500,
    142500,
    0,
    30000,
    'TYR-SIM-011',
    'Teyra Demo Hub — Alexandria',
    'مركز تييرا التجريبي — الإسكندرية',
    '2026-11-27T13:30:00.000Z'
  );
