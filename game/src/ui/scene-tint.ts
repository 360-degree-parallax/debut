// 장면 안에서 변하는 음악의 순수 판정: 고백 · 다툼이면 피아노만(thin), 풀리면 현악을 더한 판(warm).
// 읽는 것은 화면에 이미 보이는 것뿐: 대사의 표정과 공개된 관계 변화. 한 줄 표정만으로 흔들리지 않게 이어진 두 줄을 기다린다.
export type Tint = 'thin' | 'warm' | null;
export interface TintState { tint: Tint; hurt: number; ease: number; calm: number }
export const TINT0: TintState = { tint: null, hurt: 0, ease: 0, calm: 0 };

const STRONG = new Set(['cry', 'moved', 'angry']);
const HURT = new Set([...STRONG, 'upset', 'objecting', 'down', 'stern', 'concern', 'forced']);
const EASE = new Set(['smile', 'ok', 'grin', 'laugh', 'relief', 'proud', 'excited']);
/** 아픈 말이 끝나고 이만큼 평범한 줄이 이어지면 원래 편곡으로 */
export const CALM_LINES = 5;

/** 멤버 대사 한 줄의 표정 · 그 줄에서 공개된 관계 변화 → 다음 상태. */
export function nextTint(p: TintState, at: { mood?: string | undefined; rel?: 'up' | 'down' | undefined }): TintState {
  const m = at.mood ?? '';
  if (at.rel === 'down') return { tint: 'thin', hurt: 2, ease: 0, calm: 0 };
  if (at.rel === 'up') return { tint: p.tint === 'thin' ? 'warm' : p.tint, hurt: 0, ease: 0, calm: 0 };
  if (HURT.has(m)) {
    const hurt = p.hurt + (STRONG.has(m) ? 2 : 1);
    return { tint: hurt >= 2 ? 'thin' : p.tint, hurt, ease: 0, calm: 0 };
  }
  if (EASE.has(m)) {
    const ease = p.ease + 1;
    return { tint: p.tint === 'thin' && ease >= 2 ? 'warm' : p.tint, hurt: 0, ease, calm: 0 };
  }
  const calm = p.calm + 1;
  return { tint: p.tint === 'thin' && calm >= CALM_LINES ? null : p.tint, hurt: calm >= 2 ? 0 : p.hurt, ease: p.ease, calm };
}
