import { gradeCell } from './reach.mjs';
// 타임라인의 아래 목록: 흐름과 같은 차례로 한 줄씩, 아래에 「이날 나올 수 있는 이벤트」. 위 요약 한 줄 · 오른쪽 칸의 시간 요약 · 충돌 이름표도 여기. 셈은 time.mjs · stats.mjs, 옮기기는 seat.mjs.
import { h, icon, toast } from './dom.mjs';
import { DATA, MEMBERS, NAME, SPOTS, sceneOf } from './data.mjs';
import { mine, ui } from './state.mjs';
import { EV, answersOf } from './model.mjs';
import { rows as condRows, setText, statText, STAT, textOf } from './text.mjs';
import { gradesOf } from './week.mjs';
import { entries, entry, followersOf } from './entries.mjs';
import { placeBadge } from './badge.mjs';
import { moveEvent, whyNot } from './seat.mjs';
import { openEvent, choose } from './select.mjs';
import { paint } from './frame.mjs';
import { chevron, dragMove } from './move.mjs';
import { fxTexts } from './map.mjs';
import { cast, measure, reading, timeText, total } from './stats.mjs';
import { CHANNELS, expected, explain, fromText, fxSummary, move, possible, ro, toTime, written, chName } from './time.mjs';
import { blocks } from './blocks.mjs';

/** 따로 보는 채널: 날이 정해져도 표가 아니라 아래에 */
const LOOSE = new Set(['서브', '돌발']);
const WIDE = 100;
const fxOf = (v) => fxSummary(v.pages, fxTexts, setText);
const lineRange = (min, max) => (min === max ? String(max ?? 0) : `${min}~${max}`);
/** 원고 줄. 대사로 세는 것이 없어도 글이나 답이 있으면 그 수 */
const linesOf = (v) => { const m = measure(v); if (m.max.l) return [m.min.l ?? 0, m.max.l]; const n = written(v.pages); return [n, n]; };

/** 바뀌는 수치 칩. 채움 = 어느 답이든, 점선 = 답에 따라 */
function chips(list, max = 2) {
  if (!list.length) return null;
  return [list.slice(0, max).map((f) => h('span.fxc.' + f.tone + (f.sure ? '' : '.maybe'), { title: f.sure ? '어느 답이든 바뀌어요' : f.note || `답 ${f.n}개 중 ${f.k}개에서 바뀌어요` }, f.body, !f.sure && !f.note && f.n > 1 && h('small', {}, ` 답 ${f.n}개 중 ${f.k}`), f.note && h('small', {}, ` ${f.note.replace('실제 ', '')}`))),
    list.length > max && h('span.fxc.more2', { title: list.slice(max).map((f) => f.body).join(' · ') }, `+${list.length - max}`)];
}
function faces(v) {
  let who = (v.who ?? []).filter((x) => DATA.faces[x]);
  if (!who.length && DATA.faces[v.room]) who = [v.room]; // 새 LINK는 방 주인이 멤버
  return h('span.tv-who', { title: who.map((x) => NAME[x]).join(' · ') }, who.slice(0, 4).map((x) => h('img', { src: DATA.faces[x], alt: NAME[x] })));
}
const chTag = (ch) => h('span.kbox.c-' + ch, {}, chName(ch));
/** 독립형은 기본이라 상자를 두지 않는다 */
const badge = (e) => e.place.type !== 'free' && placeBadge(e.v);
const DUE = /(\d+)시간 안에 답/;
/** 시각의 뜻을 글자로: 장면은 「표시」(단계에 들어가면 나옴), 보내는 것은 「도착」. edit가 있으면 시각 글자를 눌러 고친다 */
function timeText2(e, edit) {
  const t = e.t, due = DUE.exec(e.v.when ?? '');
  const main = t.minute === null ? null : t.from === 'text' ? h('span.ref', {}, `글 속 ${toTime(t.minute)}`) : t.send ? h('b', {}, `${toTime(t.minute)} 도착`) : h('span.ref', {}, `${toTime(t.minute)} 표시`);
  return [main && edit ? h('button.tv-tbtn', { 'aria-label': `${main.textContent} · 시각 고치기`, onclick: (ev) => { ev.stopPropagation(); edit(e.v.id, ev.currentTarget); } }, main) : main,
    due && h('small.due', {}, `${due[1]}시간 안에 답`)];
}
/** 등급 연동 · 바뀌는 수치 · 나오는 조건. 없는 것은 그리지 않는다 */
function values(e, day, max) {
  const v = e.v, conds = [...condRows(v.cond), ...condRows(v.add)].filter((c) => !c.grade).map((c) => (c.from ? textOf({ ...c.from, not: c.not }) : textOf(c)));
  return [gradesOf(v, day).map((g) => h('span.tv-grade', { title: `${STAT.get(g.stat)?.name ?? g.stat} ${g.grade}등급 이상` }, STAT.get(g.stat)?.name ?? g.stat, h('span.gbox', {}, g.grade))),
    chips(fxOf(v), max), conds.length > 0 && h('small.tv-cond', { title: conds.join(' · ') }, conds.join(' · '))];
}

