// 「이어짐」 화면: 위에 지금 이벤트, 그 아래 답마다 세로 길, 가로줄은 때. 자리 셈은 flow-layout.mjs.
//   좌우 · 위아래로 밀어도 때 이름(왼쪽)과 답 머리(위)는 남는다.
import { $, h, icon, svg, toast } from './dom.mjs';
import { MEMBERS, NAME, SPOTS, WEEK, deep, optsOf } from './data.mjs';
import { draft, editEvent, mine, ui } from './state.mjs';
import { EV } from './model.mjs';
import { STAT, armText, atoms, readable, textOf } from './text.mjs';
import { entry, passes } from './entries.mjs';
import { placeBadge } from './badge.mjs';
import { face, fxChips, textBox } from './form.mjs';
import { josa, toMinute, toTime, chName } from './time.mjs';
import { editable, setValue } from './edit.mjs';
import { fxTexts } from './map.mjs';
import { openEvent } from './select.mjs';
import { bar, openPane } from './panel.mjs';
import { paint } from './frame.mjs';
import { goTo } from './event-page.mjs';
import { play, playPick, playReal } from './changes.mjs';
import { tone } from './db-count.mjs';
import { SIZE, layout } from './flow-layout.mjs';

const ZOOM = [0.3, 1.6], clamp = (z, lo = ZOOM[0]) => Math.min(ZOOM[1], Math.max(lo, z));
const short = (text, n = 14) => (text.length > n ? text.slice(0, n) + '…' : text);
const says = (list) => deep(list ?? []).filter((c) => c.c === 'say' && !c.gone);

// ── 이벤트에서 읽는 것 ──
/** 지금 이벤트의 답과 갈래. 답은 대목마다 따로 */
function choices(id) {
  const v = EV.get(id);
  const answers = optsOf(v).filter((o) => o.id !== 'line').map((o) => ({ key: `${o.beat}=${o.id}`, ans: o.id, beat: o.beat, go: o.go, label: readable(o.label) || '빈 답', o }));
  const arms = !v.own ? [] : deep(v.pages[0].list).filter((c) => c.arms).flatMap((c, i) => c.arms.map((a, j) => ({ key: `arm${i}.${j}`, go: a.go, label: armText(c, a), arm: true })));
  return { answers, arms };
}
const condOf = (id) => {
  const v = EV.get(id); if (!v) return null;
  const all = [v.cond, v.add, v.pages[0]?.cond].filter(Boolean);
  return all.length > 1 ? { all } : all[0] ?? null;
};
/** 「안준희 신뢰도 +1」의 색: 좋아지면 초록, 나빠지면 빨강, 매니저 것은 회색 */
function chip(text) {
  const stat = [...STAT.values()].filter((s) => text.includes(s.name)).sort((a, b) => b.name.length - a.name.length)[0];
  const sign = /([+\-−])\s*\d/.exec(text)?.[1];
  const kind = !stat || !sign || stat.who === 'manager' || text.startsWith('나 ') ? 'mgr' : tone(stat.id, sign === '+' ? 'up' : 'down') > 0 ? 'good' : 'bad';
  return h('span.fl-chip.' + kind, {}, text);
}
const real = (f) => !f.startsWith('답하지 않으면');
function fxOf(v) {
  const list = v.pages.flatMap((p) => [...(p.end ?? []), ...deep(p.list).filter((c) => c.c === 'set')]);
  return [...new Set([...optsOf(v).flatMap(fxTexts), ...fxTexts({ fx: list })])].filter(real);
}
function chips(fx, max = 1) {
  if (!fx.length) return [];
  return [fx.slice(0, max).map(chip), fx.length > max && h('span.fl-chip.mgr', { title: fx.join('\n') }, `+${fx.length - max}`)];
}
const faces = (v) => (v.who ?? []).length > 0 && h('span.fl-faces', {}, v.who.slice(0, 3).map((w) => (MEMBERS.some((m) => m.id === w) ? face(w) : h('i', {}, short(NAME[w] ?? w, 2)))));
function when(e) {
  const t = e.t, minute = t.minute ?? toMinute(e.v.when);
  const spot = t.spot ?? (minute === null ? null : minute >= 1080 ? 'night' : minute < 660 ? 'morning' : minute < 900 ? 'noon' : 'end');
  return spot ? `${SPOTS[spot] ?? ''}${minute === null ? '' : ' ' + toTime(minute)}` : e.v.when;
}
/** 선을 안 그은 카드에 적는 까닭: [따옴표 글(길면 줄임), 뒷말] */
function saidParts(said, cols, every) {
  if (every) return ['', '어느 답이든'];
  const list = said.map(({ col, from, label }) => {
    if (col) {
      const c = cols.find((x) => x.key === col.key);
      if (c.none) return ['', '답을 안 고르면'];
      return [`‘${c.label}’`, c.arm ? ' 갈래' : label.includes('고름') && !label.includes('안') ? `${josa(c.label, '을', '를')} 고르면` : ' 길에서'];
    }
    const name = EV.get(from)?.title ?? '지운 이벤트';
    return [`‘${name}’`, label.includes('고름') ? '에서 고르면' : label.includes('못 봄') ? `${josa(name, '을', '를')} 못 보면` : label.includes('봄') ? `${josa(name, '을', '를')} 보면` : ' 뒤 조건'];
  });
  const [q, tail] = list[0];
  return [q, list.length > 1 ? `${tail} 외 ${list.length - 1}` : tail];
}

