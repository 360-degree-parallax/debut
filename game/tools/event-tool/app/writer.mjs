// 집필 화면: 「새 이벤트」와 「글 쓰기」. 대본을 크게 쓰고 게임에서 보이는 모습을 함께 본다.
// 한 글자라도 쓰기 전에는 이벤트를 만들지 않는다(ui.writer.virt). 글을 치는 동안에는 그 칸을 다시 그리지 않는다.
import { $, app, clone, h, plain, timeBox, toast, uid } from './dom.mjs';
import { DATA, MEMBERS, WEEK, crew } from './data.mjs';
import { DB, draft, drafts, edit, editEvent, group, mine, past, setDay, ui } from './state.mjs';
import { EV } from './model.mjs';
import { putRow, rowOf, moveEvent, orderIn } from './seat.mjs';
import { CLOCK, SPOTS, channelOf, check, move, toMinute, toTime, chName } from './time.mjs';
import { keepTokens, nameOf, readable, rows, setText, textOf } from './text.mjs';
import { face, sel } from './form.mjs';
import { entries, entry, passes } from './entries.mjs';
import { bondText } from './model.mjs';
import { NEW, newEventAt, openEvent, placeOfChannel } from './select.mjs';
import { canAsk, changeKind } from './event-page.mjs';
import { dropEvent, openItem } from './database.mjs';
import { newDialog } from './list-new.mjs';
import { paint } from './frame.mjs';
import { view } from './views.mjs';

