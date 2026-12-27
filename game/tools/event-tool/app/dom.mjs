// 화면 도우미: 요소 만들기 · 그림 · 알림. 다른 모듈에 기대지 않는다.
// ── 도우미
const $ = (s, r = document) => r.querySelector(s);
const uniq = (l) => [...new Set(l)];
const clone = (x) => (x === undefined ? undefined : structuredClone(x));
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
const comma = (n) => n.toLocaleString('ko');
/** 칸 순서가 달라도 같은 값이면 같은 글 */
const plain = (x) => JSON.stringify(x ?? null, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
/** 요소 만들기. 글은 언제나 글로만 넣는다 */
function h(tag, p = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== undefined && x !== null && x !== false && x !== ''));
  return e;
}
const P = {
  전체: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M9.7 10.6L5 6.5M14.3 10.6L19 6.5M9.7 13.4L5 17.5M14.3 13.4L19 17.5',
  본편: 'M4 5.5c3-1 5.5-.8 8 1 2.5-1.8 5-2 8-1V18.5c-3-1-5.5-.8-8 1-2.5-1.8-5-2-8-1zM12 6.5v13',
  LINK: 'M4 5h16v11H10l-4 4v-4H4z',
  돌발: 'M12 3l9.5 17h-19zM12 10v4.5M12 17.2v.1',
  관계: 'M12 20C5 15.5 3 12 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8C21 12 19 15.5 12 20z',
  PULSE: 'M3 12h4l2.5-7 5 14 2.5-7h4',
  활동: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  '데뷔 뒤': 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z',
  업무: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  결산: 'M5 20V11M12 20V4M19 20v-6',
  멤버: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 21c.5-4.5 3.5-7 7.5-7s7 2.5 7.5 7',
  지표: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M9 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  이벤트: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4',
  맵: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  menu: 'M4 6h16M4 12h16M4 18h16', side: 'M4 5h16v14H4zM15 5v14',
  filter: 'M4 6h16M7 12h10M10 18h4', play: 'M7 5l11 7-11 7z',
  chev: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16.5 16.5L21 21',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7',
  edit: 'M4 20l1-4L16 5l3 3L8 19z', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  save: 'M12 15V4M8 8l4-4 4 4M5 14v6h14v-6', down: 'M12 4v11M8 11l4 4 4-4M5 20h14', open: 'M4 19V5h6l2 3h8v11z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  up: 'M12 19V6M6 11l6-6 6 6', dn: 'M12 5v13M6 13l6 6 6-6', grip: 'M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1',
};
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const icon = (n) => { const s = svg('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }); s.append(svg('path', { d: P[n] ?? P.이벤트 })); return s; };
/** 그림만 있는 단추. 이름은 화면 읽기와 풍선 도움말로 */
const iconBtn = (name, label, onclick, cls = 'x', p = {}) => h('button.' + cls, { onclick, title: label, 'aria-label': label, ...p }, icon(name));
/** 어느 기기에서나 24시간 HH:mm으로 적는 칸. 잘못 적으면 알리고 되돌린다. on('') = 지움 */
function timeBox(label, value, on) {
  const i = h('input', { type: 'text', inputMode: 'numeric', placeholder: 'HH:mm', maxLength: 5, 'aria-label': label, value, onchange: () => {
    const m = /^\s*(\d{1,2}):?(\d{2})\s*$/.exec(i.value), ok = m && +m[1] < 24 && +m[2] < 60;
    if (!ok && i.value.trim()) { toast('시각은 09:30처럼 24시간으로 적어 주세요.'); i.value = value; return; }
    on((value = ok ? `${m[1].padStart(2, '0')}:${m[2]}` : ''));
    i.value = value;
  } });
  return i;
}
/** 못 불러온 그림은 깨진 표시 대신 기본 그림 */
const NOFACE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#e5e8ec"/><circle cx="12" cy="9" r="4" fill="#9aa1ab"/><path d="M4 24c0-5 3.6-8 8-8s8 3 8 8" fill="#9aa1ab"/></svg>');
addEventListener('error', (ev) => { const i = ev.target; if (i.tagName === 'IMG' && i.getAttribute('src') !== NOFACE) i.src = NOFACE; }, true);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const app = document.getElementById('app');
// ── 알림
function toast(text, action, on) {
  $('.toast')?.remove(); const t = h('div.toast', { role: 'status' }, h('span', {}, text), action && h('button', { onclick: () => { t.remove(); on(); } }, action));
  document.body.append(t); setTimeout(() => t.remove(), action ? 9000 : 6000);
}

export { $, P, app, clone, comma, h, icon, iconBtn, isObj, plain, svg, timeBox, toast, uid, uniq };
