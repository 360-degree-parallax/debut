// 대시보드의 셈. DOM · 화면 상태가 없는 순수 함수. 개수와 읽는 시간은 stats.mjs 것을 그대로 쓴다.
import { byWeek, cast, measure, memberStats, summary } from './stats.mjs';

/** 제작 갈래. 이벤트 하나는 한 갈래에만 든다(위에서부터 먼저 맞는 것) */
export const KINDS = ['메인 시나리오', '개인 이벤트', '관계 이벤트', 'LINK', 'PULSE', 'POST', '주말 이벤트', '돌발 이벤트', '활동 · 업무 · 결산', '엔딩'];
const members = (v) => (v.who ?? []).filter((x) => /^T\d+$/.test(x));
export function kindOf({ v, ch }) {
  const src = String(v.src ?? '');
  if (/first-team-final|finale|FinalChapter|last-look/.test(src)) return '엔딩';
  if (src.includes('weekend-scenes')) return '주말 이벤트';
  if (v.area === '돌발') return '돌발 이벤트';
  if (v.area === '관계') return members(v).length > 1 ? '관계 이벤트' : '개인 이벤트';
  if (ch === 'LINK' && v.area !== '본편') return 'LINK';
  if (ch === 'PULSE' || ch === 'POST') return ch;
  return v.area === '본편' ? '메인 시나리오' : '활동 · 업무 · 결산';
}
/** 새로 시작한 게임에서 나올 때가 있는가 */
export const isLive = (e) => e.t.how !== 'none';
export const isMust = (e) => e.t.how === 'main' || e.place.type === 'fixed';

/** 데뷔가 미뤄지지 않았을 때의 데뷔 첫날. 「데뷔 n일 뒤」를 주로 바꾸는 데만 쓴다 */
export const DEBUT = 84;
export const WEEKS = 108;

/** 선택 없이 이어 읽는 글자 수: 대목마다 답과 답 사이를 끊어 잰다. 큰 것부터 [{ id, title, n }] */
export function runs(live) {
  const best = new Map();
  for (const { v } of live) for (const p of v.pages ?? []) {
    let part = [];
    const put = () => {
      if (part.length) { const n = measure({ id: 'x', kind: v.kind, area: v.area, pages: [{ id: 'main', list: part }] }).max.c ?? 0; if (n > (best.get(v.id)?.n ?? 0)) best.set(v.id, { id: v.id, title: v.title, n }); }
      part = [];
    };
    for (const c of p.list) c.c === 'ask' ? put() : part.push(c);
    put();
  }
  return [...best.values()].sort((a, b) => b.n - a.n);
}

export function tally(items, ids) {
  const live = items.filter(isLive), kinds = Object.fromEntries(KINDS.map((k) => [k, { n: 0, live: 0 }])), late = Array(WEEKS + 1).fill(0), by = byWeek(items);
  for (const e of items) { const k = kinds[kindOf(e)]; k.n++; if (isLive(e)) k.live++; }
  let after = 0;
  for (const e of live) { const m = /데뷔 (\d+)일 뒤/.exec(e.v.when ?? ''), w = m ? Math.floor((DEBUT + +m[1]) / 7) + 1 : 0; if (w > DEBUT / 7 && w <= WEEKS) { late[w]++; after++; } }
  const weeks = [];
  for (let w = 1; w <= WEEKS; w++) {
    const s = summary(by[w]), must = by[w].filter(isMust), m = summary(must);
    weeks[w] = { w, n: by[w].length, must: must.length, time: s.time, mustTime: m.time, answers: s.answers, channels: s.channels, late: late[w] };
  }
  const dated = new Set(by.slice(1).flat().map((e) => e.v.id)).size;
  const people = memberStats(items, ids).map((m) => { const own = live.filter((e) => cast(e.v).named.includes(m.id)); return { ...m, events: own.length, solo: own.filter((e) => cast(e.v).named.length === 1).length, link: own.filter((e) => e.ch === 'LINK').length }; });
  return { total: items.length, live: live.length, kinds, weeks, dated, after, open: live.length - dated - after, people, runs: runs(live) };
}
/** 여러 주를 더한 것. 주마다의 폭을 더하므로 같은 갈래의 다른 답이 두 주에 걸치면 조금 넓게 나온다 */
export function span(weeks, a, b) {
  const out = { must: { min: 0, max: 0 }, all: { min: 0, max: 0 }, answers: { min: 0, max: 0 } }, add = (x, y) => { x.min += y.min; x.max += y.max; };
  for (let w = a; w <= b; w++) { add(out.must, weeks[w].mustTime); add(out.all, weeks[w].time); add(out.answers, weeks[w].answers); }
  return out;
}

/** 서브이벤트 = 메인 시나리오 · 엔딩이 아닌 것. 하루마다 자료상 나올 수 있는 수를 센다.
 *  fixed 날이 하루로 정해진 것 · span 그날이 나올 수 있는 기간 안인 것 · free 기간 없이 조건만 맞으면 나오는 것 */
export function subs(items, days = WEEKS * 7) {
  const fixed = Array(days).fill(0), window = Array(days).fill(0), kinds = {}; let free = 0, n = 0;
  for (const e of items) {
    const kind = kindOf(e); if (!isLive(e) || kind === '메인 시나리오' || kind === '엔딩') continue;
    const { day } = e.t, until = e.t.until ?? day, k = (kinds[kind] ??= { n: 0, fixed: 0, span: 0, free: 0 }); n++; k.n++;
    if (day === null || day === undefined) { free++; k.free++; } else if (until <= day) { if (day < days) fixed[day]++; k.fixed++; } else { for (let d = Math.max(0, day); d <= until && d < days; d++) window[d]++; k.span++; }
  }
  return { n, free, fixed, window, kinds };
}
