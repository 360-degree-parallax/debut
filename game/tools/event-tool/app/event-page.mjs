import { authoredAnswer } from './answer-fx.mjs';
import { effectList, extraError, originalHits } from './answer-fx.mjs';
import { inline, now, seat, seatsOf, setShown, setValue as setSource } from './source.mjs';
import { fileTitle, openSource } from './db-source.mjs';
import { limitKey } from '../grades.mjs';
import { originalFields } from './original.mjs';
import { supportsGrade } from './reach.mjs';
// 이벤트 하나 고치기.
import { h, icon, iconBtn, toast, uid } from './dom.mjs';
import { DATA, codeOf, crew, MEMBERS, NAME, SPOTS, deep, sceneOf } from './data.mjs';
import { DB, draft, edit, editEvent, mine, own, ui, undo } from './state.mjs';
import { STAT, armText, atoms, isFlag, isMember, kindTag, memberOpts, nameOf, readable, rows, setText, textOf, whoFor } from './text.mjs';
import { EV, branchOf, branchTag, byAns, deafAns, deafEnd, editLine, editText, fed, gatePage, markKey, oddsOf, pct, picked, readRow, rowText } from './model.mjs';
import { OLDMAPS, atOf, between, itemsOf, placed, putRow, rowOf } from './seat.mjs';
import { miniForm, openForm, statCondition, condBox, fxChips, money, numIn, plus, seg, sel, setRow, statPick, textBox, typed } from './form.mjs';
import { go, toMap } from './map.mjs';
import { COL, oddsBar, seatForm, warnCond, why } from './panel.mjs';
import { atForm } from './move-at.mjs';
import { copyEvent, dropEvent, openItem } from './database.mjs';
import { openField } from './db-set.mjs';
import { FIELDS } from './fields.mjs';
import { paint, repaint } from './frame.mjs';
import { playReal } from './changes.mjs';
import { putFx, quickFx } from './list-fx.mjs';
import { editable, canAddCondition as canGate } from './list-can.mjs';
import { editable as valueOf, resetValue, setValue } from './edit.mjs';

// ── 이벤트 하나 고치기
const KINDSEL = ['장면', 'LINK', '단톡', 'PULSE', '메일'];
const canAsk = (kind) => kind !== 'PULSE' && kind !== '메일';
/** 줄의 단추: 끌기 · 위로 · 아래로 · 빼기. to(i)는 그 자리로 옮긴다 */
const tools = (i, n, to, drop, what) => h('span.tools', {},
  n > 1 && h('button.x.grip', { title: '끌어서 옮기기', 'aria-hidden': 'true', tabIndex: -1, onpointerdown: (ev) => dragRow(ev, to) }, icon('grip')),
  n > 1 && [iconBtn('up', `${what} 위로`, () => to(i - 1), 'x', { disabled: !i }), iconBtn('dn', `${what} 아래로`, () => to(i + 1), 'x', { disabled: i === n - 1 })],
  drop && iconBtn('x', `${what} 빼기`, drop, 'x.del'));
