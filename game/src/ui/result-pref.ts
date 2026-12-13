// 「선택 뒤 결과 줄」 보이기 설정(DEC-150): 기본 켬(config scriptLog.resultLineDefault), 설정에서 끔.
// 화면 취향이라 게임 저장이 아니라 localStorage `debut-result-lines`에 둠(타이핑 · 그림 움직임과 같음).
import { RULES } from '../core/config';

export const RESULT_KEY = 'debut-result-lines';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const store = (): Store | null => { try { return localStorage; } catch { return null; } };

/** 저장된 고르기: 'off'만 끔 · 'on'만 켬 · 없으면 config 기본 */
export function readResultLines(st: Store | null | undefined = store(), dflt: boolean = RULES.scriptLog.resultLineDefault): boolean {
  try { const v = st?.getItem(RESULT_KEY); return v === 'off' ? false : v === 'on' ? true : dflt; } catch { return dflt; }
}
export function saveResultLines(on: boolean, st: Store | null | undefined = store(), dflt: boolean = RULES.scriptLog.resultLineDefault): void {
  try { if (on === dflt) st?.removeItem(RESULT_KEY); else st?.setItem(RESULT_KEY, on ? 'on' : 'off'); } catch { /* 이번 창에서만 */ }
}
