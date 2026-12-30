// 내 변경이 어디까지 번지는가: 바꾼 것마다 다시 봐야 할 이벤트와 확인할 것. 검수의 「내 변경과 이어진 것만」이 쓴다.
// 어디까지인지 확실하지 않으면 좁히지 않고 전체로 넓힌다. 병합 전 전체 검사를 줄이는 데는 쓰지 않는다.
import { BASE, DATA, NAME, textAt } from './data.mjs';
import { DB, mine } from './state.mjs';
import { EV, REV, statRefs, statUse } from './model.mjs';
import { STAT, rows, textOf } from './text.mjs';
import { entries, entry, followersOf } from './entries.mjs';
import { parentsOf } from './place.mjs';
import { usersOf } from './patched.mjs';
import { edited, eventsAt } from './source.mjs';
import { fieldAt } from './fields.mjs';
import { fileTitle } from './db-source.mjs';

const TEXT = '분량 · 문체 · 화면 표시', WHEN = '그 주의 배치 · 앞뒤 순서 · 겹침', STATS = '지표를 보는 뒤 조건';
const title = (id) => EV.get(id)?.title ?? id, week = (d) => Math.floor(d / 7);
/** 이 지표들을 조건으로 보는 이벤트 */
const watchers = (stats) => [...new Set(stats)].flatMap((s) => (statUse.get(s)?.see ?? []).map((x) => x.id));
/** 이 이벤트와 따라 움직이는 것 끝까지 */
const chain = (id) => [id, ...followersOf(id)];
/** 이 날들이 든 주에 나오는 것 */
const around = (days) => { const w = new Set(days.filter((d) => Number.isInteger(d)).map(week)); return w.size ? entries().filter(({ t }) => t.day !== null && t.day !== undefined && [...w].some((x) => week(t.day) <= x && week(t.until ?? t.day) >= x)).map((e) => e.v.id) : []; };
const moved = (id, was) => { const l = chain(id), t = entry(id)?.t; return [...l, ...parentsOf(id, entries()).map((p) => p.id), ...around([was?.day, was?.until, t?.day, t?.until, ...l.map((x) => entry(x)?.t.day)])]; };
/** 이 글을 고친 곳이 돈 · 성장 · 관계 가운데 어디인가 */
function byField(f) {
  if (f.page === '회사 운영비') return { note: '경제 계산 · 자금 조건', ids: entries().filter(({ v }) => [...rows(v.cond), ...rows(v.add)].some((c) => /자금|잔고|빚|돈/.test(textOf(c)))).map((e) => e.v.id), also: '경제 자동 플레이' };
  if (f.tab === '결말') return { note: '결말 판정 · 결말 글', ids: f.at[0] === 'results' ? DATA.endings[f.sec.split(' ')[0]].flatMap((x) => x.events) : [] };
  if (f.tab === '운영') return { all: true, note: '공통 규칙' };
  if (f.page === '관계 기준' && f.type === 'number') return { note: STATS, ids: watchers(['chemi', 'rapport', 'guard']) };
  if (f.type === 'number' && f.tab === '멤버') return { all: true, note: '멤버 공통 계산' };
  return { note: { 음악: '소리 연결', 의상: '그림 연결 · 옷장 화면', 멤버: '호칭 · 소개 표시' }[f.tab] ?? TEXT, ids: [] };
}
let cache = { rev: -1 };
/** { all: 전체를 봐야 하는가, ids: 다시 볼 이벤트, rows: [{ name, note 확인할 것, n, all }] } */
export function scope() {
  if (cache.rev === REV) return cache.v;
  const out = [], put = (name, note, ids, all = false) => out.push({ name, note, ids: [...new Set(ids)].filter((id) => EV.has(id)), all });
  for (const id in mine.lines) put(title('TUT/' + id), TEXT, ['TUT/' + id]);
  for (const [f, list] of Object.entries(mine.texts)) for (const [a] of list) { const id = textAt.get(f + '\n' + a); put(id ? title(id) : '못 찾은 글', TEXT, id ? [id] : [], !id); }
  for (const id in mine.days) { const ev = EV.has(id) ? id : 'TUT/' + id; put(title(ev), WHEN, moved(ev, BASE.days[id])); }
  for (const key in mine.patch) { const users = usersOf(key), v = EV.get(users[0]?.id), stats = users.flatMap((u) => (v?.pages ?? []).flatMap((p) => p.list).flatMap((c) => c.opts ?? []).filter((o) => o.id === u.ans).flatMap((o) => (o.fx ?? []).flatMap((x) => (DATA.vals[x] ?? []).map((y) => y.stat)))); put(users[0] ? title(users[0].id) : key.split('#')[0], STATS, [...users.map((u) => u.id), ...watchers([...stats, ...(/rel|talk-rewards|\|[crg]$/.test(key) ? ['chemi', 'rapport', 'guard'] : [])])], !users.length); }
  for (const key of Object.keys(mine.marks)) {
    const id = key.slice(0, key.lastIndexOf('#')), m = mine.marks[key] ?? BASE.marks[key] ?? {}, was = BASE.marks[key], fx = [m, was ?? {}].flatMap((x) => Object.values(x.fx ?? {}).flat().map((c) => c.stat));
    put(title(id), [(m.at || was?.at) && WHEN, fx.length > 0 && STATS, (m.if || m.limits || was) && '나오는 조건'].filter(Boolean).join(' · ') || '나오는 조건', [id, ...(m.at || was?.at ? moved(id, was?.at ?? { day: EV.get(id)?.day?.[0] }) : chain(id)), ...watchers(fx)]);
  }
  for (const id in mine.events) { const ups = statRefs().filter((r) => r.id === id && r.how === 'up').map((r) => r.ref.stat); put(DB.events[id]?.title ?? BASE.events[id]?.title ?? '지운 이벤트', '이 이벤트의 모든 검사 · 이어지는 것 · ' + STATS, [id, ...moved(id, BASE.days[id]), ...watchers(ups), ...entries().filter(({ v }) => JSON.stringify([v.cond, v.add]).includes(`"${id}`)).map((e) => e.v.id)], mine.events[id] === null); }
  for (const id in mine.stats) put(STAT.get(id)?.name ?? BASE.stats[id]?.name ?? '지운 지표', STATS, [...(statUse.get(id)?.up ?? []).map((x) => x.id), ...watchers([id])], mine.stats[id] === null);
  for (const who in mine.start) { const keys = new Set([...Object.keys(DB.start[who] ?? {}), ...Object.keys(BASE.start[who] ?? {})]); put(`${NAME[who] ?? who} 처음 값`, '이 멤버의 성장 · 관계 경로 · 팀 지표', watchers([...keys]).filter((id) => { const l = EV.get(id)?.who ?? []; return !l.length || l.includes(who); })); }
  for (const id in mine.maps) put(DB.maps[id]?.name ?? '지운 맵', '맵 자리', entries().filter((e) => e.v.area === id).map((e) => e.v.id));
  for (const x of edited()) {
    if (x.state !== 'ok' || x.row.key) { put(fileTitle(x.file), '원본 자리', [], x.state === 'lost' || !!x.row.key); continue; }
    const f = fieldAt(x.file, x.at), ids = eventsAt(x.file, x.at);
    if (f) { const s = byField(f); put(f.label, s.note, [...(s.ids ?? []), ...ids], s.all); } else if (typeof x.was === 'string' && ids.length) put(title(ids[0]), TEXT, ids); else put(fileTitle(x.file), '쓰는 곳을 확인할 수 없음', ids, true);
  }
  const v = { all: out.some((x) => x.all), ids: new Set(out.flatMap((x) => x.ids)), rows: out };
  cache = { rev: REV, v };
  return v;
}
