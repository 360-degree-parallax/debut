import { moreSeat, effectList } from './answer-fx.mjs';
// 답의 수치를 고칠 수 있는지 묻고 고친다. 화면(목록 · 멤버 …)은 이 파일만 부른다.
// 게임 자료의 값(답에 적힌 수치 · 톡 점수)은 「파일#칸」 자리를 덮고(event-db.json patch), 툴로 더한 값은 marks를 고친다
import { BASE, DATA, optsOf } from './data.mjs';
import { DB, edit, mine, own } from './state.mjs';
import { EV, deafAns, deafEnd, markKey } from './model.mjs';
import { ON, fieldsOf, relNow } from './patched.mjs';
import { BY20, BY5, relWhy } from '../check-db.mjs';

const answer = (evId, beatId, ansId) => (EV.has(evId) ? optsOf(EV.get(evId)).find((o) => o.id === ansId && (!beatId || !o.beat || o.beat === beatId)) : undefined);
const signed = (x) => (x.op === '-' ? -x.a : x.a);
const out = (mode, why = '', fields = []) => ({ mode, why, fields, value: fields[0]?.value ?? null, shared: Math.max(1, ...fields.map((f) => f.shared)) });
/**
 * i = 그 답의 [...fx(게임 자료의 글), ...more(툴로 더한 것)] 차례. 없으면 답 전체(덧붙일 수 있는지). 'cond' = 조건의 필요한 값.
 * ansId ''는 「다 보면」. → { mode: 'edit'(고침) | 'add'(덧붙이기만) | 'view'(보기만), why, value, shared, fields }
 * fields = [{ key, who, stat, value(지금), orig(원래), min, max, shared(함께 쓰는 이벤트 수) }]
 */
export function editable(evId, beatId, ansId, i) {
  const v = EV.get(evId);
  if (!v) return out('view', '없는 이벤트예요.');
  if (v.own) return out('view', '툴에서 만든 이벤트는 그 이벤트 화면에서 고쳐요.');
  if (i === 'cond') return out('view', '조건의 숫자는 아직 툴에서 못 고쳐요.');
  if (ansId === '') return !v.old && !deafEnd(evId) ? out('add') : out('view', '게임이 이 이벤트를 다 본 것을 따로 적지 않아요.');
  const o = answer(evId, beatId, ansId);
  if (!o) return out('view', '없는 답이에요.');
  const beat = beatId ?? o.beat, n = o.fx?.length ?? 0, x = i === undefined ? undefined : o.more?.[i - n];
  if (x && typeof x.a === 'number' && (x.op === '+' || x.op === '-')) {
    const by20 = BY20.includes(x.stat);
    return out('edit', '', [{ key: `more|${evId}|${beat}|${ansId}|${i - n}`, who: x.who ?? '', stat: x.stat, value: signed(x), orig: signed(x), min: by20 ? -20 : 1, max: by20 ? 20 : 5, shared: 1 }]);
  }
  if (i !== undefined && i < n) { const f = fieldsOf(`${evId}|${beat}|${ansId}|${i}`, o.fx[i]); if (f.length) return f[0].shared > 1 ? out('view', `이벤트 ${f[0].shared}개가 함께 쓰는 값이라 보기만 할 수 있어요.`) : out('edit', '', f); }
  const why = v.old ? '옛 저장에서만 나오는 이벤트예요.' : ansId === 'line' || deafAns(evId, beat, ansId) ? '게임이 이 답을 따로 적지 않아요.' : '';
  if (i === undefined) return why ? out('view', why) : out('add');
  return out(why ? 'view' : 'add', why || '이 값은 아직 툴에서 못 고쳐요. 값을 덧붙일 수는 있어요.');
}

/** 고친 것을 걷는다(원래 값) */
export function resetValue(key) {
  const [seat, j] = [key.slice(0, key.lastIndexOf('|')), Number(key.slice(key.lastIndexOf('|') + 1))];
  const s = DATA.src?.[seat]?.[j];
  if (s) edit(() => { if (BASE.patch[s.id]) mine.patch[s.id] = null; else delete mine.patch[s.id]; });
}

/** fields의 key 칸을 n(오르면 +)으로. → ''(저장됨) | 막은 까닭 */
export function setValue(key, n) {
  if (key.startsWith('more|')) {
    const [evId, beat, ansId, j] = moreSeat(key), o = answer(evId, beat, ansId), x = o?.more?.[j];
    if (!x) return '없는 값이에요.';
    if (BY20.includes(x.stat) && !(n && Math.abs(n) <= 20)) return '답에 더하는 지표는 한 번에 1부터 20까지예요.';
    if (BY5.includes(x.stat) && !(n >= 1 && n <= 5)) return '매니저 기술 경험은 +1부터 +5까지예요.';
    if (!Number.isFinite(n) || !n) return '0이 아닌 숫자를 적어 주세요.';
    edit(() => { const y = effectList(own('marks', markKey(evId, beat)), ansId, o.more ?? [])[j]; y.op = n < 0 ? '-' : '+'; y.a = Math.abs(n); });
    return '';
  }
  const at = key.lastIndexOf('|'), s = DATA.src?.[key.slice(0, at)]?.[Number(key.slice(at + 1))];
  if (!s || !ON.test(s.id)) return '이 값은 고칠 수 없어요.';
  if (!Number.isFinite(n) || !n || Math.abs(n) > 20) return '0이 아닌 숫자를 -20부터 20까지 적어 주세요.';
  if (s.axis) { const why = relWhy({ ...relNow(s), [s.axis]: n }, s.max); if (why) return why; }
  const kept = DB.patch[s.id] ?? BASE.patch[s.id], table = s.id.startsWith('talk-rewards.json#');
  const was = kept ? kept.was : s.was, v = table ? { ...relNow(s), [s.axis]: n } : n;
  edit(() => { mine.patch[s.id] = JSON.stringify(v) === JSON.stringify(was) ? null : { v, was }; });
  return '';
}