// ── 그리기 ──
let view = null; // { canvas, sheet, model }
/** ctx = { S, R, centerOn, tap, open(카드 누름) } */
function drawLanes(box, ctx) {
  const { S, R } = ctx, id = S.center, asked = choices(id);
  const lost = new Map(R.broken.filter((b) => b.id === id).map((b, i) => ['lost:' + i, b]));
  const chainOf = (from, to) => {
    const e = entry(to); if (!e || e.place.type !== 'chain') return false;
    return e.place.from?.id === from || !!EV.get(from)?.own && deep(EV.get(from).pages[0].list).some((c) => [...(c.opts ?? []), ...(c.arms ?? [])].some((o) => o.go === to));
  };
  const focus = S.pick ? { col: S.pick } : ui.sel && ui.sel !== id ? { id: ui.sel } : null;
  const L = layout({
    center: id, ...asked, focus,
    inn: (x) => [...(R.inn.get(x) ?? []), ...(x === id ? [...lost.keys()].map((from) => ({ from, to: id, kind: 'cond' })) : [])],
    out: (x) => (lost.has(x) ? [{ from: x, to: id, kind: 'cond' }] : R.out.get(x)), cond: condOf, old: (x) => !!EV.get(x)?.old, day: (x) => entry(x)?.t.day ?? null, chain: chainOf,
    back: S.back, fwd: S.fwd, more: S.more, showOld: S.showOld,
  });
  const hot = ui.sel && ui.sel !== id && L.boxes.has(ui.sel) ? ui.sel : null;
  if (S.pick && !L.cols.some((c) => c.key === S.pick)) S.pick = null;
  // 고른 답 · 카드의 길만 진하게
  let on = null, onBox = null;
  if (S.pick) {
    on = new Set(L.edges.filter((e) => e.cols.includes(S.pick)));
    onBox = new Set([id, 'col:' + S.pick, ...[...L.nodes.values()].filter((n) => n.cols.includes(S.pick)).map((n) => n.id)]);
  } else if (hot) {
    on = new Set(); onBox = new Set([hot]);
    const walk = (start, near, far) => { const todo = [start], seen = new Set(todo); while (todo.length) { const b = todo.pop(); for (const e of L.edges) if (e[near].key === b) { on.add(e); onBox.add(e[far].key); if (!seen.has(e[far].key)) { seen.add(e[far].key); todo.push(e[far].key); } } } };
    walk(hot, 't', 's'); walk(hot, 's', 't');
  }
  const state = (key) => (onBox ? (onBox.has(key) ? '.on' : '.off') : '');
  const at = (b) => ({ style: `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px` });

  const card = (b) => {
    if (b.type === 'answer') return answer(b);
    if (b.type === 'more') return h('div.fl-box', at(b), h('button.fl-more', { 'aria-label': `${b.n}개 더 펼치기`, onclick: () => { S.more = { ...S.more, [b.g]: (S.more[b.g] ?? 0) + 12 }; paint(); } }, `+${b.n}개`));
    if (lost.has(b.id)) return h('div.fl-box.lost', at(b), h('b', {}, '찾을 수 없어요'), h('small', {}, lost.get(b.id).ev), h('small', {}, lost.get(b.id).text));
    const e = entry(b.id), v = e.v, now = b.type === 'now', asks = optsOf(v).filter((o) => o.id !== 'line').length;
    const stuck = e.place.type === 'free' && !e.t.edit, broken = !now && R.broken.filter((x) => x.id === b.id).length, texts = R.texts.get(b.id);
    const parts = b.said && saidParts(b.said, L.cols, !b.band && L.every(b));
    const said = parts && h('span.fl-said', { title: parts.join('') }, parts[0] && h('span', {}, parts[0]), h('i', {}, parts[1]));
    const head = h('span.r1', {}, h('span.kbox.c-' + e.ch, {}, chName(e.ch)), e.place.type !== 'free' && placeBadge(v, true), stuck && h('span.fl-flag', { title: e.place.why }, '아직 못 옮겨요'));
    const meta = h('span.r3', {}, h('span.when', {}, now ? `${e.t.day === null || e.t.day === undefined ? '' : `${Math.floor(e.t.day / 7) + 1}주 ${WEEK[e.t.day % 7]} · `}${when(e)}` : when(e)), chips(fxOf(v)),
      says(v.pages.flatMap((p) => p.list)).length > 0 && h('span', {}, `원고 ${says(v.pages.flatMap((p) => p.list)).length}줄`), asks > 0 && h('span', {}, `답 ${asks}개`),
      broken > 0 && h('span.fl-flag.bad', {}, '끊어짐'), now && texts && h('span', { title: texts.join('\n') }, `글 조건 ${texts.length}`));
    const cls = (now ? '.now' : '') + (b.meet ? '.meet' : '') + (ui.sel === b.id ? '.sel' : '') + (passes(e, ui.f, '') ? '' : '.out') + state(b.key);
    return h('div.fl-box' + cls, at(b), h('button.fl-card', { 'data-id': b.id, 'aria-current': ui.sel === b.id ? 'true' : null, title: texts ? `${v.title}\n글로만 적힌 조건: ${texts.join(' · ')}` : v.title, onclick: () => ctx.tap(b.id) },
      h('span.fl-in', {}, head, h('span.r2', {}, faces(v), h('b', {}, v.title)), meta, said)));
  };
  const answer = (b) => {
    const v0 = EV.get(id), c = b.col, fx = c.o ? fxTexts(c.o).filter(real) : [], lines = c.o ? says(c.o.list).length : 0;
    const label = c.none ? (asked.answers.length === 1 ? '답을 안 고름' : asked.answers.length === 2 ? '두 답 모두 안 고름' : '어느 답도 안 고름') : c.arm ? c.label : `“${c.label}”`;
    return h('div.fl-box' + state(b.key), at(b), h('button.fl-ans' + (c.none ? '.none' : '') + (S.pick === c.key ? '.sel' : ''), { 'data-col': c.key, 'aria-pressed': String(S.pick === c.key), title: label, onclick: () => ctx.pick(c.key) },
      h('span.fl-in', {}, h('b', {}, label), h('span.r3', {}, c.arm ? h('span', {}, '끝의 조건 갈래 · 위에서부터 처음 맞는 것') : [chips(fx), c.none ? h('span', {}, v0.own ? '답 대사 없음' : '옛 저장에서만 확인됨') : lines > 0 && h('span', {}, `대사 ${lines}줄`)]))));
  };

  const wires = svg('svg', { class: 'fl-wires', 'aria-hidden': 'true', width: L.width, height: L.height });
  const rank = (e) => (on?.has(e) ? 1 : 0);
  for (const e of [...L.edges].sort((a, b) => rank(a) - rank(b))) {
    const cls = `${e.cls}${on ? (on.has(e) ? ' on' : ' off') : ''}`, [x, y] = e.pts.at(-1);
    wires.append(svg('path', { class: cls, d: 'M' + e.pts.map((p) => p.map(Math.round).join(' ')).join('L'), 'data-from': e.from, 'data-to': e.to }),
      svg('path', { class: cls + ' tip', d: `M${x - 4} ${y - 6}L${x} ${y}L${x + 4} ${y - 6}` }));
  }
  const tags = L.tags.map((t) => h(`span.fl-why.${t.e.cls}${on ? (on.has(t.e) ? '.on' : '.off') : ''}`, { style: `left:${t.x}px;top:${t.y}px`, title: atoms(condOf(t.e.to)).map(textOf).join('\n') }, t.text));
  const rowName = (g) => (typeof g === 'string' ? g : g.day === null ? '때 미정' : [`${Math.floor(g.day / 7) + 1}주`, h('br'), WEEK[g.day % 7]]);
  const times = h('div.fl-times', { 'aria-hidden': 'true' }, L.rows.map((r, i) => (i && L.rows[i - 1].group === r.group ? null : h('span', { style: `top:${r.y}px;height:${r.h}px` }, rowName(r.group)))));
  const answers = L.rows.flatMap((r) => r.boxes).filter((b) => b.type === 'answer');
  const heads = h('div.fl-heads', { 'aria-hidden': 'true' }, answers.map((b) => h('button' + (S.pick === b.col.key ? '.on' : ''), { tabIndex: -1, style: `left:${b.x}px;width:${b.w}px`, onclick: () => ctx.pick(b.col.key) }, short(b.col.none ? '안 고름' : b.col.label, Math.floor(b.w / 13)))));
  // 「어느 답이든」 이어지는 것의 띠
  const bands = L.bands.map((b) => h('div.fl-band', { style: `left:${SIZE.label}px;top:${b.y}px;width:${L.width - SIZE.label - 4}px;height:${b.h + 4}px` }, h('b', {}, asked.answers.length ? '어느 답이든' : '어느 갈래든')));
  // 그림 위 자리를 안 쓰게 도구 줄 끝에 둔다
  const extra = [
    L.hiddenCols > 0 && h('button.btn.soft', { onclick: () => { S.more = { ...S.more, cols: (S.more.cols ?? 0) + 6 }; paint(); } }, `답 ${L.hiddenCols}개 더`),
    L.upHidden > 0 && h('button.btn.soft', { onclick: () => { S.more = { ...S.more, up: (S.more.up ?? 0) + 8 }; paint(); } }, `앞 ${L.upHidden}개 더`),
    L.old.length > 0 && h('button.btn.soft', { 'aria-pressed': 'false', onclick: () => { S.showOld = true; paint(); } }, `옛 저장 전용 ${L.old.length}개 보기`),
    S.showOld && h('button.btn.soft', { 'aria-pressed': 'true', onclick: () => { S.showOld = false; paint(); } }, '옛 저장 전용 접기'),
    L.nodes.size === 0 && h('p.none', {}, '이어지는 이벤트가 아직 없어요.'),
  ];
  const sheet = h('div.fl-sheet', { style: `width:${L.width}px;height:${L.height}px` }, bands, heads, times, wires, L.rows.flatMap((r) => r.boxes).map(card), tags);
  box.querySelector('.fl-tools .fl-help')?.before(...extra.filter(Boolean));
  const canvas = h('div.fl-canvas', { 'aria-label': '이어짐' }, sheet);
  view = { canvas, sheet, model: L, answerTop: answers[0] ? answers[0].y + answers[0].h : Infinity };
  const zoomBar = h('div.fl-zoom', {}, h('button', { onclick: () => zoom(1 / 1.25), 'aria-label': '줄이기' }, '−'), h('button.fl-pct', { onclick: () => zoom(1 / S.z), title: '원래 크기' }, '100%'), h('button', { onclick: () => zoom(1.25), 'aria-label': '키우기' }, '＋'), h('button.all', { onclick: fit }, '한눈에'));
  const mini = minimap(S);
  view.mini = mini;
  box.append(h('div.fl-area', {}, canvas, mini, zoomBar));
  wire(canvas, ctx);
  // 보던 자리. 처음이면 글이 읽히는 크기에서 지금 카드가 보이게
  const fresh = !S.cam;
  if (fresh) S.z = clamp(Math.min(1, canvas.clientWidth / L.width), 0.85);
  applyZoom(S.z);
  if (fresh) S.cam = { x: 0, y: 0 };
  canvas.scrollLeft = S.cam.x; canvas.scrollTop = S.cam.y;
  seen(S);
  if (ui.sel && ui.sel !== S.shown && L.boxes.has(ui.sel)) show(ui.sel);
  S.shown = ui.sel;
  if (S.focus) { const c = $(`.fl-card[data-id="${CSS.escape(S.focus)}"]`, canvas); if (c && (!document.activeElement || document.activeElement === document.body)) c.focus({ preventScroll: true }); S.focus = null; }
}
function applyZoom(z) {
  view.sheet.style.zoom = z;
  view.sheet.style.setProperty('--view', `${view.canvas.clientWidth / z}px`); // 넓은 카드의 글이 화면 안에 남는 폭
  view.mini.classList.toggle('fits', view.model.width * z <= view.canvas.clientWidth + 1 && view.model.height * z <= view.canvas.clientHeight + 1);
  $('.fl-pct', view.canvas.parentElement).textContent = `${Math.round(z * 100)}%`;
}
/** 민 자리를 적고, 답 줄이 위로 지나가면 답 머리를 남긴다 */
function seen(S) {
  const c = view.canvas;
  S.cam = { x: c.scrollLeft, y: c.scrollTop };
  c.classList.toggle('below', c.scrollTop > view.answerTop * S.z);
  const eye = view.mini?.querySelector('.fl-eye');
  if (eye) for (const [k, n] of Object.entries({ x: c.scrollLeft / S.z, y: c.scrollTop / S.z, width: c.clientWidth / S.z, height: c.clientHeight / S.z })) eye.setAttribute(k, n);
}
function zoomTo(S, z, x = view.canvas.clientWidth / 2, y = view.canvas.clientHeight / 2) {
  const c = view.canvas, r = z / S.z, to = [(c.scrollLeft + x) * r - x, (c.scrollTop + y) * r - y];
  S.z = z; applyZoom(z); [c.scrollLeft, c.scrollTop] = to; seen(S);
}
let current = null; // 지금 그림의 ctx
const zoom = (f, x, y) => zoomTo(current.S, clamp(current.S.z * f), x, y);
function fit() {
  const c = view.canvas, L = view.model;
  zoomTo(current.S, clamp(Math.min(1, (c.clientWidth - 8) / L.width, (c.clientHeight - 8) / L.height)));
  c.scrollLeft = c.scrollTop = 0; seen(current.S);
}
/** 화면 밖이면 그 카드가 보이게 민다(남는 때 이름 · 답 머리에 안 가리게) */
function show(id) {
  const b = view.model.boxes.get(id); if (!b) return;
  const c = view.canvas, z = current.S.z, x = b.x * z, y = b.y * z, w = b.w * z, hh = b.h * z, left = SIZE.label * z, top = 48 * z;
  if (x < c.scrollLeft + left) c.scrollLeft = x - left; else if (x + w > c.scrollLeft + c.clientWidth - 8) c.scrollLeft = Math.min(x - left, x + w - c.clientWidth + 8);
  if (y < c.scrollTop + top) c.scrollTop = y - top; else if (y + hh > c.scrollTop + c.clientHeight - 8) c.scrollTop = Math.min(y - top, y + hh - c.clientHeight + 8);
  seen(current.S);
}
function minimap() {
  const L = view.model, s = svg('svg', { class: 'fl-mini', viewBox: `0 0 ${L.width} ${L.height}`, 'aria-hidden': 'true' });
  for (const b of L.boxes.values()) s.append(svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 16, class: b.type === 'now' ? 'mid' : b.id === ui.sel ? 'sel' : 'other' }));
  s.append(svg('rect', { class: 'fl-eye' }));
  const jump = (ev) => {
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(s.getScreenCTM().inverse()), c = view.canvas, z = current.S.z;
    c.scrollLeft = p.x * z - c.clientWidth / 2; c.scrollTop = p.y * z - c.clientHeight / 2; seen(current.S);
  };
  s.addEventListener('pointerdown', (ev) => { s.setPointerCapture(ev.pointerId); jump(ev); });
  s.addEventListener('pointermove', (ev) => ev.buttons && jump(ev));
  return s;
}
/** 끌어 움직이기(손가락은 브라우저가 민다) · 두 손가락 · Ctrl+휠 · 글쇠 */
function wire(canvas, ctx) {
  current = ctx;
  let drag = null, moved = 0, pinch = 0;
  canvas.addEventListener('scroll', () => seen(ctx.S));
  canvas.addEventListener('wheel', (ev) => {
    if (!ev.ctrlKey && !ev.metaKey) return;
    ev.preventDefault(); const r = canvas.getBoundingClientRect(); zoom(Math.exp(-ev.deltaY * 0.01), ev.clientX - r.left, ev.clientY - r.top);
  }, { passive: false });
  canvas.addEventListener('pointerdown', (ev) => { moved = 0; drag = ev.pointerType === 'mouse' && ev.button === 0 ? [ev.clientX, ev.clientY] : null; });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag || !ev.buttons) return;
    const dx = ev.clientX - drag[0], dy = ev.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (moved <= 6) return;
    canvas.setPointerCapture(ev.pointerId); canvas.scrollLeft -= dx; canvas.scrollTop -= dy; drag = [ev.clientX, ev.clientY];
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('click', (ev) => { if (moved > 6) { ev.stopPropagation(); ev.preventDefault(); moved = 0; } }, true);
  const far = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  canvas.addEventListener('touchmove', (ev) => {
    if (ev.touches.length !== 2) { pinch = 0; return; }
    ev.preventDefault(); const d = far(ev.touches); if (pinch) zoom(d / pinch); pinch = d;
  }, { passive: false });
  canvas.addEventListener('touchend', () => { pinch = 0; });
  canvas.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if ('+=-_0'.includes(ev.key)) { ev.preventDefault(); return ev.key === '0' ? fit() : zoom('+='.includes(ev.key) ? 1.25 : 0.8); }
    const at = view.model.boxes.get(ev.target.closest('.fl-card')?.dataset.id);
    if (!at) return;
    if (ev.key === 'c' || ev.key === 'C') { ev.preventDefault(); ctx.centerOn(at.id); return paint(); }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (!dir) return;
    ev.preventDefault();
    const [dx, dy] = dir, mid = (b) => [b.x + b.w / 2, b.y + b.h / 2], [x, y] = mid(at);
    const cost = (b) => { const [u, v] = mid(b); return dx ? (u - x) * dx + Math.abs(v - y) * 4 : (v - y) * dy + Math.abs(u - x) * 0.5; };
    const to = [...view.model.boxes.values()].filter((b) => (b.type === 'now' || b.type === 'event') && !b.key.startsWith('lost:') && b !== at && (dx ? (mid(b)[0] - x) * dx > 1 : (mid(b)[1] - y) * dy > 1)).sort((a, b) => cost(a) - cost(b))[0];
    if (to) { show(to.id); $(`.fl-card[data-id="${CSS.escape(to.id)}"]`, canvas).focus({ preventScroll: true }); }
  });
}

