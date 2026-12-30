import { BY20, BY5 } from '../check-db.mjs';

// 공통 선 긋기와 달리 후속 대화·동문 대화의 line은 원고에 있는 실제 답이다.
export const authoredAnswer = (id, ans) => ans !== 'line' || /^(FOLLOW|ALUMNI)\//.test(id);
export const beatOf = (id, beat) => id.startsWith('TUT/') ? 'main' : beat;
export const markKey = (id, beat = 'main') => `${id}#${beatOf(id, beat)}`;
export function answerEffects(id, beat, ans, mark, main) {
  const local = mark?.fx?.[ans];
  const fallback = id.startsWith('INC/') && beat !== 'main' && main?.fx?.[ans];
  return local?.length || !fallback?.length ? { more: local } : { more: fallback, inherited: true };
}

// 멤버 조합 대목에는 |가 들어간다. 답과 순번은 끝에서 읽는다.
export function moreSeat(key) {
  const [, id, ...parts] = key.split('|');
  const index = Number(parts.pop()), ans = parts.pop();
  return [id, parts.join('|'), ans, index];
}

export function originalHits(fx, vals, stat) {
  return (fx ?? []).filter((text) => vals[text]?.some((v) => v.stat === stat));
}

// check-db의 answer와 같은 범위. 기존의 대입 · 다른 지표 · 무작위 식도 유지한다.
export function extraError(list, f, index = -1) {
  if (typeof f.a !== 'number') return '';
  if (!Number.isFinite(f.a)) return '숫자를 적어 주세요.';
  if (!['+', '-'].includes(f.op)) return '';
  const n = f.op === '-' ? -f.a : f.a;
  if (!n) return '0이 아닌 숫자를 적어 주세요.';
  if (BY20.includes(f.stat) && Math.abs(n) > 20) return '한 번에 20까지 바꿀 수 있어요.';
  if (BY5.includes(f.stat) && !(n >= 1 && n <= 5)) return '매니저 기술은 +1부터 +5까지예요.';
  const duplicate = list.some((x, i) => i !== index && x.stat === f.stat && ['+', '-'].includes(x.op)
    && typeof x.a === 'number' && (x.who === f.who || x.who === 'all' || f.who === 'all' || x.who === 'actor' || f.who === 'actor'));
  return duplicate ? '이 대상에 이미 더한 지표예요. 기존 추가 지표를 수정해 주세요.' : '';
}

// 공통값을 먼저 복사해 한 답의 수정이 다른 멤버나 공통값을 바꾸지 않게 한다.
export function effectList(mark, ans, source) {
  mark.fx ??= {};
  return mark.fx[ans] ??= structuredClone(source ?? []);
}
