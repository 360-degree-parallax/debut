import { gradeCell, gradeHint, supportsGrade } from './reach.mjs';
import { grades } from '../grades.mjs';
import { levelWhy } from '../check-db.mjs';
// 고치는 칸의 조각: 고르기 · 숫자 · 글 · 조건 · 지표.
import { $, h, icon, iconBtn, toast } from './dom.mjs';
import { DATA, MEMBERS, NAME, WEEK } from './data.mjs';
import { CMP, OPS, STAT, TOKENS, firstWho, inFor, isFlag, keepTokens, kindTag, memberOpts, onlyCond, readable, seenOpts, setText, startOf, whoFor } from './text.mjs';
import { EV, answersOf, deafEnd, picked, put } from './model.mjs';
import { why, whyOne } from './panel.mjs';

const face = (id) => h('img', { src: DATA.faces[id], alt: '', draggable: false });
const KINDICON = { LINK: 'LINK', 단톡: 'LINK', 전화: 'LINK', 메일: '이벤트', PULSE: 'PULSE', 업무: '업무', 결과: '결산', 알림: '돌발' };
function avatar(v) {
  const m = (v.who ?? []).filter((x) => DATA.faces[x]);
  return m.length === 1 ? h('span.av', {}, face(m[0])) : m.length ? h('span.av.two', {}, face(m[0]), face(m[1])) : h('span.av', {}, icon(KINDICON[v.kind] ?? '본편'));
}
// ── 고치는 칸의 조각
const optRow = (o) => (Array.isArray(o) ? o : [o, o]);
const sel = (label, v, opts, on) => { const s = h('select', { 'aria-label': label, onchange: () => on(s.value) }, opts.map((o) => (o.group ? h('optgroup', { label: o.group }, o.list.map((x) => h('option', { value: x[0], selected: x[0] === v }, x[1]))) : h('option', { value: optRow(o)[0], selected: optRow(o)[0] === v }, optRow(o)[1])))); return s; };
const numIn = (label, v, on, p = {}) => { const i = h('input', { type: 'number', 'aria-label': label, value: v, ...p, onchange: () => { const n = Number(i.value); if (i.value === '' || !Number.isFinite(n)) i.value = v; else on(n); } }); return i; };
const size = (stat) => (onlyCond(stat) ? { min: STAT.get(stat).min, max: STAT.get(stat).max, step: 1 } : money(stat));
const limitTo = (s, n) => Math.min(s.max, Math.max(s.min, n));
const money = (stat) => (stat === 'balance' ? { className: 'money' } : {});
const seg = (v, opts, on, p = {}) => h('div.seg', { role: 'group', ...p }, opts.map((o) => { const [k, t] = optRow(o); return h('button' + (k === v ? '.on' : ''), { 'aria-pressed': String(k === v), onclick: () => k !== v && on(k) }, t); }));
const plus = (text, onclick, cls = 'plus') => h('button.' + cls, { onclick }, '＋ ' + text);
/** 그 자리에서 고치는 글. enter = 다음 줄로, erase = 빈 줄에서 지우기 */
function typed(tag, v, hint, on, { enter, erase, must, name = hint } = {}) {
  const read = (el) => el.innerText.replace(/\n+$/, '').trim();
  const e = h(tag, { contentEditable: 'plaintext-only', spellcheck: false, 'data-hint': hint, role: 'textbox', 'aria-label': name,
    onblur: () => { const x = read(e); if (x === v) return; if (!x && must) { e.textContent = v; return; } v = x; on(x); },
    onkeydown: (ev) => {
      if (ev.isComposing) return;
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); const x = read(e); e.blur(); if (x && enter) enter(); }
      if (ev.key === 'Backspace' && erase && !e.textContent) { ev.preventDefault(); erase(); }
      if (ev.key === 'Escape') { ev.stopPropagation(); e.textContent = v; e.blur(); }
    } }, v);
  if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true';
  return e;
}
/** 글 칸과 「값 · 이름 넣기」. save에는 id로 바꾼 글을 준다 */
function textBox(tag, raw, hint, save, opts) {
  const el = typed(tag, readable(raw), hint, (v) => save(keepTokens(v)), opts), slot = h('div.slot');
  let at = null;
  const caret = () => { const sel = getSelection(); if (!sel.rangeCount || !el.contains(sel.anchorNode)) return; const r = sel.getRangeAt(0).cloneRange(); r.setStart(el, 0); at = r.toString().length; };
  for (const on of ['keyup', 'pointerup', 'input']) el.addEventListener(on, caret);
  const insert = (token) => {
    const text = el.textContent, i = at ?? text.length, add = readable(token);
    el.focus(); el.textContent = text.slice(0, i) + add + text.slice(i); el.blur(); at = i + add.length; // 벗어날 때 저장한다
    slot.replaceChildren(); el.focus(); getSelection().collapse(el.firstChild, at);
  };
  const form = () => openForm(slot, miniForm({ what: '이름', who: firstWho(), pair: '' }, (c, change) => {
    const stat = STAT.get(c.what.slice(2));
    return [sel('넣을 것', c.what, [{ group: '이름', list: ['이름', '그룹', ...(inFor() ? ['@me'] : []), ...MEMBERS.map((m) => '@' + m.id)].map((k) => [k, TOKENS.get(k)]) },
      ...numOpts().map((g) => ({ group: g.group, list: g.list.map(([id, name]) => ['s:' + id, name]) }))], (v) => change(() => { c.what = v; })),
    c.what.startsWith('s:') && stat.who === 'member' && sel('누구', c.who, memberOpts(), (v) => { c.who = v; }),
    sel('조사', c.pair, [['', '조사 없이'], ...['이/가', '은/는', '을/를', '과/와', '으로/로'].map((x) => [x, x])], (v) => { c.pair = v; })];
  }, ({ what, who, pair }) => {
    const id = what.slice(2), base = what.startsWith('s:') ? `@${id}:${STAT.get(id).who === 'member' ? who : STAT.get(id).who}` : what;
    insert(`{${base}${pair ? ':' + pair : ''}}`);
  }));
  return h('div.textbox', {}, el, h('button.put', { onmousedown: (ev) => ev.preventDefault(), onclick: form }, '값 · 이름 넣기'), slot);
}
const WHOTEXT = { team: '게임 전체', company: '회사', manager: '나' };
function statOpts() {
  const by = new Map(); for (const s of STAT.values()) put(by, s.own ? '만든 지표' : s.group ?? WHOTEXT[s.who] ?? '멤버', [s.id, s.name]);
  return [...by].sort((a, b) => (b[0] === '만든 지표') - (a[0] === '만든 지표')).map(([group, list]) => ({ group, list }));
}
/** all = 바꾸는 줄에서만 「모든 멤버」를 고를 수 있다 */
const optsBut = (no) => statOpts().map((g) => ({ group: g.group, list: g.list.filter(([id]) => !no(id)) })).filter((g) => g.list.length);
const numOpts = () => optsBut((id) => isFlag(id) || onlyCond(id)), setOpts = () => optsBut(onlyCond);
const statPick = (c, on, all, pre = '', list = statOpts(), actor = false) => [STAT.get(c.stat)?.who === 'member' && sel(pre + '누구', c.who, [...(all ? [['all', '모든 멤버']] : []), ...(actor ? [['actor', '일정 참여 멤버']] : []), ...memberOpts()], (w) => on(c.stat, w)), sel(pre + '지표', c.stat, list, (x) => on(x, whoFor(x, c.who)))];
/** 지표 바꾸기 한 줄. change(fn)로 c를 고친다 */
function setRow(c, change, { draft, actor } = {}) {
  const pick = statPick(c, (stat, who) => change(() => { const was = isFlag(c.stat); Object.assign(c, { stat, who }); if (isFlag(stat)) Object.assign(c, { op: '=', a: 1 }); else if (was) c.a = 1; }), true, '', setOpts(), actor);
  if (isFlag(c.stat)) return [pick, sel('바꿀 값', c.a ? '1' : '0', [['1', '켜기'], ['0', '끄기']], (v) => change(() => { c.a = +v; }))];
  const kind = typeof c.a === 'number' ? 'num' : c.a.rand ? 'rand' : 'stat', first = DATA.stats[0].id;
  return [pick, sel('계산', c.op, Object.entries(OPS), (v) => change(() => { c.op = v; })),
    sel('값의 종류', kind, [['num', '숫자'], ['rand', '랜덤'], ['stat', '다른 지표']], (v) => change(() => { c.a = v === 'rand' ? { rand: [1, 20] } : v === 'stat' ? { stat: STAT.has('vocal') ? 'vocal' : first, who: whoFor(STAT.has('vocal') ? 'vocal' : first) } : 1; })),
    kind === 'num' ? draft ? h('input', { type: 'number', 'aria-label': '값', value: c.a, step: 'any', ...money(c.stat), oninput() { c.a = this.valueAsNumber; } }) : numIn('값', c.a, (v) => change(() => { c.a = v; }), money(c.stat))
      : kind === 'rand' ? [numIn('랜덤 가장 작은 값', c.a.rand[0], (v) => change(() => { c.a.rand = [v, Math.max(v, c.a.rand[1])]; })), h('span', {}, '~'), numIn('랜덤 가장 큰 값', c.a.rand[1], (v) => change(() => { c.a.rand = [Math.min(v, c.a.rand[0]), v]; }))]
        : statPick(c.a, (stat, who) => change(() => { Object.assign(c.a, { stat, who }); }), false, '', setOpts()),
    DIVIDE[c.op] && h('small.hint', {}, DIVIDE[c.op]), c.who === 'all' && kind === 'rand' && h('small.hint', {}, '멤버마다 따로 뽑아요.')];
}
const DIVIDE = { '/': '나머지는 버려요. 10 ÷ 6 = 1', '%': '나누고 남은 수예요. 10 ÷ 6이면 4' };
/** 아직 넣지 않은 것을 적는 작은 칸. 「넣기」를 누를 때 done */
function miniForm(value, fields, done, action = '넣기') {
  const box = h('div.cmd.mini'), again = () => box.replaceChildren(...[fields(value, (fn) => { fn(); again(); }), h('button.btn.soft', { onclick: () => done(value) }, action), iconBtn('x', '그만두기', () => box.remove())].flat(9).filter(Boolean));
  again(); return box;
}
const openForm = (slot, form) => { slot.replaceChildren(form); $('select,input', slot)?.focus(); };
/** 지표 꼬리표들과 「＋ 지표」. fixed = 자료에 글로 적힌 것 */
function fxChips(fixed, list, change, who, rest = []) {
  who = inFor() ? 'me' : (who ?? []).find((x) => NAME[x]) ?? MEMBERS[0].id;
  const slot = h('div.slot');
  return [h('div.fxs', {}, (fixed ?? []).map((f) => (typeof f === 'string' ? h('span.tag.k-지표.set', {}, f) : f)),
    (list ?? []).map((f, i) => h('span.tag.k-지표', {}, setText(f), h('button', { title: '빼기', 'aria-label': `${setText(f)} 빼기`, onclick: () => change((l) => l.splice(i, 1)) }, '×'))),
    plus('지표', () => openForm(slot, miniForm({ stat: 'rapport', who, op: '+', a: 1 }, setRow, (f) => change((l) => l.push(f))))), rest), slot];
}
/** 이벤트를 이름으로 찾아 고르는 칸 */
function eventPick(label, ok, on) {
  const ul = h('div.hits.in', { hidden: true }), q = h('input', { type: 'text', placeholder: '이벤트 제목', 'aria-label': label, oninput: () => fill() });
  const fill = () => { const l = []; for (const v of EV.values()) { if (l.length > 30) break; if (!v.old && v.title.includes(q.value.trim()) && ok(v)) l.push(v); } ul.hidden = false; ul.replaceChildren(...(l.length ? l.map((v) => h('button', { onclick: () => { q.value = v.title; ul.hidden = true; on(v); } }, v.title, h('small', {}, `${v.when} · ${v.kind}`))) : [h('p', {}, '찾는 이벤트가 없어요.')])); };
  q.addEventListener('focus', fill); q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) $('button', ul)?.click(); if (ev.key === 'Escape') { ev.stopPropagation(); ul.hidden = true; } });
  return h('div.pick', {}, q, ul);
}
// 기존 숫자 갈래와 발생 조건에 같은 편집 칸을 쓴다.
export function statCondition(slot, first, save) {
  /** 상대 지표의 처음 값: 멤버 지표면 다른 멤버의 같은 지표 */
  const other = (c) => (STAT.get(c.stat)?.who === 'member' ? { stat: c.stat, who: MEMBERS.find((m) => m.id !== c.who).id } : { stat: 'popularity', who: 'team' });
  const range = ({ how, n, m }) => (how === 'min' ? { min: n } : how === 'max' ? { max: n } : how === 'eq' ? { min: n, max: n } : how === 'ne' ? { min: n, max: n, not: true } : how === 'mid' ? { min: Math.min(n, m), max: Math.max(n, m) } : how === 'on' ? { min: 1 } : { max: 0 });
  // 원래 조건(original.mjs)과 같은 등급 한 줄
  const gradeRow = (c, change) => {
    const toggle = h('button.gr-toggle', { type: 'button', 'aria-expanded': String(!!c.more), onclick: () => change(() => { c.more = !c.more; }) }, c.more ? '접기' : '자세히');
    return h('div.gr', {},
      h('div.gr-row', {},
        h('div.gr-grades', { role: 'group', 'aria-label': '난이도' }, grades.map((g) => h('button.gr-g', { type: 'button', 'aria-pressed': String(g === c.grade), 'aria-label': g + '등급 이상', onclick: () => change(() => { c.grade = g; }) }, h('span', {}, g)))),
        h('span.gr-now', {}, c.who === 'me' ? `${c.week + 1}주 멤버별` : `${c.week + 1}주 ${gradeCell(c, c.week)?.[0] ?? '대체값 ' + c.n} 이상`), toggle),
      c.more && h('div.cmd.gr-more', {},
        sel('미리 볼 주차', String(c.week), Array.from({ length: 24 }, (_, i) => [String(i), (i + 1) + '주 미리 보기']), (v) => change(() => { c.week = +v; })),
        h('span', {}, '대체값'), numIn('대체값', c.n, (v) => change(() => { c.n = v; }), { min: 0, max: 100 }),
        h('small.hint', {}, gradeHint(c, c.week) + ' · 실제 주차에 맞춰 바뀌어요. 기준이 없거나 25주부터는 대체값 이상이면 돼요.')));
  };
  // 레벨은 정한 숫자하고만 견준다. 지표를 바꾸면 적어 둔 숫자를 그 범위 안으로
  const fit = (stat, x) => (onlyCond(stat) ? limitTo(STAT.get(stat), x) : x);
  return openForm(slot, miniForm({ how: 'min', cmp: '>', to: null, week: 0, ...first }, (c, change) => [kindTag('지표'), statPick(c, (stat, who) => change(() => Object.assign(c, { stat, who, n: fit(stat, c.n), m: fit(stat, c.m), grade: supportsGrade(stat) ? c.grade : undefined, how: isFlag(stat) ? 'on' : c.how.startsWith('o') ? 'min' : c.how, to: isFlag(stat) || onlyCond(stat) ? null : c.to }))),
      isFlag(c.stat) ? sel('값', c.how, [['on', '켜짐'], ['off', '꺼짐']], (v) => { c.how = v; })
        : [!onlyCond(c.stat) && sel('상대', c.grade ? 'grade' : c.to ? 'stat' : 'num', [['num', '고정 수치'], ...(supportsGrade(c.stat) ? [['grade','난이도 연동']] : []), ['stat', '다른 지표']], (v) => change(() => {
            c.to = v === 'stat' ? other(c) : null;
            c.grade = v === 'grade' ? 'B' : undefined;
          })),
          c.grade ? gradeRow(c, change) :
          c.to ? [statPick(c.to, (stat, who) => change(() => { c.to = { stat, who }; }), false, '상대 ', numOpts()), sel('견주기', c.cmp, Object.entries(CMP), (v) => { c.cmp = v; })]
            : [numIn('값', c.n, (v) => { c.n = v; }, size(c.stat)), c.how === 'mid' && [h('span', {}, '~'), numIn('까지', c.m, (v) => { c.m = v; }, size(c.stat))], sel('견주기', c.how, [['min', '이상'], ['max', '이하'], ['eq', '같음'], ['ne', '같지 않음'], ['mid', '사이']], (v) => change(() => { c.how = v; })),
              onlyCond(c.stat) && h('small.hint', {}, STAT.get(c.stat).desc)]]],
    (c) => {
      const { stat, who, to } = c;
      if (to && to.stat === stat && to.who === who) return toast('같은 지표끼리는 견줄 수 없어요. 다른 지표를 골라 주세요.');
      if (c.grade) {
        if (!Number.isInteger(c.n) || c.n < 0 || c.n > 100) return toast('대체값은 0~100 사이의 정수로 적어 주세요.');
        return save({ stat, who, grade: c.grade, fallback: c.n });
      }
      const why = !to && levelWhy(stat, ...(c.how === 'mid' ? [c.n, c.m] : [c.n]));
      if (why) return toast(why);
      save(to ? { stat, who, cmp: c.cmp, to: { ...to } } : { stat, who, ...range(c) });
    }));
}

