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

async function request<T>(
  url: string,
  options: RequestInit = {},
  isProtected = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiClientError(0, {
      errorCode: 'NETWORK_ERROR',
      message: 'Unable to reach the Teyra terminal server.',
    });
  }

  let data: unknown = null;
  let parseFailed = false;
  try {
    data = await response.json();
  } catch {
    parseFailed = true;
  }

  if (!response.ok) {
    const payload: ApiErrorPayload =
      !parseFailed && isObjectRecord(data) && typeof data.errorCode === 'string'
        ? (data as unknown as ApiErrorPayload)
        : {
            errorCode: response.status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR',
            message:
              !parseFailed && isObjectRecord(data) && typeof data.message === 'string'
                ? data.message
                : 'Unexpected response from banking server.',
          };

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
    throw new ApiClientError(response.status || 502, {
      errorCode: 'INTERNAL_ERROR',
      message: 'Unexpected response from banking server.',
    });
  }

  return data as T;
}

export const atmApi = {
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
