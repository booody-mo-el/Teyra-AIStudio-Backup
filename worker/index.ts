import type { CurrencyCode } from '../src/types/atm.ts';
import { AtmError, D1AtmEngine } from './d1Engine.ts';

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ALLOWED_ORIGINS?: string;
  /** Set with `wrangler secret put ADMIN_ACCESS_KEY`; never expose this value in client code. */
  ADMIN_ACCESS_KEY?: string;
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

async function ensureAuditTable(db: D1Database): Promise<void> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    occurred_at TEXT NOT NULL,
    actor_account_id TEXT,
    method TEXT NOT NULL,
    action TEXT NOT NULL,
    status INTEGER NOT NULL,
    details_json TEXT NOT NULL
  )`).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_audit_logs_occurred_at ON audit_logs(occurred_at DESC)').run();
}

function safeAuditBody(body: Record<string, unknown>): Record<string, unknown> {
  const blocked = /pin|password|token|secret|authorization|credential/i;
  return Object.fromEntries(Object.entries(body).filter(([key]) => !blocked.test(key)));
}

async function captureCardholderBefore(
  request: Request,
  env: Env,
): Promise<{ holder_name_en: string; holder_name_ar: string } | null> {
  if (new URL(request.url).pathname !== '/api/account/cardholder-name' || !env.DB) return null;
  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    const token = auth.slice(7).trim();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    const tokenHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    const session = await env.DB.prepare(
      'SELECT account_id FROM sessions WHERE token_hash = ? AND expires_at > ?'
    ).bind(tokenHash, Date.now()).first<{ account_id: string }>();
    if (!session) return null;
    return await env.DB.prepare(
      'SELECT holder_name_en, holder_name_ar FROM accounts WHERE account_id = ?'
    ).bind(session.account_id).first<{ holder_name_en: string; holder_name_ar: string }>();
  } catch {
    return null;
  }
}

async function auditApiRequest(request: Request, response: Response, env: Env, beforeHolder: { holder_name_en: string; holder_name_ar: string } | null): Promise<void> {
  if (!env.DB || request.method.toUpperCase() === 'OPTIONS') return;
  const url = new URL(request.url);
  if (url.pathname === '/api/admin/audit-logs') return;

  try {
    await ensureAuditTable(env.DB);
    let body: Record<string, unknown> = {};
    if (['POST', 'PUT', 'PATCH'].includes(request.method.toUpperCase())) {
      try {
        const parsed: unknown = await request.clone().json();
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          body = parsed as Record<string, unknown>;
        }
      } catch {
        body = {};
      }
    }

    const isAdminPinChange = url.pathname === '/api/admin/change-pin';
    let actorAccountId = isAdminPinChange ? null : (typeof body.accountId === 'string' ? body.accountId : null);
    const auth = request.headers.get('Authorization');
    if (!actorAccountId && auth?.startsWith('Bearer ')) {
      const token = auth.slice(7).trim();
      if (token) {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
        const tokenHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
        const session = await env.DB.prepare(
          'SELECT account_id FROM sessions WHERE token_hash = ? AND expires_at > ?'
        ).bind(tokenHash, Date.now()).first<{ account_id: string }>();
        actorAccountId = session?.account_id ?? null;
      }
    }

    const action = url.pathname.replace(/^\/api\//, '').slice(0, 180);
    const details: Record<string, unknown> = { input: safeAuditBody(body) };
    if (isAdminPinChange) {
      details.targetAccountId = typeof body.accountId === 'string' ? body.accountId : null;
      details.pinChanged = response.ok;
      details.note = 'PIN value is intentionally never stored in audit logs.';
    }
    if (url.pathname === '/api/account/cardholder-name') {
      details.before = beforeHolder ? {
        holderNameEn: beforeHolder.holder_name_en,
        holderNameAr: beforeHolder.holder_name_ar,
      } : null;
      details.after = response.ok ? {
        holderNameEn: typeof body.holderNameEn === 'string' ? body.holderNameEn : null,
        holderNameAr: typeof body.holderNameAr === 'string' ? body.holderNameAr : null,
      } : null;
    }
    await env.DB.prepare(
      'INSERT INTO audit_logs (occurred_at, actor_account_id, method, action, status, details_json) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(new Date().toISOString(), actorAccountId, request.method.toUpperCase(), action, response.status, JSON.stringify(details)).run();
  } catch (error) {
    // Audit failures must be visible to server operators but must not expose details to end users.
    console.error('Audit logging failed:', error);
  }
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

    if (method === 'POST' && pathname === '/api/admin/change-pin') {
      if (!env.ADMIN_ACCESS_KEY) {
        throw new AtmError(503, 'ADMIN_NOT_CONFIGURED', 'Admin access is not configured on the server.');
      }
      const header = request.headers.get('Authorization') ?? '';
      if (header !== `Bearer ${env.ADMIN_ACCESS_KEY}`) {
        throw new AtmError(401, 'UNAUTHORIZED', 'Admin authentication required.');
      }
      const body = await readJsonBody(request);
      await engine.changeAccountPinAsAdmin(body.accountId, body.newPin);
      return jsonResponse(request, env, 200, { success: true });
    }

    // Admin-only audit viewer. Configure ADMIN_ACCESS_KEY as a Worker secret.
    if (method === 'GET' && pathname === '/api/admin/audit-logs') {
      if (!env.ADMIN_ACCESS_KEY) {
        throw new AtmError(503, 'ADMIN_NOT_CONFIGURED', 'Admin access is not configured on the server.');
      }
      const header = request.headers.get('Authorization') ?? '';
      if (header !== `Bearer ${env.ADMIN_ACCESS_KEY}`) {
        throw new AtmError(401, 'UNAUTHORIZED', 'Admin authentication required.');
      }
      await ensureAuditTable(env.DB);
      const result = await env.DB.prepare(
        'SELECT id, occurred_at, actor_account_id, method, action, status, details_json FROM audit_logs ORDER BY id DESC LIMIT 500'
      ).all<{ id: number; occurred_at: string; actor_account_id: string | null; method: string; action: string; status: number; details_json: string }>();
      const logs = (result.results ?? []).map((row) => ({
        id: row.id,
        occurredAt: row.occurred_at,
        actorAccountId: row.actor_account_id,
        method: row.method,
        action: row.action,
        status: row.status,
        details: JSON.parse(row.details_json),
      }));
      return jsonResponse(request, env, 200, { logs });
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
      // PIN changes are disabled for regular users. Use the separately protected admin workflow.
      throw new AtmError(403, 'ADMIN_REQUIRED', 'Only an administrator can change account PINs.');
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
      const auditRequest = request.clone();
      const beforeHolder = await captureCardholderBefore(request, env);
      const response = await handleApiRequest(request, env, url);
      await auditApiRequest(auditRequest, response, env, beforeHolder);
      return response;
    }
    if (!env.ASSETS) {
      return new Response('Static assets binding (ASSETS) is not configured.', { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