/** 다른 화면(목록)도 같은 수치 상자를 쓴다 */
export const fxChips = (v, max = 2) => (v.pages ? chips(fxOf(v), max) : null);

// ── 충돌 이름표: 흐름의 카드와 목록 줄이 같은 이름을 쓴다
const BLOCK = { room: '같은 방', member: '같은 멤버', order: '앞뒤 순서' };
const WARN = { room: '답 기다림', member: '같은 멤버', order: '앞뒤 순서', early: '일찍 감', busy: '답 몰림' };
const touched = (id) => !!(mine.days[sceneOf(id) || id] || mine.events[id] || mine.marks[id + '#main']);
/** 이 날의 { id: [{ name, old(원본에 있던 것), bad, text }] }. warns = time.mjs의 clashes() */
export function tagsOf(day, warns) {
  const out = new Map();
  const add = (ids, tag) => {
    for (const id of ids) {
      const l = out.get(id) ?? out.set(id, []).get(id), was = l.find((x) => x.name === tag.name);
      if (!was) l.push({ ...tag }); else if (was.old && !tag.old) Object.assign(was, tag);
    }
  };
  for (const b of blocks().now) if (b.day === day) add(b.ids, { name: BLOCK[b.kind], old: b.old, bad: !b.old, text: b.text });
  for (const c of warns) {
    if (c.day !== day) continue;
    const old = !c.ids.some(touched);
    // 막는 겹침(같은 방 같은 시각)이 이미 말한 것은 되풀이하지 않는다
    if (c.kind === 'room' && c.ids.every((id) => out.get(id)?.some((x) => x.name === BLOCK.room))) continue;
    add(c.ids, { name: WARN[c.kind] ?? '주의', old, bad: !old && c.level === 'warn', text: c.text });
  }
  return out;
}

/** 오른쪽 칸 맨 위의 시간 요약. 실행 기록이 없어 실제 도착은 말하지 않는다 */
export function timeSummary(v, tags) {
  const e = entry(v.id); if (!e) return null;
  const list = explain(v, e.t, entries().filter((x) => x.t.day === e.t.day));
  const of = (...keys) => list.filter((x) => keys.includes(x.k)).map((x) => x.text);
  const due = DUE.exec(v.when ?? ''), at = due && e.t.minute !== null ? e.t.minute + due[1] * 60 : null;
  const rows = [['예정', of('예정')], ['조건', of('조건').length ? of('조건') : ['적힌 조건이 없어요.']],
    ['마감', [...of('마감'), due && `답 마감 ${at === null ? `${due[1]}시간 안` : `${at > 1439 ? '다음 날 ' : ''}${toTime(at % 1440)}`}`].filter(Boolean)],
    ['주의', [...of('기다림', '주의'), ...(tags ?? []).map((x) => `${x.name}${x.old ? '(원래 있던 것)' : ''}: ${x.text}`)].filter(Boolean)]];
  return h('section.tv-when', { 'aria-label': '시간 요약' },
    h('dl', {}, rows.filter(([, l]) => l.length).map(([k, l]) => [h('dt', {}, k), h('dd', {}, l.map((t) => h('span', {}, t)))])),
    h('p', {}, '실제 도착은 「테스트 플레이」에서 확인해요.'));
}