// ── 오른쪽 칸: 누른 답 ──
/** 그 답으로 바로 이어지는 이벤트 */
const followers = (L, key) => [...L.nodes.values()].filter((n) => n.cols.includes(key) && L.edges.some((e) => e.to === n.id && e.cols.includes(key))).sort((a, b) => a.cols.length - b.cols.length || a.depth - b.depth);
function answerPane(ctx, key, guarded) {
  openPane(() => {
    const S = ctx.S, id = S.center, v = EV.get(id); if (!v || S.pick !== key) return null;
    const { answers, arms } = choices(id), col = [...answers, ...arms].find((c) => c.key === key) ?? { key, none: true };
    const n = answers.indexOf(col), list = view ? followers(view.model, key) : [];
    const head = col.none ? '답을 안 고른 길' : col.arm ? '끝의 조건 갈래' : `누른 답 · 답 ${n + 1}`;
    const next = [h('h3', {}, `이어지는 이벤트 ${list.length}`), list.length ? list.slice(0, 20).map((f) => {
      const e = entry(f.id);
      return h('button.go', { onclick: () => openEvent(f.id) }, h('span', {}, h('b', {}, e.v.title), placeBadge(e.v, true), h('small', {}, [e.v.when, f.cols.length > 1 && '다른 답에서도 와요', e.place.why].filter(Boolean).join(' · '))));
    }) : h('p.none', {}, '이 답으로 이어지는 이벤트가 없어요.')];
    let edit;
    if (col.none) edit = h('p.none', {}, v.own ? '답이 아니라 조건이에요. 답을 안 고르면 나와요.' : '답이 아니라 조건이에요. 옛 저장에서만 확인됐고, 새 게임 화면에서 생기는지는 확인하지 못했어요.');
    else if (col.arm) edit = [h('p.none', {}, '갈래의 조건과 차례는 이 이벤트 칸에서 고쳐요.')];
    else if (v.own) {
      const e = draft(id), o = deep(e.cmds).flatMap((c) => c.opts ?? []).find((x) => x.id === col.ans);
      const change = (fn) => { if (!guarded(() => editEvent(id, fn))) paint(); };
      edit = [h('h3', {}, '답 글'), textBox('b', o.label, '답', (value) => change(() => { o.label = value; })),
        h('h3', {}, '바뀌는 수치'), fxChips([], o.fx, (fn) => change(() => { fn((o.fx ??= [])); if (!o.fx.length) delete o.fx; }), e.who),
        h('h3', {}, '이어지는 대사'), lines(col.o),
        h('h3', {}, '고르면'), goTo(e, o, change)];
    } else {
      const fx = fxTexts(col.o).filter(real);
      // 고칠 수 있는지는 edit.mjs에 묻는다
      const at = (i) => [id, col.beat, col.ans, i], all = [...(col.o.fx ?? []), ...(col.o.more ?? [])], why = new Set();
      const values = fxTexts(col.o).map((text, i) => {
        if (!real(text) || !all[i]) return null;
        const can = editable(...at(i));
        if (can.mode !== 'edit') { if (can.why) why.add(can.why); return chip(text); }
        const input = h('input', { type: 'number', value: can.value, 'aria-label': `${text} 바꾸는 양`, onchange: () => { const no = setValue(...at(i), +input.value); if (no) { toast(no); input.value = can.value; } } });
        return h('label.fl-val', {}, h('span', {}, text), input);
      }).filter(Boolean);
      edit = [h('h2', {}, `“${col.label}”`), h('h3', {}, '바뀌는 수치'), h('div.fxs', {}, values.length ? values : chips(fx)), [...why].map((t) => h('p.none', {}, t)),
        h('h3', {}, '이어지는 대사'), lines(col.o), h('p.none', {}, '원래 있던 이벤트의 조건은 여기서 보기만 해요.')];
    }
    const target = list.find((f) => f.cols.length === 1) ?? list[0], pickIt = col.ans === undefined ? null : { ev: id, beat: col.beat, ans: col.ans };
    const test = () => (target && pickIt ? playPick(target.id, pickIt) : v.own ? playReal(id) : (openEvent(id), play()));
    return [bar(head, h('button.btn.soft', { onclick: () => { S.pick = null; openEvent(id); } }, '이벤트 칸')),
      h('article.post.form.fl-edit', {}, edit, next,
        h('button.btn.main.fl-test', { onclick: test, title: target && pickIt ? `「${EV.get(target.id).title}」부터 이 답을 고른 것으로 열어요` : '이 이벤트부터 열어요. 답은 화면에서 골라 주세요' }, icon('play'), target && pickIt ? '이 답으로 테스트' : '이 이벤트 테스트'))];
  });
}
function lines(o) {
  const list = says(o.list), row = (c, n) => h('p', {}, c.who && h('b', {}, NAME[c.who] ?? c.who), ' ', n ? short(readable(c.text), n) : readable(c.text));
  const box = h('div.fl-lines', {}, h('p.none', {}, `${list.length}줄`), list.slice(0, 3).map((c) => row(c, 48)),
    list.length > 3 && h('button.btn.soft', { onclick: () => box.replaceChildren(h('p.none', {}, `${list.length}줄`), ...list.map((c) => row(c))) }, `${list.length}줄 모두 보기`));
  return box;
}

export { answerPane, drawLanes };
