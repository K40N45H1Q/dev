// Экран входа: маска пароля звёздочками, звук и мигание 200/401
import { $ } from './config';
import { api, login } from './api';
import { hue, theme } from './theme';
import { joinChat } from './chat';

const f = $<HTMLFormElement>('f'), email = $<HTMLInputElement>('email'),
      pass = $<HTMLInputElement>('pass'), b = $<HTMLButtonElement>('b');
let real = '', busy = false;

// Ответ кнопкой: код, два бипа и мигание интерфейса
function feedback(ok: boolean) {
  b.textContent = ok ? '200' : '401';
  const h = ok ? 135 : 0, root = document.documentElement.style;
  const ac = new AudioContext(); ac.resume().catch(() => {});
  [0, .3].forEach(t => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = ok ? 880 : 180; g.gain.value = .05;
    o.connect(g).connect(ac.destination);
    o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .25);
  });
  let n = 0;
  const iv = setInterval(() => {
    const on = n++ % 2 === 0;
    root.setProperty('--c', `hsl(${on ? h : hue} 100% 55%)`);
    root.setProperty('--t', `hsl(${on ? h : hue} 100% 72%)`);
    b.style.color = on ? '' : 'transparent';
    if (n >= 3) { clearInterval(iv); b.style.color = ''; theme(hue); ac.close().catch(() => {}); }
  }, 250);
}

// Логин: первый вход нового пользователя задаёт его пароль
export function initLogin() {
  pass.addEventListener('beforeinput', e => {
    e.preventDefault();
    const s = pass.selectionStart!, en = pass.selectionEnd!;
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
  b.onpointerdown = () => b.classList.add('press');
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => b.classList.remove('press');
  f.onsubmit = async e => {
    e.preventDefault();
    if (busy || !email.value.trim() || !real) return;
    busy = true;
    const name = email.value.trim(), pw = real;
    const em = name.includes('@') ? name : name + '@root.local';
    email.value = pass.value = real = '';
    (document.activeElement as HTMLElement).blur();
    let r = await login(em, pw).catch(() => null);
    if (r && !r.ok) {
      const first = await api('/functions/v1/admin', { method: 'POST',
        body: JSON.stringify({ cmd: 'first', login: name, password: pw }) })
        .then(x => x.json()).catch(() => ({}));
      if (first.ok) r = await login(em, pw).catch(() => null);
    }
    let ok = false;
    if (r?.ok) {
      const data = await r.json().catch(() => null);
      if (data?.access_token) {
        localStorage.token = data.access_token;
        if (data.refresh_token) localStorage.refresh = data.refresh_token;
        localStorage.nick = name;
        ok = true;
      }
    }
    feedback(ok);
    setTimeout(() => { b.textContent = 'Log in'; busy = false; if (ok) joinChat(name, true); }, 750);
  };
}
