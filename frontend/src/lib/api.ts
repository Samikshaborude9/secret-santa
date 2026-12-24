export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public data?: any) {
    super(message);
  }
}

export const API_BASE = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '');
let refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  refreshing ??= fetch(`${API_BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

async function parse(res: Response) {
  const text = await res.text();
  try { return text ? JSON.parse(text) : null; } catch { return text; }
}

export async function api<T = any>(path: string, opts: { method?: string; json?: unknown; form?: FormData } = {}, retried = false): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: opts.method ?? (opts.json !== undefined || opts.form ? 'POST' : 'GET'),
    credentials: 'include',
    headers: opts.json !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: opts.form ?? (opts.json !== undefined ? JSON.stringify(opts.json) : undefined),
  });
  if (res.status === 401 && !retried && !path.startsWith('/auth/') && (await tryRefresh())) return api<T>(path, opts, true);
  const data = await parse(res);
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'ERROR', e?.message ?? 'Something went wrong. Please try again.', data);
  }
  return data as T;
}

export const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'A snowdrift got in the way. Please try again.');
