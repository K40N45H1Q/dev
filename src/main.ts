import { $ } from './config';
import { initTheme } from './theme';
import { initLogin } from './login';
import { initScreen, initCursor } from './screen';
import { joinChat, initSend, initNav } from './chat';
import { command } from './commands';

initTheme(); initLogin(); initScreen(); initCursor(); initSend(command); initNav();
fetch('https://ipapi.co/json/').then(r => r.json()).then(d => {
  $('ip').textContent = d.ip; $('dev').textContent = d.country_name;
}).catch(() => {});
(async () => {
  const ver = $('ver');
  try {
    const c = await fetch('https://api.github.com/repos/K40N45H1Q/dev/commits/main')
      .then(r => r.json());
    ver.textContent = c.sha.slice(0, 7);
  } catch {}
})();
if (localStorage.fgap) document.documentElement.style.setProperty('--fgap', localStorage.fgap + 'px');
if (localStorage.msgap) document.documentElement.style.setProperty('--msgap', localStorage.msgap + 'px');
if (localStorage.fontsize) $('msgs').style.fontSize = localStorage.fontsize + 'px';
if (localStorage.token && localStorage.nick) joinChat(localStorage.nick);
