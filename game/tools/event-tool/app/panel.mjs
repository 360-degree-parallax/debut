// 오른쪽 칸: 읽기, 나오는 때와 자리, 맵 고치기.
import { written, chName } from './time.mjs';
import { $, app, h, icon, iconBtn, timeBox, toast, uid, uniq } from './dom.mjs';
import { codeOf, SPOTS, WEEK, sceneOf } from './data.mjs';
import { DB, edit, group, mine, own, ui, undo } from './state.mjs';
import { armText, atoms, kindOf, kindTag, link, nameOf, readable, rows, setText, statText, textOf } from './text.mjs';
import { BRANCH, EV, branchOf, branchTag, byAns, bySeen, oddsOf, pct, weekOf } from './model.mjs';
import { atForm } from './move-at.mjs';
import { atOf, dayOf, inMap, isWeekday, itemsOf, laneNames, lockText, mapName, maps, moveEvent, placed, seat, seatOf, subNames, whyStuck } from './seat.mjs';
import { avatar, numIn, seg, sel } from './form.mjs';
import { fit, fxTexts, go, home, nodes, render, toMap } from './map.mjs';
import { newEvent, openItem } from './database.mjs';
import { repaint } from './frame.mjs';
import { CLOCK, offHours, toMinute } from './time.mjs';
import { applyLayout } from './layout.mjs';
import { onView } from './views.mjs';
import { changeRow, changes, play, playReal } from './changes.mjs';
import { onKeep, startAt } from './start.mjs';
import { goView, linkTo, noWay, syncUrl } from './nav.mjs';
import { eventPage } from './event-page.mjs';
import { listOrder } from './list-screen.mjs';
import { measure, reading, timeText } from './stats.mjs';
import { openEvent } from './select.mjs';
import { openWriter } from './writer.mjs';
import { qualityBox } from './quality.mjs';
import { editButton, reader, reads } from './board.mjs';
import { chevron } from './move.mjs';
import { entries, entry, followersOf, passes, placeFor } from './entries.mjs';
import { placeBadge } from './badge.mjs';
import { NO_PARENT } from './place.mjs';
import { spanOf } from './span.mjs';
import { explain } from './time.mjs';

