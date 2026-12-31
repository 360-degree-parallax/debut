// 이야기 주차(1~108). 데뷔 전은 12주에서 멈추고 데뷔한 날부터 13주가 시작된다. 데뷔가 밀린 판도 같은 장면을 같은 간격으로 만난다.
import type { GameState } from './model';

export const LAST_WEEK = 108;
export function storyWeek(s: Pick<GameState, 'day' | 'company'>, day = s.day): number {
  const debut = s.company.debutDay;
  if (debut == null || day < debut) return Math.min(12, Math.floor(day / 7) + 1);
  return Math.min(LAST_WEEK, 13 + Math.floor((day - debut) / 7));
}
/** 이벤트 맵의 지표 「이야기 주차」. 읽기만 한다 */
export const WEEK_STAT = 'v.week';
