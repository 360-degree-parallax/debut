// 어디서나 찾기(⌘K · Ctrl+K, 폰은 위의 돋보기): 가운데 창 하나에서 갈래마다 찾고, 빈 칸일 때는 최근 찾은 말과 최근 연 것을 보인다.
import { $, h, icon, iconBtn } from './dom.mjs';
import { askCopy, find, openTo, recent, rememberWord } from './search.mjs';

let box = null, from = null, more = '', timer = 0;
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
function shut(back = true) { if (!box) return; clearTimeout(timer); box.remove(); box = null; if (back) from?.focus?.({ preventScroll: true }); }
const rows = () => [...box.querySelectorAll('.pal-go')];
function row(x) {
  return h('div.pal-row', {}, h('button.pal-go', { onclick: () => { rememberWord($('input', box).value); shut(false); openTo(x); } }, h('b', {}, x.title), x.line && h('small', {}, x.line)),
    !['pr', 'check'].includes(x.to.t) && h('button.pal-ask', { 'aria-label': `${x.title} 지시문 복사`, title: '지시문 복사', onclick: () => askCopy(x) }, icon('copy')));
}
function draw() {
  if (!box) return;
  const q = $('input', box).value, list = $('.pal-list', box), r = recent();
  if (!q.trim()) {
    list.replaceChildren(...[r.words.length > 0 && h('section', { 'aria-label': '최근 찾은 말' }, h('h3', {}, '최근 찾은 말'), h('div.pal-words', {}, r.words.map((w) => h('button.btn.line', { onclick: () => { $('input', box).value = w; draw(); $('input', box).focus(); } }, w)))),
      r.items.length > 0 && h('section', { 'aria-label': '최근 연 것' }, h('h3', {}, '최근 연 것'), r.items.map(row)),
      !r.words.length && !r.items.length && h('p.none', {}, '멤버 · 지표 · 대사 · 이벤트 번호 · 작업 번호로 찾아요.')].filter(Boolean));
  } else {
    const groups = find(q, more ? 40 : 5).filter((g) => !more || g.name === more);
    list.replaceChildren(...(more ? [h('button.btn.soft.pal-back', { onclick: () => { more = ''; draw(); } }, icon('back'), '모든 갈래')] : []), ...(groups.length ? groups.map((g) => h('section', { 'aria-label': g.name }, h('h3', {}, g.name, h('i', {}, g.total.toLocaleString('ko')), g.total > g.list.length && !more && h('button', { onclick: () => { more = g.name; draw(); list.scrollTop = 0; } }, '더 보기')), g.list.map(row), more && g.total > g.list.length && h('p.none', {}, `앞의 ${g.list.length}개만 보여요. 찾는 말을 더 적어 주세요.`))) : [h('p.none', {}, '찾는 것이 없어요.')]));
  }
}
function openPalette(word = '') {
  if (box) return $('input', box).focus();
  from = document.activeElement; more = '';
  const q = h('input', { type: 'search', value: word, placeholder: '무엇을 찾을까요?', 'aria-label': '모두에서 찾기', autocomplete: 'off',
    // 한글을 조합하는 동안에도 치는 대로 찾되, 글쇠가 잠깐 멈췄을 때 한 번만. 새로 치면 앞의 찾기는 버린다
    oninput: () => { more = ''; clearTimeout(timer); timer = setTimeout(draw, 90); } });
  box = h('div.pal', { onpointerdown: (ev) => { if (ev.target === box) shut(); } }, h('div.pal-box', { role: 'dialog', 'aria-modal': 'true', 'aria-label': '모두에서 찾기' }, h('div.pal-top', {}, icon('find'), q, iconBtn('x', '찾기 닫기', () => shut(), 'btn.sq')), h('div.pal-list')));
  box.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return shut(); }
    if (ev.isComposing) return;
    const l = rows(), i = l.indexOf(document.activeElement);
    if (ev.key === 'Enter' && ev.target === q) { ev.preventDefault(); clearTimeout(timer); draw(); rows()[0]?.click(); }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); l[Math.min(l.length - 1, i + 1)]?.focus(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); i <= 0 ? q.focus() : l[i - 1].focus(); }
    else if (ev.key === 'Tab') { const all = [...box.querySelectorAll('input,button')], at = all.indexOf(document.activeElement), to = at + (ev.shiftKey ? -1 : 1); if (to < 0 || to >= all.length) { ev.preventDefault(); all.at(to < 0 ? -1 : 0).focus(); } }
  });
  document.body.append(box); draw(); q.focus();
}
addEventListener('keydown', (ev) => { if ((ev.metaKey || ev.ctrlKey) && !ev.altKey && !ev.shiftKey && ev.key.toLowerCase() === 'k') { ev.preventDefault(); box ? shut() : openPalette(); } });

export { MAC, openPalette };
