import { DATA } from './data.mjs';
import { h } from './dom.mjs';

let navigate;
const matches = id => DATA.cg.filter(c => c.events.includes(id));

export function cgButton(id) {
  const rows = id ? matches(id) : DATA.cg;
  return h('button.cgOpen', { onclick: () => browse(id, rows) }, 'CG ' + rows.length);
}

export function mountCG(openEvent) {
  navigate = openEvent;
  document.querySelector('header.top h1').after(cgButton());
}

function browse(id, rows) {
  const list = h('div.cgGrid');
  const search = h('input', { type: 'search', placeholder: 'CG ID · 이벤트 · 파일 · 교체 필수', oninput: render });
  const dialog = h('dialog.cgViewer', { onclose: () => dialog.remove() },
    h('div.cgBar', {}, h('strong', {}, id || '전체 CG'), search,
      id && h('button', { onclick: () => { dialog.close(); browse(null, DATA.cg); } }, '전체'),
      h('button', { onclick: () => dialog.close() }, '닫기')), list);
  function render() {
    const term = search.value.trim().toLowerCase();
    const found = rows.filter(c => [c.id, c.channel, c.name, c.file, ...c.events, c.replace ? '교체 필수' : c.redrawn ? '교체 시안' : ''].join(' ').toLowerCase().includes(term));
    list.replaceChildren(...found.map(c => h('article', {},
      h('a', { href: 'cg.html#cg=' + c.id, target: '_blank', rel: 'noopener' },
        h('img', { loading: 'lazy', src: c.file, alt: c.name }), c.id + ' · ' + c.channel),
      c.replace && h('strong', {}, ' 교체 필수'),
      c.redrawn && h('strong', {}, ' 교체 시안'),
      h('p', {}, c.name), h('small', {}, c.file),
      c.events.length ? c.events.map(key => h('button', { onclick: () => { dialog.close(); navigate(key); } }, key)) : '개별 이벤트 연결 없음')));
    if (!found.length) list.textContent = term ? '검색 결과 없음' : '등록된 CG 없음';
  }
  document.body.append(dialog);
  render();
  dialog.showModal();
}
