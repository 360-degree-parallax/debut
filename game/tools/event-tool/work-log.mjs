// 끝낸 일의 기록(data/work-log.json): 이벤트 맵에서 고치는 칸과 원본 검사. 게임에서 읽는 곳은 src/core/path.ts
import { data, read } from './load.mjs';

const FILE = 'data/work-log.json', TASKS = '업무와 분야', WORKS = '사건 기록';
const answersOf = (e) => (e.cmds ?? []).flatMap((c) => (c.c === 'ask' ? c.opts : []));
/** 기록이 생기는 때로 고를 수 있는 것: 이벤트를 끝까지 봄, 또는 그 이벤트의 답 */
export const triggers = (db = data('event-db')) => Object.entries(db.events).flatMap(([id, e]) => [[id, `「${e.title}」 끝까지 봄`], ...answersOf(e).map((o) => [`${id}=${o.id}`, `「${e.title}」 답 · ${o.label}`])]);
/** 업무 id → 이름 */
const names = () => ({ ...Object.fromEntries([...data('tasks').tasks, ...data('activity').tasks].map((x) => [x.id, x.name])), ...Object.fromEntries(Object.entries(JSON.parse(read('config/schedule.json'))).map(([k, v]) => [k, v.name])) });

export function workFields(add, t = data('work-log'), db = data('event-db')) {
  const from = triggers(db), fields = t.fields.map((f) => [f.id, f.name]), called = names(), whole = (min, max) => ({ min, max, integer: true });
  const put = (at, page, sec, short, x = {}, unit = '', hint = '') => add(FILE, at, `${sec} · ${short}`, ['운영', page, sec, short, unit, hint], x);
  t.fields.forEach((f, i) => {
    put(['fields', i, 'name'], TASKS, f.name, '분야 이름'); put(['fields', i, 'need'], TASKS, f.name, '한 기간에 해낸 것으로 치는 양', whole(1, 500));
    for (const id in f.tasks) put(['fields', i, 'tasks', id], TASKS, f.name, called[id] ?? id, { min: 0, max: 50, integer: false }, '', '업무 하나를 끝낼 때마다 쌓이는 양이에요.');
  });
  t.spans.forEach((_, i) => { put(['spans', i, 0], TASKS, '기간', `${i + 1}번째 시작`, whole(1, 107), '주'); put(['spans', i, 1], TASKS, '기간', `${i + 1}번째 끝`, whole(1, 107), '주'); });
  for (const [k, w] of Object.entries(t.works)) {
    put(['works', k, 'name'], WORKS, w.name, '기록 이름');
    w.from.forEach((_, j) => put(['works', k, 'from', j], WORKS, w.name, w.from.length > 1 ? `생기는 때 ${j + 1}` : '생기는 때', { type: 'pick', options: from }));
    if (w.field) put(['works', k, 'field'], WORKS, w.name, '실적을 인정하는 분야', { type: 'pick', options: fields });
    for (const [p, name] of [['by', '정한 사람'], ['ok', '허락한 사람'], ['seen', '확인한 곳']]) if (w[p]) put(['works', k, p], WORKS, w.name, name);
    if (w.money) put(['works', k, 'money'], WORKS, w.name, '적어 두는 돈', whole(-100000000, 100000000), '원', '기록에만 적어요. 실제로 오가는 돈은 이벤트의 지표에서 고쳐요.');
  }
}
/** 팀 밖 사람과 만나는 간격 · 처음 관계 값 · 단계(data/outside.json) */
export function outsideFields(add, t = data('outside')) {
  const put = (at, sec, short, unit, min, max, hint = '') => add('data/outside.json', at, `${sec} · ${short}`, ['운영', '팀 밖 사람들', sec, short, unit, hint], { min, max, integer: true });
  put(['pace', 'perDay'], '만나는 간격', '하루에 만나는 사람', '명까지', 1, 5); put(['pace', 'same'], '만나는 간격', '같은 사람을 다시 만나기까지', '일', 1, 28);
  put(['pace', 'again'], '만나는 간격', '「나중에」 뒤에 다시 묻기까지', '일', 1, 56, '답의 이름이 later인 답을 고른 뒤에 세요.');
  for (const [k, name] of [['chemi', '호감도'], ['rapport', '신뢰도'], ['guard', '경계심']]) put(['start', k], '처음 만났을 때', name, '점', 0, 100);
  t.stages.forEach((x, i) => { add('data/outside.json', ['stages', i, 'name'], `가까운 정도 · ${i + 1}단계 이름`, ['운영', '팀 밖 사람들', '가까운 정도', `${i + 1}단계 이름`, '', ''], {}); if (i) put(['stages', i, 'min'], '가까운 정도', `「${x.name}」 시작`, '점', 1, 100); });
}
/** 이벤트 → 그 이벤트가 남기는 기록의 이름 */
export function workLinks(t = data('work-log')) {
  const out = {};
  for (const [k, w] of Object.entries(t.works)) for (const id of new Set(w.from.map((x) => x.split('=')[0]))) (out[id] ??= []).push([k, w.name]);
  return out;
}
/** 원본 검사: 없는 이벤트 · 답 · 업무 · 분야, 두 분야에서 센 것, 끊어진 기간 */
export function workProblems(t = data('work-log'), db = data('event-db')) {
  const out = [], bad = (id, why) => out.push(`work-log.json　${id}　${why}`), F = new Set(t.fields.map((f) => f.id)), has = new Set(triggers(db).map(([k]) => k)), called = names(), tasks = new Map(), seen = new Map();
  t.spans.forEach(([a, b], i) => { if (!(a <= b) || (i ? a !== t.spans[i - 1][1] + 1 : a !== 1) || b > 107) bad(`기간 ${i + 1}`, '기간이 겹치거나 비었음'); });
  for (const f of t.fields) for (const k in f.tasks) { if (!called[k]) bad(f.id, `없는 업무 ${k}`); if (tasks.has(k)) bad(f.id, `${k} 업무를 두 분야에서 셈`); tasks.set(k, f.id); }
  for (const [k, w] of Object.entries(t.works)) {
    if (!w.name?.trim() || !w.from?.length) bad(k, '이름이나 생기는 때가 없음');
    for (const x of w.from ?? []) {
      if (!has.has(x)) { bad(k, `없는 이벤트나 답: ${x}`); continue; }
      if (!w.field) continue;
      const ev = x.split('=')[0], was = seen.get(ev);
      if (was && was !== w.field) bad(k, `「${ev}」 한 결과를 두 분야(${was} · ${w.field})에서 셈`);
      seen.set(ev, w.field);
    }
    if (w.field && !F.has(w.field)) bad(k, `없는 분야 ${w.field}`);
    if (w.tag && !t.tags[w.tag]) bad(k, `없는 묶음 ${w.tag}`);
    for (const d of w.fix ?? []) if (!Object.values(t.works).some((x) => x.debt === d)) bad(k, `없는 책임 ${d}`);
  }
  return out;
}
