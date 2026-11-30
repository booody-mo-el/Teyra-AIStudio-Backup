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

export function setApiToken(token: string | null): void {
  authToken = token;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({
    errorCode: 'INTERNAL_ERROR',
    message: 'Unexpected response from banking server.',
  }));

  if (!response.ok) {
    throw new ApiClientError(response.status, data as ApiErrorPayload);
  }

  return data as T;
}

export const atmApi = {
  getPublicAccounts: () => request<{ accounts: PublicAccountCard[] }>('/api/auth/accounts'),

  login: (accountId: string, pin: string) =>
    request<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ accountId, pin }),
    }),

  unlockDemoAccount: (accountId: string) =>
    request<{ account: PublicAccountCard }>('/api/auth/unlock-demo', {
      method: 'POST',
      body: JSON.stringify({ accountId }),
    }),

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
