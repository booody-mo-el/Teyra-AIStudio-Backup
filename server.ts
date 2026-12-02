import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { AtmError, atmEngine } from './server/atmEngine.ts';
import type { CurrencyCode } from './src/types/atm.ts';

interface AuthenticatedRequest extends Request {
  accountId?: string;
  sessionToken?: string;
}

function resolvePort(): number {
  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0) return envPort;
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }
  return 3000;
}

const appDir = path.resolve(import.meta.dirname ?? process.cwd());
const distDir = path.resolve(appDir, 'dist');
const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
const hasDevCliFlag = process.argv.includes('--port') || process.argv.includes('--host');
const app = express();
const PORT = resolvePort();
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && !hasDevCliFlag && hasBuiltDist);

app.use(express.json({ limit: '64kb' }));
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  next();
});

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ errorCode: 'UNAUTHORIZED', message: 'Authentication required.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ errorCode: 'UNAUTHORIZED', message: 'Authentication required.' });
    return;
  }

  try {
    req.accountId = atmEngine.verifySession(token);
    req.sessionToken = token;
    next();
  } catch (err) {
    next(err);
  }
}

app.get('/api/health', (_req, res) => {
  if (!atmEngine.isReady()) {
    res.status(503).json({ status: 'unavailable', ready: false });
    return;
  }
  res.json({ status: 'ok', ready: true });
});

// Public login endpoints (no PINs or balances returned)
app.get('/api/auth/accounts', (_req, res) => {
  res.json({ accounts: atmEngine.listPublicAccounts() });
});

app.post('/api/auth/login', (req, res, next) => {
  try {
    const { accountId, pin } = req.body ?? {};
    const session = atmEngine.authenticatePin(accountId, pin);
    res.json(session);
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/unlock-demo', (req, res, next) => {
  try {
    const { accountId } = req.body ?? {};
    if (typeof accountId !== 'string' || !accountId.trim()) {
      throw new AtmError(400, 'INVALID_INPUT', 'Account ID is required.');
    }
    const account = atmEngine.unlockDemoAccount(accountId.trim());
    res.json({ account });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.sessionToken) {
    atmEngine.revokeSession(req.sessionToken);
  }
  res.json({ success: true });
});

// Protected account endpoints
app.get('/api/account/overview', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const overview = atmEngine.getOverview(req.accountId!);
    res.json({ account: overview });
  } catch (err) {
    next(err);
  }
});

app.get('/api/account/summary', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const summary = atmEngine.getAccountSummary(req.accountId!);
    res.json({ summary });
  } catch (err) {
    next(err);
  }
});

app.post('/api/account/change-pin', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const { currentPin, newPin, confirmPin } = req.body ?? {};
    atmEngine.changePin(req.accountId!, currentPin, newPin, confirmPin);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

app.post('/api/account/cardholder-name', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const { holderNameEn, holderNameAr } = req.body ?? {};
    const account = atmEngine.updateCardholderName(req.accountId!, holderNameEn, holderNameAr);
    res.json({ success: true, account });
  } catch (err) {
    next(err);
  }
});

// Protected financial transactions
app.post('/api/transactions/deposit', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const { amount } = req.body ?? {};
    const result = atmEngine.deposit(req.accountId!, amount);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

app.post('/api/transactions/withdraw', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const { amount, isQuickCash } = req.body ?? {};
    const result = atmEngine.withdraw(req.accountId!, amount, Boolean(isQuickCash));
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/transactions', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : undefined;
    const search = typeof req.query.q === 'string' ? req.query.q : undefined;
    const transactions = atmEngine.getTransactions(req.accountId!, typeFilter, search);
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
});

app.get('/api/transactions/:id', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const txId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const receipt = atmEngine.getTransactionById(req.accountId!, txId);
    res.json({ receipt });
  } catch (err) {
    next(err);
  }
});

// Currency rates & conversion
app.get('/api/currency/rates', requireAuth, (_req, res) => {
  res.json({ rates: atmEngine.getCurrencyRates() });
});

app.post('/api/currency/convert', requireAuth, (req, res, next) => {
  try {
    const { amount, from, to } = req.body ?? {};
    const result = atmEngine.convertCurrency(amount, from as CurrencyCode, to as CurrencyCode);
    res.json({ conversion: result });
  } catch (err) {
    next(err);
  }
});

// Return JSON 404 for unknown API routes so they never fall through to SPA HTML
app.use('/api', (_req, res) => {
  res.status(404).json({
    errorCode: 'NOT_FOUND',
    message: 'API endpoint not found.',
  });
});

// Global JSON error handler for API routes
app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AtmError) {
    res.status(err.status).json({
      errorCode: err.errorCode,
      message: err.message,
      ...(err.meta ?? {}),
    });
    return;
  }
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number; type?: string }).status === 400
  ) {
    res.status(400).json({
      errorCode: 'INVALID_INPUT',
      message: 'Malformed JSON request payload.',
    });
    return;
  }
  console.error('Unhandled API error:', err);
  res.status(500).json({
    errorCode: 'INTERNAL_ERROR',
    message: 'An unexpected banking terminal error occurred.',
  });
});

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Teyra ATM simulation server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
