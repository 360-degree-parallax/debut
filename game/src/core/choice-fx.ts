// 대본 답에 붙은 지표. 적은 만큼 그대로 한 번만 오르내린다(0~100에서 멈춤).
import type { GameState } from './model';
import type { Rules } from './config';
import { applySets, type FxGauge } from './stat';
export type { FxGauge } from './stat';

/** who = 멤버 id · team(그룹) · manager(매니저) */
export interface ChoiceFx { who: string; key: string; by: number }
/** 적힌 만큼 더하고, 실제로 바뀐 것만 돌려준다 */
export const payFx = (st: GameState, fx: ChoiceFx[], R: Rules, label: string): FxGauge[] =>
  applySets(st, R, fx.map(({ who, key, by }) => ({ who, stat: key, op: '+', a: by })), label);