const CHANNELS = ['본편', '활동', 'PULSE', 'LINK', 'POST'];
const PLAIN = ['c', 'who', 'text', 'mood']; // 이것만 있는 대사는 지워도 잃는 것이 없다
let node = null, drawn = '', run = null;
const W = () => ui.writer;
const alive = () => !!W().id && EV.has(W().id);
const blankLine = (who = '') => ({ c: 'say', who, text: '' });
function fresh(channel) {
  const kind = (NEW[channel] ?? NEW.본편)[0];
  return { title: '', kind, who: [], ...(kind === 'LINK' ? { room: MEMBERS[0].id } : {}), ...(kind === '장면' && DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cmds: [blankLine(kind === 'PULSE' ? MEMBERS[0].id : '')] };
}
/** 지금 쓰는 이벤트. 아직 안 만들었거나 되돌리기로 사라졌으면 임시 것 */
const cur = () => (alive() ? draft(W().id) : (W().virt ??= fresh(W().channel)));
const titleOf = (e) => (e.title === '새 이벤트' ? '' : e.title);
const channel = () => (alive() ? channelOf(EV.get(W().id)) : W().channel);
const written = (e) => !!titleOf(e).trim() || e.cmds.some((c) => c.text?.trim() || c.opts?.some((o) => o.label?.trim()) || !['say', 'ask'].includes(c.c)) || !!e.cond;
/** 날 · 시간대 · 분 */
function when() {
  if (!alive()) return { day: W().day, spot: W().spot, time: W().minute === undefined || W().minute === null ? undefined : toTime(W().minute) };
  const r = rowOf(EV.get(W().id));
  return { day: r?.day, spot: r?.spot, time: r?.time };
}
/** 밤은 시각을 안 정하면 게임에서 시각이 정해져 있지 않다 */
const clock = (t) => t.time ?? (t.spot === 'night' ? SPOTS.night : CLOCK[t.spot] ?? '');
const isNight = (t) => (t.time ? toMinute(t.time) >= 1080 : t.spot === 'night');
const backdrop = (e, t) => { const [day, night] = DATA.pics[e.art] ?? Object.values(DATA.pics)[0]; return isNight(t) && night || day; };
const dayText = (day) => `${Math.floor(day / 7) + 1}주 ${WEEK[day % 7]}`;
const sig = () => plain([W().id, alive(), cur(), when(), channel()]);

// ── 고치기
function born() {
  const w = W(), v = w.virt;
  let id = null;
  group(() => {
    id = newEventAt({ day: w.day, spot: w.spot, minute: w.minute, channel: w.channel }, { quiet: true });
    if (id) editEvent(id, (e) => Object.assign(e, clone(v), { title: v.title.trim() || '새 이벤트' }), true);
  });
  if (id) Object.assign(w, { id, made: true, virt: null });
}
/** 글을 치는 중. 같은 칸에 이어 치는 것은 되돌리기 한 번이 된다 */
function write(key, fn) {
  const w = W(), top = past.at(-1);
  w.touched = true;
  if (alive()) {
    editEvent(w.id, fn, true);
    if (run?.key === key && run.top === top && past.at(-1) !== top) past.pop();
  } else { const e = cur(); fn(e); if (written(e)) born(); }
  run = { key, top: past.at(-1) };
  drawn = sig(); live();
}
/** 줄 더하기 · 빼기, 말하는 사람처럼 화면이 달라지는 고치기 */
function act(fn) {
  const w = W();
  run = null;
  if (alive()) { w.touched = true; editEvent(w.id, fn); } else { const e = cur(); fn(e); if (written(e)) { w.touched = true; born(); } }
  draw();
}
const at = (e, i) => (e.cmds[i] ??= blankLine());
function setChannel(ch) {
  const w = W(), e = cur(), kind = NEW[ch][0], same = e.kind === kind;
  if (!same && !canAsk(kind) && e.cmds.some((c) => c.c === 'ask')) return toast(`${chName(ch)}에는 답 고르기를 넣을 수 없어요. 답 고르기를 먼저 빼 주세요.`);
  if (!alive()) w.channel = ch;
  group(() => {
    act((x) => { if (!same) changeKind(x, kind); });
    const r = alive() && DB.days[w.id];
    if (r && ['본편', '활동', 'PULSE', 'LINK'].includes(r.map)) {
      const to = placeOfChannel(ch, r.day ?? w.day);
      if (to.map !== r.map) edit(() => putRow(w.id, { ...r, ...to, order: orderIn(w.id, r.day, r.spot) }));
    }
  });
  draw();
}
function setWhen(to) {
  const w = W();
  run = null;
  if (alive()) { w.moved = true; moveEvent(w.id, to); return draw(); }
  const why = check(undefined, { day: w.day, spot: w.spot, ...to });
  if (why) toast(why);
  else {
    if (to.day !== undefined) { w.day = to.day; w.moved = true; }
    if (to.minute !== undefined) { w.minute = to.minute; if (to.minute !== null) w.spot = move(undefined, { day: w.day, minute: to.minute }).spot; }
    if (to.spot !== undefined) { w.spot = to.spot; w.minute = undefined; }
  }
  draw();
}

// ── 말하는 사람
const speaker = (who) => (who ? nameOf(who) : '지문');
const picture = (who) => (DATA.faces[who] ? face(who) : h('i', { 'aria-hidden': 'true' }, who ? nameOf(who).slice(0, 1) : '글'));
const firstSay = (e) => e.cmds.findIndex((c) => c.c === 'say');
function choices(e, i) {
  const members = crew(e).map((m) => m.id);
  if (e.kind === 'PULSE') return i === Math.max(0, firstSay(e)) ? members : ['팬', ...members, 'manager', ''];
  return ['', ...members, 'manager'];
}
/** 말하던 두 사람을 번갈아 */
function nextWho(e, i) {
  if (e.kind === '메일') return '';
  if (e.kind === 'PULSE') return '팬';
  const said = e.cmds.slice(0, i + 1).map((c) => c.c === 'say' && c.who).filter(Boolean), last = said.at(-1), other = said.filter((x) => x !== last).at(-1);
  return other ?? (e.who ?? []).find((x) => x !== last) ?? last ?? '';
}
const speak = (e, i, who) => { const c = at(e, i); c.who = who; if (!DATA.faces[who]) delete c.mood; if (crew(e).some((m) => m.id === who) && !e.who?.includes(who)) e.who = [...(e.who ?? []), who]; };

// ── 대본
const grow = (el) => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
function focusLine(i) {
  const el = node?.querySelector(`[data-line="${i}"]`);
  if (!el) return;
  el.focus({ preventScroll: true }); el.setSelectionRange?.(el.value.length, el.value.length); el.scrollIntoView({ block: 'nearest' });
}
const look = (i) => { if (W().pv !== i) { W().pv = i; live(); } };
const insert = (i, c) => { act((e) => { e.cmds.splice(i, 0, c); }); W().pv = i; live(); focusLine(i); };
const remove = (i) => act((e) => { e.cmds.splice(i, 1); });
const addSay = (i) => insert(i + 1, blankLine(nextWho(cur(), i)));
const delBtn = (i) => h('button.wr-del', { 'aria-label': '이 줄 지우기', title: '이 줄 지우기', onclick: () => remove(i) }, '×');
function sayLine(e, c, i, virtual) {
  const mail = e.kind === '메일', lead = i === Math.max(0, firstSay(e)), label = mail ? (lead ? '제목' : '본문') : speaker(c.who);
  const simple = Object.keys(c).every((k) => PLAIN.includes(k));
  const area = h('textarea', { rows: 1, value: readable(c.text), 'data-line': i, placeholder: lead ? '첫 대사를 써 보세요' : '대사', 'aria-label': `${label} 대사`, spellcheck: false,
    oninput: () => { grow(area); W().pv = i; write('line' + i, (x) => { at(x, i).text = keepTokens(area.value); }); },
    onfocus: () => { run = null; look(i); },
    onkeydown: (ev) => {
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); if (virtual) act((x) => { at(x, i); }); addSay(i); }
      else if (ev.key === 'Backspace' && !area.value && !virtual && simple && i > 0) { ev.preventDefault(); remove(i); focusLine(i - 1); }
      else if (ev.key === 'Tab' && !ev.shiftKey && !mail) {
        ev.preventDefault();
        const x = cur(), who = x.kind === 'PULSE' ? choices(x, i) : ['', ...(x.who?.length ? x.who : crew(x).map((m) => m.id)), 'manager'];
        act((y) => speak(y, i, who[(who.indexOf(at(y, i).who) + 1) % who.length])); focusLine(i);
      }
    } });
  return h('div.wr-line' + (c.who ? '' : '.note'), {},
    mail ? h('b.wr-who', {}, label) : h('button.wr-who', { 'aria-label': `말하는 사람 ${label}, 바꾸기`, 'aria-expanded': String(W().menu === i), onclick: () => { W().menu = W().menu === i ? -1 : i; draw(); $('.wr-menu button', node)?.focus(); } }, picture(c.who), h('span', {}, label)),
    h('div', {}, c.only && h('small', {}, `이럴 때만: ${typeof c.only === 'string' ? c.only : textOf(c.only)}`), area, c.by && h('small', {}, '멤버별로 다른 글이 있어요')),
    !virtual && simple && (e.cmds.length > 1 || !!c.text) && delBtn(i),
    W().menu === i && h('div.wr-menu', { role: 'group', 'aria-label': '말하는 사람' }, choices(e, i).map((w) => h('button' + (w === c.who ? '.on' : ''), { 'aria-pressed': String(w === c.who), onclick: () => { W().menu = -1; act((x) => speak(x, i, w)); focusLine(i); } }, picture(w), speaker(w)))));
}
function askLine(c, i) {
  const simple = c.opts.every((o) => Object.keys(o).every((k) => ['id', 'label'].includes(k) || (k === 'list' && !o.list.length)));
  return h('div.wr-line', {}, h('b.wr-who', {}, h('i', { 'aria-hidden': 'true' }, '답'), h('span', {}, '답')),
    h('div.wr-opts', {}, c.opts.map((o, k) => {
      const input = h('input', { type: 'text', value: readable(o.label), placeholder: `답 ${k + 1}`, 'aria-label': `답 ${k + 1}`, 'data-line': k ? `${i}.${k}` : i,
        oninput: () => { W().pv = i; write(`opt${i}.${k}`, (x) => { x.cmds[i].opts[k].label = keepTokens(input.value); }); },
        onfocus: () => { run = null; look(i); } });
      return input;
    })),
    simple && delBtn(i));
}
/** 여기서 못 고치는 명령은 자리와 값을 그대로 두고 한 줄로만 보여 준다 */
const readOnly = (c) => h('p.wr-ro', {}, c.c === 'set' ? `지표 바꾸기 · ${setText(c)}` : c.c === 'if' ? `조건 분기 · 갈래 ${c.arms.length}개` : '다른 명령이 있어요');
function script(e) {
  const virtual = !e.cmds.some((c) => c.c === 'say' || c.c === 'ask'), list = virtual ? [...e.cmds, blankLine()] : e.cmds, end = e.cmds.length;
  return h('div.wr-script', {},
    e.cond && h('p.wr-ro', {}, `나오는 조건 · ${rows(e.cond).map(textOf).join(' 그리고 ')}`),
    list.map((c, i) => (c.c === 'say' ? sayLine(e, c, i, virtual && i === end) : c.c === 'ask' ? askLine(c, i) : readOnly(c))),
    h('div.wr-add', {},
      h('button.btn.soft', { onclick: () => { if (virtual) act((x) => { at(x, end); }); addSay(cur().cmds.length - 1); } }, '+ 대사'),
      canAsk(e.kind) && h('button.btn.soft', { onclick: () => insert(cur().cmds.length, { c: 'ask', opts: [{ id: uid(), label: '' }, { id: uid(), label: '' }] }) }, '+ 답 고르기'),
      alive() && h('button.btn.line', { onclick: () => { const id = W().id; finish(false); openItem('이벤트', id); } }, '조건 · 수치 고치기'),
      !alive() && h('button.btn.line.wr-old', { onclick: () => { finish(false); newDialog(); } }, '기간 · 앞 이벤트로 시작')));
}

