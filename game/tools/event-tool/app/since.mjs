// 「마지막 확인 이후」: 내가 확인했다고 누른 때와 지금을 견준다. 들어오거나 새로 고치는 것만으로 기준을 옮기지 않는다.
import { DATA } from './data.mjs';
import { getLocal, getText, onLocal, putLocal, putTexts } from './kept.mjs';
import { REV } from './model.mjs';
import { entries, entry } from './entries.mjs';
import { UKEYS, unitsOf } from './units.mjs';
import { issues } from './dash-issues.mjs';
import { reviews } from './review.mjs';
import { isLive } from './dash-count.mjs';

const D = DATA.dash, mark = (e) => { const { sum } = unitsOf(e); return UKEYS.map((u) => sum[u]).join('.'); };
let base = getLocal('base'), n = 0; // { sha, made(버전의 때), at, nums, ev: { 이벤트: 식별값들 }, is: { 문제: 근거 } }
onLocal('base', () => { base = getLocal('base'); n++; });
export const since = () => base;
export const reload = () => { base = getLocal('base'); n++; };
/** 한 줄에 적는 수. 못 센 것은 null */
export function nums() {
  const l = issues(), cg = D.cg && Object.values(D.cg.kinds).reduce((a, k) => a + (k['연결'] ?? 0), 0), r = reviews();
  return { events: entries().length, drafts: D.drafts, bad: l.filter((x) => x.g === 'P0' || x.g === 'P1').length, cg, review: r.changed.length };
}
export const NUMS = { events: '등록 이벤트', drafts: '미완성 원고', bad: '미해결 P0 · P1', cg: '연결된 그림', review: '검수 대기' };
/** 지금 전체를 기준으로 삼는다 */
export function ackAll() {
  const ev = {}, text = {};
  for (const e of entries()) if (isLive(e)) { ev[e.v.id] = mark(e); text[e.v.id] = unitsOf(e).lines; }
  const next = { sha: D.sha, made: D.at, at: Date.now(), nums: nums(), ev, is: Object.fromEntries(issues().map((x) => [x.id, x.proof])) };
  if (!putLocal('base', next)) return false;
  base = next; n++; putTexts([['base', text]]);
  return true;
}
/** 하나만 확인. 기준의 수와 때는 그대로 둔다 */
export function ackEvent(id) {
  const e = entry(id), was = base.ev[id];
  if (e && isLive(e)) base.ev[id] = mark(e); else delete base.ev[id];
  if (!putLocal('base', base)) { if (was) base.ev[id] = was; return false; }
  n++; if (e) getText('base').then((t) => t && putTexts([['base', { ...t, [id]: unitsOf(e).lines }]]));
  return true;
}
export function ackIssue(x) { if (issues().some((y) => y.id === x.id)) base.is[x.id] = x.proof; else delete base.is[x.id]; n++; return putLocal('base', base); }
let cache = { key: '' };
/** 기준과 다른 것 { old, added, removed, changed: [[이벤트, 단위들]], fresh: 새 문제, moved: 근거가 달라진 문제, gone: 없어진 문제 }. 기준이 없으면 null */
export function changed() {
  if (!base) return null;
  const list = issues(), key = [REV, n, list.length, list[0]?.id].join();
  if (cache.key !== key || cache.list !== list) {
    const added = [], diff = [], live = new Set();
    for (const e of entries()) if (isLive(e)) {
      const id = e.v.id, was = base.ev[id]; live.add(id);
      if (!was) added.push(id); else { const now = mark(e); if (now !== was) { const a = was.split('.'), b = now.split('.'); diff.push([id, UKEYS.filter((u, i) => a[i] !== b[i])]); } }
    }
    const now = new Set(list.map((x) => x.id));
    cache = { key, list, out: { old: Date.parse(D.at) < Date.parse(base.made), added, removed: Object.keys(base.ev).filter((id) => !live.has(id)), changed: diff, fresh: list.filter((x) => !(x.id in base.is)), moved: list.filter((x) => x.id in base.is && base.is[x.id] !== x.proof), gone: Object.keys(base.is).filter((id) => !now.has(id)) } };
  }
  return cache.out;
}
