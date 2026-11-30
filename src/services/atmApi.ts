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

export function setOnUnauthorized(handler: ((code: string) => void) | null): void {
  unauthorizedHandler = handler;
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

  const data = await response.json().catch(() => ({
    errorCode: 'INTERNAL_ERROR',
    message: 'Unexpected response from banking server.',
  }));

  if (!response.ok) {
    const payload = data as ApiErrorPayload;
    if (
      isProtected &&
      response.status === 401 &&
      (payload.errorCode === 'UNAUTHORIZED' || payload.errorCode === 'SESSION_EXPIRED') &&
      unauthorizedHandler
    ) {
      unauthorizedHandler(payload.errorCode);
    }
    throw new ApiClientError(response.status, payload);
  }

  return data as T;
}

export const atmApi = {
  getPublicAccounts: () =>
    request<{ accounts: PublicAccountCard[] }>('/api/auth/accounts', {}, false),

  login: (accountId: string, pin: string) =>
    request<AuthSessionResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ accountId, pin }),
      },
      false,
    ),

  unlockDemoAccount: (accountId: string) =>
    request<{ account: PublicAccountCard }>(
      '/api/auth/unlock-demo',
      {
        method: 'POST',
        body: JSON.stringify({ accountId }),
      },
      false,
    ),

  logout: () =>
    request<{ success: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getOverview: () => request<{ account: AccountOverview }>('/api/account/overview'),

  getSummary: () => request<{ summary: AccountSummary }>('/api/account/summary'),

  changePin: (currentPin: string, newPin: string, confirmPin: string) =>
    request<{ success: boolean }>('/api/account/change-pin', {
      method: 'POST',
      body: JSON.stringify({ currentPin, newPin, confirmPin }),
    }),

  deposit: (amount: number) =>
    request<{ account: AccountOverview; receipt: TransactionReceipt }>('/api/transactions/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),

  withdraw: (amount: number, isQuickCash: boolean) =>
    request<{ account: AccountOverview; receipt: TransactionReceipt }>('/api/transactions/withdraw', {
      method: 'POST',
      body: JSON.stringify({ amount, isQuickCash }),
    }),

  getTransactions: (type?: string, q?: string) => {
    const params = new URLSearchParams();
    if (type && type !== 'all') params.set('type', type);
    if (q && q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    return request<{ transactions: TransactionReceipt[] }>(
      `/api/transactions${qs ? `?${qs}` : ''}`,
    );
  },

  getTransactionById: (id: string) =>
    request<{ receipt: TransactionReceipt }>(`/api/transactions/${encodeURIComponent(id)}`),

  getCurrencyRates: () => request<{ rates: CurrencyRate[] }>('/api/currency/rates'),

  convertCurrency: (amount: number, from: CurrencyCode, to: CurrencyCode) =>
    request<{ conversion: ConversionResult }>('/api/currency/convert', {
      method: 'POST',
      body: JSON.stringify({ amount, from, to }),
    }),
};