// ── 무엇을 어느 줄에
/** 목록에서 묶이는 시간대: 안 적혔어도 시각이 있으면 그 시각의 시간대(자료는 안 바꾼다) */
const spotOf = (e, day) => e.t.spot ?? (e.t.minute === null ? null : move(undefined, { day, minute: e.t.minute }).spot);
/** collect()의 것을 표 줄(차례 · 들여쓰기)과 아래 목록으로 */
export function split(day, { at, chips: chip, kids, cond }) {
  // 따로 보는 채널이어도 이날 새로 겹친 것은 표에 올려 그 줄에 표시한다
  const clashed = new Set(blocks().fresh.filter((b) => b.day === day).flatMap((b) => b.ids));
  const aside = (e) => LOOSE.has(e.ch) && !clashed.has(e.v.id);
  const isChain = (e) => e.place.type === 'chain';
  const untimed = [], loose = [], wide = [...cond];
  for (const [key, list] of chip) {
    if (key.startsWith('시각 미정')) untimed.push(...list);
    else for (const e of list) (clashed.has(e.v.id) ? untimed : e.t.until - e.t.day > 6 ? wide : loose).push(e);
  }
  const top = [];
  for (const it of expected(at.filter((it) => !aside(it.e)))) top.push(it.e);
  loose.push(...at.filter((it) => aside(it.e)).map((it) => it.e));
  top.push(...untimed.filter((e) => !aside(e)));
  const rank = (e) => { const i = Object.keys(SPOTS).indexOf(spotOf(e, day)); return i < 0 ? 9 : i; };
  top.sort((a, b) => rank(a) - rank(b)); // 같은 시간대 안에서는 흐름의 차례 그대로
  loose.push(...untimed.filter(aside));
  const rows = [];
  const put = (e, depth) => {
    // 종속형인데 앞 이벤트가 이 표에 없으면 한 줄
    rows.push({ e, depth, lone: depth === 0 && isChain(e) });
    const under = kids.get(e.v.id) ?? [], inside = new Set(under.map((k) => k.v.id));
    const walk = (parent, d) => {
      for (const k of under) {
        const p = k.place.from?.id;
        if (p === parent || parent === e.v.id && !inside.has(p)) { rows.push({ e: k, depth: d, lone: false }); walk(k.v.id, d + 1); }
      }
    };
    walk(e.v.id, depth + 1);
  };
  for (const e of top) put(e, 0);
  for (const e of loose) for (const k of kids.get(e.v.id) ?? []) loose.push(k);
  return { rows, loose: [...new Set(loose)], wide };
}
/** 함께 나올 수 없는 것끼리(모두 서로 갈릴 때만) 붙여서 「n 중 하나」로 */
function exclusive(rows, forks) {
  const pair = new Set(forks.filter((f) => f.level === 'fork').flatMap((f) => [f.ids.join('|'), [...f.ids].reverse().join('|')]));
  const out = [], done = new Set();
  const blockOf = (i) => { let j = i + 1; while (j < rows.length && rows[j].depth > rows[i].depth) j++; return rows.slice(i, j); };
  const blocksList = [];
  for (let i = 0; i < rows.length;) { const b = blockOf(i); blocksList.push(b); i += b.length; }
  for (const b of blocksList) {
    if (done.has(b)) continue;
    const group = [b];
    for (const other of blocksList) if (other !== b && !done.has(other) && group.every((g) => pair.has(g[0].e.v.id + '|' + other[0].e.v.id))) group.push(other);
    group.forEach((g) => done.add(g));
    if (group.length > 1) out.push({ head: group.length });
    out.push(...group.flat());
  }
  return out;
}
const COUNT = ['', '', '둘', '셋', '넷', '다섯'];

// ── 막힘
function fixOf(b) {
  const [a, c] = b.ids.map(entry);
  const e = [c, a].find((x) => x && x.place.type === 'free' && x.t.edit);
  if (!e) return null;
  const id = e.v.id;
  if (b.kind === 'room') {
    for (let m = e.t.minute + 10; e.t.minute !== null && m <= e.t.minute + 120; m += 10) {
      if (whyNot(id, { minute: m }) === '' && !entries().some((o) => o !== e && o.t.day === e.t.day && o.t.minute === m && o.t.send && o.ch === e.ch && o.v.room === e.v.room)) return { id, to: { minute: m }, label: `${toTime(m)}${ro(toTime(m))} 옮기기` };
    }
  } else if (b.kind === 'member') {
    const order = Object.keys(SPOTS), next = order.slice(order.indexOf(e.t.spot) + 1, 5).find((s) => whyNot(id, { spot: s }) === '');
    if (next) return { id, to: { spot: next }, label: '다음 시간대로' };
  }
  return null;
}

