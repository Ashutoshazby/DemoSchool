import { demoFallbackRequest } from './demoFallback';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  status: number;
  details?: any;
  constructor(message: string, status: number, details?: any) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('ds_token');
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
    const contentType = res.headers.get('content-type') || '';

    // When deployed statically on Netlify without a backend server, SPA rewrite returns 200 text/html for /api/*
    if (contentType.includes('text/html')) {
      return await demoFallbackRequest<T>(path, options);
    }

    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    if (!res.ok) {
      if (res.status === 401 && !path.includes('/auth/login')) {
        localStorage.removeItem('ds_token');
      }
      throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data.details);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    // Fallback gracefully if no backend server is reachable
    return await demoFallbackRequest<T>(path, options);
  }
}

export const api = {
  get: <T = any>(path: string) => apiFetch<T>(path),
  post: <T = any>(path: string, body?: any) =>
    apiFetch<T>(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body ?? {}) }),
  put: <T = any>(path: string, body?: any) =>
    apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  patch: <T = any>(path: string, body?: any) =>
    apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  del: <T = any>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
};
