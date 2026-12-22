// 관계 변화 연출 「이어지는 두 불빛」(DEC-195)의 순수 판정: 무엇을 어느 방향으로 보일지. 화면 · 브라우저 API 없음.
// 값 계산 · 단계 판정은 하지 않음(엔진이 남긴 공개 값만 읽음).
import { REL_LABEL } from '../core/labels';
import type { VnRel } from './vn-logic';

export interface RelFxBit { label: string; text: string; good: boolean }
export interface RelFxPlan {
  id: string; name: string; dir: 'up' | 'down';
  /** 단계가 바뀜 → 화면 전체 */
  big: boolean;
  bits: RelFxBit[];
  /** 지금 단계 번호(0부터). 모르면 undefined(칸을 안 그림) */
  stage?: number;
  from?: number;
  /** 저장해 둔 이름(이전 → 새) */
  was?: string; now?: string;
}

/** 연출할 것이 없으면 null: 두 명 이상(결과 줄만), 바뀐 값 없음, 좋고 나쁨이 같고 단계도 그대로. */
export function relFxPlan(rel: readonly VnRel[] | undefined): RelFxPlan | null {
  if (!rel || rel.length !== 1) return null;
  const r = rel[0]!;
  if (!r.id) return null;
  const bits: RelFxBit[] = [];
  let sum = 0;
  for (const [k, label] of [['c', REL_LABEL.chemi], ['r', REL_LABEL.rapport], ['g', REL_LABEL.guard]] as const) {
    const n = r[k];
    if (!n) continue;
    const good = k === 'g' ? n < 0 : n > 0; // 경계심은 내려가야 좋음
    sum += good ? Math.abs(n) : -Math.abs(n);
    bits.push({ label, text: n > 0 ? `+${n}` : `${n}`, good });
  }
  if (!bits.length) return null;
  const big = r.from !== undefined && r.to !== undefined && r.from !== r.to;
  if (!big && Math.abs(sum) < 1e-9) return null;
  const dir = (big ? r.to! > r.from! : sum > 0) ? 'up' : 'down';
  return {
    id: r.id, name: r.name, dir, big, bits,
    ...(r.to !== undefined ? { stage: r.to } : {}),
    ...(big ? { from: r.from!, ...(r.was ? { was: r.was } : {}), ...(r.now ? { now: r.now } : {}) } : {}),
  };
}

/** 연출 시간(ms). 작은 변화 약 1초, 단계 변화 2.5초 안 */
export const REL_FX_MS = { small: 1300, big: 2400 } as const;
/** 단계 연출이 뜨자마자 들어온 누름(답을 연달아 누름)은 버림 */
export const REL_FX_GUARD_MS = 300;