// ── 상황 넣어 보기
const refs = (c, out = []) => { if (!c) return out; if (c.all || c.any) (c.all ?? c.any).forEach((x) => refs(x, out)); else out.push(c); return out; };
const condOf = (v) => (v.cond || v.add ? { all: [v.cond, v.add].filter(Boolean) } : null);
function situation(list, v) {
  const sit = v.sit ??= { ans: {}, stat: {} };
  const leaves = list.flatMap((e) => refs(condOf(e.v)));
  const evs = [...new Set(leaves.map((c) => (c.from ?? (c.ev ? c : null))?.ev.split('@')[0]).filter((id) => id && EV.has(id)))].slice(0, 20);
  const stats = [...new Set(leaves.filter((c) => c.stat && !c.cmp).map((c) => `${c.who}.${c.stat}`))];
  const set = (box, key, val) => { if (val === null) delete sit[box][key]; else sit[box][key] = val; paint(); };
  const ansRow = (id) => {
    const ev = EV.get(id), opts = [...new Map(answersOf(ev).map((o) => [o.id, o.label])).entries()];
    const sel = h('select', { 'aria-label': `「${ev.title}」에서 고른 답`, 'data-ev': id, onchange: () => set('ans', id, sel.value === '?' ? null : sel.value) },
      [['?', '모름'], ['', '안 봄'], ...(opts.length ? opts.map(([k, t]) => [k, t || '빈 답']) : [['seen', '봄']])].map(([k, t]) => h('option', { value: k, selected: (sit.ans[id] ?? '?') === k }, t)));
    return h('label.sit', {}, h('span', {}, `「${ev.title}」`), sel);
  };
  const statRow = (key) => {
    const [who, stat] = key.split('.');
    const name = `${NAME[who] ?? ''} ${STAT.get(stat)?.name ?? stat}`.trim();
    const input = h('input', { type: 'number', 'aria-label': name, 'data-stat': key, value: sit.stat[key] ?? '', onchange: () => set('stat', key, input.value === '' ? null : +input.value) });
    return h('label.sit', {}, h('span', {}, name), input);
  };
  const who = h('select', { 'aria-label': '수치를 넣을 멤버' }, MEMBERS.map((m) => h('option', { value: m.id }, NAME[m.id])));
  const what = h('select', { 'aria-label': '넣을 지표' }, [...STAT].filter(([, s]) => s.who === 'member').map(([id, s]) => h('option', { value: id }, s.name)));
  const all = [...new Set([...stats, ...Object.keys(sit.stat)])];
  return h('div.sitpop', { role: 'dialog', 'aria-label': '상황 넣어 보기' },
    h('p', {}, '시뮬레이션 예시예요. 넣은 값으로 아래 이벤트가 나올 수 있는지 봐요. 저장되지 않아요.'),
    evs.length > 0 && [h('h4', {}, '고른 답'), evs.map(ansRow)],
    h('h4', {}, '멤버 수치'), all.map(statRow),
    h('div.sitadd', {}, who, what, h('button.btn.soft', { onclick: () => set('stat', `${who.value}.${what.value}`, 50) }, '수치 더하기')),
    h('div.foot', {}, h('button.btn.soft', { onclick: () => { v.sit = { ans: {}, stat: {} }; paint(); } }, '비우기'), h('button.btn.soft', { onclick: () => { v.sitOpen = false; paint(); } }, '닫기')));
}
/** 조건 마디의 글. { from } 꼴은 앞 이벤트 마디로 바꿔 읽는다 */
const say = (c) => (c.from ? textOf({ ...c.from, not: c.not }) : textOf(c));
/** 넣은 것이 있을 때만 판정 */
function verdict(e, sit, day) {
  if (!sit || !(Object.keys(sit.ans).length || Object.keys(sit.stat).length)) return null;
  const r = possible(condOf(e.v), { ...sit, gradeMin: c => gradeCell(c, Math.floor(day / 7))?.[0] ?? c.fallback });
  const [cls, text] = r.ok === true ? ['yes', '나올 수 있어요'] : r.ok === false ? ['no', '못 나와요'] : ['check', '확인 필요'];
  return h('span.verdict.' + cls, { title: r.why.map(say).join(' · ') }, text, r.ok !== true && r.why[0] && h('small', {}, ` ${say(r.why[0])}`));
}