// ── 왼쪽 목록 · 오른쪽 미리보기
function dayList() {
  const t = when(), box = h('nav.wr-day', { 'aria-label': '같은 날 이벤트' });
  if (t.day === undefined) return box;
  const list = entries().filter((x) => x.t.day === t.day && x.v.id !== W().id).map((x) => [x.t.minute === null || x.t.minute === undefined ? CLOCK[x.t.spot] ?? '—' : toTime(x.t.minute), x.v.title]);
  list.push([clock(t) || '—', titleOf(cur()) || '새 이벤트', true]);
  const key = (x) => (x[0] === '—' ? '99' : x[0]);
  box.append(h('h3', {}, `${dayText(t.day)}요일`), ...list.sort((a, b) => key(a).localeCompare(key(b))).map(([time, name, me]) => h('div' + (me ? '.me' : ''), me ? { 'aria-current': 'true' } : {}, h('time', {}, time), h('b', {}, name))));
  return box;
}
function screen() {
  const e = cur(), t = when(), shown = e.cmds.map((c, i) => [c, i]).filter(([c]) => c.c === 'say' || c.c === 'ask');
  const n = Math.max(0, shown.findIndex(([, i]) => i === W().pv)), line = shown[n]?.[0], chat = e.kind !== '장면';
  const said = line?.c === 'ask' ? shown.slice(0, n).findLast(([c]) => c.c === 'say')?.[0] : line;
  const next = () => { W().pv = shown[(n + 1) % shown.length]?.[1] ?? 0; live(); };
  return h('div.wr-screen', {}, h('p', {}, '게임에서 보이는 모습', h('span', {}, `${shown.length ? n + 1 : 0} / ${shown.length}`)),
    h('button.wr-ph', { onclick: next, 'aria-label': '다음 대사 보기' },
      chat ? h('span.wr-chat', {}, shown.slice(0, n + 1).filter(([c]) => c.c === 'say' && c.text).slice(-4).map(([c]) => h('span' + (c.who === 'manager' ? '.r' : ''), {}, DATA.faces[c.who] && face(c.who), h('span', {}, readable(c.text)))))
        : [h('img.bg', { src: backdrop(e, t), alt: '' }), h('span.g'), h('span.top2', {}, [t.day === undefined ? '' : `WEEK ${String(Math.floor(t.day / 7) + 1).padStart(2, '0')}`, clock(t)].filter(Boolean).join('  |  ')),
          h('span.q', {}, said?.who && h('b', {}, nameOf(said.who)), h('span', {}, said?.text ? readable(said.text) : '대사를 쓰면 여기에 보여요'))],
      line?.c === 'ask' && h('span.an', {}, line.opts.map((o, k) => h('span', {}, readable(o.label) || `답 ${k + 1}`)))),
    h('small', {}, `대사 ${e.cmds.filter((c) => c.c === 'say' && c.text.trim()).length}개`));
}
function meta() {
  const e = cur(), t = when(), who = e.who ?? [];
  return [
    t.day === undefined ? h('p.wr-ro', {}, e.bond ? bondText(e.bond) + ' 나와요.' : '날짜는 「조건 · 수치 고치기」에서 정해요.') : h('div.wr-when', { role: 'group', 'aria-label': '날짜' },
      sel('주', String(Math.floor(t.day / 7)), Array.from({ length: 108 }, (_, i) => [String(i), `${i + 1}주`]), (v) => setWhen({ day: +v * 7 + (t.day % 7) })),
      sel('요일', String(t.day % 7), [...WEEK].map((d, i) => [String(i), d + '요일']), (v) => setWhen({ day: t.day - (t.day % 7) + +v })),
      sel('시간대', t.spot ?? 'night', Object.entries(SPOTS).filter(([k]) => k !== 'side'), (v) => setWhen({ spot: v })),
      timeBox('시각', t.time ?? '', (v) => setWhen({ minute: v ? toMinute(v) : null }))),
    h('div.wr-faces', { role: 'group', 'aria-label': '멤버' }, crew(e).map((m) => { const on = who.includes(m.id); return h('button' + (on ? '.on' : ''), { 'aria-pressed': String(on), 'aria-label': m.name, onclick: () => act((x) => { x.who = on ? x.who.filter((i) => i !== m.id) : [...(x.who ?? []), m.id]; }) }, face(m.id), h('span', {}, m.name)); })),
    e.kind === 'LINK' && h('label.wr-room', {}, '방', sel('방', e.room, [...crew(e).map((m) => [m.id, `${m.name}의 LINK`]), ...(crew(e).some((m) => m.id === e.room) ? [] : [[e.room, e.room === 'group' ? '단체 방' : '이 멤버의 방']])], (v) => act((x) => { x.room = v; })))];
}
/** 글을 치는 동안: 쓰는 칸은 두고 미리보기 · 목록 · 저장 상태만 바꾼다 */
function live() {
  if (!node) return;
  $('.wr-screen', node).replaceWith(screen()); $('.wr-day', node).replaceWith(dayList());
  $('.wr-state', node).textContent = alive() ? (ui.full ? '저장 못 함' : '자동으로 저장돼요') : '글을 쓰면 이벤트가 생겨요';
  $('.wr-drop', node).hidden = !alive();
  if (alive()) $('.wr-old', node)?.remove(); // 만들어진 뒤에는 처음 고르는 단추가 없다
}
function draw() {
  const w = W(), e = cur(), scroll = $('.wr-mid', node)?.scrollTop ?? 0, side = $('.wr-pv', node)?.scrollTop ?? 0, held = node.contains(document.activeElement) ? document.activeElement : null;
  const key = held && [held.getAttribute('data-line'), held.getAttribute('aria-label') ?? held.textContent];
  const title = h('input.wr-title', { type: 'text', value: titleOf(e), maxLength: 40, placeholder: '제목', 'aria-label': '제목',
    oninput: () => write('title', (x) => { x.title = title.value.trim() ? title.value : alive() ? '새 이벤트' : ''; }),
    onfocus: () => { run = null; },
    onkeydown: (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); $('[data-line]', node)?.focus(); } } });
  node.replaceChildren(
    h('header', {}, h('button.btn.soft', { onclick: () => finish() }, `‹ ${w.back ? w.back : view().id === 'week' ? `${ui.week}주차 캘린더` : view().name}`), title, h('span.wr-state', { role: 'status' }),
      h('button.btn.soft.wr-drop', { onclick: () => { if (dropEvent(w.id)) shut(); } }, '지우기'), h('button.btn.main.blue', { onclick: () => finish() }, '다 썼어요')),
    dayList(),
    h('div.wr-mid', {}, h('div.wr-seg', { role: 'group', 'aria-label': '종류' }, CHANNELS.map((c) => h('button' + (c === channel() ? '.on' : ''), { 'aria-pressed': String(c === channel()), onclick: () => c !== channel() && setChannel(c) }, chName(c)))), script(e)),
    h('aside.wr-pv', { 'aria-label': '게임에서 보이는 모습' }, screen(), meta()));
  live();
  node.querySelectorAll('textarea').forEach(grow);
  const day = $(".wr-day", node), mineAt = $(".me", day);
  if (mineAt) day.scrollTop = mineAt.offsetTop - day.clientHeight / 2; // 지금 이벤트가 보이게
  $('.wr-mid', node).scrollTop = scroll; $('.wr-pv', node).scrollTop = side;
  if (key) [...node.querySelectorAll(held.tagName)].find((x) => x.getAttribute('data-line') === key[0] && (x.getAttribute('aria-label') ?? x.textContent) === key[1])?.focus({ preventScroll: true });
  drawn = sig();
}

