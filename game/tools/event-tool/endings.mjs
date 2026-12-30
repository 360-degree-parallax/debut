// 결말(data/endings.json): 이벤트 맵에서 고치는 칸, 이벤트 ↔ 기록 ↔ 결말의 짝, 원본 검사. 기록은 work-log.mjs, 게임의 판정은 src/core/path-judge.ts
import { data } from './load.mjs';
import { triggers } from './work-log.mjs';

const FILE = 'data/endings.json', KIND = { forced: '무엇보다 먼저', offer: '특별한 제안', urgent: '그 분야에서 먼저', field: '분야 결말', base: '분야 기본' };
const names = () => Object.fromEntries(data('roster-seeds').members.map((m) => [m.id, m.name]));
const UI = { ask: '물음', askNote: '물음 밑의 말', askOffer: '특별한 제안에 붙는 말', askField: '분야에 붙는 말', refuse: '정하지 않기 · 이름', refuseAct: '정하지 않기 · 제목', refuseNote: '정하지 않기 · 설명', refuseTag: '정하지 않기 · 이름 밑의 말', refuseFix: '정하지 않기 · 단추', fix: '정하는 단추', fixNote: '정하는 단추 옆의 말', weekOf: '주 표시', next: '넘기는 단추', resultOf: '결과 화면의 때', four: '네 사람 화면 제목', mine: '후일담 화면 제목', lost: '찾을 수 없는 결말', end: '도감 닫기', album: '도감 이름', albumCount: '도감 · 본 수', albumLocked: '도감 · 못 본 결말', albumOld: '도감 · 예전 기록', albumNone: '도감 · 본 결말이 없을 때' };

