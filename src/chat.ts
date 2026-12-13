// Чат: рендер сообщений, история, realtime, отправка
import { $, KEY, Msg } from './config';
import { api } from './api';
import { hue } from './theme';

const msgs = $('msgs'), msg = $<HTMLInputElement>('msg');
export let nick = '';
let ws: WebSocket | null = null, setPass = false, joined = false, joinedOk = false;
let heartbeat: ReturnType<typeof setInterval> | undefined;
let pending: Msg[] = [];
// История только на устройстве, битый JSON не роняет чат
const loadHist = (): Msg[] => {
  try {
    const h = JSON.parse(localStorage.hist || '[]');
    return Array.isArray(h) ? h.filter(m => m && typeof m.text === 'string' && typeof m.nick === 'string') : [];
  } catch { return []; }
};
const nearBottom = () => msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;

// Показать сообщение: свои слева, чужие справа, цвет отправителя
export function show(m: Msg, save = true) {
  if (!m || typeof m.text !== 'string' || typeof m.nick !== 'string') return;
  const stick = nearBottom();
  const own = m.nick === nick;
  const h = Number.isFinite(m.hue) ? ((m.hue % 360) + 360) % 360 : hue;
  const col = m.color && /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : `hsl(${h} 100% 72%)`;
  const div = document.createElement('div');
  div.style.textAlign = own ? 'left' : 'right';
  div.style.color = col;
  div.style.borderLeft = own ? `2px solid ${col}` : '';
  div.style.borderRight = own ? '' : `2px solid ${col}`;
  div.style.padding = '6px 8px';
  div.style.background = `color-mix(in srgb, ${col} 13%, transparent)`;
  div.style.boxShadow = `0 0 14px color-mix(in srgb, ${col} 65%, transparent)`;
  div.textContent = own ? `${m.nick}@chat:~$ ${m.text}` : `${m.text} : ${m.nick}@chat`;
  msgs.append(div);
  while (msgs.children.length > 200) msgs.firstElementChild?.remove();
  if (stick || own) scrollDown();
  if (save) {
    const hist = loadHist();
    hist.push({ ...m, hue: h, color: col.startsWith('#') ? col : undefined });
    try { localStorage.hist = JSON.stringify(hist.slice(-200)); } catch {}
  }
}
// Служебное сообщение от system в его цвете
export const sys = (text: string) =>
  show({ nick: 'system', hue, color: localStorage.syscol || undefined, text });
// Отправка в realtime; до подтверждения join — в очередь
export const broadcast = (m: Msg) => {
  if (ws?.readyState === 1 && joinedOk) {
    ws.send(JSON.stringify({
      topic: 'realtime:chat', event: 'broadcast',
      payload: { type: 'broadcast', event: 'msg', payload: m }, ref: '2' }));
  } else if (pending.length < 50) pending.push(m);
};
export const clearChat = () => { localStorage.removeItem('hist'); msgs.innerHTML = ''; };
export const scrollDown = () => msgs.scrollTop = msgs.scrollHeight;
// Скролл только кнопками +/−, свайп и колесо заблокированы
export function initNav() {
  $('up').onclick = () => msgs.scrollBy({ top: -msgs.clientHeight, behavior: 'smooth' });
  $('down').onclick = () => msgs.scrollBy({ top: msgs.clientHeight, behavior: 'smooth' });
  document.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
}

