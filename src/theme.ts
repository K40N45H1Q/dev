import { $ } from './config';
export let hue = localStorage.hue === null ? 135 : +localStorage.hue;
const colors = $('colors');
export function theme(h: number) {
  hue = h; localStorage.hue = String(h);
  const root = document.documentElement.style;
  root.setProperty('--c', `hsl(${h} 100% 55%)`);
  root.setProperty('--t', `hsl(${h} 100% 72%)`);
  [...colors.children].forEach((s, i) => s.textContent = i * 45 === h ? '1' : '');
}
export function initTheme() {
  for (let i = 0; i < 8; i++) {
    const h = i * 45, s = document.createElement('button');
    s.type = 'button';
    s.style.borderColor = s.style.color = `hsl(${h} 100% 55%)`;
    s.onclick = () => theme(h);
    colors.append(s);
  }
  theme(hue);
  const gear = $('gear');
  gear.onclick = () => colors.style.display = colors.style.display === 'flex' ? 'none' : 'flex';
}
