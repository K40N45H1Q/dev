import { $ } from './config';
import { api, login } from './api';
import { hue, theme } from './theme';
import { joinChat } from './chat';

const f = $<HTMLFormElement>('f'), email = $<HTMLInputElement>('email'),
      pass = $<HTMLInputElement>('pass'), b = $<HTMLButtonElement>('b');
let real = '';

function feedback(ok: boolean) {
  b.textContent = ok ? '200' : '401';
  const h = ok ? 135 : 0, root = document.documentElement.style;
  const ac = new AudioContext();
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
    if (n >= 3) { clearInterval(iv); b.style.color = ''; theme(hue); }
  }, 250);
}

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
    if (!email.value || !real) return;
    const name = email.value, pw = real;
    const em = name.includes('@') ? name : name + '@root.local';
    email.value = pass.value = real = '';
    (document.activeElement as HTMLElement).blur();
    let r = await login(em, pw).catch(() => null);
    if (!r?.ok) {
      const first = await api('/functions/v1/admin', { method: 'POST',
        body: JSON.stringify({ cmd: 'first', login: name, password: pw }) })
        .then(x => x.json()).catch(() => ({}));
      if (first.ok) r = await login(em, pw).catch(() => null);
    }
    if (r?.ok) {
      localStorage.token = (await r.json()).access_token;
      localStorage.nick = name;
    }
    feedback(!!r?.ok);
    setTimeout(() => { b.textContent = 'Log in'; if (r?.ok) joinChat(name, true); }, 750);
  };
}