// Realtime-подключение с реконнектом и heartbeat
function connect(announce: boolean) {
  joinedOk = false;
  ws = new WebSocket(`wss://wmbhkrwmagwmpeuqrxxf.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`);
  ws.onopen = () => ws!.send(JSON.stringify({ topic: 'realtime:chat', event: 'phx_join',
    payload: { config: { broadcast: { self: false, ack: false }, private: false } }, ref: '1' }));
  ws.onmessage = e => {
    let d: any;
    try { d = JSON.parse(e.data); } catch { return; }
    if (d.event === 'phx_reply' && d.ref === '1') {
      joinedOk = d.payload?.status === 'ok';
      if (!joinedOk) { ws?.close(); return; }
      if (joinedOk) {
        const q = pending; pending = [];
        q.forEach(broadcast);
        if (announce) {
          const info: Msg = { nick: 'system', hue, color: localStorage.syscol || undefined, text: nick + ' joined' };
          show(info, false); broadcast(info);
        }
      }
      return;
    }
    if (d.event !== 'broadcast') return;
    const m: Msg = d.payload?.payload;
    if (!m) return;
    if (m.syscol) { if (/^#[0-9a-f]{6}$/i.test(m.syscol)) localStorage.syscol = m.syscol; }
    else if (m.amnesia) clearChat();
    else show(m, !/ joined$/.test(m.text));
  };
  ws.onclose = () => { joinedOk = false; setTimeout(() => joined && connect(false), 3000); };
  clearInterval(heartbeat);
  heartbeat = setInterval(() => ws?.readyState === 1 && ws.send(JSON.stringify(
    { topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'hb' })), 25000);
}

// Вход в чат: история, анонс joined только при логине, проверка токена
export async function joinChat(name: string, announce = false) {
  if (joined) return;
  joined = true;
  nick = name;
  $('f').style.display = 'none'; $('chat').style.display = 'flex';
  $('gear').style.display = $('colors').style.display = 'none'; $('nav').style.display = 'flex';
  $('ip').style.display = $('dev').style.display = $('ver').style.display = 'none';
  loadHist().filter(m => !/ joined$/.test(m.text)).forEach(m => show(m, false));
  scrollDown();
  connect(announce);
  let meRes = await api('/auth/v1/user').catch(() => null);
  if (meRes?.status === 401 && localStorage.refresh) {
    const r = await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST',
      body: JSON.stringify({ refresh_token: localStorage.refresh }) }).catch(() => null);
    const data = r?.ok ? await r.json().catch(() => null) : null;
    if (data?.access_token) {
      localStorage.token = data.access_token;
      if (data.refresh_token) localStorage.refresh = data.refresh_token;
      meRes = await api('/auth/v1/user').catch(() => null);
    }
  }
  if (meRes?.status === 401) {
    localStorage.removeItem('token'); localStorage.removeItem('refresh'); localStorage.removeItem('nick');
    location.reload(); return;
  }
  const me: any = meRes?.ok ? await meRes.json().catch(() => ({})) : {};
  if (me.user_metadata?.must_change) { setPass = true; sys('set your password'); }
}

// Отправка сообщений, автодополнение команд по /
export function initSend(command: (v: string) => void) {
  const box = $('suggest');
  const sendMsg = async () => {
    const v = msg.value.trim();
    if (!v) { msg.value = ''; return; }
    msg.value = ''; box.style.display = 'none';
    if (setPass) {
      try {
        const r = await api('/auth/v1/user', { method: 'PUT',
          body: JSON.stringify({ password: v, data: { must_change: false } }) });
        if (r.ok) { setPass = false; sys('password set'); } else sys('error ' + r.status);
      } catch { sys('error 0'); }
      return;
    }
    if (v !== '/amnesia') {
      const shown = v.startsWith('/passwd ') ? '/passwd *** ***'
        : /^\/new\s+\S+\s+/.test(v) ? v.replace(/(\/new\s+\S+)\s+.*/, '$1 ***') : v;
      show({ nick, hue, text: shown });
    }
    if (v.startsWith('/')) command(v);
    else broadcast({ nick, hue, text: v });
  };
  const cmds = () => ['/help', '/set', '/get', '/reset', '/fontsize', '/gap', '/passwd', '/amnesia', '/syscol', '/logout',
    ...(nick === 'root' ? ['/new', '/del', '/users'] : [])];
  msg.oninput = () => {
    const v = msg.value;
    box.innerHTML = '';
    if (!v.startsWith('/') || v.includes(' ')) { box.style.display = 'none'; return; }
    cmds().filter(c => c.startsWith(v)).forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = c;
      btn.onclick = () => { msg.value = c + ' '; box.style.display = 'none'; msg.focus(); };
      box.append(btn);
    });
    box.style.display = box.children.length ? 'flex' : 'none';
    scrollDown();
  };
  msg.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) sendMsg(); };
  $('send').onclick = sendMsg;
}