/** 위 요약 한 줄: 종류 상자(누르면 거르기) · 멤버 · 원고와 읽기 시간 · 상황. rows = 거르기에 맞는 줄, all = 종류만 안 거른 줄 */
export function summaryBar({ v, data, all }) {
  const { rows, loose, wide } = data, list = rows.map((r) => r.e), channels = new Map();
  for (const r of all) channels.set(r.e.ch, (channels.get(r.e.ch) ?? 0) + 1);
  const bare = list.reduce((n, e) => n + (measure(e.v).max.l ? 0 : written(e.v.pages)), 0);
  const sum = total(list), answers = list.reduce((n, e) => n + answersOf(e.v).length, 0);
  const pick = (ch) => { ui.peek = null; ui.f.ch = ui.f.ch === ch ? '' : ch; paint(); };
  const sitBtn = h('div.sitwrap', {}, h('button.btn.soft.sitbtn' + (v.sit && (Object.keys(v.sit.ans).length || Object.keys(v.sit.stat).length) ? '.on' : ''), { 'aria-expanded': String(!!v.sitOpen), onclick: () => { v.sitOpen = !v.sitOpen; paint(); } }, '상황 넣어 보기', chevron('down')), v.sitOpen && situation([...loose, ...wide.slice(0, WIDE)], v));
  return h('div.tv-bar', {},
    h('div.tv-sum', {},
      h('b', {}, `이벤트 ${list.length}`),
      h('div.wk-kinds' + (ui.f.ch ? '.on' : ''), { role: 'group', 'aria-label': '종류' }, CHANNELS.filter((c) => channels.has(c) || ui.f.ch === c).map((c) => h('button.wk-kind', { 'data-ch': c, 'aria-pressed': String(ui.f.ch === c), onclick: () => pick(c) }, h('span.kbox.c-' + c, {}, `${chName(c)} ${channels.get(c) ?? 0}`)))),
      MEMBERS.map((m) => { const n = list.filter((e) => cast(e.v).named.includes(m.id)).length; return n > 0 && h('span.tv-mn', { title: `${NAME[m.id]}: ${n}개` }, DATA.faces[m.id] && h('img', { src: DATA.faces[m.id], alt: '' }), h('span.tv-nm', {}, m.name.slice(1) + ' '), String(n)); }),
      h('span', {}, '원고 ', h('b', {}, `${lineRange((sum.min.l ?? 0) + bare, (sum.max.l ?? 0) + bare)}줄`)), h('span.tv-opt', {}, '선택지 ', h('b', {}, `${answers}개`)), h('span', {}, '읽기 ', h('b', {}, `약 ${timeText(reading(list))}`))),
    sitBtn);
}

/**
 * ctx = { day, v(보기 상태), data(split의 결과), forks, tags, goDay, key, pop, editTime, why(e) }
 * 돌려주는 것 { alarms, el }
 */
