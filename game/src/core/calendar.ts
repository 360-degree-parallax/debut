// 달력(DEC-059): 게임 날짜는 하나, 모드는 날짜의 속성. 컴백 준비 · 활동 구간은 하루, 나머지는 주(월~일).
// 구간은 시작 포함 · 끝 제외. 여러 컴백 구간은 합집합(con-05-offseason-rules §1 · §2, 가안).
import type { Rules } from './config';
import type { Mode } from './model';

/** prepStart: 컴백일 → 준비 시작일(준비 중 미루기로 준비가 길어진 경우만, activity.ts). */
export interface Calendar { comebacks: number[]; day0Weekday: number; prepStart?: Record<string, number> }

/** 0 = 월 … 6 = 일. */
export const weekday = (day: number, cal: Calendar) => (((day + cal.day0Weekday) % 7) + 7) % 7;
export const weekStartOf = (day: number, cal: Calendar) => day - weekday(day, cal);

export function modeOn(day: number, cal: Calendar, R: Rules): Mode {
  const { prepDays, activeDays } = R.offseason.calendar;
  return cal.comebacks.some((c) => day >= Math.min(c - prepDays, cal.prepStart?.[c] ?? Infinity) && day < c + activeDays) ? 'active' : 'offseason';
}

/** day 이후(포함) 가장 가까운 컴백일. 없으면 null. */
export function nextComeback(day: number, cal: Calendar): number | null {
  const later = cal.comebacks.filter((c) => c >= day);
  return later.length ? Math.min(...later) : null;
}

/** 이 판의 달력: 판에 저장된 것(창업 판은 데뷔 때 정함) → 없으면 기본(fixture) 달력. */
export function calOf(st: { calendar?: Calendar | null }, F: { calendar: Calendar }): Calendar {
  return st.calendar ?? F.calendar;
}

/**
 * 그날 모드. 창업 판은 데뷔 전엔 늘 하루 모드(DEC-077: 데뷔까지 매일 운영, 가안),
 * 데뷔 뒤부터 달력(첫 컴백 = 데뷔 활동)을 따른다.
 */
export function modeFor(
  st: { calendar?: Calendar | null; opening?: unknown; company: { debutDay?: number | null } },
  day: number, F: { calendar: Calendar }, R: Rules,
): Mode {
  if (st.opening && st.company.debutDay == null) return 'active';
  return modeOn(day, calOf(st, F), R);
}

// UX-01. 저장·주간 미션 키는 계속 0부터 센다. 화면에만 DAY 01부터 표시한다.
export const dayLabel = (day: number) => 'DAY ' + String(day + 1).padStart(2, '0');
export const gameYearDays = (R: Rules) => 12 * R.idol.monthDays;
type Timeline = { day: number; company: { debutDay?: number | null }; opening?: { extensions: number } | null };

export function careerCalendar(s: Timeline, R: Rules) {
  const planned = R.opening.checkpoints.find(c => c.debut)?.day;
  const evaluation = planned == null || !s.opening ? null : planned + s.opening.extensions * R.opening.extension.days;
  const debut = s.company.debutDay;
  const post = debut != null && s.day >= debut;
  const elapsed = post ? s.day - debut : null;
  const graduation = post ? debut + 2 * gameYearDays(R) : null;
  const target = debut ?? evaluation;
  // DAY 84(일)이 데뷔일이면 DAY 85~91이 데뷔 후 첫 주다.
  const week = elapsed == null ? Math.floor(s.day / 7) + 1 : Math.ceil(elapsed / 7);
  const label = elapsed === 0 ? '데뷔일' : elapsed != null ? '데뷔 후 '+week+'주차'
    : week === 1 ? dayLabel(s.day) : '준비 '+week+'주차';
  return {
    label, week, elapsed, graduation,
    daysToDebut: target == null ? null : Math.max(0, target - s.day),
    year: elapsed == null ? null : Math.floor(elapsed / gameYearDays(R)) + 1,
  };
}