/** 조건: 자료에 있던 것(fixed)은 보기만, 툴로 넣은 것(cond)은 넣고 뺀다. put(새 조건) */
function condBox(cond, putCond, fixed = [], none, depth = 0) {
  const any = !!cond?.any, list = !cond ? [] : cond.all ?? cond.any ?? [cond], slot = h('div.slot');
  const pack = (l, how = any) => putCond(!l.length ? undefined : !depth && l.length === 1 && !l[0].all && !l[0].any ? l[0] : how ? { any: l } : { all: l }), add = (a) => pack([...list, a]);
  const statForm = (first, save = add) => statCondition(slot, first, save);
  const period = (value, save) => {
    const first = value?.day ?? 0, last = value?.until ?? 6;
    const fields = (x, key, label) => [
      h('label.in', {}, label, numIn(label + ' 주차', x[key], (w) => { x[key] = w; }, { min: 1, max: 108 }), '주'),
      sel(label + ' 요일', String(x[key + 'Day']), [...WEEK].map((d, i) => [String(i), d + '요일']), (d) => { x[key + 'Day'] = +d; })];
    openForm(slot, miniForm({ from: Math.floor(first / 7) + 1, fromDay: first % 7, to: Math.floor(last / 7) + 1, toDay: last % 7 },
      (x) => [fields(x, 'from', '시작'), fields(x, 'to', '종료'), h('p.none', {}, '양 끝 날짜를 포함해요. 원래 일정은 그대로예요.')],
      (x) => {
        const day = (x.from - 1) * 7 + x.fromDay, until = (x.to - 1) * 7 + x.toDay;
        if (![x.from, x.to].every(Number.isInteger) || day < 0 || until > 755 || day > until)
          return toast('1~108주 안에서 시작일과 같거나 늦은 종료일을 골라 주세요.');
        save({ during: { day, until } });
      }));
  };
  const replace = (i, x) => pack(x ? list.map((c, j) => j === i ? x : c) : list.filter((_, j) => j !== i));
  const group = () => {
    // 첫 조건을 넣기 전에는 비어 있는 묶음을 저장하지 않는다.
    const box = h('div.route-group', {}, h('b', {}, '새 조건 묶음'), iconBtn('x', '묶음 취소', () => box.remove()),
      condBox(undefined, (x) => x && add(x), [], undefined, depth + 1));
    slot.replaceChildren(box);
  };
  const forms = {
    '기간 안': () => period(null, add),
    지표: () => statForm({ stat: 'rapport', who: firstWho(), n: 50, m: 80 }),
    '가진 돈': () => { const n = startOf('balance', 'company'); statForm({ stat: 'balance', who: 'company', n, m: n }); },
    '팀에 있는지': () => openForm(slot, miniForm({ who: firstWho(), not: '' }, (c) => [kindTag('팀'), sel('누구', c.who, memberOpts(), (v) => { c.who = v; }), sel('있는지', c.not, [['', '팀에 있으면'], ['1', '팀에 없으면']], (v) => { c.not = v; })],
      ({ who, not }) => add({ in: who, ...(not ? { not: true } : {}) }))),
    답: () => { const row = h('div.cmd.mini', {}, kindTag('답'), eventPick('어느 이벤트의 답', (v) => answersOf(v).length > 0, (v) => {
      const os = answersOf(v), i = sel('어느 답', '', [['', '답 고르기'], ...os.map((o, n) => [String(n), readable(o.label) || '빈 답'])], () => {}), not = sel('골랐는지', '', [['', '고름'], ['1', '안 고름']], () => {});
      const by = v.for && sel('누가', '', [['', inFor() ? '이 멤버' : '아무나'], ...v.for.map((m) => [m, NAME[m]])], () => {});
      row.replaceChildren(...[kindTag('답'), h('b', {}, v.title), by, i, not, h('button.btn.soft', { onclick: () => { const o = os[i.value]; if (!i.value || !o) return i.focus(); add({ ...picked(v, o), ...(by?.value ? { ev: `${v.id}@${by.value}` } : {}), ...(not.value ? { not: true } : {}) }); } }, '넣기'), iconBtn('x', '그만두기', () => row.remove())].filter(Boolean)); i.focus();
    }), iconBtn('x', '그만두기', () => row.remove())); openForm(slot, row); },
    '본 이벤트': () => { const row = h('div.cmd.mini', {}, kindTag('본 이벤트'), eventPick('어느 이벤트', (v) => !deafEnd(v.id), (v) => {
      if (!v.for) return add({ ev: v.id, ...($('select', row).value ? { not: true } : {}) });
      const by = sel('누가 봤는지', '|' + $('select', row).value, seenOpts(v), () => {});
      row.replaceChildren(kindTag('본 이벤트'), h('b', {}, v.title), by, h('button.btn.soft', { onclick: () => { const [m, not] = by.value.split('|'); add({ ev: m ? `${v.id}@${m}` : v.id, ...(not ? { not: true } : {}) }); } }, '넣기'), iconBtn('x', '그만두기', () => row.remove())); by.focus();
    }), sel('봤는지', '', [['', '봄'], ['1', '안 봄']], () => {}), iconBtn('x', '그만두기', () => row.remove())); openForm(slot, row); $('input', row).focus(); },
  };
  const grouped = list.some((c) => c.all || c.any);
  const item = (c, i) => {
    if (c.all || c.any) return h('div.route-group', {}, h('b', {}, '조건 묶음'),
      iconBtn('x', '묶음 빼기', () => replace(i)), condBox(c, (x) => replace(i, x), [], undefined, depth + 1));
    const row = h('div.cut', {}, whyOne(c),
      supportsGrade(c.stat) && (c.grade || (c.min !== undefined && c.max === undefined && !c.not)) &&
        h('button.btn.soft', { onclick: () => statForm({ stat:c.stat, who:c.who, grade:c.grade, n:c.fallback ?? c.min, m:100 }, x => replace(i,x)) }, '기준 수정'),
      c.during && h('button.btn.soft', { onclick: () => period(c.during, (x) => replace(i, x)) }, '기간 수정'),
      iconBtn('x', '조건 빼기', () => replace(i)));
    return grouped ? h('div.why', {}, row) : row;
  };
  return [list.length > 1 && seg(any ? 'any' : 'all', [['all', '모두 맞을 때'], ['any', '하나라도 맞을 때']], (v) => pack(list, v === 'any'), { 'aria-label': '조건을 묶는 방법', class: 'seg over-why' }),
    h('div.why', {}, fixed.map(why), !grouped && list.map(item), !fixed.length && !list.length && none && h('p.none', {}, none)),
    grouped && list.map(item),
    h('div.adds.small', {}, Object.entries(forms).map(([k, f]) => plus(k, f, 'add')), depth < 2 && plus('조건 묶음', group, 'add')), slot];
}

export { miniForm, openForm, WHOTEXT, avatar, condBox, face, fxChips, money, numIn, plus, seg, sel, setRow, statPick, textBox, typed };
