import { api, admin, login } from './api';
import { nick, sys, broadcast, clearChat } from './chat';
import { $ } from './config';
import { hue } from './theme';

export async function command(v: string) {
  const [c, a, b] = v.split(' ');
  if (c === '/logout') {
    localStorage.removeItem('token'); localStorage.removeItem('nick');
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
    const em = nick.includes('@') ? nick : nick + '@root.local';
    const chk = await login(em, a).catch(() => null);
    if (!chk?.ok) return sys('wrong password');
    localStorage.token = (await chk.json()).access_token;
    const r = await api('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: b }) });
    return sys(r.ok ? 'password changed' : 'error ' + r.status);
  }
  if (c === '/fontsize') {
    const n = +a;
    if (!(n >= 6 && n <= 32)) return sys('usage: /fontsize 6-32');
    localStorage.fontsize = a;
    $('msgs').style.fontSize = n + 'px';
    return sys('font size ' + n);
  }
  if (c === '/msgap') {
    const n = +a;
    if (!(n >= 0 && n <= 64)) return sys('usage: /msgap 0-64');
    localStorage.msgap = a;
    document.documentElement.style.setProperty('--msgap', n + 'px');
    return sys('message gap ' + n);
  }
  if (c === '/fgap') {
    const n = +a;
    if (!(n >= 0 && n <= 64)) return sys('usage: /fgap 0-64');
    localStorage.fgap = a;
    document.documentElement.style.setProperty('--fgap', n + 'px');
    return sys('frame gap ' + n);
  }
  if (c === '/help') {
    const base = '/help /fontsize N /msgap N /fgap N /passwd old new /amnesia /syscol #rrggbb /logout';
    return sys(nick === 'root' ? base + ' /new login /del login /users' : base);
  }
  if (nick !== 'root') return sys('denied');
  if (c === '/users') {
    const r = await admin('users');
    return sys(r.ok ? r.users.join(', ') : 'error ' + r.status);
  }
  if (c === '/new') {
    const pw = b || [...crypto.getRandomValues(new Uint8Array(9))]
      .map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x % 58]).join('');
    const r = await admin('new', a, pw);
    return sys(r.ok ? 'created ' + a : r.status === 422 ? 'already exists ' + a : 'error ' + r.status);
  }
  if (c === '/del') {
    const r = await admin('del', a);
    return sys(r.ok ? 'deleted ' + a : r.status === 404 ? 'not found ' + a : 'error ' + r.status);
  }
  sys('unknown command');
}
