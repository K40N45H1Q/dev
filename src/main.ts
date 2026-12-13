// Точка входа: инициализация всех модулей
import { $ } from './config';
import { initTheme } from './theme';
import { initLogin } from './login';
import { initScreen, initCursor } from './screen';
import { joinChat, initSend, initNav } from './chat';
import { command } from './commands';
import { initEditor } from './editor';

initTheme(); initEditor(); initLogin(); initScreen(); initCursor(); initSend(command); initNav();
// Страна и публичный IP в углах экрана входа
fetch('https://ipapi.co/json/').then(r => r.json()).then(d => {
  if (d.ip) $('ip').textContent = d.ip;
  if (d.country_name) $('dev').textContent = d.country_name;
}).catch(() => {});
(async () => {
  const ver = $('ver');
  try {
    const atom = await fetch('https://github.com/K40N45H1Q/dev/commits/main.atom')
      .then(r => r.text());
    ver.textContent = atom.match(/Commit\/([0-9a-f]{7})/)?.[1] || 'unknown';
  } catch {}
})();
const gapN = +localStorage.gap;
if (localStorage.gap !== null && gapN >= 0 && gapN <= 64)
  document.documentElement.style.setProperty('--gap', gapN + 'px');
const fontN = +localStorage.fontsize;
if (fontN >= 6 && fontN <= 32) $('msgs').style.fontSize = fontN + 'px';
if (localStorage.token && localStorage.nick) joinChat(localStorage.nick);

// Матрица из байтов на фоне, пауза при скрытой вкладке
const cv = $<HTMLCanvasElement>('matrix'), cx = cv.getContext('2d')!;
let drops: number[] = [];
const resize = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight;
  drops = Array(Math.floor(cv.width / 16)).fill(0).map(() => Math.random() * cv.height / 16); };
resize(); addEventListener('resize', resize);
let settle: ReturnType<typeof setTimeout> | undefined;
setInterval(() => {
  if (Math.abs(cv.width - cv.clientWidth) > 4 || Math.abs(cv.height - cv.clientHeight) > 4) {
    clearTimeout(settle); settle = setTimeout(resize, 350);
  }
}, 500);
setInterval(() => {
  if (document.hidden || !cv.width) return;
  cx.fillStyle = 'rgba(0,0,0,.08)'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--c');
  cx.font = "12px 'Press Start 2P',monospace";
  drops.forEach((y, i) => {
    cx.fillText(Math.floor(Math.random() * 256).toString(16).padStart(2, '0'), i * 16, y * 16);
    drops[i] = y * 16 > cv.height && Math.random() > .98 ? 0 : y + 1;
  });
}, 50);