// ── 오른쪽 읽는 칸
/** id = 새로 고쳐도 다시 열 이벤트 */
function openPane(make, id = null) { ui.panel = make; ui.panelTop = true; ui.paneId = id; if (make) ui.rc = false; panel(); applyLayout(); }
function panel() {
  const kids = ui.panel?.(); let p = $('.pane');
  document.body.classList.toggle('open', !!kids);
  if (!kids) { ui.panel = null; p?.remove(); syncUrl(); return; }
  if (!p) { p = h('aside.pane', { 'aria-label': '자세히', tabIndex: -1, onscroll: () => { ui.scroll.pane = p.scrollTop; } }); app.append(p); }
  const first = ui.panelTop, y = first ? 0 : p.scrollTop; ui.panelTop = false; p.replaceChildren(...kids.flat(9).filter(Boolean)); p.scrollTop = y;
  if (first) p.focus({ preventScroll: true }); // 글쇠로 쓰면 연 칸에서 이어 간다
  syncUrl();
}
const close = () => { const k = ui.path; ui.sel = ui.path = null; openPane(null); render(); nodes.get(k)?.el.focus({ preventScroll: true }); };
const bar = (text, ...kids) => h('div.bar', {}, h('span', {}, text), kids, iconBtn('x', '닫기', close));
const sayRead = (c) => { const who = nameOf(c.who); return h('p' + (who ? '.d' : ''), {}, c.only && h('i', {}, typeof c.only === 'string' ? c.only : textOf(c.only)), who && h('b', {}, who), readable(c.text)); };
const whyOne = (c) => { const f = atoms(c).map(link).find(Boolean), src = f && EV.get(f.ev), k = kindOf(c); return h(src ? 'button' : 'div', src ? { onclick: () => go(f.ev) } : {}, kindTag(atoms(c)[0]?.in ? '팀' : k), h('span', {}, textOf(c)), src && icon('next')); };
const why = (c) => (c.any?.length > 1 ? [h('p.or', {}, '아래 가운데 하나'), ...c.any.map(whyOne)] : [whyOne(c)]);
const card = (id, note) => { const v = EV.get(id); return h('button.go', { onclick: () => go(id) }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, note ?? `${v.when} · ${v.kind}`))); };
const spotLine = (v) => [mapName(v.area), v.lane, v.sub].filter(Boolean).join(' · ');
/** 접는 칸. 다시 그려도 열어 둔 것은 열려 있다 */
function fold(key, title, ...kids) {
  const d = h('details.fold2', { 'data-key': key, open: ui.acc.has(key), ontoggle: () => { d.open ? ui.acc.add(key) : ui.acc.delete(key); } }, h('summary', {}, title, icon('chev')), h('div', {}, kids));
  return d;
}
/** 유형마다: 독립형 = 날 · 시간, 고정형 = 까닭과 규칙, 종속형 = 앞 이벤트와 답 · 행동 */
function placing(v) {
  const p = placeFor(v);
  if (p.type === 'fixed') return h('div.stuck', {}, h('p.none.lock', {}, p.tip), h('p', {}, h('span.k', {}, p.sub === '주기 고정' ? '반복 규칙' : '기준'), ' ', p.rule || v.when));
  if (p.type === 'chain') return h('div.stuck', {}, h('p.none.lock', {}, p.from ? p.tip : NO_PARENT), p.from && [h('h3', {}, '앞 이벤트'), card(p.from.id, p.from.by)]);
  if (atOf(v) !== undefined) return atForm(v);
  if (v.own ? placed(v) : sceneOf(v.id) && DB.days[sceneOf(v.id)]) return seatForm(v);
  const why = p.why || lockText(v);
  return why ? h('p.none.lock', {}, why) : null;
}
/** 며칠에 걸쳐 이어지는 것(나올 수 있는 기간과는 다르다) */
function spanLine(v) {
  const s = spanOf(v, (id) => EV.get(id));
  return s?.text ? h('p.none.spandays', {}, s.text + (s.grows ? ' 답을 기다리거나 조건이 늦으면 더 걸려요.' : '')) : null;
}
function explained(v) {
  const e = entry(v.id);
  return e ? h('dl.why2', {}, explain(v, e.t, entries().filter((x) => x.t.day === e.t.day)).map((x) => [h('dt', {}, x.k), h('dd', {}, x.text)])) : null;
}
function post(v) {
  const next = (bySeen.get(v.id) ?? []).filter((x) => x !== v.id && !EV.get(x).old);
  const cond = [...rows(v.cond), ...rows(v.add)], mineHere = changes().filter((c) => c.id === v.id);
  const writing = ui.page === '이벤트' && ui.view === 'list' && !ui.detail, e = entry(v.id);
  // 목록에서는 표에 보이는 차례대로
  const ids = writing ? listOrder() : entries().filter((x) => passes(x, ui.f, '')).map((x) => x.v.id), at = ids.indexOf(v.id);
  const side = (name, dir, label) => { const to = at < 0 ? null : ids[at + dir]; return h('button.ib', { 'aria-label': label, title: label, disabled: !to, onclick: () => openEvent(to) }, chevron(name)); };
  // 시간 요약이 있으면 못 옮기는 까닭은 거기 한 번만
  const head = hooks.head?.(v), put = placing(v), seat = head && put?.classList?.contains('lock') ? null : put;
  if (reads(v)) return [bar(spotLine(v), side('left', -1, '앞 이벤트'), side('right', 1, '뒤 이벤트')), reader(v, h('button.btn.soft.here', { onclick: () => play() }, icon('play'), '여기서 테스트'), fold('start', '시작할 곳', startAt(v)))];
  return [bar(spotLine(v), editButton(v), side('left', -1, '앞 이벤트'), side('right', 1, '뒤 이벤트')),
    h('article.post', {}, h('h2', {}, v.title), head, h('div.by', {}, avatar(v), h('span', {}, h('b', {}, (v.who ?? []).map(nameOf).join(' · ') || v.kind), h('small', {}, [codeOf(v.id), v.when, v.kind].filter(Boolean).join(' · '))), placeBadge(v, true)),
      e && h('p.none.readtime', {}, `읽기 예상 ${timeText(reading([e]))} · 대사 ${measure(v).max.l || written(v.pages)}개`),
      // 어느 화면에서 열어도 할 일은 여기 한 줄에
      h('div.pacts', {}, v.own ? h('button.btn.main.blue.write', { onclick: () => openWriter({ id: v.id }) }, icon('edit'), '글 쓰기') : h('button.btn.soft.open-edit', { onclick: () => openItem('이벤트', v.id) }, icon('edit'), '크게 보기'),
        v.own && writing && h('button.btn.soft.open-edit', { onclick: () => openItem('이벤트', v.id) }, '크게 보기'),
        h('button.btn.main.here', { onclick: () => (v.own ? playReal(v.id) : play()), title: v.own ? '조건과 앞의 답을 맞춰 주지 않고 게임에서 열어요' : null }, icon('play'), '여기서 테스트')),
      qualityBox(v.id),
      fold('start', '시작할 곳', startAt(v)),
      spanLine(v),
      onView('week') && hooks.weekDetail ? hooks.weekDetail(v, () => placing(v)) : seat,
      hooks.facts?.(v),
      // 이벤트 목록에서는 접지 않고 바로 쓴다
      writing ? [eventPage(v.id, true), next.length ? [h('h3', {}, '이 이벤트를 보면 이어지는 것'), next.map((x) => card(x))] : null, fold('why', '왜 이때 나오나요', explained(v))]
        : [// 접혀 있어도 정해 둔 조건은 한 줄로 보인다
          fold('cond', cond.length ? h('span.foldsum', {}, '나오는 조건', h('small', {}, cond.map(textOf).join(' 그리고 '))) : '나오는 조건', cond.length ? h('div.why', {}, cond.map(why)) : h('p.none', {}, '따로 적힌 조건이 없어요.')),
          fold('body', '내용 보기', v.pages.map((p) => pageRead(v, p)),
            next.length ? [h('h3', {}, '이 이벤트를 보면 이어지는 것'), next.map((x) => card(x))] : null),
          fold('why', '왜 이때 나오나요', explained(v))],
      mineHere.length > 0 && fold('log', `이 이벤트에서 바꾼 것 ${mineHere.length}`, h('div.why.mine', {}, mineHere.map(changeRow)),
        h('button.btn.line', { onclick: () => { group(() => { for (const c of changes().filter((x) => x.id === v.id)) c.back(); }); toast('이 이벤트의 변경을 되돌렸어요.', '되돌리기', undo); } }, icon('undo'), '이 이벤트의 변경 모두 되돌리기')),
      h('div.idrow', {}, h('code', {}, v.id), h('button.btn.soft', { onclick: () => copy(v.id, 'ID를 복사했어요.') }, 'ID 복사'), h('button.btn.soft', { onclick: () => copy(linkTo(v.id), '주소를 복사했어요.') }, '주소 복사')),
      ways(v))];
}
onKeep(() => { if (ui.paneId) panel(); });
function copy(text, done) { navigator.clipboard?.writeText(text).then(() => toast(done), () => toast(text)); }
/** 칸 아래: 다른 보기의 이 이벤트 자리로 */
function ways(v) {
  const to = [['week', '캘린더'], ['day', '타임라인'], ['list', '이벤트 목록'], ['map', '플로우']], no = noWay(v.id, 'week');
  return h('div.ways', {}, h('div.go4', { role: 'group', 'aria-label': '다른 화면에서 보기' }, to.map(([id, name]) => { const why = noWay(v.id, id); return h('button.btn.soft', { disabled: !!why, title: why || `${name}에서 보기`, 'aria-label': `${name}에서 보기`, onclick: () => goView(v.id, id) }, name); })),
    no && h('p.none', {}, no));
}
/** 한 쪽을 차례대로. 이어진 글은 한 덩어리로 묶고, 길면 앞을 접는다 */
function pageRead(v, p) {
  const out = [], says = p.list.filter((c) => c.c === 'say' && !c.gone), cut = says.length > 14 && !ui.whole?.has(v.id + p.id);
  if (!p.first) out.push(h('h3', {}, [p.wait, p.kind].filter(Boolean).join(' · ')), p.cond && h('div.why', {}, rows(p.cond).map(why)));
  let run = [], head = false;
  const flush = () => {
    if (!run.length) return;
    if (cut && run.length > 8) out.push(h('button.fold', { style: 'margin-top:20px', onclick: () => { (ui.whole ??= new Set()).add(v.id + p.id); panel(); } }, `앞 이야기 ${run.length - 8}줄 펼치기`));
    out.push(h('div.txt', {}, (cut ? run.slice(-8) : run).map(sayRead))); run = [];
  };
  for (const c of p.list) {
    if (c.c === 'say') { if (!c.gone) run.push(c); continue; }
    flush();
    if (c.c === 'ask') for (const o of c.opts) out.push(optRead(v, o));
    else { if (!head) out.push(h('h3', {}, '지표와 조건 분기')); head = true; out.push(h('div.cmds', {}, cmdRead(p.list, c))); }
  }
  flush();
  if (p.end) out.push(h('h3', {}, '다 보면'), h('div.fxs', {}, p.end.map((f) => h('span.tag.k-지표', {}, setText(f)))));
  return out;
}
function optRead(v, o) {
  const on = ui.pick === o.id, fx = fxTexts(o), to = (byAns.get(v.id + '|' + o.id) ?? []).filter((x) => x !== v.id && EV.has(x) && !EV.get(x).old);
  return [h('button.opt' + (on ? '.on' : ''), { 'aria-expanded': String(on), onclick: () => { ui.pick = on ? null : o.id; panel(); } }, readable(o.label) || '빈 답', fx.length ? h('span.fx', {}, fx.join(' · ')) : null),
    on && [h('div.txt', {}, (o.list ?? []).filter((c) => !c.gone).map(sayRead)), to.map((x) => card(x))]];
}
const COL = ['#246aff', '#8fb2ff', '#cdd4dc', '#f0c987'];
const oddsBar = (od) => h('div.barx', { title: '처음 값으로 셈한 비율' }, od.map((p, i) => p > 0 && h('i', { style: `flex:${p};background:${COL[i % 4]}` })));
function cmdRead(list, c) {
  if (c.c === 'set') return h('div.cmd', {}, kindTag('지표'), h('b', {}, setText(c)));
  const od = oddsOf(list, c);
  return h('div.branch', {}, h('div.cmd', {}, h('span.tag.k-답', {}, '조건 분기'), c.stat && [h('b', {}, statText(c)), h('span', {}, '값에 따라')]),
    c.arms.map((a, i) => h('div.arm', {}, h('div.cmd', {}, h('i', { style: `background:${COL[i % 4]}` }), h('span.min', {}, h('b', {}, armText(c, a))), od && h('span.pct', {}, pct(od[i])), icon('next'), h('span', {}, EV.get(a.go)?.title ?? '그대로 이어 가기')))),
    od && oddsBar(od));
}
// ── 나오는 때와 자리
const WHENS = [['main', '정한 날 · 시간대에 나와요.'], ['period', '기간 안에 조건이 맞는 첫날에 나와요. 지나면 안 나와요.'], ['cond', '조건이 맞는 첫날에 나와요. 기한은 없어요.']];
const warnCond = () => h('p.warn', {}, '조건이 안 맞으면 이 이벤트는 안 나와요.');
function seatForm(v) {
  const key = sceneOf(v.id) || v.id, r = DB.days[key], lock = whyStuck(v);
  if (lock) return h('p.none.lock', {}, lock);
  /** 옮기기는 모두 moveEvent 하나로. 안 되면 적은 값을 되돌려 그린다 */
  const put = (to) => { if (!moveEvent(v, to)) repaint(); };
  const setDay = (day) => put({ day });
  const fixed = r.day !== undefined, branch = branchOf(v);
  const time = timeBox('시각', r.time ?? '', (t) => put({ minute: toMinute(t) }));
  const list = itemsOf(v.area, v.lane, v.sub ?? ''), i = list.findIndex((x) => x.id === v.id), at = { area: v.area, lane: v.lane, sub: v.sub };
  const field = (name, ...kids) => [h('span.k', {}, name), h('div.v', {}, kids)];
  const subs = v.own ? subNames(v.area, v.lane).filter(Boolean) : [], keep = branch !== 'main';
  const pickWhen = (b) => {
    if (b === branch) return;
    if (b === 'cond') return put({ day: null });
    const day = r.day ?? dayOf(at) ?? 7;
    put({ day, until: b === 'period' ? day + 6 : null });
  };
  const weekIn = (pre, day, on) => h('label.in', {}, numIn(pre + '몇 주', weekOf(day), (n) => on(Math.max(0, Math.round(n) - 1) * 7 + day % 7), { min: 1, max: 108 }), '주차');
  const dayIn = (pre, day, on) => sel(pre + '요일', String(day % 7), [...WEEK].map((d, n) => [String(n), d + '요일']), (d) => on(day - day % 7 + +d));
  const no = (text) => { toast(text); repaint(); }; // 적은 값을 되돌려 그린다
  const from = (day) => (day < r.until ? put({ day, until: r.until }) : no('끝이 시작보다 빨라져요. 끝을 먼저 뒤로 잡아 주세요.'));
  const to = (day) => (day > r.day ? put({ until: day }) : no(day < r.day ? '끝이 시작보다 빨라요. 시작 뒤의 날을 골라 주세요.' : '끝은 시작 다음 날부터예요. 하루만이면 「메인」을 골라 주세요.'));
  const off = offHours(r);
  return h('div.seat', {},
    v.own && h('div.whens', { role: 'group', 'aria-label': '나오는 때' }, WHENS.map(([b, note]) => h('button.opt' + (b === branch ? '.on' : ''), { 'aria-label': BRANCH[b], 'aria-pressed': String(b === branch), title: note, onclick: () => pickWhen(b) }, h('b', {}, BRANCH[b]), h('small', {}, note)))),
    h('div.fields', {},
      branch === 'period' ? [field('시작', weekIn('시작 ', r.day, from), dayIn('시작 ', r.day, from)), field('끝', weekIn('끝 ', r.until, to), dayIn('끝 ', r.until, to))]
        : fixed && [field('주', weekIn('', r.day, setDay), hooks.pickDay && h('button.btn.line', { onclick: () => hooks.pickDay([v.id]) }, '다른 주로')),
          field('요일', h('div.days7', { role: 'group', 'aria-label': '요일' }, [...WEEK].map((d, n) => h('button' + (r.day % 7 === n ? '.on' : ''), { 'aria-pressed': String(r.day % 7 === n), onclick: () => r.day % 7 !== n && setDay(r.day - r.day % 7 + n) }, d))))],
      field('시간대', sel('시간대', r.spot, Object.entries(SPOTS), (s) => put({ spot: s }))),
      field('시각', time)),
    off && h('div.warn', {}, off, ' ', h('button.btn.line', { onclick: () => put({ minute: toMinute(CLOCK[r.spot]) }) }, `시각을 ${CLOCK[r.spot]}로 바꾸기`)),
    v.own && branch !== 'main' && v.kind === '장면' && h('p.none', {}, '같은 멤버의 장면이 겹치면 다음 날 나와요.'),
    mapSeat(
  h('div.fields', {},
      v.own && [field('맵', sel('맵', v.area, maps().map((m) => [m.id, chName(m.name)]), (m) => seat(v.id, m === '본편' && fixed ? seatOf(r.day) : { area: m, lane: laneNames(m)[0] ?? '첫째', sub: subNames(m, laneNames(m)[0])[0] }, undefined, keep))),
        field('가지', sel('가지', v.lane, laneNames(v.area), (l) => seat(v.id, { area: v.area, lane: l, sub: subNames(v.area, l)[0] }, undefined, keep))),
        subs.length > 1 && field(isWeekday(v.sub) ? '요일' : '작은 가지', sel('작은 가지', v.sub ?? '', subNames(v.area, v.lane).map((s) => [s, s || '그 밖']), (s) => seat(v.id, { ...at, sub: s }, undefined, keep)))],
      field('순서', iconBtn('up', '앞으로 옮기기', () => seat(v.id, at, list[i - 1].id, keep), 'x', { disabled: i < 1 }), iconBtn('dn', '뒤로 옮기기', () => seat(v.id, at, list[i + 2]?.id, keep), 'x', { disabled: i < 0 || i > list.length - 2 }),
        v.own && h('button.btn.soft', { onclick: () => { edit(() => { mine.days[key] = null; }); } }, '맵에서 빼기')))));
}
/** 맵 자리는 흐름도에서만 펼쳐 둔다 */
const mapSeat = (fields) => (onView('map') ? [h('h3', {}, '맵 자리'), fields] : fold('seatmap', '맵 자리', fields));
function place(at) {
  ui.sel = ui.path = null;
  openPane(() => {
    const free = [...EV.values()].filter((v) => v.own && !placed(v)), ready = !at.days || at.sub, drop = (id) => { if (seat(id, at)) go(id); };
    return [bar(spotLine({ ...at, area: at.area })), h('article.post', {}, h('h2', {}, '이벤트 놓기'),
      at.days && [h('h3', {}, '요일'), seg(at.sub, [...WEEK], (d) => { at.sub = d; panel(); }, { 'aria-label': '요일' })],
      ready && [h('h3', {}, `아직 안 놓은 이벤트 ${free.length}`), free.length ? free.map((v) => h('button.go', { onclick: () => drop(v.id) }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, '누르면 이 자리에 놓여요')))) : h('p.none', {}, '데이터베이스에서 이벤트를 만들면 여기에 떠요.'),
        h('div.foot', {}, h('button.btn.main', { onclick: () => { const id = newEvent(); if (seat(id, at)) openItem('이벤트', id); } }, icon('plus'), '새 이벤트 만들기'))])];
  });
  render();
}
/** 맵 더하기와 고치기 */
function mapForm(id) {
  ui.sel = ui.path = null;
  const m = id ? DB.maps[id] : { name: '', lanes: ['첫째 주', '둘째 주'] }, used = id ? inMap(id) : [];
  const name = h('input', { type: 'text', placeholder: '일본 활동', maxLength: 20, value: m.name }), box = h('div');
  const lane = (l, old) => { const n = old ? used.filter((v) => v.lane === old).length : 0, i = h('input', { type: 'text', value: l, maxLength: 20, 'aria-label': '가지 이름' }), row = h('div.row', {}, i, n ? h('small.none', {}, `이벤트 ${n}개`) : iconBtn('x', '가지 빼기', () => row.remove())); row.lane = () => [i.value.trim(), old]; return row; };
  box.append(...m.lanes.map((l) => lane(l, id && l)));
  const done = () => {
    const n = name.value.trim(), list = [...box.children].map((r) => r.lane()).filter(([l]) => l);
    if (!n || maps().some((x) => x.name === n && x.id !== id)) { toast(n ? '같은 이름의 맵이 있어요.' : '맵 이름을 적어 주세요.'); return name.focus(); }
    if (!list.length || uniq(list.map(([l]) => l)).length !== list.length) return toast(list.length ? '이름이 같은 가지가 있어요.' : '가지를 하나는 적어 주세요.');
    const key = id ?? 'm.' + uid();
    edit(() => { mine.maps[key] = { name: n, lanes: list.map(([l]) => l) }; for (const v of used) { const to = list.find(([, old]) => old === v.lane)?.[0]; if (to && to !== v.lane) own('days', v.id).lane = to; } });
    for (const [l] of list) ui.open.add(key + '|' + l);
    toMap(key); fit();
  };
  const pane = [bar('맵'), h('article.post.form', {}, h('h2', {}, id ? '맵 고치기' : '맵 추가'), h('label', {}, '맵 이름', name), h('label', {}, '가지'), box, h('button.btn.soft', { style: 'margin-top:8px', onclick: () => { box.append(lane('')); $('input', box.lastChild).focus(); } }, icon('plus'), '가지 추가'),
    h('div.foot', {}, h('button.btn.main', { onclick: done }, id ? '고치기' : '만들기'), id && h('button.btn.line', { onclick: () => dropMap(id) }, icon('trash'), '맵 지우기')))];
  let shown = false; // 적던 글을 지키려고 한 번만 만든다. 자료가 바뀌면 닫는다
  openPane(() => (shown ? null : ((shown = true), pane)));
  render(); name.focus();
}
function dropMap(id) {
  const n = inMap(id).length; if (n) return toast(`이 맵에 이벤트가 ${n}개 있어요. 먼저 다른 맵으로 옮겨 주세요.`);
  if (ui.map === id) ui.map = '전체';
  edit(() => { mine.maps[id] = null; }); openPane(null); if (onView('map') && ui.map === '전체') home(); toast('맵을 지웠어요.', '되돌리기', undo);
}

/** move.mjs가 생기면 main.mjs가 채운다 */
const hooks = { pickDay: null, facts: null, head: null };
export { COL, hooks, bar, card, close, dropMap, mapForm, oddsBar, openPane, panel, place, post, seatForm, warnCond, why, whyOne };
