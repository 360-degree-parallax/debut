// 인기 · 팬덤을 보이는 점수로(DEC-411, rules recognition.crowd). 저장과 판정(문 · 데뷔 기준 · 수익)은 원래 단위(0~100) 그대로다.
// 원래 단위는 높아질수록 오르는 양이 줄어든다(postDebutGain · fandomGain). 보이는 점수는 그 줄어든 만큼 되돌려 쌓아서, 언제든 활동 한 번에 같은 폭으로 오른다.
import type { Rules } from './config';

export type CrowdKey = 'popularity' | 'fandom';
type C = Pick<Rules, 'recognition'>;
/** 0에서 v까지 1/배수를 쌓은 값(배수는 점 사이 직선) */
function stretch(P: { at: number; mult: number }[] | undefined, v: number): number {
  if (!P?.length || v <= 0) return v;
  let sum = Math.min(v, P[0]!.at) / P[0]!.mult;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1]!, b = P[i]!;
    if (v <= a.at) return sum;
    const x = Math.min(v, b.at), k = (b.mult - a.mult) / Math.max(1e-9, b.at - a.at), m = a.mult + k * (x - a.at);
    sum += Math.abs(k) < 1e-9 ? (x - a.at) / a.mult : Math.log(m / a.mult) / k;
  }
  const z = P[P.length - 1]!;
  return sum + Math.max(0, v - z.at) / z.mult;
}
const curve = (key: CrowdKey, R: C) => key === 'popularity' ? R.recognition.postDebutGain : R.recognition.fandomGain;
/** 보이는 점수 */
export const crowdPoints = (v: number, key: CrowdKey, R: C): number => Math.round(stretch(curve(key, R), v) * (R.recognition.crowd?.scale ?? 1));
/** 원래 값이 from에서 by만큼 바뀔 때의 보이는 점수 차이 */
export const crowdGain = (from: number, by: number, key: CrowdKey, R: C): number => crowdPoints(from + by, key, R) - crowdPoints(from, key, R);
/** 활동 한 번에 오르는 폭을 범위 안으로(원래 단위, 줄어드는 배수를 곱하기 전). 내리는 변화는 그대로 */
export function crowdBand(by: number, R: C): number {
  const B = R.recognition.crowd;
  if (!B || by <= 0) return by;
  const [lo, hi] = B.band;
  return (lo + (hi - lo) * (1 - Math.exp(-by / B.ease))) / B.scale;
}
/** 원래 양 하나가 보이는 점수로 몇 점 오르는지(지금 값을 모르는 옛 기록용) */
export const crowdStep = (by: number, R: C): number => Math.round(by * (R.recognition.crowd?.scale ?? 1));
/** 결과 줄 이름 → 어느 값인지 */
export const crowdLabel = (label: string): CrowdKey | null => label === '인기' ? 'popularity' : label === '팬덤' ? 'fandom' : null;
