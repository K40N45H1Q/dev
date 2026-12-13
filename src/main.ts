import { $ } from './config';
import { initTheme } from './theme';
import { initLogin } from './login';
import { initScreen, initCursor } from './screen';
import { joinChat, initSend } from './chat';
import { command } from './commands';

initTheme(); initLogin(); initScreen(); initCursor(); initSend(command);
fetch('https://ipapi.co/json/').then(r => r.json()).then(d => {
  $('ip').textContent = d.ip; $('dev').textContent = d.country_name;
}).catch(() => {});
if (localStorage.fontsize) $('msgs').style.fontSize = localStorage.fontsize + 'px';
if (localStorage.token && localStorage.nick) joinChat(localStorage.nick);
