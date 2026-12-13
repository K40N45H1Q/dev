import { SB, KEY } from './config';
export const api = (path: string, opts: RequestInit = {}) => fetch(SB + path, {
  ...opts,
  headers: { apikey: KEY, 'Content-Type': 'application/json',
    ...(localStorage.token && { Authorization: 'Bearer ' + localStorage.token }) },
});
export const login = (email: string, password: string) =>
  api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
export const admin = (cmd: string, login?: string, password?: string) =>
  api('/functions/v1/admin', { method: 'POST', body: JSON.stringify({ cmd, login, password }),
    signal: AbortSignal.timeout(10000) })
    .then(r => r.json()).catch(() => ({ ok: false, status: 0 }));
