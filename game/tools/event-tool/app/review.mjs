// 내용 검수의 기록: 이벤트의 단위마다 승인한 때의 식별값 · 사람 · 일시 · 근거. 기술 검사(check-page.mjs의 오류)와는 따로다.
// 승인한 뒤 내용이 달라진 단위만 다시 검수 대기가 된다. 기록이 없으면 「확인 안 됨」이고, 승인으로 넘겨짚지 않는다.
import { getLocal, onLocal, putLocal, putTexts, getText } from './kept.mjs';
import { REV } from './model.mjs';
import { entries, entry } from './entries.mjs';
import { UKEYS, unitsOf } from './units.mjs';
import { isLive } from './dash-count.mjs';

// { by: 검수자, ok: { 이벤트: { 단위: [식별값, 일시, 사람, 근거, 띄어쓰기까지 본 식별값] } } }
const load = () => { const x = getLocal('review'); return { by: x?.by ?? '', ok: x?.ok ?? {} }; };
let book = load(), n = 0;
onLocal('review', () => { book = load(); n++; });
export const version = () => n;
export const reviewer = () => book.by;
export const setReviewer = (by) => { book.by = by; putLocal('review', book); };
export const okOf = (id, u) => book.ok[id]?.[u];
/** 단위 하나: 'empty' 내용 없음 · 'none' 기록 없음 · 'ok' 승인 · 'space' 띄어쓰기만 달라짐(승인 유지) · 'changed' 승인 뒤 달라짐 */
export function unitState(e, u, now = unitsOf(e)) {
  const r = okOf(e.v.id, u);
  if (!r) return now.lines[u].length ? 'none' : 'empty';
  if (r[0] !== now.sum[u]) return 'changed';
  return u === 'text' && r[4] && r[4] !== now.raw ? 'space' : 'ok';
}
let cache = { key: '' };
/** 검수 목록 { changed, none, ok }: 게임에 나오는 이벤트를 한 묶음에만. 한 단위라도 달라졌으면 changed */
export function reviews() {
  const key = REV + '.' + n;
  if (cache.key !== key) {
    const out = { changed: [], none: [], ok: [] };
    for (const e of entries()) {
      if (!isLive(e)) continue;
      if (!book.ok[e.v.id]) { out.none.push(e.v.id); continue; }
      const now = unitsOf(e), all = UKEYS.map((u) => unitState(e, u, now));
      out[all.includes('changed') ? 'changed' : all.includes('none') ? 'none' : 'ok'].push(e.v.id);
    }
    cache = { key, out };
  }
  return cache.out;
}
/** 승인. 저장하지 못하면 아무것도 남기지 않고 false */
export function approve(id, units, why = '') {
  const e = entry(id), now = unitsOf(e), was = book.ok[id], at = Date.now();
  book.ok[id] = { ...was, ...Object.fromEntries(units.map((u) => [u, [now.sum[u], at, book.by, why, ...(u === 'text' ? [now.raw] : [])]])) };
  if (!putLocal('review', book)) { if (was) book.ok[id] = was; else delete book.ok[id]; return false; }
  n++;
  getText('ok:' + id).then((old) => putTexts([['ok:' + id, { ...old, ...Object.fromEntries(units.map((u) => [u, now.lines[u]])) }]]));
  return true;
}
export function unapprove(id, units) { for (const u of units) delete book.ok[id]?.[u]; if (book.ok[id] && !Object.keys(book.ok[id]).length) delete book.ok[id]; putLocal('review', book); n++; }
export const reload = () => { book = load(); n++; };
