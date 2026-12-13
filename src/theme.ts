// Цветовая тема: 8 киберпанк-квадратов на экране входа
import { $ } from './config';
export let hue = [0,45,90,135,180,225,270,315].includes(+localStorage.hue) ? +localStorage.hue : 135;
const colors = $('colors');
// Применить цвет: рамки, текст и метка выбранного квадрата
export function theme(h: number) {
  hue = h; try { localStorage.hue = String(h); } catch {}
  const root = document.documentElement.style;
  root.setProperty('--c', `hsl(${h} 100% 55%)`);
  root.setProperty('--t', `hsl(${h} 100% 72%)`);
  [...colors.children].forEach((s, i) => s.textContent = i * 45 === h ? '1' : '');
}
// Квадраты появляются и скрываются по одному с анимацией
export function initTheme() {
  for (let i = 0; i < 8; i++) {
    const h = i * 45, s = document.createElement('button');
    s.type = 'button';
    s.style.borderColor = s.style.color = `hsl(${h} 100% 55%)`;
    s.style.transitionDelay = (i * 60) + 'ms';
    s.onclick = () => theme(h);
    colors.append(s);
  }
  theme(hue);
  const gear = $('gear');
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  gear.onclick = () => {
    clearTimeout(closeTimer);
    if (colors.classList.contains('open')) {
      colors.classList.remove('open');
      closeTimer = setTimeout(() => colors.style.display = 'none', 620);
    } else {
      colors.style.display = 'flex';
      requestAnimationFrame(() => colors.classList.add('open'));
    }
  };
}
