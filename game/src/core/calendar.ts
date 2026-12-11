// 달력(DEC-059): 게임 날짜는 하나, 모드는 날짜의 속성. 컴백 준비 · 활동 구간은 하루, 나머지는 주(월~일).
// 구간은 시작 포함 · 끝 제외. 여러 컴백 구간은 합집합(con-05-offseason-rules §1 · §2, 가안).
import type { Rules } from './config';
import type { Mode } from './model';

export interface Calendar { comebacks: number[]; day0Weekday: number }

/** 0 = 월 … 6 = 일. */
export const weekday = (day: number, cal: Calendar) => (((day + cal.day0Weekday) % 7) + 7) % 7;
export const weekStartOf = (day: number, cal: Calendar) => day - weekday(day, cal);

export function modeOn(day: number, cal: Calendar, R: Rules): Mode {
  const { prepDays, activeDays } = R.offseason.calendar;
  return cal.comebacks.some((c) => day >= c - prepDays && day < c + activeDays) ? 'active' : 'offseason';
}

/** day 이후(포함) 가장 가까운 컴백일. 없으면 null. */
export function nextComeback(day: number, cal: Calendar): number | null {
  const later = cal.comebacks.filter((c) => c >= day);
  return later.length ? Math.min(...later) : null;
}
