import { $, KEY, Msg } from './config';
import { api } from './api';
import { hue } from './theme';

const msgs = $('msgs'), msg = $<HTMLInputElement>('msg');
export let nick = '';
let ws: WebSocket | null = null, setPass = false;

export function show(m: Msg, save = true) {
  const own = m.nick === nick;
  const col = m.color || `hsl(${m.hue ?? hue} 100% 72%)`;
  const div = document.createElement('div');
  div.style.textAlign = own ? 'left' : 'right';
  div.style.color = col;
  div.style.borderLeft = own ? `2px solid ${col}` : '';
  div.style.borderRight = own ? '' : `2px solid ${col}`;
  div.style.padding = '6px 8px';
  div.style.background = `color-mix(in srgb, ${col} 13%, transparent)`;
  div.style.boxShadow = `0 0 10px color-mix(in srgb, ${col} 45%, transparent)`;
  div.textContent = own ? `${m.nick}@chat:~$ ${m.text}` : `${m.text} : ${m.nick}@chat`;
  msgs.append(div);
  scrollDown();
  if (save) {
    const hist = JSON.parse(localStorage.hist || '[]');
    hist.push(m);
    localStorage.hist = JSON.stringify(hist.slice(-200));
  }
}
export const sys = (text: string) =>
  show({ nick: 'system', hue, color: localStorage.syscol || undefined, text });
export const broadcast = (m: Msg) => ws?.readyState === 1 && ws.send(JSON.stringify({
  topic: 'realtime:chat', event: 'broadcast',
  payload: { type: 'broadcast', event: 'msg', payload: m }, ref: '2' }));
export const clearChat = () => { localStorage.removeItem('hist'); msgs.innerHTML = ''; };
let offset = 0;
const applyOffset = () => {
  const max = Math.max(0, msgs.scrollHeight - msgs.clientHeight);
  offset = Math.min(Math.max(0, offset), max);
  [...msgs.children].forEach(c => (c as HTMLElement).style.transform = `translateY(${-offset}px)`);
};
export const scrollDown = () => { offset = 1e9; applyOffset(); };
export function initNav() {
  $('up').onclick = () => { offset -= msgs.clientHeight; applyOffset(); };
  $('down').onclick = () => { offset += msgs.clientHeight; applyOffset(); };
  document.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
}

export async function joinChat(name: string, announce = false) {
  nick = name;
  $('f').style.display = 'none'; $('chat').style.display = 'flex';
  $('gear').style.display = $('colors').style.display = 'none'; $('nav').style.display = 'flex';
  $('ip').style.display = $('dev').style.display = $('ver').style.display = 'none';
  JSON.parse(localStorage.hist || '[]')
    .filter((m: Msg) => !/ joined$/.test(m.text)).forEach((m: Msg) => show(m, false));
  const me = await api('/auth/v1/user').then(r => r.json()).catch(() => ({}));
  if (me.user_metadata?.must_change) { setPass = true; sys('set your password'); }
  ws = new WebSocket(`wss://wmbhkrwmagwmpeuqrxxf.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`);
  ws.onopen = () => {
    ws!.send(JSON.stringify({ topic: 'realtime:chat', event: 'phx_join',
      payload: { config: { broadcast: { self: false, ack: false }, private: false } }, ref: '1' }));
    if (announce) {
      const info: Msg = { nick: 'system', hue, color: localStorage.syscol || undefined, text: nick + ' joined' };
      show(info, false); broadcast(info);
    }
  };
  ws.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.event !== 'broadcast') return;
    const m: Msg = d.payload.payload;
    if (m.syscol) localStorage.syscol = m.syscol;
    else if (m.amnesia) clearChat();
    else show(m);
  };
  setInterval(() => ws?.readyState === 1 && ws.send(JSON.stringify(
    { topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'hb' })), 25000);
}

export function initSend(command: (v: string) => void) {
  const sendMsg = async () => {
    const v = msg.value;
    if (!v) return;
    msg.value = '';
    if (setPass) {
      const r = await api('/auth/v1/user', { method: 'PUT',
        body: JSON.stringify({ password: v, data: { must_change: false } }) });
      if (r.ok) { setPass = false; sys('password set'); } else sys('error ' + r.status);
      return;
    }
    if (v !== '/amnesia') show({ nick, hue, text: v });
    if (v.startsWith('/')) command(v);
    else broadcast({ nick, hue, text: v });
  };
  const cmds = ['/help', '/fontsize', '/gap', '/passwd', '/amnesia', '/syscol', '/logout',
    ...(nick === 'root' ? ['/new', '/del', '/users'] : [])];
  const box = $('suggest');
  msg.oninput = () => {
    const v = msg.value;
    box.innerHTML = '';
    if (!v.startsWith('/') || v.includes(' ')) { box.style.display = 'none'; return; }
    cmds.filter(c => c.startsWith(v)).forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = c;
      btn.onclick = () => { msg.value = c + ' '; box.style.display = 'none'; msg.focus(); };
      box.append(btn);
    });
    box.style.display = box.children.length ? 'flex' : 'none';
  };
  msg.onkeydown = e => { if (e.key === 'Enter') { box.style.display = 'none'; sendMsg(); } };
  $('send').onclick = sendMsg;
}
