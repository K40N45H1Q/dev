import { $ } from './config';
import { scrollDown } from './chat';

/* Механика экрана: рамка и html всегда равны видимой области,
   клавиатура закрывается только кнопкой «Готово» */
export function initScreen() {
  const frame = $('frame');
  let baseH = innerHeight, focused = false, lastH = 0;
  let kb = +localStorage.kb6;
  if (!(kb > 100 && kb < innerHeight)) kb = 400;
  const setH = (h: number) => {
    document.documentElement.style.height = document.body.style.height = h + 'px';
    frame.style.height = (h - 24) + 'px';
  };
  const setTop = () =>
    frame.style.top = (Math.max(0, focused ? visualViewport!.offsetTop : 0) + 12) + 'px';
  document.addEventListener('pointerdown', e => {
    if ((e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName === 'INPUT') e.preventDefault();
  }, true);
  document.addEventListener('focusin', e => {
    if ((e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA') return;
    focused = true; setH(baseH - kb); setTop();
    setTimeout(scrollDown, 350);
  });
  document.addEventListener('focusout', e => {
    if ((e.relatedTarget as HTMLElement)?.tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
      focused = false; setH(baseH); setTop();
    }
  });
  setH(baseH); setTop();
  (function loop() {
    const v = visualViewport!; setTop();
    if (!focused) { baseH = innerHeight; setH(baseH); }
    else if (baseH - v.height > 100) {
      kb = baseH - v.height; localStorage.kb6 = String(kb); setH(v.height);
      if (Math.abs(v.height - lastH) > 2) { lastH = v.height; scrollDown(); }
    }
    (document.activeElement as any)?._upd?.();
    requestAnimationFrame(loop);
  })();
}

/* Мигающий блок-курсор в цвете рамки по центру плейсхолдера */
export function initCursor() {
  document.fonts?.ready.then(() => document.querySelectorAll('input').forEach(i => { (i as any)._reset?.(); }));
  const ctx = document.createElement('canvas').getContext('2d')!;
  document.querySelectorAll('input').forEach(inp => {
    const cur = inp.nextElementSibling as HTMLElement;
    let key = '';
    (inp as any)._reset = () => { key = ''; (inp as any)._upd?.(); };
    (inp as any)._upd = () => {
      const k = inp.value + '|' + inp.selectionStart + '|' + inp.clientWidth;
      if (key === k) return; key = k;
      const cs = getComputedStyle(inp);
      ctx.font = cs.fontSize + ' ' + cs.fontFamily.split(',')[0];
      const w = ctx.measureText(inp.value.slice(0, inp.selectionStart!)).width;
      cur.style.left = (inp.value ? (inp.clientWidth + w) / 2 + 2 : inp.clientWidth / 2 - 4) + 'px';
    };
    inp.onfocus = () => { cur.style.display = 'block'; key = ''; (inp as any)._upd(); };
    inp.onblur = () => cur.style.display = 'none';
    inp.oninput = inp.onkeyup = inp.onclick = (inp as any)._upd;
  });
}
