// 마인드맵 그리기, 움직이기, 끌어 옮기기.
import { chName } from './time.mjs';
import { $, comma, h, icon, svg, toast } from './dom.mjs';
import { sceneOf } from './data.mjs';
import { DB, ui, undo } from './state.mjs';
import { KINDS, armText, atoms, kindOf, link, readable, rows, setText, textOf } from './text.mjs';
import { ANYTIME, EV, branchOf, branchTag, byAns, bySeen, faintLanes, faints, oddsOf, pct, timed } from './model.mjs';
import { inMap, itemsOf, laneNames, whyStuck, mapName, maps, placed, rowOf, seat, subNames } from './seat.mjs';
import { avatar } from './form.mjs';
import { mapForm, openPane, place, post } from './panel.mjs';
import { openItem } from './database.mjs';
import { problems } from './changes.mjs';
import { paint } from './frame.mjs';
import { followersOf } from './entries.mjs';
import { onView } from './views.mjs';

// ── 마인드맵 나무
function evNode(id, key, trail, { ref, from } = {}) {
  const v = EV.get(id), k = key + '>' + id, open = ui.open.has(k), up = [...trail, id], kids = [];
  const isFrom = (c) => from && atoms(c).some((a) => { const f = link(a); return f && f.ev === from.ev && (!from.ans || f.ans === from.ans); });
  const cond = [...rows(v.cond), ...rows(v.add)].filter((c) => !isFrom(c));
  const later = (bySeen.get(id) ?? []).filter((x) => x !== id && !EV.get(x).old && !trail.includes(x));
  const more = v.pages.flatMap((p) => p.list).reduce((n, c) => n + (c.opts?.length ?? 0) + (c.arms?.length ?? 0) + (c.c === 'set' ? 1 : 0), 0)
    + v.pages.filter((p) => p.end || (!p.first && !p.list.some((c) => c.c === 'ask'))).length + later.length;
  if (open) {
    if (v.own) ownKids(v, k, up, kids);
    else for (const p of v.pages) {
      if (p.first) for (const c of p.list) for (const o of c.opts ?? []) kids.push(ansNode(v, o, k, up));
      else if (!pageFrom(v, p)) kids.push(pageNode(v, p, k, up));
      if (p.end) kids.push({ t: 'val', k: `${k}=${p.id}`, text: p.end.map((f) => setText(f)), kids: [] });
    }
    for (const x of later) kids.push(evNode(x, k, up, { ref: true, from: { ev: id } }));
  }
  const node = { t: 'ev', k, id, ref, more, open, kids };
  return cond.length ? { t: 'cond', k: k + '#c', rows: cond, more: 0, kids: [node] } : node;
}
/** 새 이벤트: 지표 바꾸기는 한 줄로 묶고 갈래를 그 뒤에 */
function ownKids(v, k, up, kids) {
  const list = v.pages[0].list, sets = list.filter((c) => c.c === 'set');
  const val = sets.length ? { t: 'val', k: k + '=v', text: sets.map(setText), kids: [] } : null;
  if (val) kids.push(val);
  for (const c of list) {
    if (c.c === 'ask') for (const o of c.opts) kids.push(ansNode(v, o, k, up));
    if (c.c !== 'if') continue;
    const od = oddsOf(list, c);
    for (const [i, a] of c.arms.entries()) (val?.kids ?? kids).push({ t: 'ans', k: `${k}?${a.id}`, label: armText(c, a), fx: od ? [pct(od[i])] : [], id: v.id, kids: a.go && EV.has(a.go) && !up.includes(a.go) ? [evNode(a.go, `${k}?${a.id}`, up, { ref: true })] : [] });
  }
}
/** 이 쪽이 앞쪽의 어느 답에서 이어지는가 */
const pageFrom = (v, p) => atoms(p.cond).map((a) => [link(a), a.not]).find(([f, not]) => f?.ev === v.id && f.ans !== undefined && !not)?.[0];
function pageNode(v, p, k, up) {
  const key = k + '/' + p.id;
  return { t: 'page', k: key, id: v.id, p, say: p.list.find((c) => c.c === 'say'), kids: up.includes(p) ? [] : p.list.flatMap((c) => c.opts ?? []).map((o) => ansNode(v, o, key, [...up, p])) };
}
function ansNode(v, o, k, up) {
  const key = k + '?' + o.id, kids = [];
  for (const p of v.pages) if (!p.first && !up.includes(p) && atoms(p.cond).some((a) => { const f = link(a); return f?.ev === v.id && f.ans === o.id && !a.not; })) kids.push(pageNode(v, p, key, up));
  for (const x of byAns.get(v.id + '|' + o.id) ?? []) if (EV.has(x) && !EV.get(x).old && !up.includes(x)) kids.push(evNode(x, key, up, { ref: true, from: { ev: v.id, ans: o.id } }));
  return { t: 'ans', k: key, label: readable(o.label) || '빈 답', fx: fxTexts(o), id: v.id, ans: o.id, kids };
}
/** 답에 걸린 지표. 자료에 글로 적힌 것과 툴로 더한 것 */
const fxTexts = (o) => [...(o.fx ?? []), ...(o.more ?? [])].map((f) => (typeof f === 'string' ? f : setText(f)));
/** 흐린 가지의 이벤트. 조건과 이어지는 것은 그 이벤트 자리에서 본다 */
const faintNode = (v, key) => ({ t: 'ev', k: key + '>' + v.id, id: v.id, ref: true, faint: true, more: 0, kids: [] });
function mapNode(id) {
  const soft = id === '본편' ? faints().map((v) => [v, faintLanes(v)]) : [], of = (lane) => soft.filter(([, l]) => l.includes(lane)).map(([v]) => v);
  const root = { t: 'root', k: id, label: mapName(id), open: true, count: inMap(id).length, more: 0, kids: laneNames(id).map((lane) => {
    const k = id + '|' + lane, all = itemsOf(id, lane), maybe = of(lane), subs = subNames(id, lane), open = ui.open.has(k), at = { area: id, lane };
    const list = (sub, key) => [...itemsOf(id, lane, sub).map((v) => evNode(v.id, key, [])), { t: 'add', k: key + '+', at: { ...at, sub }, more: 0, kids: [] }];
    const kids = !open ? [] : subs.length > 1 || subs[0] ? subs.map((s) => {
      const sk = k + '|' + s, so = !ui.open.has(sk + '!');
      return { t: 'sub', k: sk, label: s || '그 밖', more: itemsOf(id, lane, s).length, open: so, flip: true, at: { ...at, sub: s }, kids: so ? list(s, sk) : [] };
    }) : list('', k);
    if (open && id === '본편' && /^\d+주$/.test(lane) && subs.length) kids.push({ t: 'add', k: k + '+', at: { ...at, days: true }, label: '＋ 다른 요일', more: 0, kids: [] });
    if (open && maybe.length) {
      const sk = k + '|~', so = !ui.open.has(sk + '!');
      kids.push({ t: 'sub', k: sk, label: '이 주에 뜰 수 있어요', faint: true, flip: true, open: so, more: maybe.length, kids: so ? maybe.map((v) => faintNode(v, sk)) : [] });
    }
    return { t: 'lane', k, label: lane, more: all.length + maybe.length, open, at: { ...at, sub: '' }, kids };
  }) };
  const rest = of(ANYTIME), k = id + '|' + ANYTIME, open = ui.open.has(k);
  if (rest.length) root.kids.push({ t: 'lane', k, label: ANYTIME, faint: true, more: rest.length, open, kids: open ? rest.map((v) => faintNode(v, k)) : [] });
  return root;
}
function tree() {
  if (ui.map !== '전체') return mapNode(ui.map);
  const kids = maps().map(({ id, name, own }) => ({ t: 'lane', k: '*' + id, label: chName(name), count: inMap(id).length, map: id, more: 0,
    kids: [{ t: 'cloud', k: `*${id}|`, map: id, lanes: laneNames(id).map((l) => [l, itemsOf(id, l).length]).filter(([, n]) => n || own), kids: [] }] }));
  return { t: 'root', k: '*', label: 'DEBUT', count: [...EV.values()].filter((v) => !v.old).length, open: true, more: 0, kids, both: true };
}
// ── 그리기
let W, stage, nodes = new Map();
function draw(n) {
  const tap = (ev) => { ev.stopPropagation(); toggle(n); };
  const more = n.more ? h('span.more', { role: 'button', tabIndex: 0, 'aria-expanded': String(!!n.open), 'aria-label': n.open ? '접기' : `${n.more}개 펼치기`, onclick: tap, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tap(ev); } } }, n.open ? '−' : String(n.more)) : null;
  switch (n.t) {
    case 'root': return h('button.n.root', { onclick: () => fit() }, n.label, h('small', {}, `이벤트 ${comma(n.count)}개`));
    case 'lane': return h('button.n.' + (n.map ? 'lane' : 'lane.small') + (n.faint ? '.faint' : ''), { onclick: () => (n.map ? toMap(n.map) : toggle(n)) }, n.label, n.map && h('small', {}, String(n.count)), more);
    case 'cloud': return h('div.n.cloud', {}, n.lanes.map(([l, c]) => h('button', { onclick: () => toMap(n.map, l) }, l, h('small', {}, String(c)))));
    case 'sub': return h('button.n.sub' + (n.faint ? '.faint' : ''), { onclick: () => toggle(n) }, n.label, more);
    case 'cond': return h('div.n.cond.k-' + kindOf(n.rows[0]).replace(' ', ''), {}, n.rows.map((c) => h('p', {}, textOf(c))));
    case 'val': return h('div.n.val', {}, n.text.map((t) => h('p', {}, t)));
    case 'ans': return h('button.n.ans', { onclick: () => select(n.id, n) }, h('span', {}, n.label), n.fx.length ? h('em', {}, n.fx.join(' · ')) : null);
    case 'add': return h('button.n.add', { onclick: () => place(n.at) }, n.label ?? '＋ 이벤트 놓기');
    case 'page': return h('button.n.ev', { onclick: () => select(n.id, n) }, h('span.av', {}, icon('LINK')), h('span', {}, h('b', {}, n.say ? readable(n.say.text) : n.p.kind), h('small', {}, [n.p.wait, n.p.kind].filter(Boolean).join(' · '))));
  }
  const v = EV.get(n.id), at = n.ref ? v.when : [v.lane, v.sub].reduce((w, x) => (x && w.startsWith(x + ' ') ? w.slice(x.length + 1).replace(/^· /, '') : w), v.when);
  const mark = branchOf(v) !== 'main' && branchTag(v), from = n.faint && v.area !== '본편' ? mapName(v.area) : v.kind;
  return h('button.n.ev' + (n.ref ? '.ref' : '') + (n.faint ? '.faint' : '') + (ui.sel === n.id ? '.sel' : ''), { onclick: () => (n.faint && v.area !== '본편' ? go(n.id) : select(n.id, n)) }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, mark, mark && ' ', v.for && h('span.tag.for', {}, `${v.for.length}명`), v.for && ' ', placed(v) ? `${at} · ${from}` : v.when)), more);
}
const GAPX = { root: 64, lane: 56, sub: 44, ev: 60, ans: 48, cond: 26, page: 48, val: 48 };
const gapY = (n) => (n.both ? 34 : n.t === 'root' ? 14 : n.t === 'lane' ? (n.map ? 8 : 20) : 12);
/** 화면 가운데에서 가까운 차례로. 다시 그린 뒤에도 보던 자리를 지킨다 */
const nearCenter = () => { const x = (stage.clientWidth / 2 - ui.cam.x) / ui.cam.z, y = (stage.clientHeight / 2 - ui.cam.y) / ui.cam.z; return [...nodes.values()].map((n) => ({ k: n.k, x: n.x, y: n.y, d: Math.hypot(n.x + n.w / 2 - x, n.y + n.h / 2 - y) })).sort((a, b) => a.d - b.d); };
function render(anchor) {
  if (!onView('map') || !stage?.isConnected) return;
  const hot = document.activeElement?.closest?.('.n'), inner = hot === document.activeElement ? '' : '.more';
  const was = nodes.get(anchor), keep = was ? [{ k: anchor, x: was.x, y: was.y }] : nearCenter(), root = tree(), left = new Set();
  const wires = svg('svg', { class: 'wires' });
  nodes = new Map(); W.replaceChildren(wires);
  if (root.both) { // 왼쪽 오른쪽에 고르게
    const size = (n) => (n.kids.length ? n.kids.reduce((a, c) => a + size(c), 0) : 1 + (n.lanes?.length ?? 0) / 3);
    let a = 0, b = 0; for (const c of root.kids) if (a <= b) a += size(c) + .5; else { left.add(c); b += size(c) + .5; }
  }
  const mount = (n, up, l) => { Object.assign(n, { up, l, el: draw(n) }); if (l) n.el.classList.add('l'); n.el.dataset.k = n.k; W.append(n.el); nodes.set(n.k, n); for (const c of n.kids) mount(c, n, n.both ? left.has(c) : l); };
  mount(root, null, false);
  for (const n of nodes.values()) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; }
  layout(root, left);
  for (const n of nodes.values()) {
    n.el.style.left = n.x + 'px'; n.el.style.top = n.y + 'px';
    const u = n.up; if (!u) continue;
    const x1 = n.l ? u.x : u.x + u.w, x2 = n.l ? n.x + n.w : n.x, y1 = u.y + u.h / 2, y2 = n.y + n.h / 2, m = (x1 + x2) / 2;
    n.wire = svg('path', { d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, class: n.faint ? 'faint' : u.t === 'ans' || n.t === 'ans' ? 'ans' : '' }); wires.append(n.wire);
  }
  const hold = keep.find((n) => nodes.has(n.k));
  if (hold) { const n = nodes.get(hold.k); ui.cam.x += (hold.x - n.x) * ui.cam.z; ui.cam.y += (hold.y - n.y) * ui.cam.z; }
  light(); cam();
  const back = hot && nodes.get(hot.dataset.k)?.el; (inner && back ? $(inner, back) : back)?.focus({ preventScroll: true });
}
function layout(root, left) {
  const tall = (n, kids = n.kids) => (n.tall = Math.max(n.h, kids.reduce((s, c) => s + tall(c), 0) + Math.max(0, kids.length - 1) * gapY(n)));
  const lay = (n, x, y, dir, kids = n.kids) => {
    n.x = dir < 0 ? x - n.w : x; n.y = y - n.h / 2;
    let t = y - (kids.reduce((s, c) => s + c.tall, 0) + Math.max(0, kids.length - 1) * gapY(n)) / 2;
    for (const c of kids) { lay(c, dir < 0 ? n.x - GAPX[n.t] : n.x + n.w + GAPX[n.t], t + c.tall / 2, dir); t += c.tall + gapY(n); }
  };
  if (root.both) {
    const R = root.kids.filter((c) => !left.has(c)), L = root.kids.filter((c) => left.has(c));
    tall(root, L); lay(root, root.w, 0, -1, L); tall(root, R); lay(root, 0, 0, 1, R); return;
  }
  tall(root); lay(root, 0, 0, 1);
  const open = root.kids.filter((c) => c.open); if (open.length === 1) root.y = open[0].y + (open[0].h - root.h) / 2;
}
/** 고른 이벤트까지 오는 길과 걸러 본 조건을 밝힌다 */
function light() {
  W.classList.toggle('dim', ui.chip !== '전체');
  for (const n of nodes.values()) { n.el.classList.remove('on'); n.wire?.classList.remove('on'); }
  if (ui.chip !== '전체') for (const n of nodes.values()) if (n.t === 'cond' && n.rows.some((c) => kindOf(c) === ui.chip)) { n.el.classList.add('on'); n.kids[0].el.classList.add('on'); }
  if (ui.sel) for (let n = nodes.get(ui.path); n; n = n.up) { n.el.classList.add('on'); n.wire?.classList.add('on'); }
}
const cam = () => { ui.camSet = true; W.style.transform = `translate(${ui.cam.x}px,${ui.cam.y}px) scale(${ui.cam.z})`; const t = $('.zoom .pct'); if (t) t.textContent = pct(ui.cam.z); };
function fit(max = 1, min = .3) {
  const l = [...nodes.values()]; if (!l.length) return;
  const x0 = Math.min(...l.map((n) => n.x)), y0 = Math.min(...l.map((n) => n.y)), x1 = Math.max(...l.map((n) => n.x + n.w)), y1 = Math.max(...l.map((n) => n.y + n.h));
  const w = stage.clientWidth, H = stage.clientHeight, top = H < 440 ? 16 : 60, foot = ui.map === '전체' ? 72 : 20, side = w < 900 ? 24 : 80, z = Math.max(min, Math.min(max, (w - side) / (x1 - x0), (H - top - foot - 20) / (y1 - y0)));
  ui.cam = { z, x: ui.map === '전체' || (x1 - x0) * z <= w - side ? (w - (x1 - x0) * z) / 2 - x0 * z : side / 2 - x0 * z, y: top + (H - top - foot) / 2 - ((y0 + y1) / 2) * z }; cam();
}
function look(k, z, at = .34) {
  const n = nodes.get(k); if (!n) return; if (z) ui.cam.z = z;
  ui.cam.x = stage.clientWidth * at - (n.x + n.w / 2) * ui.cam.z; ui.cam.y = stage.clientHeight / 2 - (n.y + n.h / 2) * ui.cam.z; cam();
}
function toggle(n) { const k = n.flip ? n.k + '!' : n.k; ui.open.has(k) ? ui.open.delete(k) : ui.open.add(k); render(n.k); }
function zoomAt(f, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  const z = Math.min(1.6, Math.max(.12, ui.cam.z * f)), r = z / ui.cam.z;
  ui.cam = { z, x: x - (x - ui.cam.x) * r, y: y - (y - ui.cam.y) * r }; cam();
}
function select(id, n) {
  Object.assign(ui, { sel: id, path: n?.k ?? ui.path, pick: n?.ans ?? null });
  if (n?.t === 'ev' && n.more && !n.open) ui.open.add(n.k);
  openPane(() => (EV.has(id) ? post(EV.get(id)) : null), id); render(n?.k);
}
/** 플로우의 다른 보기(flow.mjs)가 대신 받으면 true. id 없이 부르면 전체 구조로 돌아온다 */
let route = () => false;
const setRoute = (fn) => { route = fn; };
/** 어디에 있든 그 이벤트 자리로 */
function go(id) {
  const v = EV.get(id); if (!v || route(id)) return;
  if (!placed(v) || v.old) return openItem('이벤트', id);
  const soft = !timed(v), name = soft ? faintLanes(v)[0] : v.lane, lane = v.area + '|' + name;
  const k = soft ? lane + (name === ANYTIME ? '' : '|~') : subNames(v.area, v.lane).some(Boolean) ? `${lane}|${v.sub ?? ''}` : lane;
  if (!ui.open.has(lane)) for (const l of laneNames(v.area)) ui.open.delete(v.area + '|' + l);
  ui.open.add(lane); ui.open.delete(k + '!'); ui.open.add(k + '>' + id);
  Object.assign(ui, { page: '이벤트', view: 'map', map: v.area, sel: id, path: k + '>' + id, pick: null, camSet: true, lo: false });
  openPane(() => (EV.has(id) ? post(EV.get(id)) : null), id); paint(); look(ui.path, .82, .27);
}
function makeStage(box) {
  const zoom = h('div.zoom', {}, h('button', { onclick: () => zoomAt(1 / 1.25), 'aria-label': '줄이기' }, '−'), h('button.pct', { onclick: () => zoomAt(1 / ui.cam.z), title: '원래 크기' }, '100%'), h('button', { onclick: () => zoomAt(1.25), 'aria-label': '키우기' }, '＋'),
    h('button.t.all', { onclick: () => { const ks = laneNames(ui.map).map((l) => ui.map + '|' + l), all = ks.every((k) => ui.open.has(k)); for (const k of ks) all ? ui.open.delete(k) : ui.open.add(k); render(); fit(1, .1); } }, '모두 펼치기'), h('button.t', { onclick: () => fit(1.15, .1) }, '한눈에'));
  W = h('div.world'); stage = h('main.stage', { 'aria-label': '맵' }, h('div.head'), W, zoom); box.replaceChildren(stage); nodes = new Map(); wireStage();
}
function stageHead() {
  $('.head').replaceChildren(h('div.chips', { role: 'group', 'aria-label': '조건 종류' }, ['전체', ...KINDS].map((k) => h('button' + (ui.chip === k ? '.on' : ''), { 'aria-pressed': String(ui.chip === k), onclick: () => { ui.chip = k; stageHead(); light(); } }, k === '전체' ? '모든 조건' : k))),
    DB.maps[ui.map] ? h('button.btn.line.fixmap', { onclick: () => mapForm(ui.map) }, icon('edit'), '맵 고치기') : '');
  $('.zoom .all').hidden = ui.map === '전체';
}
function home() {
  if (!stage?.isConnected) return; // 다른 보기가 가운데 칸을 쓰는 중
  if (ui.map === '전체') return fit(1.15, innerHeight < 480 ? .62 : .3); // 폰에서는 글이 읽히는 크기로 가운데부터
  const o = [...nodes.values()].find((n) => n.t === 'lane' && n.open); if (o) look(o.k, .9, .16); else fit(1, .55);
}
function toMap(m, lane) {
  route();
  Object.assign(ui, { page: '이벤트', view: 'map', map: m, sel: null, path: null, camSet: true }); openPane(null);
  if (lane) for (const l of laneNames(m)) ui.open.delete(m + '|' + l);
  if (m !== '전체' && (lane || ![...ui.open].some((k) => k.startsWith(m + '|')))) { const l = lane ?? laneNames(m)[0]; if (l) ui.open.add(m + '|' + l); }
  nodes = new Map(); paint(); home();
}
// ── 맵 움직이기와 이벤트 끌어 옮기기
function wireStage() {
  const pts = new Map(); let moved = 0, grab = null;
  const at = (ev) => { const b = stage.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  const drop = () => { clearTimeout(grab?.timer); grab?.ghost?.remove(); $('.n.gap')?.remove(); cancelAnimationFrame(grab?.raf); stage.classList.remove('moving'); const g = grab; grab = null; return g; };
  stage.addEventListener('wheel', (ev) => { ev.preventDefault(); if (ev.ctrlKey || ev.metaKey) zoomAt(Math.exp(-ev.deltaY * .01), ...at(ev)); else { ui.cam.x -= ev.deltaX; ui.cam.y -= ev.deltaY; cam(); } }, { passive: false });
  stage.addEventListener('scroll', () => { stage.scrollTop = stage.scrollLeft = 0; });
  stage.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.zoom,.head') || ev.button > 0) return;
    pts.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0; if (pts.size > 1) { drop(); return; }
    const n = nodes.get(ev.target.closest('.n.ev')?.dataset.k), v = n?.t === 'ev' && (!n.ref || n.faint) && EV.get(n.id);
    if (!v || (!v.own && !sceneOf(v.id)) || !rowOf(v)) return;
    grab = { n, v, id: ev.pointerId, pos: at(ev) };
    if (ev.pointerType !== 'mouse') grab.timer = setTimeout(() => { if (grab && moved <= 6) lift(ev); }, 350); // 손가락은 길게 눌러야 끌린다
  });
  const lift = (ev) => {
    const lock = whyStuck(grab.v); if (lock) { drop(); return toast(lock); }
    const e = grab.n.el, ghost = e.cloneNode(true); ghost.classList.add('ghost'); ghost.style.cssText = `width:${e.offsetWidth}px;transform-origin:0 0;transform:scale(${ui.cam.z})`; stage.append(ghost);
    Object.assign(grab, { ghost, on: true }); stage.classList.add('moving'); stage.setPointerCapture(ev.pointerId); moved = 99; hover();
  };
  /** 끄는 동안 가장 가까운 틈을 찾고, 가장자리에서는 맵을 민다 */
  const hover = () => {
    if (!grab?.on) return; const [x, y] = grab.pos, w = stage.clientWidth, H = stage.clientHeight, edge = 44;
    const dx = x < edge ? 8 : x > w - edge ? -8 : 0, dy = y < edge + 20 ? 8 : y > H - edge ? -8 : 0; if (dx || dy) { ui.cam.x += dx; ui.cam.y += dy; cam(); }
    grab.ghost.style.left = x + 8 + 'px'; grab.ghost.style.top = y + 8 + 'px';
    const wx = (x - ui.cam.x) / ui.cam.z, wy = (y - ui.cam.y) / ui.cam.z, inside = [...nodes.values()].find((n) => (n.t === 'lane' || n.t === 'sub') && !n.open && n.at && wx >= n.x && wx <= n.x + n.w && wy >= n.y && wy <= n.y + n.h);
    if (inside?.k !== grab.over?.k) grab.over = inside && { k: inside.k, since: performance.now() };
    if (inside && performance.now() - grab.over.since > 500) { toggle(inside); grab.over = null; } // 접힌 가지 위에 잠깐 있으면 펼친다
    grab.to = nearest(wx, wy); let line = $('.n.gap'); if (!grab.to) line?.remove(); else { if (!line) { line = h('div.n.gap'); W.append(line); } line.style.left = grab.to.x + 'px'; line.style.top = grab.to.y + 'px'; }
    grab.raf = requestAnimationFrame(hover);
  };
  const nearest = (x, y) => {
    let best = null;
    for (const add of nodes.values()) {
      if (add.t !== 'add' || add.at.days) continue;
      const items = add.up.kids.filter((k) => k !== add && !k.faint);
      for (let i = 0; i <= items.length; i++) {
        const a = items[i - 1], b = items[i], gx = (b ?? a ?? add).x, gy = !b ? add.y - 6 : a ? (a.y + a.h + b.y) / 2 : b.y - 8, d = Math.abs(gy - y) + Math.max(0, gx - x - 40, x - gx - 300) * .6;
        if (!best || d < best.d) best = { d, x: gx, y: gy, at: add.at, before: b && (b.t === 'cond' ? b.kids[0].id : b.id) };
      }
    }
    return best && best.d < 260 ? best : null;
  };
  stage.addEventListener('pointermove', (ev) => {
    const a = pts.get(ev.pointerId); if (!a) return;
    const dx = ev.clientX - a[0], dy = ev.clientY - a[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (grab) grab.pos = at(ev);
    if (grab && !grab.on && moved > 6) { if (ev.pointerType === 'mouse') lift(ev); else drop(); }
    if (moved > 6 && !stage.classList.contains('drag')) { stage.classList.add('drag'); if (!grab?.on) stage.setPointerCapture(ev.pointerId); }
    if (grab?.on) { /* 맵은 가만히 */ }
    else if (pts.size === 2) {
      const now = [...pts].map(([id, v]) => (id === ev.pointerId ? [ev.clientX, ev.clientY] : v)), was = [...pts.values()], b = stage.getBoundingClientRect(), far = ([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      zoomAt(far(now) / Math.max(1, far(was)), (now[0][0] + now[1][0]) / 2 - b.left, (now[0][1] + now[1][1]) / 2 - b.top);
    } else if (moved > 6) { ui.cam.x += dx; ui.cam.y += dy; cam(); }
    pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  });
  const up = (ev) => {
    pts.delete(ev.pointerId); setTimeout(() => stage.classList.remove('drag'), 0); const g = drop(); if (!g?.on || ev.type !== 'pointerup' || !g.to) return;
    if (g.to.before === g.v.id) return;
    const same = g.to.at.area === g.v.area && g.to.at.lane === g.v.lane && (g.to.at.sub ?? '') === (g.v.sub ?? ''), list = itemsOf(g.v.area, g.v.lane, g.v.sub ?? ''), i = list.findIndex((x) => x.id === g.v.id);
    if (same && i >= 0 && (g.to.before ?? null) === (list[i + 1]?.id ?? null)) return;
    const had = new Set(problems().map((p) => p.text)), was = branchOf(g.v); if (!seat(g.v.id, g.to.at, g.to.before)) return;
    const bad = problems().find((p) => !p.soft && !had.has(p.text)), now = EV.get(g.v.id), tail = followersOf(g.v.id).length; const done = was !== 'main' && branchOf(now) === 'main' ? '메인으로 바꿨어요.' : '옮겼어요.'; // 겹쳐도 무엇이 바뀌었는지는 말한다
    toast(bad ? `${done} ${bad.text}` : `${done} ${now.when}에 나와요.${tail ? ` 함께 이동 ${tail}개.` : ''}`, '되돌리기', undo);
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('click', (ev) => { if (stage.classList.contains('drag')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  stage.addEventListener('contextmenu', (ev) => { if (grab) ev.preventDefault(); });
  W.addEventListener('focusin', (ev) => { const n = nodes.get(ev.target.closest('.n')?.dataset.k); if (!n || !ev.target.matches(':focus-visible')) return; const x = n.x * ui.cam.z + ui.cam.x, y = n.y * ui.cam.z + ui.cam.y; if (x < 8 || y < 8 || x + n.w * ui.cam.z > stage.clientWidth || y + n.h * ui.cam.z > stage.clientHeight - 60) look(n.k, 0, .4); });
}

export { fit, fxTexts, go, home, makeStage, nodes, render, setRoute, stage, stageHead, toMap };