export function endingFields(add, t = data('endings'), w = data('work-log'), db = data('event-db')) {
  const who = names(), works = Object.entries(w.works).map(([k, x]) => [k, x.name]), fields = w.fields.map((f) => [f.id, f.name]), tags = Object.entries(w.tags).map(([k, x]) => [k, x.name]), whole = (min, max) => ({ min, max, integer: true });
  const put = (at, page, sec, short, x = {}, unit = '', hint = '') => add(FILE, at, `${sec} · ${short}`, ['결말', page, sec, short, unit, hint], x);
  t.results.forEach((r, i) => {
    const at = ['results', i], sec = `${r.id} ${r.title}`, P = '결말';
    for (const [k, n] of [['title', '제목'], ['name', '마지막 질문 · 이름'], ['act', '마지막 질문 · 하는 일'], ['preview', '마지막 질문 · 설명'], ['hint', '도감 힌트']]) put([...at, k], P, sec, n);
    put([...at, 'kind'], P, sec, '보는 차례', { type: 'pick', options: Object.entries(KIND) }); put([...at, 'order'], P, sec, '같은 차례 안의 순서', whole(1, 99));
    r.need.forEach((n, j) => {
      const a = [...at, 'need', j], c = `조건 ${j + 1}`;
      put([...a, 't'], P, sec, `${c} 이름`);
      for (const [k, name, options] of [['work', '기록', works], ['field', '분야', fields], ['tag', '묶음', tags]]) if (k in n) put([...a, k], P, sec, `${c} ${name}`, { type: 'pick', options });
      if ('min' in n) put([...a, 'min'], P, sec, `${c} 횟수`, whole(1, 'field' in n ? w.spans.length : 20), '번');
    });
    const line = (a, l, name) => {
      put([...a, 'text'], P, sec, name);
      const e = l.if?.ev && db.events[l.if.ev];
      if (e && l.if.ans) put([...a, 'if', 'ans'], P, sec, `${name}이 나오는 답`, { type: 'pick', options: e.cmds.flatMap((c) => (c.c === 'ask' ? c.opts : [])).map((o) => [o.id, `「${e.title}」 ${o.label}`]) });
    };
    r.lines.forEach((l, j) => line([...at, 'lines', j], l, `결과 ${j + 1}${l.who ? ' · ' + (who[l.who] ?? { manager: '나', ceo: '대표' }[l.who] ?? l.who) : ''}`));
    for (const [id, l] of Object.entries(r.four)) l.forEach((x, j) => line([...at, 'four', id, j], x, `${who[id] ?? id}${l.length > 1 ? ' ' + (j + 1) : ''}`));
  });
  put(['mine', 'near'], '나의 후일담', '기준', '가까운 사이로 보는 신뢰도', whole(0, 100), '점');
  for (const id in t.mine) if (id !== 'near') for (const [k, n] of [['near', '가까울 때'], ['far', '아직 멀 때']]) if (t.mine[id][k]) put(['mine', id, k], '나의 후일담', who[id] ?? id, n);
  for (const [k, n] of Object.entries(UI)) put(['ui', k], '화면 글', '마지막 질문과 도감', n);
}
/** 결말마다 근거가 되는 기록과 그 기록을 만드는 이벤트. 이벤트 맵이 짝을 양쪽으로 보여 줄 때 쓴다 */
export function endingLinks(t = data('endings'), w = data('work-log')) {
  return Object.fromEntries(t.results.map((r) => [r.id, [...new Set(r.need.flatMap((n) => ('work' in n ? [n.work] : 'tag' in n ? Object.keys(w.works).filter((k) => w.works[k].tag === n.tag) : [])))].map((k) => ({ work: k, events: [...new Set(w.works[k].from.map((x) => x.split('=')[0]))] }))]));
}
/** 원본 검사: 겹친 번호, 없는 기록 · 이벤트 · 답, 닿을 수 없는 조건, 빈 글 */
export function endingProblems(t = data('endings'), w = data('work-log'), db = data('event-db')) {
  const out = [], bad = (id, why) => out.push(`endings.json　${id}　${why}`), F = new Set(w.fields.map((f) => f.id)), has = new Set(triggers(db).map(([k]) => k)), ids = new Set(), text = (x) => typeof x === 'string' && !!x.trim();
  const cond = (id, c) => { if (!c) return; for (const x of c.all ?? c.any ?? []) cond(id, x); if (c.ev && !has.has(c.ans === undefined ? c.ev : `${c.ev}=${c.ans}`)) bad(id, `없는 이벤트나 답을 보는 조건: ${c.ev} ${c.ans ?? ''}`); };
  for (const r of t.results) {
    if (ids.has(r.id)) bad(r.id, '겹친 결말 번호'); ids.add(r.id);
    if (!KIND[r.kind]) bad(r.id, `모르는 차례 ${r.kind}`); if (r.group !== 'X' && !F.has(r.group)) bad(r.id, `없는 분야 ${r.group}`);
    if (![r.title, r.name, r.act, r.art, r.hint, r.preview].every(text) || !r.lines.some((l) => !l.if)) bad(r.id, '제목 · 이름 · 힌트 · 설명 · 결과 가운데 빈 것이 있음');
    for (const [m, l] of Object.entries(r.four)) if (!l.length || l.at(-1).if) bad(r.id, `${m}의 글이 없거나 조건 없는 마지막 글이 없음`);
    for (const l of [...r.lines, ...Object.values(r.four).flat()]) { if (!text(l.text)) bad(r.id, '빈 글'); cond(r.id, l.if); }
    if (r.instead && !t.results.some((x) => x.id === r.instead)) bad(r.id, `없는 결말로 넘김: ${r.instead}`);
    const must = r.need.filter((n) => 'work' in n && !n.not).map((n) => n.work);
    for (const n of r.need) {
      if (!text(n.t)) bad(r.id, '이름 없는 조건'); if ('work' in n && !w.works[n.work]) bad(r.id, `없는 기록 ${n.work}`); if ('field' in n && !F.has(n.field)) bad(r.id, `없는 분야 ${n.field}`);
      if ('tag' in n && !w.tags[n.tag]) bad(r.id, `없는 묶음 ${n.tag}`); if ('field' in n && n.min > w.spans.length) bad(r.id, '기간 수보다 많은 실적을 요구함'); if ('debt' in n && !Object.values(w.works).some((x) => x.debt === n.debt)) bad(r.id, `없는 책임 ${n.debt}`);
      if ('if' in n) cond(r.id, n.if); if ('work' in n && n.not && must.includes(n.work)) bad(r.id, `「${n.t}」 조건이 서로 어긋남`);
    }
    // 한 이벤트에서 답을 두 개 골라야 하는 결말은 닿을 수 없다
    const picks = new Map();
    for (const k of must) { const l = w.works[k]?.from ?? []; if (l.length !== 1 || !l[0].includes('=')) continue; const [ev, ans] = l[0].split('='); if (picks.has(ev) && picks.get(ev) !== ans) bad(r.id, `「${ev}」에서 두 답을 함께 요구해 닿을 수 없음`); picks.set(ev, ans); }
  }
  for (const k in t.ui) if (!UI[k] && !['askWho', 'refuseArt', 'refusePos'].includes(k)) bad(k, '이벤트 맵에 칸이 없는 화면 글');
  return out;
}
