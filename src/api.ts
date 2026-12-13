// Все запросы к Supabase: Auth и Edge Function админки
import { SB, KEY } from './config';
export const api = (path: string, opts: RequestInit = {}) => fetch(SB + path, {
  signal: AbortSignal.timeout(15000),
  ...opts,
  headers: { apikey: KEY, 'Content-Type': 'application/json',
    ...(localStorage.token && { Authorization: 'Bearer ' + localStorage.token }),
    ...(opts.headers as Record<string, string> | undefined) },
});
// Вход по логину и паролю
export const login = (email: string, password: string) =>
  api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
// Админ-команды через Edge Function, сервер проверяет root
export const admin = (cmd: string, login?: string, password?: string) =>
  api('/functions/v1/admin', { method: 'POST', body: JSON.stringify({ cmd, login, password }),
    signal: AbortSignal.timeout(10000) })
    .then(async r => ({ status: r.status, ...(await r.json().catch(() => ({}))) }))
    .catch(() => ({ ok: false, status: 0 }));
