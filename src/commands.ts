// Команды чата: доступные всем и root-only (/new, /del, /users)
import { api, admin, login } from './api';
import { nick, sys, broadcast, clearChat } from './chat';
import { $ } from './config';
import { hue } from './theme';

// Разбор и выполнение команды, system всегда отвечает
export async function command(v: string) {
  const [c, a, b] = v.trim().split(/\s+/);
  if (c === '/logout') {
    localStorage.removeItem('token'); localStorage.removeItem('refresh'); localStorage.removeItem('nick');
    sys('logged out'); return setTimeout(() => location.reload(), 300);
  }
  if (c === '/amnesia') {
    clearChat();
    broadcast({ nick: 'system', hue, amnesia: true, text: '' });
    return;
  }
  if (c === '/syscol') {
    if (!/^#[0-9a-f]{6}$/i.test(a || '')) return sys('usage: /syscol #rrggbb');
    localStorage.syscol = a;
    broadcast({ nick: 'system', hue, syscol: a, text: '' });
    return sys('system color ' + a);
  }
  if (c === '/passwd') {
    if (!a || !b) return sys('usage: /passwd old new');
    const em = nick.includes('@') ? nick : nick + '@root.local';
    const chk = await login(em, a).catch(() => null);
    if (!chk?.ok) return sys('wrong password');
    const data = await chk.json().catch(() => null);
    if (data?.access_token) localStorage.token = data.access_token;
    if (data?.refresh_token) localStorage.refresh = data.refresh_token;
    const r = await api('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: b }) })
      .catch(() => null);
    if (!r) return sys('error 0');
    return sys(r.ok ? 'password changed' : 'error ' + r.status);
  }
  if (c === '/fontsize') {
    const n = /^\d+$/.test(a || '') ? +a : NaN;
    if (!(n >= 6 && n <= 32)) return sys('usage: /fontsize 6-32');
    localStorage.fontsize = String(n);
    $('msgs').style.fontSize = n + 'px';
    return sys('font size ' + n);
  }
  if (c === '/gap') {
    const n = /^\d+$/.test(a || '') ? +a : NaN;
    if (!(n >= 0 && n <= 64)) return sys('usage: /gap 0-64');
    localStorage.gap = String(n);
    document.documentElement.style.setProperty('--gap', n + 'px');
    return sys('gap ' + n);
  }
  if (c === '/set' || c === '/get' || c === '/reset') {
    const keys: Record<string, [string, string]> = {
      gap: ['--gap', 'px'], radius: ['--radius', 'px'], border: ['--border', 'px'],
      glow: ['--glow', 'px'], line: ['--line', ''], navop: ['--navop', ''],
      matrixop: ['--matrixop', ''] };
    if (c === '/reset') {
      Object.values(keys).forEach(([v]) => document.documentElement.style.removeProperty(v));
      localStorage.removeItem('settings');
      return sys('settings reset');
    }
    if (c === '/get') return sys(Object.keys(keys).join(' '));
    const k = keys[a], n = parseFloat(b);
    if (!k || !(n >= 0 && n <= 100)) return sys('usage: /set gap|radius|border|glow|line|navop|matrixop N');
    document.documentElement.style.setProperty(k[0], n + k[1]);
    const all = JSON.parse(localStorage.settings || '{}');
    all[a] = n + k[1]; localStorage.settings = JSON.stringify(all);
    return sys(a + ' ' + n);
  }
  if (c === '/help') {
    const base = '/help /set key N /get /reset /fontsize N /gap N /passwd old new /amnesia /syscol #rrggbb /logout';
    return sys(nick === 'root' ? base + ' /new login /del login /users' : base);
  }
  if (!['/users', '/new', '/del'].includes(c)) return sys('unknown command');
  if (nick !== 'root') return sys('denied');
  if (c === '/users') {
    const r = await admin('users');
    return sys(r.ok && Array.isArray(r.users) ? r.users.join(', ') : 'error ' + r.status);
  }
  if (c === '/new') {
    if (!a) return sys('usage: /new login');
    const pw = b || [...crypto.getRandomValues(new Uint8Array(9))]
      .map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x % 58]).join('');
    const r = await admin('new', a, pw);
    return sys(r.ok ? 'created ' + a : r.status === 422 ? 'already exists ' + a : 'error ' + r.status);
  }
  if (c === '/del') {
    if (!a) return sys('usage: /del login');
    const r = await admin('del', a);
    return sys(r.ok ? 'deleted ' + a : r.status === 404 ? 'not found ' + a : 'error ' + r.status);
  }
}
