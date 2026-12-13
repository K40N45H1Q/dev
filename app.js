const SB = 'https://wmbhkrwmagwmpeuqrxxf.supabase.co';
const KEY = 'sb_publishable_77O32YACaZ_u2WCCRjIDhg_rQWEwgOE';
const $ = id => document.getElementById(id);
const [f, email, pass, b, chat, msgs, msg, send, gear, colors, frame] =
  ['f','email','pass','b','chat','msgs','msg','send','gear','colors','frame'].map($);

let nick = '', ws = null, real = '', setPass = false;
let hue = localStorage.hue === null ? 135 : +localStorage.hue;

const time = () => new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const api = (path, opts = {}) => fetch(SB + path, {...opts, headers: {
  apikey: KEY, 'Content-Type': 'application/json',
  ...(localStorage.token && {Authorization: 'Bearer ' + localStorage.token}),
  ...opts.headers}});

/* theme */
const theme = h => {
  hue = h; localStorage.hue = h;
  document.documentElement.style.setProperty('--c', `hsl(${h} 100% 55%)`);
  document.documentElement.style.setProperty('--t', `hsl(${h} 100% 72%)`);
  [...colors.children].forEach((s, i) => s.textContent = i * 45 === h ? '1' : '');
};
for (let i = 0; i < 8; i++) {
  const h = i * 45, s = document.createElement('button');
  s.type = 'button';
  s.style.borderColor = s.style.color = `hsl(${h} 100% 55%)`;
  s.onclick = () => theme(h);
  colors.append(s);
}
theme(hue);
gear.onclick = () => colors.style.display = colors.style.display === 'flex' ? 'none' : 'flex';

/* corners */
fetch('https://ipapi.co/json/').then(r => r.json()).then(d => {
  $('ip').textContent = d.ip; $('dev').textContent = d.country_name;
}).catch(() => {});

/* chat render: own left, others right with nick at the wall, sender color */
function show(m, save = true) {
  const own = m.nick === nick;
  const h = m.hue ?? hue;
  const div = document.createElement('div');
  div.style.textAlign = own ? 'left' : 'right';
  const col = m.color || `hsl(${h} 100% 72%)`;
  div.style.color = col;
  div.style.borderLeft = own ? `2px solid ${col}` : '';
  div.style.borderRight = own ? '' : `2px solid ${col}`;
  div.style.padding = '6px 8px';
  div.style.boxShadow = `0 0 10px color-mix(in srgb, ${m.color || `hsl(${h} 100% 55%)`} 45%, transparent)`;
  div.style.background = `color-mix(in srgb, ${m.color || `hsl(${h} 100% 55%)`} 13%, transparent)`;
  div.textContent = own
    ? `${m.nick}@chat:~$ ${m.text}`
    : `${m.text} : ${m.nick}@chat`;
  msgs.append(div);
  msgs.scrollTop = msgs.scrollHeight;
  if (save) {
    const hist = JSON.parse(localStorage.hist || '[]');
    hist.push(m);
    localStorage.hist = JSON.stringify(hist.slice(-200));
  }
}
const sys = text => show({nick: 'system', hue, color: localStorage.syscol, time: time(), text});
const broadcast = m => ws?.readyState === 1 && ws.send(JSON.stringify({
  topic: 'realtime:chat', event: 'broadcast',
  payload: {type: 'broadcast', event: 'msg', payload: m}, ref: '2'}));

async function joinChat(name, announce = false) {
  nick = name;
  f.style.display = 'none'; chat.style.display = 'flex';
  gear.style.display = colors.style.display = 'none';
  $('ip').style.display = $('dev').style.display = 'none';
  JSON.parse(localStorage.hist || '[]').filter(m => !/ joined$/.test(m.text)).forEach(m => show(m, false));

  const me = await api('/auth/v1/user').then(r => r.json()).catch(() => ({}));
  if (me.user_metadata?.must_change) { setPass = true; sys('set your password'); }

  ws = new WebSocket(`wss://wmbhkrwmagwmpeuqrxxf.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`);
  ws.onopen = () => {
    ws.send(JSON.stringify({topic: 'realtime:chat', event: 'phx_join',
      payload: {config: {broadcast: {self: false, ack: false}, private: false}}, ref: '1'}));
    if (announce) {
      const info = {nick: 'system', hue, time: time(), text: nick + ' joined'};
      show(info, false); broadcast(info);
    }
  };
  ws.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.event === 'broadcast') {
      const m = d.payload.payload;
      if (m.syscol) localStorage.syscol = m.syscol;
      else if (m.amnesia) { localStorage.removeItem('hist'); msgs.innerHTML = ''; }
      else show(m);
    }
  };
  setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify(
    {topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'hb'})), 25000);
}

