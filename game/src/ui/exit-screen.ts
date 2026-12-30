// 이탈 화면 「출입증」(07-ideation/exit-pass): 어떤 화면을 보이고 어떤 그림을 쓰는지. 화면 · DOM 없음(시험 대상).
import ART from '../../data/exit-art.json';
import type { ExitView } from '../core/exit';

export type ExitSlot = 'badge' | 'talk' | 'stay' | 'money' | 'held';
/** src가 null이면 화면이 지금 쓰는 반신으로 대신. full = 화면 전체를 채우는 한 장 */
export interface ExitPicture { src: string | null; pos: string; full: boolean }

type Table = Record<string, Partial<Record<ExitSlot, { src: string; pos: string }>> | undefined>;
const TABLE = ART.members as Table;

export function exitPicture(id: string, slot: ExitSlot, has: (path: string) => boolean): ExitPicture {
  if (slot === 'talk' || slot === 'stay') {
    const src = ART.full[slot].replace('{id}', id);
    // 표가 이미 자리를 정해 둔 그림은 그 자리에만(화면 전체용 구도가 아님)
    if (has(src) && !Object.values(TABLE[id] ?? {}).some((p) => p?.src === src)) return { src, pos: ART.full.pos, full: true };
  }
  const row = TABLE[id]?.[slot];
  return row && has(row.src) ? { ...row, full: false } : { src: null, pos: '50% 0', full: false };
}

export type ExitStep = 'night' | 'answer' | 'money' | 'stay' | 'paid' | 'rift' | 'gone';
/** ① 반납 → ② 이유와 답 → ③ 계약 조건 → ④ 말로 남음 · 돈으로 남음 · 떠남. sat = 「옆에 앉아서 듣기」를 누름 */
export function exitStep(v: Pick<ExitView, 'step' | 'result'>, sat: boolean): ExitStep {
  if (v.step === 'done') return v.result === 'leave' ? 'gone' : v.result === 'money' ? 'paid' : v.result === 'rift' ? 'rift' : 'stay';
  if (v.step === 'money') return 'money';
  return sat ? 'answer' : 'night';
}

/** 「{이름}: 「…」」 · 「…고개를 끄덕였다. 「…」」에서 말만. 말이 없으면 그대로 */
export const said = (t: string): string => {
  const i = t.indexOf('「');
  return i >= 0 ? t.slice(i + 1, t.lastIndexOf('」')) : t;
};

/** 두 문장이면 문장마다 한 줄(말 중간에서 줄이 끊기지 않게). 아니면 그대로 */
export const twoLines = (t: string): string[] => {
  const parts = t.split(/(?<=[.?!]) /);
  return parts.length === 2 ? parts : [t];
};

/** 첫 문장(크게)과 나머지(작게) */
export const headTail = (t: string): [string, string] => {
  const i = t.indexOf('. ');
  return i < 0 ? [t, ''] : [t.slice(0, i + 1), t.slice(i + 2)];
};
