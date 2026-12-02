import type { CurrencyCode } from '../src/types/atm.ts';
import { AtmError, D1AtmEngine } from './d1Engine.ts';

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ALLOWED_ORIGINS?: string;
}

const MAX_JSON_BODY_BYTES = 64 * 1024;

function resolveAllowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;

  try {
    const requestOrigin = new URL(request.url).origin;
    if (origin === requestOrigin) return origin;
  } catch {
    return null;
  }

  const configured = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return configured.includes(origin) ? origin : null;
}

function apiHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
  });

  const allowedOrigin = resolveAllowedOrigin(request, env);
  if (allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    headers.set('Access-Control-Max-Age', '86400');
  }

  return headers;
}

function jsonResponse(
  request: Request,
  env: Env,
  status: number,
  body: Record<string, unknown>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: apiHeaders(request, env),
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    throw new AtmError(413, 'INVALID_INPUT', 'Request payload too large.');
  }

  const rawText = await request.text();
  if (new TextEncoder().encode(rawText).byteLength > MAX_JSON_BODY_BYTES) {
    throw new AtmError(413, 'INVALID_INPUT', 'Request payload too large.');
  }
  if (!rawText.trim()) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new AtmError(400, 'INVALID_INPUT', 'Malformed JSON request payload.');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new AtmError(400, 'INVALID_INPUT', 'JSON request body must be an object.');
  }
  return parsed as Record<string, unknown>;
}

async function requireAuth(
  request: Request,
  engine: D1AtmEngine,
): Promise<{ accountId: string; sessionToken: string }> {
  const header = request.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    throw new AtmError(401, 'UNAUTHORIZED', 'Authentication required.');
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new AtmError(401, 'UNAUTHORIZED', 'Authentication required.');
  }

  const accountId = await engine.verifySession(token);
  return { accountId, sessionToken: token };
}

async function handleApiRequest(request: Request, env: Env, url: URL): Promise<Response> {
  const method = request.method.toUpperCase();
  const pathname = url.pathname;

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: apiHeaders(request, env),
    });
  }

  if (!env.DB) {
    return jsonResponse(request, env, 503, {
      errorCode: 'BACKEND_UNAVAILABLE',
      message: 'D1 database binding (DB) is not configured.',
    });
  }

  const engine = new D1AtmEngine(env.DB);

  try {
    if (method === 'GET' && pathname === '/api/health') {
      const ready = await engine.isHealthy();
      if (!ready) {
        return jsonResponse(request, env, 503, { status: 'unavailable', ready: false });
      }
      return jsonResponse(request, env, 200, { status: 'ok', ready: true, runtime: 'cloudflare-workers' });
    }

    // Public login endpoints
    if (method === 'GET' && pathname === '/api/auth/accounts') {
      const accounts = await engine.listPublicAccounts();
      return jsonResponse(request, env, 200, { accounts });
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(request);
      const session = await engine.authenticatePin(body.accountId, body.pin);
      return jsonResponse(request, env, 200, session);
    }

    if (method === 'POST' && pathname === '/api/auth/unlock-demo') {
      const body = await readJsonBody(request);
      if (typeof body.accountId !== 'string' || !body.accountId.trim()) {
        throw new AtmError(400, 'INVALID_INPUT', 'Account ID is required.');
      }
      const account = await engine.unlockDemoAccount(body.accountId.trim());
      return jsonResponse(request, env, 200, { account });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const { sessionToken } = await requireAuth(request, engine);
      await engine.revokeSession(sessionToken);
      return jsonResponse(request, env, 200, { success: true });
    }

    // Protected account endpoints
    if (method === 'GET' && pathname === '/api/account/overview') {
      const { accountId } = await requireAuth(request, engine);
      const account = await engine.getOverview(accountId);
      return jsonResponse(request, env, 200, { account });
    }

    if (method === 'GET' && pathname === '/api/account/summary') {
      const { accountId } = await requireAuth(request, engine);
      const summary = await engine.getAccountSummary(accountId);
      return jsonResponse(request, env, 200, { summary });
    }

    if (method === 'POST' && pathname === '/api/account/cardholder-name') {
      const { accountId } = await requireAuth(request, engine);
      const body = await readJsonBody(request);
      const account = await engine.updateCardholderName(accountId, body.holderNameEn, body.holderNameAr);
      return jsonResponse(request, env, 200, { success: true, account });
    }

    if (method === 'POST' && pathname === '/api/account/change-pin') {
      const { accountId } = await requireAuth(request, engine);
      const body = await readJsonBody(request);
      await engine.changePin(accountId, body.currentPin, body.newPin, body.confirmPin);
      return jsonResponse(request, env, 200, { success: true });
    }

    // Protected financial transactions
    if (method === 'POST' && pathname === '/api/transactions/deposit') {
      const { accountId } = await requireAuth(request, engine);
      const body = await readJsonBody(request);
      const result = await engine.deposit(accountId, body.amount);
      return jsonResponse(request, env, 201, result);
    }

    if (method === 'POST' && pathname === '/api/transactions/withdraw') {
      const { accountId } = await requireAuth(request, engine);
      const body = await readJsonBody(request);
      const result = await engine.withdraw(accountId, body.amount, Boolean(body.isQuickCash));
      return jsonResponse(request, env, 201, result);
    }

    if (method === 'GET' && pathname === '/api/transactions') {
      const { accountId } = await requireAuth(request, engine);
      const typeFilter = url.searchParams.get('type') ?? undefined;
      const search = url.searchParams.get('q') ?? undefined;
      const transactions = await engine.getTransactions(accountId, typeFilter, search);
      return jsonResponse(request, env, 200, { transactions });
    }

    if (method === 'GET' && pathname.startsWith('/api/transactions/')) {
      const { accountId } = await requireAuth(request, engine);
      const encodedId = pathname.slice('/api/transactions/'.length);
      if (!encodedId || encodedId.includes('/')) {
        return jsonResponse(request, env, 404, {
          errorCode: 'NOT_FOUND',
          message: 'API endpoint not found.',
        });
      }
      let txId = encodedId;
      try {
        txId = decodeURIComponent(encodedId);
      } catch {
        throw new AtmError(400, 'INVALID_INPUT', 'Invalid receipt identifier.');
      }
      const receipt = await engine.getTransactionById(accountId, txId);
      return jsonResponse(request, env, 200, { receipt });
    }

    // Currency rates & conversion
    if (method === 'GET' && pathname === '/api/currency/rates') {
      await requireAuth(request, engine);
      return jsonResponse(request, env, 200, { rates: engine.getCurrencyRates() });
    }

    if (method === 'POST' && pathname === '/api/currency/convert') {
      await requireAuth(request, engine);
      const body = await readJsonBody(request);
      const conversion = engine.convertCurrency(
        body.amount,
        body.from as CurrencyCode,
        body.to as CurrencyCode,
      );
      return jsonResponse(request, env, 200, { conversion });
    }

    return jsonResponse(request, env, 404, {
      errorCode: 'NOT_FOUND',
      message: 'API endpoint not found.',
    });
  } catch (err) {
    if (err instanceof AtmError) {
      return jsonResponse(request, env, err.status, {
        errorCode: err.errorCode,
        message: err.message,
        ...(err.meta ?? {}),
      });
    }
    console.error('Unhandled Worker API error:', err);
    return jsonResponse(request, env, 500, {
      errorCode: 'INTERNAL_ERROR',
      message: 'An unexpected banking terminal error occurred.',
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env, url);
    }
    if (!env.ASSETS) {
      return new Response('Static assets binding (ASSETS) is not configured.', { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
