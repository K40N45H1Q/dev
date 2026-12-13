import { $ } from './config';
import { scrollDown } from './chat';

/* frame + html always equal the visible area; keyboard never closes except Done */
export function initScreen() {
  const frame = $('frame');
  let baseH = innerHeight, kb = +localStorage.kb6 || 400, focused = false;
  const setH = (h: number) => {
    document.documentElement.style.height = document.body.style.height = h + 'px';
    frame.style.height = (h - 24) + 'px';
  };
  const setTop = () =>
    frame.style.top = (Math.max(0, focused ? visualViewport!.offsetTop : 0) + 12) + 'px';
  document.addEventListener('pointerdown', e => {
    if ((e.target as HTMLElement).tagName !== 'INPUT' &&
        document.activeElement?.tagName === 'INPUT') e.preventDefault();
  }, true);
  document.addEventListener('focusin', e => {
    if ((e.target as HTMLElement).tagName !== 'INPUT') return;
    focused = true; setH(baseH - kb); setTop();
    setTimeout(scrollDown, 350);
  });
  document.addEventListener('focusout', e => {
    if ((e.relatedTarget as HTMLElement)?.tagName !== 'INPUT') {
      focused = false; setH(baseH); setTop();
    }
  });
  setH(baseH); setTop();
  (function loop() {
    const v = visualViewport!; setTop();
    if (!focused) { baseH = innerHeight; setH(baseH); }
    else if (baseH - v.height > 100) {
      kb = baseH - v.height; localStorage.kb6 = String(kb); setH(v.height); scrollDown();
    }
    (document.activeElement as any)?._upd?.();
    requestAnimationFrame(loop);
  })();
}

/* blinking block cursor in border color, centered on placeholder when empty */
export function initCursor() {
  const ctx = document.createElement('canvas').getContext('2d')!;
  document.querySelectorAll('input').forEach(inp => {
    const cur = inp.nextElementSibling as HTMLElement;
    let key = '';
    (inp as any)._upd = () => {
      const k = inp.value + '|' + inp.selectionStart;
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