function dragRow(ev, to) {
  const row = ev.currentTarget.closest('[data-row]'), box = row.parentElement, all = [...box.children].filter((x) => x.dataset.row !== undefined), from = all.indexOf(row), grip = ev.currentTarget;
  ev.preventDefault(); grip.setPointerCapture(ev.pointerId); row.classList.add('lift');
  let at = from;
  const move = (e) => {
    at = all.filter((x) => { const r = x.getBoundingClientRect(); return x !== row && e.clientY > r.top + r.height / 2; }).length;
    const rest = all.filter((x) => x !== row); all.forEach((x) => x.classList.remove('over', 'under'));
    if (at !== from) (rest[at] ?? rest.at(-1)).classList.add(rest[at] ? 'over' : 'under');
  };
  const end = (e) => { grip.removeEventListener('pointermove', move); all.forEach((x) => x.classList.remove('over', 'under', 'lift')); if (e.type === 'pointerup' && at !== from) to(at); };
  grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', end, { once: true }); grip.addEventListener('pointercancel', end, { once: true });
}
const mover = (list, i, change) => (to) => change(() => { const [c] = list.splice(i, 1); list.splice(to, 0, c); });
/** 말하는 사람. 목록에 없는 사람은 이름을 바로 적는다 */
function whoPick(who, ids, on) {
  const other = !ids.includes(who);
  return h('span.whos' + (other ? '.other' : ''), {}, other && typed('b', nameOf(who), '이름', on, { must: true }), sel('말하는 사람', who, [...ids.map((x) => [x, nameOf(x) || '지문']), ...(other ? [[who, who]] : []), ['+', '다른 사람']], (v) => on(v === '+' ? '새 사람' : v)));
}
const TALKERS = ['', 'manager', 'ceo', ...MEMBERS.map((m) => m.id)];
/** 새 이벤트의 명령 목록 */
function commands(e, list, path, only) {
  const kind = ownKind(e), change = (fn, soft) => editEvent(e.id, () => fn(), soft);
  const one = (c, i) => {
    const at = path + i, tool = (what) => tools(i, list.length, mover(list, i, change), () => change(() => list.splice(i, 1)), what);
    if (c.c === 'say') return sayRow(e, c, i, list, at, change, tool('글'), kind, !only && list.findIndex((x) => x.c === 'say') === i);
    if (c.c === 'set') return h('div.cmd', { 'data-row': i }, kindTag('지표'), setRow(c, change), tool('지표 바꾸기'));
    if (c.c === 'if') return ifBox(e, c, i, list, change, tool('조건 분기'));
    return h('div.branch', { 'data-row': i }, h('div.cmd', {}, h('span.tag.k-답', {}, '답 고르기'), tool('답 고르기')), c.opts.map((o, n) => optBox(e, c, o, n, at, change)), c.opts.length < 4 && plus('답', () => { ui.want = `${at}.${c.opts.length}`; change(() => c.opts.push({ id: uid(), label: '' })); }));
  };
  return h('div.cmds', {}, list.map(one));
}
function sayRow(e, c, i, list, at, change, tool, kind, lead) {
  const first = kind === 'PULSE' ? (lead ? '글' : '댓글') : kind === '메일' ? (lead ? '제목' : '본문') : '', ids = [...(e.for ? ['me'] : []), ...(kind === 'PULSE' && lead ? MEMBERS.map((m) => m.id) : TALKERS)];
  const nextLine = () => { ui.want = at.replace(/\d+$/, i + 1); change(() => list.splice(i + 1, 0, { c: 'say', who: kind === 'PULSE' && lead ? '팬' : c.who, text: '' })); };
  return h('div.say' + (c.who ? '' : '.note'), { 'data-row': i, 'data-at': at }, kind === '메일' ? h('b.lab', {}, first) : whoPick(c.who, ids, (v) => change(() => { c.who = v; if (!isMember(v)) delete c.mood; })),
    h('div', {}, c.only && h('i', {}, textOf(c.only)), textBox('p', c.text, `${first || '글'}을 적어 주세요`, (v) => change(() => { c.text = v; }, true), { enter: nextLine, erase: () => { if (i) ui.want = at.replace(/\d+$/, i - 1); change(() => list.splice(i, 1)); } }), e.for && byText(e, c, at, change)),
    h('span.side', {}, kind === '장면' && isMember(c.who) && DATA.moods?.length ? h('span.mood' + (c.mood ? '.on' : ''), {}, sel('표정', c.mood ?? '', DATA.moods, (v) => change(() => { if (v) c.mood = v; else delete c.mood; }))) : null, tool));
}
/** 「멤버별로 다르게」. 비워 둔 멤버는 기본 글이 나온다 */
function byText(e, x, at, change) {
  const key = `${e.id} ${at}`;
  if (!x.by && !ui.by.has(key)) return h('button.byopen', { onclick: () => { ui.by.add(key); repaint(); } }, '멤버별로 다르게');
  return h('div.byrows', {}, e.for.map((m) => h('div', {}, h('b', {}, NAME[m]), textBox('p', x.by?.[m], `${NAME[m]} 글, 비우면 기본 글`, (v) => change(() => {
    x.by ??= {}; if (v) x.by[m] = v; else delete x.by[m]; if (!Object.keys(x.by).length) delete x.by;
  }, true)))));
}
/** 답의 멤버별 글. 답 글(label)과 같은 꼴로 by에 담는다 */
const answerBy = (e, o, at, change) => h('div.optby', {}, byText(e, o, at, change));
/** 「이 멤버」를 쓰는 곳 */
function meSpots(e) {
  const out = new Set(), see = (name, ...c) => c.some((x) => atoms(x).some((a) => a.who === 'me' || a.in === 'me' || a.to?.who === 'me')) && out.add(name), name = (t) => /\{@me[}:]|:me[}:]/.test(t ?? '') && out.add('글 속 이름');
  if (e.who?.includes('me')) out.add('나오는 멤버');
  if (e.room === 'me') out.add('LINK 방');
  see('나오는 조건', e.cond);
  for (const c of deep(e.cmds)) {
    if (c.c === 'say') { if (c.who === 'me') out.add('말하는 사람'); name(c.text); see('글의 조건', c.only); }
    if (c.c === 'set' && (c.who === 'me' || c.a?.who === 'me')) out.add('지표 바꾸기');
    if (c.c === 'if') { if (c.who === 'me') out.add('조건 분기'); see('조건 분기', ...c.arms.map((a) => a.if)); }
    for (const o of c.opts ?? []) { see('답의 조건', o.if); name(o.label); if (o.fx?.some((f) => f.who === 'me' || f.a?.who === 'me')) out.add('답의 지표'); }
  }
  return [...out];
}
/** 「이 이벤트의 멤버」 */
function forBox(e, change) {
  const setFor = (on) => {
    if (on) return change(() => { e.for = MEMBERS.map((m) => m.id); });
    const spots = meSpots(e);
    if (spots.length) { toast(`「이 멤버」를 쓰는 곳이 있어요: ${spots.join(' · ')}. 먼저 다른 멤버로 바꿔 주세요.`); return repaint(); }
    const lost = deep(e.cmds).some((c) => c.by || c.opts?.some((o) => o.by));
    change(() => { delete e.for; for (const c of deep(e.cmds)) { delete c.by; for (const o of c.opts ?? []) delete o.by; } });
    if (lost) toast('멤버별로 쓴 글도 지웠어요.', '되돌리기', undo);
  };
  const toggle = (m) => {
    const on = e.for.includes(m);
    if (on && e.for.length === 1) return toast('멤버를 한 명은 남겨 주세요.');
    const lost = on && deep(e.cmds).some((c) => c.by?.[m] || c.opts?.some((o) => o.by?.[m]));
    change(() => {
      e.for = MEMBERS.map((x) => x.id).filter((x) => (x === m ? !on : e.for.includes(x)));
      if (on) for (const x of deep(e.cmds).flatMap((c) => [c, ...(c.opts ?? [])])) if (x.by) { delete x.by[m]; if (!Object.keys(x.by).length) delete x.by; }
    });
    if (lost) toast(`${NAME[m]} 글도 지웠어요.`, '되돌리기', undo);
  };
  return h('div.cols.pair', {}, h('div', {}, h('label', {}, '이 이벤트의 멤버'), seg(e.for ? 'each' : 'one', [['one', '한 번만'], ['each', '멤버마다 하나씩']], (v) => setFor(v === 'each'), { 'aria-label': '이 이벤트의 멤버' })),
    e.for ? h('div', {}, h('label', {}, '만들 멤버'), h('div.chips.wrap', { role: 'group', 'aria-label': '만들 멤버' }, MEMBERS.map((m) => { const on = e.for.includes(m.id); return h('button' + (on ? '.on' : ''), { 'aria-pressed': String(on), onclick: () => toggle(m.id) }, m.name); })),
      h('label', {}, '테스트 플레이로 볼 멤버', sel('테스트 플레이로 볼 멤버', playAs(e), e.for.map((m) => [m, NAME[m]]), (m) => { ui.playAs = m; }))) : h('span'));
}
const playAs = (v) => (v.for.includes(ui.playAs) ? ui.playAs : v.for[0]);
const goTo = (e, o, change, name) => sel('이어지는 이벤트', o.go ?? '', [['', '그대로 이어 가기'], ...Object.keys(DB.events).filter((x) => x !== e.id && (x === o.go || !DB.events[x].for || e.for?.every((m) => DB.events[x].for.includes(m)))).map((x) => [x, EV.get(x).title]), ['+', '＋ 새 이벤트 만들기']], (v) => {
  if (v !== '+') return change(() => { if (v) o.go = v; else delete o.go; });
  const id = 'e.' + uid(); change(() => { mine.events[id] = { title: (name || readable(o.label) || '새 이벤트').slice(0, 40), kind: e.kind, who: [...e.who], ...(e.for ? { for: [...e.for] } : {}), ...(e.art ? { art: e.art } : {}), ...(e.room ? { room: e.room } : {}), cmds: [] }; o.go = id; });
  toast('이어지는 이벤트를 만들었어요.', '열기', () => openItem('이벤트', id));
});
const CIRC = '①②③④⑤⑥⑦⑧⑨';
function optBox(e, c, o, n, at, change) {
  const slot = h('div.slot'), listOf = () => (o.list ??= []), key = `${at}.${n}.`;
  const also = (byAns.get(e.id + '|' + o.id) ?? []).filter((x) => x !== o.go).map((x) => EV.get(x)?.title).filter(Boolean);
  const extra = [plus('나오는 조건', () => slot.replaceChildren(...[condBox(o.if, (x) => change(() => { if (x) o.if = x; else delete o.if; }))].flat(9))), plus('고른 뒤 글', () => { ui.want = key + listOf().length; change(() => listOf().push({ c: 'say', who: MEMBERS.some((m) => m.id === e.who?.[0]) ? e.who[0] : '', text: '' })); })];
  return h('div.arm', { 'data-row': n, 'data-at': `${at}.${n}` }, h('div.cmd', {}, textBox('b', o.label, '답', (v) => change(() => { o.label = v; }, true)), goTo(e, o, change), tools(n, c.opts.length, mover(c.opts, n, change), c.opts.length > 1 && (() => change(() => c.opts.splice(n, 1))), '답')),
    e.for && answerBy(e, o, `${at}.${n}`, change),
    o.if && h('div.fxs', {}, h('small', {}, '이럴 때만 보여요'), (o.if.all ?? o.if.any ?? [o.if]).map((x, i, l) => h('span.tag', {}, textOf(x), h('button', { title: '빼기', 'aria-label': `${textOf(x)} 빼기`, onclick: () => change(() => { const left = l.filter((_, j) => j !== i); if (!left.length) delete o.if; else o.if = left.length === 1 ? left[0] : { [o.if.any ? 'any' : 'all']: left }; }) }, '×')))),
    fxChips([], o.fx, (fn) => change(() => { fn(o.fx ??= []); if (!o.fx.length) delete o.fx; }), e.who, [quickFx({ who: whoOf(e), add: (f) => change(() => putFx((o.fx ??= []), f)), others: c.opts.map((x, i) => ({ n: CIRC[i], label: x.label || '빈 답', add: (f) => change(() => putFx((x.fx ??= []), f)), self: x === o })).filter((x) => !x.self) }), ...extra]), slot,
    also.length ? h('small.none', {}, '이어짐: ' + also.join(', ')) : null, o.list?.length ? commands(e, o.list, key, true) : null);
}
/** 켜짐 · 꺼짐 지표는 값 갈래가 하나뿐이다. 조건 갈래와 「그 밖」은 그대로 */
const flagArms = (arms) => { const first = arms.find((a) => !a.if && a.min !== undefined); return arms.filter((a) => a.if || a.min === undefined || a === first).map((a) => (a === first ? { ...a, min: 1 } : a)); };
/** 값 갈래는 큰 값부터. 조건 갈래와 「그 밖」의 자리는 그대로 */
function sortArms(arms) {
  const is = (a) => !a.if && a.min !== undefined, sorted = arms.filter(is).sort((x, y) => y.min - x.min);
  arms.forEach((a, i) => { if (is(a)) arms[i] = sorted.shift(); });
}
/** 값을 보는 갈래가 없으면 지표도 지운다 */
const shed = (c) => { if (!c.arms.some((a) => !a.if && a.min !== undefined)) { delete c.stat; delete c.who; } };
function ifBox(e, c, i, list, change, tool) {
  const od = oddsOf(list, c), flag = isFlag(c.stat), tops = c.arms.filter((a) => !a.if && a.min !== undefined).map((a) => a.min);
  const swap = (stat, who) => change(() => { Object.assign(c, { stat, who }); if (isFlag(stat)) c.arms = flagArms(c.arms); });
  const before = () => { const n = c.arms.findIndex((a) => !a.if && a.min === undefined); return n < 0 ? c.arms.length : n; }; // 「그 밖」 앞
  const setIf = (a, x) => change(() => {
    if (x) { a.if = x; delete a.min; } else {
      delete a.if;
      if (c.arms.indexOf(a) < c.arms.length - 1) c.arms.splice(c.arms.indexOf(a), 1); // 빈 갈래는 남기지 않는다
    }
    shed(c);
  });
  const arm = (a, n) => {
    const slot = h('div.slot'), rest = !a.if && a.min === undefined, last = rest && n === c.arms.length - 1;
    const removable = !last && c.arms.length > 1 && (a.if || rest ? c.arms.length > 2 : tops.length > 1 || c.arms.length > 2);
    return h('div.arm', {}, h('div.cmd', {}, h('i', { style: `background:${COL[n % 4]}` }),
      h('span.min', {}, a.if ? h('b', {}, '이 조건이면') : flag || a.min === undefined ? h('b', {}, armText(c, a)) : [numIn('이 값부터', a.min, (v) => change(() => { a.min = v; sortArms(c.arms); }), money(c.stat)), h('b', {}, '이상')]),
      h('span.pct', {}, od ? pct(od[n]) : ''), icon('next'), goTo(e, a, change, `${e.title} · ${armText(c, a)}`),
      !a.if && !rest && supportsGrade(c.stat) && h('button.btn.soft', { onclick: () => statCondition(slot, {stat:c.stat, who:c.who, grade:'B', n:a.min, m:100}, x => setIf(a,x)) }, '난이도 연동'),
      !a.if && !rest && plus('조건', () => slot.replaceChildren(...[condBox(undefined, (x) => x && setIf(a, x))].flat(9).filter(Boolean)), 'plus'),
      removable && iconBtn('x', '갈래 빼기', () => change(() => { c.arms.splice(n, 1); shed(c); }))),
    a.if ? h('div.ifs', {}, condBox(a.if, (x) => setIf(a, x))) : slot);
  };
  const more = h('div.slot');
  return h('div.branch', { 'data-row': i }, h('div.cmd', {}, h('span.tag.k-답', {}, '조건 분기'), c.stat && [statPick(c, swap), h('span', {}, '값에 따라')], tool),
    c.arms.map(arm),
    od && oddsBar(od),
    c.stat && !flag && tops.length > 0 && plus('갈래', () => change(() => c.arms.splice(before(), 0, { id: uid(), min: Math.min(...tops) - 20 }))),
    plus('조건 갈래', () => more.replaceChildren(...[condBox(undefined, (x) => x && change(() => c.arms.splice(before(), 0, { id: uid(), if: x })))].flat(9).filter(Boolean))), more);
}
const whoOf = (e) => (e.for ? 'me' : (e.who ?? []).find((x) => NAME[x]) ?? MEMBERS[0].id);
const ownKind = (e) => (e.kind === 'LINK' && e.room === 'group' ? '단톡' : e.kind);
/** 종류를 바꿀 때 함께 바뀌는 것. 단톡 = 그룹 방 LINK */
function changeKind(e, k) {
  const lead = MEMBERS.find((m) => e.who?.includes(m.id)) ?? MEMBERS[0], first = e.cmds.find((c) => c.c === 'say');
  e.kind = k === '단톡' ? 'LINK' : k; delete e.room; delete e.art;
  if (e.kind === 'LINK') e.room = k === '단톡' ? 'group' : e.for ? 'me' : lead.id;
  if (k === '장면') e.art = DATA.arts?.[0]?.[0];
  if (k === 'PULSE' && first && !isMember(first.who)) first.who = e.for ? 'me' : lead.id; // 첫 글은 멤버가 쓴다
}
/** inPane = 목록의 오른쪽 칸: 제목 · 때는 칸이 이미 보여 준다 */
function eventPage(id, inPane) {
  const v = EV.get(id), page = v.own ? ownPage(v, inPane) : oldPage(v, inPane), works = DATA.workLinks[id];
  // 이 이벤트가 끝나면 남는 기록. 누르면 데이터베이스 〉 운영 〉 사건 기록의 그 칸으로
  if (works) page.append(h('section.setsec', {}, h('h3', {}, '남는 기록'), h('div.epair', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, works.map(([k, name]) => h('button.btn.soft', { 'data-work': k, onclick: () => openField(FIELDS.find((f) => f.file === 'data/work-log.json' && f.at[1] === k)) }, name)))));
  return page;
}
/** 넓은 화면의 「크게 보기」: 왼쪽에 정하는 것, 오른쪽에 내용. 오른쪽 칸에서는 위아래로 */
const two = (inPane, set, body) => (inPane ? [set, body] : h('div.epair', {}, h('div.eset', {}, set), h('div.ebody', {}, body)));
function ownPage(v, inPane) {
  const e = draft(v.id), kind = ownKind(e), change = (fn) => editEvent(v.id, fn), hasAsk = e.cmds.some((c) => c.c === 'ask');
  const title = h('input', { type: 'text', value: e.title, maxLength: 40, onchange: () => change(() => { e.title = title.value.trim() || '새 이벤트'; }) });
  const setKind = (k) => {
    if (hasAsk && !canAsk(k)) { toast(`${k}에는 답 고르기를 넣을 수 없어요. 내용에서 답 고르기를 먼저 빼 주세요.`); return paint(); }
    change(() => changeKind(e, k));
  };
  const add = (c) => { ui.want = String(e.cmds.length); change(() => e.cmds.push(c)); };
  const lastStat = () => e.cmds.filter((c) => c.c === 'set').at(-1), stat = () => [...STAT.values()].findLast((s) => s.own)?.id ?? 'rapport';
  return h('article.post.form.wide', {}, h('div.ehead', {}, !inPane && h('h2', {}, v.title), !inPane && h('span.tag.no', {}, codeOf(v.id) || '저장하면 번호가 붙어요'),
    h('button.btn.soft', { onclick: () => playReal(v.id), title: '조건과 앞의 답을 맞춰 주지 않고 게임에서 열어요' }, '발생 테스트'),
    placed(v) ? h('button.btn.soft', { onclick: () => go(v.id) }, icon('맵'), '플로우에서 보기') : h('button.btn.soft', { onclick: () => { toMap(OLDMAPS[0]); toast('놓을 가지에서 「이벤트 놓기」를 눌러 주세요.'); } }, icon('맵'), '맵에 놓기'),
    iconBtn('copy', '이벤트 복사', () => copyEvent(v.id), 'btn.soft.sq'), iconBtn('trash', '이벤트 지우기', () => dropEvent(v.id), 'btn.soft.sq')),
    two(inPane, [h('div.cols.pair', {}, h('label', {}, '제목', title), h('div', {}, h('label', {}, '나오는 멤버'), h('div.chips.wrap', {}, crew(e).map((m) => { const on = e.who?.includes(m.id); return h('button' + (on ? '.on' : ''), { 'aria-pressed': String(!!on), onclick: () => change(() => { e.who = on ? e.who.filter((x) => x !== m.id) : [...(e.who ?? []), m.id]; }) }, m.name); })))),
    forBox(e, change),
    h('div.cols.pair', {}, h('label', {}, '종류', h('br'), seg(kind, KINDSEL, setKind, { 'aria-label': '종류' })),
      kind === '장면' && DATA.arts?.length ? h('label', {}, '장소', sel('장소', e.art ?? '', [...(DATA.arts.some(([k]) => k === e.art) ? [] : [[e.art ?? '', e.art ?? '고르지 않음']]), ...DATA.arts], (a) => change(() => { e.art = a; })))
        : kind === 'LINK' ? h('label', {}, '방', sel('방', e.room, memberOpts().map(([id, name]) => [id, `${name}의 LINK`]), (r) => change(() => { e.room = r; }))) : h('span')),
    !inPane && placed(v) && [h('h3', {}, '나오는 때'), seatForm(v)],
    e.bond && h('div.cols.pair', {}, h('label', {}, `${NAME[e.bond.who]} · 매니저와의 관계`, sel('열리는 관계 단계', String(e.bond.stage), ['0', '1', '2', '3', '4'].map((x) => [x, `${x}단계부터`]), (x) => change(() => { e.bond = { ...e.bond, stage: +x }; })))),
    h('h3', {}, '나오는 조건'), sentence(v), condBox(e.cond, (c) => change(() => { if (c) e.cond = c; else delete e.cond; }), [], fed.has(v.id) ? '앞 이벤트에서 바로 이어서 나와요.' : !placed(v) ? '맵에 놓으면 그 자리에서 나와요.' : branchOf(v) === 'cond' ? '조건이 없으면 첫날에 바로 나와요.' : branchOf(v) === 'period' ? '조건이 없으면 기간 첫날에 나와요.' : `${v.when}에 언제나 나와요.`),
    e.cond && branchOf(v) === 'main' && warnCond(),
    ], [h('h3', {}, '내용'), commands(e, e.cmds, ''),
    h('div.adds', {}, plus('글', () => add({ c: 'say', who: kind === 'PULSE' && !e.cmds.length ? (e.for ? 'me' : e.who?.[0] ?? MEMBERS[0].id) : kind === 'PULSE' ? '팬' : '', text: '' }), 'add'),
      canAsk(kind) && plus('답 고르기', () => add({ c: 'ask', opts: [{ id: uid(), label: '' }, { id: uid(), label: '' }] }), 'add'),
      plus('지표 바꾸기', () => { const s = stat(); add({ c: 'set', stat: s, who: whoFor(s), ...(isFlag(s) ? { op: '=', a: 1 } : { op: '=', a: { rand: [1, 100] } }) }); }, 'add'),
      plus('조건 분기', () => { const last = lastStat(), s = last?.stat ?? stat(); add({ c: 'if', stat: s, who: last && last.who !== 'all' ? last.who : whoFor(s), arms: [{ id: uid(), min: isFlag(s) ? 1 : 60 }, { id: uid() }] }); }, 'add'))]));
}
/** 언제 나오는지 한 줄 */
function sentence(v) {
  const cond = [...rows(v.cond), ...rows(v.add)];
  return h('p.sentence', {}, h('b', {}, v.when), cond.length ? [' · ', cond.map((c, i) => [i ? ' 그리고 ' : '', h('b', {}, textOf(c))])] : ' · 따로 적힌 조건 없이 나와요');
}
/** 게임에 있던 이벤트: 되는 것만 단추로 */
const gateLock = (v) => DATA.lock?.[sceneOf(v.id) || v.id];

