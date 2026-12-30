// build.mjs가 심어 둔 자료(DATA · BASE)와 거기서 한 번만 만드는 것(있던 이벤트의 꼴 VIEWS, 멤버, 요일 · 시간대).
import { codeText } from '../codes.mjs';
const DATA = JSON.parse(document.getElementById('data').textContent);
const BOXES = ['stats', 'maps', 'events', 'start', 'marks', 'lines', 'days', 'patch', 'tags'];
const BASE = Object.fromEntries(BOXES.map((b) => [b, (b === 'tags' ? DATA.tags : b === 'days' ? DATA.days : DATA.db?.[b]) ?? {}]));
// ── 있던 이벤트를 보기 좋은 꼴로. 쪽(대목)마다 명령 목록 하나
const sceneOf = (id) => (id.startsWith('TUT/') ? id.slice(4) : '');
function baseView({ beats, ...e }) {
  const seen = new Map(), seats = DATA.seats?.seat[e.id] ?? []; let k = 0; // 글의 차례는 lines-of.mjs와 같다
  const nth = (at) => { if (typeof at !== 'string') return; const n = seen.get(at) ?? 0; seen.set(at, n + 1); return n; };
  const say = ([who, text, only, at]) => ({ c: 'say', who, text, only: only || undefined, at: at ?? undefined, n: nth(at), seat: seats[k++] });
  const pages = beats.map((b, i) => {
    const list = b.lines.map(say);
    if (b.ask?.length) list.push({ c: 'ask', opts: b.ask.map((o) => ({ id: o.id, label: o.label, fx: o.fx, cond: o.cond, at: o.at, seat: seats[k++], n: nth(o.at), list: (o.lines ?? []).map(say) })) });
    list.push(...(b.after ?? []).map(say));
    return { id: b.id, kind: b.kind ?? e.kind, wait: b.wait, cond: b.cond, first: !i, list };
  });
  return { ...e, pages };
}
const VIEWS = DATA.events.map(baseView);
const deep = (list) => list.flatMap((x) => [x, ...(x.list ? deep(x.list) : []), ...(x.opts ?? []).flatMap((o) => deep(o.list ?? []))]);
const optsOf = (v) => v.pages.flatMap((p) => p.list.filter((c) => c.c === 'ask').flatMap((c) => c.opts.map((o) => ({ ...o, beat: p.id }))));
/** 파일에 한 번만 나와서 고칠 수 있는 글 → 이벤트 */
const textAt = new Map(), lineAt = new Set(); // lineAt = 본편 장면에 지금 있는 줄
for (const v of VIEWS) for (const p of v.pages) for (const c of [...deep(p.list), ...p.list.flatMap((c) => c.opts ?? [])]) {
  if (typeof c.at === 'number') textAt.set(DATA.files[c.at] + '\n' + (c.text ?? c.label), v.id);
  else if (c.at !== undefined) lineAt.add(v.id + '\n' + c.at);
}
/** 이벤트 번호. 새로 만든 것은 저장할 때 다음 번호가 붙는다 */
const codeOf = (id) => codeText(DATA.codes[id]);
// ── 이름과 글
const MEMBERS = DATA.members, NAME = Object.fromEntries(DATA.cast.all.map((m) => [m.id, m.name]));
/** 이 이벤트에서 고를 멤버: 첫 팀과, 관계 이벤트라면 그 주인공 */
const crew = (e) => { const x = e?.bond && DATA.cast.all.find((m) => m.id === e.bond.who && !m.first); return x ? [x, ...MEMBERS] : MEMBERS; };
const WEEK = '월화수목금토일', SPOTS = { morning: '아침', start: '연습 전', noon: '점심', end: '연습 끝', night: '밤' };
const RANK = { ...Object.fromEntries(Object.keys(SPOTS).map((k, i) => [k, i])), side: 5 };

export { BASE, BOXES, DATA, crew, codeOf, MEMBERS, NAME, RANK, SPOTS, VIEWS, WEEK, deep, lineAt, optsOf, sceneOf, textAt };
