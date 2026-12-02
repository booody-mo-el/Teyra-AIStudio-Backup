import type {
  AccountOverview,
  AccountSummary,
  ApiErrorPayload,
  AuthSessionResponse,
  ConversionResult,
  CurrencyCode,
  CurrencyRate,
  PublicAccountCard,
  TransactionReceipt,
} from '../types/atm';

export class ApiClientError extends Error {
  status: number;
  payload: ApiErrorPayload;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message || 'API error');
    this.status = status;
    this.payload = payload;
  }
}

let authToken: string | null = null;
let unauthorizedHandler: ((code: string) => void) | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

export function setOnUnauthorized(handler: ((code: string) => void) | null): void {
  unauthorizedHandler = handler;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertPayload<T>(
  condition: boolean,
  data: T,
  errorMessage = 'Unexpected response format from banking server.',
): T {
  if (!condition) {
    throw new ApiClientError(502, {
      errorCode: 'INTERNAL_ERROR',
      message: errorMessage,
    });
  }
  return data;
}

function normalizeApiBase(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.replace(/\/api$/i, '');
}

// The production Cloudflare Worker serves both the frontend and /api routes
// on the same origin. Ignore any stale build-time API override on that host.
const IS_TEYRA_WORKER_ORIGIN =
  typeof window !== 'undefined' && window.location.hostname === '404.teyra.workers.dev';
const API_BASE_URL = IS_TEYRA_WORKER_ORIGIN
  ? ''
  : normalizeApiBase(import.meta.env.VITE_API_BASE_URL);

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

function buildApiUrl(endpoint: string): string {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedEndpoint}` : normalizedEndpoint;
}

function isSameOriginUrl(targetUrl: string): boolean {
  if (typeof window === 'undefined') return !API_BASE_URL;
  try {
    return new URL(targetUrl, window.location.origin).origin === window.location.origin;
  } catch {
    return false;
  }
}

function logDevApiDiagnostic(
  method: string,
  endpoint: string,
  status: number,
  contentType: string,
  errorCode: string,
): void {
  if (!import.meta.env.DEV) return;
  console.warn('[teyra-api]', { method, endpoint, status, contentType, errorCode });
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  isProtected = true,
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const targetUrl = buildApiUrl(url);
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      ...options,
      method,
      headers,
      credentials: isSameOriginUrl(targetUrl) ? 'same-origin' : 'omit',
    });
  } catch {
    logDevApiDiagnostic(method, url, 0, 'network-failure', 'NETWORK_ERROR');
    throw new ApiClientError(0, {
      errorCode: 'NETWORK_ERROR',
      message: 'Unable to reach the Teyra terminal server.',
    });
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJsonContentType = /application\/json|\+json/i.test(contentType);

  let data: unknown = null;
  let parseFailed = false;
  try {
    data = await response.json();
  } catch {
    parseFailed = true;
  }

  if (!response.ok) {
    const hasStructuredServerError =
      !parseFailed && isObjectRecord(data) && typeof data.errorCode === 'string';

    let fallbackCode = 'INTERNAL_ERROR';
    let fallbackMessage = 'Unexpected response from banking server.';

    if (
      parseFailed ||
      !isJsonContentType ||
      response.status === 502 ||
      response.status === 503 ||
      response.status === 504 ||
      response.status === 405
    ) {
      fallbackCode = 'BACKEND_UNAVAILABLE';
      fallbackMessage = `Banking API unavailable (HTTP ${response.status}).`;
    } else if (response.status === 404) {
      fallbackCode = 'NOT_FOUND';
      fallbackMessage = 'Requested terminal service was not found.';
    }

    const payload: ApiErrorPayload = hasStructuredServerError
      ? (data as unknown as ApiErrorPayload)
      : {
          errorCode: fallbackCode,
          message:
            !parseFailed && isObjectRecord(data) && typeof data.message === 'string'
              ? data.message
              : fallbackMessage,
        };

    logDevApiDiagnostic(method, url, response.status, contentType || 'unknown', payload.errorCode);

    if (
      isProtected &&
      ((response.status === 401 &&
        (payload.errorCode === 'UNAUTHORIZED' || payload.errorCode === 'SESSION_EXPIRED')) ||
        (response.status === 423 && payload.errorCode === 'ACCOUNT_LOCKED')) &&
      unauthorizedHandler
    ) {
      unauthorizedHandler(payload.errorCode);
    }
    throw new ApiClientError(response.status, payload);
  }

  if (parseFailed || !isObjectRecord(data)) {
    logDevApiDiagnostic(method, url, response.status, contentType || 'non-json', 'BACKEND_UNAVAILABLE');
    throw new ApiClientError(response.status || 502, {
      errorCode: 'BACKEND_UNAVAILABLE',
      message: 'Banking API returned a non-JSON response (express backend may not be serving /api routes).',
    });
  }

  return data as T;
}

export const atmApi = {
  checkHealth: async () => {
    const res = await request<{ status: string; ready: boolean }>('/api/health', {}, false);
    return assertPayload(
      typeof res.status === 'string' && typeof res.ready === 'boolean',
      res,
      'Invalid health response.',
    );
  },

  getPublicAccounts: async () => {
    const res = await request<{ accounts: PublicAccountCard[] }>('/api/auth/accounts', {}, false);
    return assertPayload(Array.isArray(res.accounts), res, 'Invalid accounts response.');
  },

  login: async (accountId: string, pin: string) => {
    const res = await request<AuthSessionResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ accountId, pin }),
      },
      false,
    );
    return assertPayload(
      typeof res.token === 'string' && res.token.length > 0 && isObjectRecord(res.account),
      res,
      'Invalid authentication session response.',
    );
  },

  unlockDemoAccount: async (accountId: string) => {
    const res = await request<{ account: PublicAccountCard }>(
      '/api/auth/unlock-demo',
      {
        method: 'POST',
        body: JSON.stringify({ accountId }),
      },
      false,
    );
    return assertPayload(isObjectRecord(res.account), res, 'Invalid unlock response.');
  },

  logout: () =>
    request<{ success: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getOverview: async () => {
    const res = await request<{ account: AccountOverview }>('/api/account/overview');
    return assertPayload(isObjectRecord(res.account), res, 'Invalid account overview response.');
  },

  getSummary: async () => {
    const res = await request<{ summary: AccountSummary }>('/api/account/summary');
    return assertPayload(
      isObjectRecord(res.summary) && Array.isArray(res.summary.dailySeries),
      res,
      'Invalid account summary response.',
    );
  },

  changePin: (currentPin: string, newPin: string, confirmPin: string) =>
    request<{ success: boolean }>('/api/account/change-pin', {
      method: 'POST',
      body: JSON.stringify({ currentPin, newPin, confirmPin }),
    }),

  updateCardholderName: (holderNameEn: string, holderNameAr: string) =>
    request<{ success: boolean; account: AccountOverview }>('/api/account/cardholder-name', {
      method: 'POST',
      body: JSON.stringify({ holderNameEn, holderNameAr }),
    }),

  deposit: async (amount: number) => {
    const res = await request<{ account: AccountOverview; receipt: TransactionReceipt }>(
      '/api/transactions/deposit',
      {
        method: 'POST',
        body: JSON.stringify({ amount }),
      },
    );
    return assertPayload(
      isObjectRecord(res.account) && isObjectRecord(res.receipt),
      res,
      'Invalid deposit response.',
    );
  },

  withdraw: async (amount: number, isQuickCash: boolean) => {
    const res = await request<{ account: AccountOverview; receipt: TransactionReceipt }>(
      '/api/transactions/withdraw',
      {
        method: 'POST',
        body: JSON.stringify({ amount, isQuickCash }),
      },
    );
    return assertPayload(
      isObjectRecord(res.account) && isObjectRecord(res.receipt),
      res,
      'Invalid withdrawal response.',
    );
  },

  getTransactions: async (type?: string, q?: string) => {
    const params = new URLSearchParams();
    if (type && type !== 'all') params.set('type', type);
    if (q && q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    const res = await request<{ transactions: TransactionReceipt[] }>(
      `/api/transactions${qs ? `?${qs}` : ''}`,
    );
    return assertPayload(Array.isArray(res.transactions), res, 'Invalid transactions response.');
  },

  getTransactionById: async (id: string) => {
    const res = await request<{ receipt: TransactionReceipt }>(
      `/api/transactions/${encodeURIComponent(id)}`,
    );
    return assertPayload(isObjectRecord(res.receipt), res, 'Invalid receipt response.');
  },

  getCurrencyRates: async () => {
    const res = await request<{ rates: CurrencyRate[] }>('/api/currency/rates');
    return assertPayload(Array.isArray(res.rates), res, 'Invalid currency rates response.');
  },

  convertCurrency: async (amount: number, from: CurrencyCode, to: CurrencyCode) => {
    const res = await request<{ conversion: ConversionResult }>('/api/currency/convert', {
      method: 'POST',
      body: JSON.stringify({ amount, from, to }),
    });
    return assertPayload(isObjectRecord(res.conversion), res, 'Invalid conversion response.');
  },
};