const editMark = (key, fn) => edit(() => fn(mine.marks[key] === null ? (mine.marks[key] = {}) : own('marks', key)));
const editFx = (key, ans) => (fn) => editMark(key, (m) => { m.fx ??= {}; fn((m.fx[ans] ??= [])); });
function oldPage(v, inPane) {
  const gate = markKey(v.id), fixed = rows(v.cond);
  const fields = originalFields(v,DB.marks[limitKey(v.id)]?.limits,(stat,rule)=>editMark(limitKey(v.id),m=>{
    if (rule) (m.limits ??= {})[stat]=rule;
    else delete m.limits[stat];
  }));
  // 오른쪽 칸은 아래에 「다른 화면에서 보기」가 이미 있다
  return h('article.post.form.wide', {}, (!inPane || v.old) && h('div.ehead', {}, !inPane && h('h2', {}, v.title), v.old ? h('span.tag', {}, '옛 저장에서만 나와요') : h('button.btn.soft', { onclick: () => go(v.id) }, icon('맵'), '플로우에서 보기')),
    !inPane && h('p.none', {}, h('code', { style: 'user-select:all;overflow-wrap:anywhere', title: v.id }, codeOf(v.id) || v.id), ' · ', branchTag(v), ' ', [`${v.when} · ${v.kind}`, (v.who ?? []).map(nameOf).join(', ')].filter(Boolean).join(' · ')),
    two(inPane, [!inPane && !v.old && sceneOf(v.id) && DB.days[sceneOf(v.id)] && [h('h3', {}, '나오는 때'), seatForm(v)],
    !inPane && atOf(v) !== undefined && [h('h3', {}, '나오는 때'), atForm(v)],
    h('h3', {}, '나오는 조건'), sentence(v), fields, fields.length ? h('p.none', {}, '위에서 저장한 기준을 원래 숫자 대신 써요. 다른 조건은 그대로예요.') : !editable(v).origCond && !v.old && h('p.none', {}, '원래 조건은 보기만 할 수 있어요.', canGate(v) && ' 기간과 조건 묶음은 기존 조건에 추가돼요. 날짜를 옮기려면 나오는 때를 바꾸세요.'), v.old || !canGate(v) ? [h('div.why', {}, fixed.map(why)), !v.old && h('p.none', {}, gateLock(v) || (sceneOf(v.id) ? '자리가 정해진 장면이라 조건을 더할 수 없어요.' : '게임이 정한 때에 나와서 조건을 더할 수 없어요.'))]
      : condBox(v.add, (c) => editMark(gate, (m) => { if (c) m.if = c; else delete m.if; }), fixed, `${v.when}에 언제나 나와요.`),
    v.add && branchOf(v) === 'main' && warnCond(),
    ], [h('h3', {}, '내용'), h('div.cmds', {}, v.pages.map((p) => h('div.page', {}, !p.first && [h('h3', {}, [p.wait, p.kind].filter(Boolean).join(' · ')), p.cond && h('div.why', {}, rows(p.cond).map(why))],
      p.list.map((c, i) => (c.c === 'say' ? oldSay(v, c, `${p.id}:${i}`, i) : h('div.branch', {}, h('div.cmd', {}, h('span.tag.k-답', {}, '답 고르기')), c.opts.map((o, n) => oldOpt(v, p, o, c.opts, n)))))))),
    !v.old && [h('h3', {}, '다 보면'), deafEnd(v.id) && !gatePage(v).end?.length ? h('p.none', {}, '게임이 이 이벤트를 다 본 것을 따로 적지 않아서 지표를 더할 수 없어요.') : fxChips([], gatePage(v).end, editFx(gate, ''), v.who)]]));
}
function oldSay(v, c, at, i) {
  const only = c.only && h('i', {}, c.only);
  const first = c.was ?? c.text, tag = seatTag(c);
  if (typeof c.at !== 'string' && inline(c, first)) return h('div.say', { 'data-at': at }, h('b.lab', {}, c.who), h('div', {}, only, typed('p', c.text, '글', (t) => { c.text = t; told(setShown(c, first, t), c); }, { must: true })), h('span.side', {}, h('span.tools', {}, c.was !== undefined && iconBtn('undo', '처음 글로', () => { setShown(c, first, first); repaint(); }, 'x.del'), tag)));
  if (typeof c.at === 'number') return h('div.say', { 'data-at': at }, h('b.lab', {}, c.who), h('div', {}, only, typed('p', c.text, '글', (t) => editText(c, t), { must: true })), h('span.side', {}, h('span.tools', {}, c.was !== undefined && iconBtn('undo', '처음 글로', () => { editText(c, c.was); repaint(); }, 'x.del'))));
  if (typeof c.at !== 'string') return h('div.say.fix', {}, h('b.lab', {}, c.who), h('div', {}, only, h('p', {}, c.text)), tag && h('span.side', {}, h('span.tools', {}, tag)));
  if (c.gone) return h('div.say.gone', {}, h('b.lab', {}, c.who), h('div', {}, h('p', {}, c.text)), h('span.side', {}, h('span.tools', {}, iconBtn('undo', '뺀 줄 되살리기', () => editLine(v.id, c, (s) => { s.first = undefined; }), 'x.del'))));
  const added = c.i !== undefined, fix = (who, text, soft) => editLine(v.id, c, (s) => { const t = rowText(added ? '' : c.at, who, text); if (added) s.more[c.i] = t; else s.first = t; }, soft);
  const NAMES = ['', '나', '대표', ...MEMBERS.map((m) => m.name)], nameIn = added ? c.who : readRow(c.at).who, back = (w) => (!added && w === c.who ? nameIn : w);
  const insert = () => { const to = at.split(':'); ui.want = `${to[0]}:${to.slice(1, -1).map((x) => x + ':').join('')}${i + 1}`; editLine(v.id, c, (s) => s.more.splice(added ? c.i + 1 : 0, 0, (c.who ? c.who + '　' : '') + '')); };
  return h('div.say' + (c.who ? '' : '.note') + (added ? '.new' : ''), { 'data-at': at }, whoPick(c.who, NAMES, (w) => { fix(w, c.text); }), h('div', {}, only, typed('p', c.text, '글을 적어 주세요', (t) => { c.text = t; fix(back(c.who), t, true); }, { must: !added, enter: insert })),
    h('span.side', {}, h('span.tools', {}, c.was !== undefined && iconBtn('undo', '처음 글로', () => editLine(v.id, c, (s) => { s.first = undefined; })), iconBtn('plus', '아래에 줄 넣기', insert), iconBtn('x', '줄 빼기', () => editLine(v.id, c, (s) => { if (added) s.more.splice(c.i, 1); else s.first = null; }), 'x.del'), tag)));
}
/** 이 글이 적힌 원본으로 가는 단추. 이벤트 맵이 지은 설명에는 없다 */
function seatTag(c) {
  const l = seatsOf(c); if (!l.length) return false;
  const s = seat(l[0]); return iconBtn('out', `원본 보기 · ${fileTitle(s.file)}`, () => openSource(s.file, s.at), 'x.toseat');
}
/** 고친 뒤 같은 글이 남아 있으면 함께 고칠지 묻는다 */
function told({ bad, left, tag }, c) {
  if (bad) return toast(bad);
  if (left || tag) { const s = seat(seatsOf(c)[0]); toast(tag ? '이 말은 게임이 다른 자료를 찾는 이름표로도 써요. 따로 바꾸면 짝을 못 찾을 수 있어요.' : `똑같은 글이 원본에 ${left}곳 더 있어요.`, '모두 함께 고치기', () => { setSource(s.file, s.at, now(s.file, s.at), { all: true }); }); }
}
/** 답에 적힌 원래 수치. 고칠 수 있으면 − ＋ 단추, 아니면 글(누르면 까닭) */
function fxStep(v, p, o, text, i) {
  const { mode, why, fields } = valueOf(v.id, p.id, o.id, i);
  if (mode !== 'edit') return DATA.vals[text] ? h('button.tag.k-지표.set', { 'aria-label': `${text}. 못 고치는 까닭`, onclick: () => toast(why) }, text) : h('span.tag.k-지표.set', {}, text);
  return h('span.fxstep', { role: 'group', 'aria-label': text }, fields.map((f, j) => {
    const name = `${o.label} ${fields.length > 1 ? `${j + 1}번째 값` : text}`, set = (d) => { const bad = setValue(f.key, f.value + d || d); if (bad) toast(bad); }; // 0은 건너뛴다
    return [h('button', { 'aria-label': `${name} 내리기`, onclick: () => set(-1) }, '−'), j === 0 && h('b', {}, text), h('button', { 'aria-label': `${name} 올리기`, onclick: () => set(1) }, '＋'),
      f.value !== f.orig && h('button.undo', { 'aria-label': `${name} 원래 값으로`, onclick: () => resetValue(f.key) }, `원래 ${plusText(f.orig)}`)];
  }));
}
const plusText = (n) => (n < 0 ? '−' : '+') + Math.abs(n);
/** 원본 효과는 patch로, 추가 지표는 대목·답별 marks.fx로 고친다. */
export function answerFx(v, p, o, all = [], rest = []) {
  const key = markKey(v.id, p.id), deaf = deafAns(v.id, p.id, o.id);
  const locked = v.old || !authoredAnswer(v.id, o.id) || deaf;
  const original = !!o.fx?.length && h('div.fxs', {}, h('small', {}, '원래 효과'), o.fx.map((f, i) =>
    locked ? h('span.tag.k-지표.set', {}, f) : fxStep(v, p, o, f, i)));
  const slot = h('div.slot'), list = o.more ?? [];
  const beat = v.id.startsWith('INC/') && p.id !== 'main' ? p.id.split(/[|-]/).map((id) => ({ again: '다시 부탁', true: '사실', false: '사실 아님' })[id] ?? nameOf(id)).join(' · ') : '';
  const actor = v.id.startsWith('TASK/');
  const who = actor ? 'actor' : [(v.id.startsWith('INC/') && p.id.split(/[|-]/)[0]), ...(v.who ?? [])].find((x) => NAME[x]) ?? MEMBERS[0].id;
  const hits = (x, f) => originalHits(x.fx, DATA.vals, f.stat);
  const write = (targets, f, index = -1) => {
    const warnings = [];
    for (const x of targets) {
      const error = extraError(x.more ?? [], f, index);
      if (error) return toast(`“${x.label}” ${error}`);
      const same = hits(x, f);
      if (same.length && (index < 0 || f.stat !== list[index]?.stat || f.who !== list[index]?.who))
        warnings.push(`“${x.label}” 원래 효과 · ${same.join(' · ')}`);
    }
    if (warnings.length && !confirm(`${warnings.join('\n')}\n같은 지표가 원래 효과에도 있어요. 대상이 같으면 중복 적용될 수 있어요.\n${setText(f)} 변경을 계속할까요?`)) return;
    editMark(key, (m) => {
      for (const x of targets) {
        const values = effectList(m, x.id, x.more);
        if (index < 0) values.push(structuredClone(f)); else values[index] = structuredClone(f);
      }
    });
  };
  const open = (index = -1) => openForm(slot, miniForm(
    index < 0 ? { stat: 'rapport', who, op: '+', a: 1 } : structuredClone(list[index]),
    (f, change) => [setRow(f, change, { draft: true, actor }), hits(o, f).length > 0 && h('small.fx-warn', { role: 'status' }, '원래 효과에도 같은 지표가 있어요.')],
    (f) => write([o], f, index), index < 0 ? '넣기' : '저장'));
  const remove = (i) => editMark(key, (m) => { effectList(m, o.id, list).splice(i, 1); });
  const others = all.map((x, i) => ({ n: CIRC[i], label: x.label, option: x }))
    .filter(({ option: x }) => x.id !== o.id && authoredAnswer(v.id, x.id) && !deafAns(v.id, p.id, x.id));
  const common = beat && DB.marks[markKey(v.id)]?.fx?.[o.id]?.length > 0;
  return [original || null,
    !v.old && authoredAnswer(v.id, o.id) && deaf && h('p.none', {}, '게임이 이 답을 따로 적지 않아서 지표를 더할 수 없어요.'),
    (!locked || list.length > 0) && h('div.fxs.answer-effects', {},
      h('small', {}, '추가 지표', beat && ' · ' + beat, o.inherited && ' (공통값 사용 중)'),
      list.map((f, i) => {
        const text = setText(f);
        return h('span.tag.k-지표.extra-fx', {}, text,
          hits(o, f).length > 0 && h('small.fx-warn', {}, '원본과 같은 지표'),
          !locked && h('button', { 'aria-label': text + ' 수정', onclick: () => open(i) }, '수정'),
          !v.old && (!o.inherited || list.length > 1) && h('button', { 'aria-label': text + ' 삭제', onclick: () => remove(i) }, common && list.length === 1 ? '공통값 복원' : '삭제'));
      }),
      !locked && [plus('지표', () => open()), quickFx({ who, actor, others, batch: (f, selected) => write([o, ...selected.map((x) => x.option)], f) }), rest]),
    o.inherited && h('small.none', {}, '수정하거나 더하면 이 대목의 답에만 따로 저장돼요.'),
    slot];
}
function oldOpt(v, p, o, all, n) {
  const key = markKey(v.id, p.id), to = (byAns.get(v.id + '|' + o.id) ?? []).filter((x) => EV.has(x) && !EV.get(x).old), fold = `${key}=${o.id}`;
  const first = o.was ?? o.label, here = typeof o.at !== 'string' && inline(o, first);
  const rename = (t) => (here ? told(setShown(o, first, t), o) : typeof o.at === 'number' ? editText({ ...o, text: undefined }, t) : editLine(v.id, o, (s) => { s.first = '▸ ' + t; }, true));
  return h('div.arm', {}, h('div.cmd', {}, o.at === undefined && !here ? h('b', {}, o.label) : typed('b', o.label, '답', rename, { must: true }), seatTag(o)), rows(o.cond).map((c) => h('i.when', {}, textOf(c))),
    answerFx(v, p, o, all, [plus('이어지는 이벤트', () => follow(v, p, o))]),
    to.length ? h('small.none', {}, '이어짐: ' + to.map((x) => EV.get(x).title).join(', ')) : null,
    o.list.length ? h('details', { open: ui.open.has(fold), ontoggle: (ev) => (ev.target.open ? ui.open.add(fold) : ui.open.delete(fold)) }, h('summary', {}, `고른 뒤 ${o.list.length}줄`), o.list.map((c, i) => oldSay(v, c, `${p.id}:${o.id}:${i}`, i))) : null);
}
/** 답 뒤에 나오는 새 이벤트. 그 답을 조건으로 갖고 같은 가지에 놓인다 */
function follow(v, p, o) {
  const id = 'e.' + uid(), list = placed(v) ? itemsOf(v.area, v.lane, v.sub ?? '') : [], i = list.findIndex((x) => x.id === v.id);
  edit(() => {
    mine.events[id] = { title: `${o.label} 그 뒤`.slice(0, 40), kind: '장면', who: (v.who ?? []).filter((x) => NAME[x]), ...(DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cond: picked(v, { ...o, beat: p.id }), cmds: [] };
    if (placed(v) && !v.old) putRow(id, { map: v.area, lane: v.lane, sub: v.sub, spot: SPOTS[rowOf(v)?.spot] ? rowOf(v).spot : 'night', order: between(list[i]?.order, list[i + 1]?.order) });
  });
  openItem('이벤트', id); toast('새 이벤트를 만들었어요. 이 답을 고르면 나와요.');
}

export { eventPage, flagArms, follow, goTo, playAs, canAsk, changeKind };