export function drawTable(ctx) {
  const { day, v, data } = ctx, { rows, loose, wide } = data, b = blocks(), here = b.now.filter((x) => x.day === day), fresh = here.filter((x) => !x.old);
  const ids = rows.map((r) => r.e.v.id);
  const nextCount = new Map();
  for (const e of entries()) if (e.place.from) nextCount.set(e.place.from.id, (nextCount.get(e.place.from.id) ?? 0) + 1);
  const bad = new Map();
  for (const x of fresh) for (const id of x.ids) (bad.get(id) ?? bad.set(id, []).get(id)).push(x);
  const canTime = (e) => (ctx.why(e) || e.t.minute === null ? null : ctx.editTime);

  // 막힘 머리
  const alarm = (x) => {
    const fix = fixOf(x);
    return h('div.tv-alarm', { role: 'alert' }, icon('x'), h('span', {}, x.text), fix && h('button.btn.fix', { onclick: () => moveEvent(fix.id, fix.to) }, fix.label),
      !fix && h('button.btn.soft.fix', { onclick: () => openEvent(x.ids[1]) }, '열기'));
  };
  const elsewhere = b.fresh.filter((x) => x.day !== day);
  const alarms = b.fresh.length > 0 && h('div.tv-alarms', {},
    h('p.tv-nosave', {}, `저장할 수 없어요 · 겹친 곳 ${b.fresh.length}곳`, elsewhere.length > 0 && h('button.btn.soft', { onclick: () => ctx.goDay(elsewhere[0].day) }, `다른 날 ${elsewhere.length}곳 보기`)),
    fresh.map(alarm));

  // 줄
  const head = h('div.tv-head', { role: 'row' }, ['종류', '시각'].map((t) => h('span', {}, t)), h('span', { title: '플레이 상태와 고른 답에 따라 차례가 달라져요.' }, '이벤트', h('small', {}, ' 예상 차례')), h('span', {}, '수치 · 조건', h('small', {}, ' 채움 = 어느 답이든 · 점선 = 답에 따라')), ['원고 줄', '멤버'].map((t) => h('span', {}, t)));
  const fromLink = (e) => {
    const from = e.place.from;
    return from ? h('button.tv-from', { title: fromText(from.name, from.by), onclick: (ev) => { ev.stopPropagation(); ctx.openParent(from.id); } }, fromText(from.name, from.by)) : h('small.tv-why', {}, '앞 이벤트를 확인할 수 없어요.');
  };
  const rowEl = ({ e, depth, lone }) => {
    const { v: ev, t, place: p } = e, blocked = bad.get(ev.id), tags = ctx.tags.get(ev.id) ?? [];
    const lockWhy = p.type === 'fixed' ? p.tip : p.type === 'free' && (p.why || !t.edit) ? p.why ?? t.why ?? '아직 옮길 수 없어요.' : '';
    const sel = ui.sel === ev.id || ui.picks.has(ev.id), [lo, hi] = linesOf(ev), n = answersOf(ev).length, next = nextCount.get(ev.id);
    const open = (event) => { if (!event.target.closest('.place,.tv-from,.tv-tbtn,.tv-lock')) choose(event, ev.id, ids); };
    const attrs = { role: 'row', tabIndex: 0, 'data-id': ev.id, 'aria-selected': String(sel), 'aria-label': `${ev.title}. ${p.name}`, onclick: open, onkeydown: (event) => ctx.key(event, row, e, ids), onblur: () => ctx.blur(ev.id) };
    if (t.spot) Object.assign(attrs, { 'data-drop-day': String(day), 'data-drop-spot': t.spot, ...(t.minute === null ? {} : { 'data-drop-minute': String(t.minute) }) });
    const row = h('div.tv-row.c-edge-' + e.ch + (sel ? '.sel' : '') + (blocked ? '.blocked' : '') + (p.type === 'chain' ? '.chain' : '') + (lone ? '.lone' : ''), { ...attrs, style: `--depth:${lone ? 1 : depth}` },
      h('span.tv-ch', {}, chTag(e.ch)),
      h('span.tv-time', {}, timeText2(e, canTime(e))),
      h('span.tv-title', {}, h('b', { title: ev.title }, ev.title),
        p.type !== 'free' && h('span.tv-type', {}, placeBadge(ev), p.sub && h('small', {}, p.sub)),
        p.type === 'chain' && fromLink(e),
        lockWhy && h('button.tv-lock', { 'aria-label': '지금은 못 옮겨요', title: lockWhy, onclick: (x) => { x.stopPropagation(); toast(lockWhy); } }, ctx.lockIcon()),
        tags.map((x) => h('small.tv-why' + (x.old ? '.old' : x.bad ? '.bad' : ''), { title: x.old ? `원래 겹침 · ${x.text}` : x.text }, x.name)),
        ctx.forked.has(ev.id) && h('small.tv-fork', {}, '갈림'), ctx.checks.has(ev.id) && h('small.tv-why', {}, '확인 필요')),
      h('span.tv-fx', {}, values(e, day, 2)),
      h('span.tv-count', {}, h('span.tv-lines', {}, lineRange(lo, hi)), h('span.tv-n', {}, n ? `선택 ${n}` : ''), h('span.tv-next', {}, next ? `다음 ${next}` : '')),
      faces(ev));
    if (p.type === 'free' && t.edit && !p.why) dragMove(row, { id: ev.id });
    return row;
  };
  // 시간대는 줄마다 쓰지 않고 묶음 머리로 한 번만(딸린 줄은 앞 줄의 묶음)
  const body = [], list2 = exclusive(rows, ctx.forks);
  let band;
  list2.forEach((r, i) => {
    const top = r.head ? list2[i + 1] : r;
    if (top.depth === 0) {
      const name = SPOTS[spotOf(top.e, day)] ?? '시각 없음';
      if (name !== band) body.push(h('div.tv-band', {}, (band = name)));
    }
    body.push(r.head ? h('div.tv-group', {}, `${COUNT[r.head] || r.head + '개'} 중 하나 · 함께 나오지 않아요`) : rowEl(r));
  });
  const table = h('div.tv-scroll', { role: 'table', 'aria-label': '이날의 이벤트' }, head, body,
    !rows.length && h('p.tv-empty', {}, Object.values(ui.f).some(Boolean) ? '거르기에 맞는 이벤트가 없어요.' : '이 날에 정해진 이벤트가 없어요.'));

  // 아래: 나올 수 있는 것
  // 접힌 한 줄로 시작하고, 펼치면 위 표와 같은 줄 모양
  const open = v.foot ?? (!!ctx.only && loose.length > 0);
  const card = (e) => h('button.tv-card', { 'data-id': e.v.id, onclick: (ev) => { if (!ev.target.closest('.place')) openEvent(e.v.id); } },
    h('span.tv-ch', {}, chTag(e.ch)), h('span.tv-time', {}, timeText2(e)),
    h('span.tv-title', {}, h('b', {}, e.v.title), e.place.type !== 'free' && h('span.tv-type', {}, placeBadge(e.v), e.place.sub && h('small', {}, e.place.sub))),
    h('span.tv-fx', {}, values(e, ctx.day, 2), verdict(e, v.sit, ctx.day)),
    h('span.tv-count', {}, h('span.tv-lines', {}, lineRange(...linesOf(e.v)))),
    faces(e.v));
  const all = v.all;
  const foot = h('section.tv-foot' + (open ? '.open' : '') + (all ? '.all' : ''), { 'aria-label': '이날 나올 수 있는 이벤트' },
    h('div.tv-fhead', {}, h('b', {}, '이날 나올 수 있는 이벤트'), h('em', {}, String(loose.length)), h('small', {}, `+ 넓게 열린 것 ${wide.length.toLocaleString('ko-KR')}`),
      h('button.tv-all', { 'aria-expanded': String(!!all), onclick: () => { v.all = !all; v.foot = true; paint(); } }, all ? '줄이기' : '모두 보기'),
      h('button.ib', { 'aria-expanded': String(open), 'aria-label': open ? '아래 목록 접기' : '아래 목록 펼치기', onclick: () => { v.foot = !open; if (open) v.all = false; paint(); } }, chevron(open ? 'down' : 'up'))),
    open && h('div.tv-cards', {}, loose.map(card),
      all && wide.length > 0 && [h('p.tv-more', {}, `넓게 열린 것${wide.length > WIDE ? ` · 앞의 ${WIDE}개만 보여요. 거르기로 좁혀 주세요.` : ''}`), wide.slice(0, WIDE).map(card)],
      !loose.length && !all && h('p.tv-more', {}, '없어요.')));
  return { alarms, el: h('div.tv', {}, table, foot) };
}

