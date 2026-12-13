// Редактор CSS в браузере: автодополнение свойств, автоотступы, живое применение
import { $ } from './config';
const PROPS = ['color','background','border','border-radius','box-shadow','text-shadow',
  'font-size','line-height','padding','margin','gap','opacity','width','height',
  '--gap','--radius','--border','--glow','--line','--navop','--matrixop','--c','--t'];
export function openEditor() {
  let box = document.getElementById('editor');
  if (!box) {
    box = document.createElement('div'); box.id = 'editor';
    box.innerHTML = '<textarea id="css" spellcheck="false"></textarea>' +
      '<div id="csshint"></div><button id="cssclose" type="button">close</button>';
    $('frame').append(box);
    const ta = $<HTMLTextAreaElement>('css'), hint = $('csshint');
    ta.value = localStorage.usercss || '';
    if (!ta.value) fetch('style.css?v=' + Date.now()).then(r => r.text())
      .then(t => { ta.value = t; apply(); });
    const apply = () => {
      let st = document.getElementById('usercss') as HTMLStyleElement;
      if (!st) { st = document.createElement('style'); st.id = 'usercss'; document.head.append(st); }
      st.textContent = ta.value; localStorage.usercss = ta.value;
    };
    ta.oninput = ta.onkeyup = () => {
      apply();
      const word = ta.value.slice(0, ta.selectionStart).match(/[\w-]+$/)?.[0] || '';
      hint.innerHTML = '';
      if (word.length < 2) return;
      PROPS.filter(p => p.startsWith(word) && p !== word).slice(0, 6).forEach(p => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = p;
        b.onpointerdown = e => { e.preventDefault();
          const s = ta.selectionStart;
          ta.setRangeText(p + ': ', s - word.length, s, 'end');
          ta.focus(); apply(); hint.innerHTML = '';
        };
        hint.append(b);
      });
    };
    ta.onkeydown = e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const line = ta.value.slice(0, ta.selectionStart).split('\n').pop() || '';
        const indent = line.match(/^\s*/)?.[0] || '';
        ta.setRangeText('\n' + indent + (line.trimEnd().endsWith('{') ? '  ' : ''),
          ta.selectionStart, ta.selectionEnd, 'end');
      }
    };
    $('cssclose').onclick = () => box!.style.display = 'none';
    apply();
  }
  box.style.display = 'flex';
  $<HTMLTextAreaElement>('css').focus();
}
export function initEditor() {
  if (localStorage.usercss) {
    const st = document.createElement('style');
    st.id = 'usercss'; st.textContent = localStorage.usercss;
    document.head.append(st);
  }
}