// ── 열고 닫기
const behind = (on) => { for (const x of app.children) if (x !== node && !x.classList.contains('top')) x.inert = on; };
function mount() {
  node?.remove();
  node = h('section.writer', { 'aria-label': '이벤트 쓰기',
    onkeydown: (ev) => { if (!((ev.ctrlKey || ev.metaKey) && 'zy'.includes(ev.key.toLowerCase()))) ev.stopPropagation(); }, // 뒤 화면의 글쇠가 먹지 않게
    onclick: (ev) => { if (W()?.menu >= 0 && !ev.target.closest('.wr-who,.wr-menu')) { W().menu = -1; $('.wr-menu', node)?.remove(); } } });
  app.append(node); behind(true); run = null;
  Object.assign(W(), { base: ui.page + '|' + ui.view, sel: ui.sel, menu: -1 });
  draw();
}
/** to = { id } 있던 것 고쳐 쓰기 | { day, spot?, minute?, channel? } 새로 쓰기 */
/** at = 열자마자 볼 칸: 'title' 또는 대본 줄 번호(data-line) */
function openWriter({ id, made, back, day = ui.day, spot = 'night', minute, channel: ch = '본편', at }) {
  ui.lo = false;
  ui.writer = { id: id ?? null, made, back, day, spot, minute, channel: ch, virt: null, pv: 0 };
  if (id) ui.writer.pv = Math.max(0, draft(id).cmds.findIndex((c) => c.c === 'say'));
  mount();
  if (at === 'title') node.querySelector('.wr-title').focus(); else focusLine(at ?? ui.writer.pv);
}
function resumeWriter() {
  if (!W()) return;
  if (W().id && !EV.has(W().id) && !W().made) ui.writer = null; else mount();
}
function shut() { behind(false); node?.remove(); node = null; ui.writer = null; run = null; }
const isEmpty = (c) => c.c === 'say' && !c.text.trim() && Object.keys(c).every((k) => PLAIN.includes(k));
/** 빈 대사 줄을 빼고 제목을 다듬는다 */
function tidy(id) {
  const e = draft(id), left = e.cmds.filter((c) => !isEmpty(c));
  if (left.length < e.cmds.length || e.title !== e.title.trim()) editEvent(id, (x) => { x.title = x.title.trim() || '새 이벤트'; x.cmds = x.cmds.filter((c) => !isEmpty(c)); }, true);
}
/** select = 돌아가서 방금 쓴 이벤트를 골라 보인다 */
function finish(select = true) {
  const w = W();
  if (!w) return;
  const id = alive() ? w.id : null;
  let note = '';
  if (id && (w.touched || w.made)) {
    if (w.made && !written({ ...draft(id), cmds: draft(id).cmds.filter((c) => !isEmpty(c)) })) {
      edit(() => { mine.events[id] = null; mine.days[id] = null; drafts.delete(id); }, true);
      note = '쓴 글이 없어서 만들지 않았어요.';
    } else tidy(id);
  }
  const kept = id && EV.has(id), t = kept ? when() : null;
  shut();
  if (w.back) { paint(); if (kept && w.made) note = '이벤트를 만들었어요.'; } else if (select && kept) {
    if (w.moved && t.day !== undefined) setDay(t.day);
    if (entry(id) && !passes(entry(id), ui.f, ui.q.trim().toLowerCase())) ui.peek = id;
    openEvent(id);
    if (w.made) note = t.day === undefined ? '이벤트를 만들었어요.' : `${dayText(t.day)} · ${SPOTS[t.spot] ?? ''}에 넣었어요.`;
  } else paint();
  if (note) toast(note);
}
/** 화면을 다시 그린 뒤: 되돌리기로 바뀌었으면 따라가고, 다른 화면으로 갔으면 닫는다 */
function painted() {
  const w = W();
  if (!w || !node) return;
  if (ui.page + '|' + ui.view !== w.base || (ui.sel && ui.sel !== w.sel && ui.sel !== w.id)) return shut();
  behind(true);
  if (sig() !== drawn) draw();
}
addEventListener('keydown', (ev) => {
  if (!node || ev.key !== 'Escape' || ev.isComposing || $('dialog[open]') || !(node.contains(ev.target) || ev.target === document.body)) return;
  ev.stopPropagation(); ev.preventDefault();
  if (W().menu >= 0) { const i = W().menu; W().menu = -1; draw(); focusLine(i); } else finish();
}, true);
// 위 줄에서 다른 일을 누르면 먼저 마무리한다. 저장 단추는 빈 줄만 치우고 쓰던 자리를 지킨다
addEventListener('click', (ev) => {
  if (!node) return;
  if (ev.target.closest?.('.top .tabs button,.top .hits button')) finish(false);
  else if (ev.target.closest?.('.top .savebtn') && alive() && W().touched) { run = null; tidy(W().id); draw(); }
}, true);

export { openWriter, painted, resumeWriter };