/* login */
async function login(em, pw) {
  return api('/auth/v1/token?grant_type=password', {method: 'POST',
    body: JSON.stringify({email: em, password: pw})});
}
function feedback(ok) {
  b.textContent = ok ? 200 : 401;
  const h = ok ? 135 : 0, root = document.documentElement;
  const ac = new AudioContext();
  [0, .3].forEach(t => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = ok ? 880 : 180; g.gain.value = .05;
    o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .25);
  });
  let n = 0;
  const iv = setInterval(() => {
    const on = n++ % 2 === 0;
    root.style.setProperty('--c', on ? `hsl(${h} 100% 55%)` : `hsl(${hue} 100% 55%)`);
    root.style.setProperty('--t', on ? `hsl(${h} 100% 72%)` : `hsl(${hue} 100% 72%)`);
    b.style.color = on ? '' : 'transparent';
    if (n >= 3) { clearInterval(iv); b.style.color = ''; theme(hue); }
  }, 250);
}
f.onsubmit = async e => {
  e.preventDefault();
  if (!email.value || !real) return;
  const name = email.value, pw = real;
  const em = name.includes('@') ? name : name + '@root.local';
  email.value = pass.value = real = '';
  document.activeElement.blur();
  let r = await login(em, pw).catch(() => ({ok: false}));
  if (!r.ok) { /* first login sets the password */
    const first = await api('/functions/v1/admin', {method: 'POST',
      body: JSON.stringify({cmd: 'first', login: name, password: pw})})
      .then(x => x.json()).catch(() => ({}));
    if (first.ok) r = await login(em, pw).catch(() => ({ok: false}));
  }
  if (r.ok) {
    localStorage.token = (await r.json()).access_token;
    localStorage.nick = name;
  }
  feedback(r.ok);
  setTimeout(() => { b.textContent = 'Log in'; if (r.ok) joinChat(name, true); }, 750);
};
b.onpointerdown = () => b.classList.add('press');
b.onpointerup = b.onpointerleave = b.onpointercancel = () => b.classList.remove('press');

/* commands */
const admin = (cmd, loginName, password) =>
  api('/functions/v1/admin', {method: 'POST',
    body: JSON.stringify({cmd, login: loginName, password}),
    signal: AbortSignal.timeout(10000)})
    .then(r => r.json()).catch(() => ({ok: false, status: 0}));