/** 오른쪽 칸에 더하는 것: 옮길 수 있는 범위 · 함께 움직이는 종속형 · 답마다 수치 */
export function dayFacts(v) {
  const e = entry(v.id); if (!e) return null;
  const range = e.place.range, follow = followersOf(v.id);
  const when = (d) => `${Math.floor(d / 7) + 1}주 ${'월화수목금토일'[d % 7]}`;
  const opts = answersOf(v), [lo, hi] = linesOf(v);
  return h('div.tv-facts', {},
    range && h('p', {}, h('span.k', {}, '옮길 수 있는 날 '), `${when(range.from)} ~ ${when(range.to)}`),
    h('p', {}, `함께 움직이는 종속형 ${follow.length} · 원고 ${lineRange(lo, hi)}줄`),
    follow.slice(0, 8).map((id) => h('button.tv-from', { onclick: () => openEvent(id) }, `↳ ${EV.get(id)?.title ?? id}`)),
    h('h3', {}, '답마다 바뀌는 수치', opts.length > 0 && h('small', {}, ` 답 ${opts.length}개`)),
    opts.length ? opts.map((o) => h('div.tv-ans', {}, h('p', {}, `“${o.label}”`), chips(fxSummary([{ list: [{ c: 'ask', opts: [o] }] }], fxTexts, setText), 9)))
      : h('p.none', {}, '답이 없어 바뀌는 수치가 없어요.'),
    fxOf(v).some((f) => f.note.startsWith('실제 ')) && h('p.none', {}, '「시간 안에 답하면」은 게임 속 시간이 아니라 실제 시간이에요.'));
}