async function command(v) {
  const [c, a, b2] = v.split(' ');
  if (c === '/logout') {
    localStorage.removeItem('token'); localStorage.removeItem('nick');
    sys('logged out'); return setTimeout(() => location.reload(), 300);
  }
  if (c === '/amnesia') {
    localStorage.removeItem('hist'); msgs.innerHTML = '';
    broadcast({nick: 'system', amnesia: true, text: ''});
    return;
  }
  if (c === '/passwd') {
    const em = nick.includes('@') ? nick : nick + '@root.local';
    const chk = await login(em, a).catch(() => ({ok: false}));
    if (!chk.ok) return sys('wrong password');
    localStorage.token = (await chk.json()).access_token;
    const r = await api('/auth/v1/user', {method: 'PUT',
      body: JSON.stringify({password: b2})});
    return sys(r.ok ? 'password changed' : 'error ' + r.status);
  }
  if (c === '/syscol') {
    if (!/^#[0-9a-f]{6}$/i.test(a || '')) return sys('usage: /syscol #rrggbb');
    localStorage.syscol = a;
    broadcast({nick: 'system', syscol: a, text: ''});
    return sys('system color ' + a);
  }
  if (nick !== 'root') return sys('denied');
  if (c === '/users') {
    const r = await admin('users');
    return sys(r.ok ? r.users.join(', ') : 'error ' + r.status);
  }
  if (c === '/new') {
    const pw = b2 || [...crypto.getRandomValues(new Uint8Array(9))]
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

async function sendMsg() {
  const v = msg.value;
  if (!v) return;
  msg.value = '';
  if (setPass) {
    const r = await api('/auth/v1/user', {method: 'PUT',
      body: JSON.stringify({password: v, data: {must_change: false}})});
    if (r.ok) { setPass = false; sys('password set'); } else sys('error ' + r.status);
    return;
  }
  const m = {nick, hue, time: time(), text: v};
  if (v !== '/amnesia') show(m);
  if (v.startsWith('/')) command(v); else broadcast(m);
}
msg.onkeydown = e => { if (e.key === 'Enter') sendMsg(); };
send.onclick = sendMsg;

/* password masking with * */
pass.addEventListener('beforeinput', e => {
  e.preventDefault();
  const s = pass.selectionStart, en = pass.selectionEnd;
  const d = e.data || e.dataTransfer?.getData('text') || '';
  let pos = s;
  if (e.inputType.startsWith('delete')) {
    if (s === en && e.inputType === 'deleteContentBackward' && s > 0) {
      real = real.slice(0, s - 1) + real.slice(s); pos = s - 1;
    } else if (s === en && e.inputType === 'deleteContentForward') {
      real = real.slice(0, s) + real.slice(s + 1);
    } else real = real.slice(0, s) + real.slice(en);
  } else if (d) { real = real.slice(0, s) + d + real.slice(en); pos = s + d.length; }
  pass.value = '*'.repeat(real.length);
  pass.setSelectionRange(pos, pos);
  pass.dispatchEvent(new Event('input'));
});

/* block cursor */
const ctx = document.createElement('canvas').getContext('2d');
document.querySelectorAll('input').forEach(inp => {
  const cur = inp.nextElementSibling;
  inp._upd = () => {
    const key = inp.value + '|' + inp.selectionStart;
    if (inp._k === key) return; inp._k = key;
    const cs = getComputedStyle(inp);
    ctx.font = cs.fontSize + ' ' + cs.fontFamily.split(',')[0];
    const w = ctx.measureText(inp.value.slice(0, inp.selectionStart)).width;
    cur.style.left = (inp.value ? (inp.clientWidth + w) / 2 + 2 : inp.clientWidth / 2 - 4) + 'px';
  };
  inp.onfocus = () => { cur.style.display = 'block'; inp._k = ''; inp._upd(); };
  inp.onblur = () => cur.style.display = 'none';
  inp.oninput = inp.onkeyup = inp.onclick = inp._upd;
});

/* screen mechanics: frame + html always equal the visible area */
let baseH = innerHeight, kb = +localStorage.kb6 || 400, focused = false;
const setH = h => {
  document.documentElement.style.height = document.body.style.height = h + 'px';
  frame.style.height = (h - 24) + 'px';
};
const setTop = () => frame.style.top = ((focused ? visualViewport.offsetTop : 0) + 12) + 'px';
document.addEventListener('pointerdown', e => {
  if (e.target.tagName !== 'INPUT' && document.activeElement?.tagName === 'INPUT')
    e.preventDefault();
}, true);
document.addEventListener('focusin', e => {
  if (e.target.tagName !== 'INPUT') return;
  focused = true; setH(baseH - kb); setTop(); setTimeout(() => msgs.scrollTop = msgs.scrollHeight, 350);
});
document.addEventListener('focusout', e => {
  if (e.relatedTarget?.tagName !== 'INPUT') { focused = false; setH(baseH); setTop(); }
});
setH(baseH); setTop();
(function loop() {
  const v = visualViewport; setTop();
  if (!focused) { baseH = innerHeight; setH(baseH); }
  else if (baseH - v.height > 100) { kb = baseH - v.height; localStorage.kb6 = kb; setH(v.height); msgs.scrollTop = msgs.scrollHeight; }
  document.activeElement?._upd?.();
  requestAnimationFrame(loop);
})();

/* persistent session until /logout */
if (localStorage.token && localStorage.nick) joinChat(localStorage.nick);
