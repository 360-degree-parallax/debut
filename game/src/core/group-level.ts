import type { GameState, Grade } from './model';
import type { Rules } from './config';

export interface Graduation {
  day: number;
  level: number;
  venue: 'small' | 'large';
  name: string;
}

export interface LevelState {
  turns: number;
  bonus: number;
  pending: number;
  closed: number;
  raisedDay?: number;
  /** 축하 화면을 본 레벨(DEC-223). 선택 칸 — 저장 판 그대로 */
  celebrated?: number;
  graduation?: Graduation;
}

export function anniversary(s: GameState, R: Rules) {
  const debut = s.company.debutDay;
  return debut == null ? null : debut + R.idol.monthDays * R.groupLevel.months;
}

// 현재 엔진은 주간 처리도 하루씩 마감한다. 280턴은 경험치 환산에만 쓴다.
// 경과 일수에서 누적 목표를 구해 주간 실행·재접속 때 반올림 오차를 남기지 않는다.
function turnsAt(s: GameState, R: Rules, day: number) {
  const c = R.groupLevel, debut = s.company.debutDay;
  if (day <= c.tutorialDays) return 0;
  if (debut == null || day < debut) {
    return Math.min(c.prepTurns, Math.floor((day-c.tutorialDays)*c.prepTurns/c.prepDays));
  }
  const start = c.prepTurns + c.debutTurns;
  return Math.min(c.totalTurns, start + Math.floor((day-debut)*(c.totalTurns-start)/(R.idol.monthDays*c.months)));
}

function state(s: GameState, R: Rules): LevelState {
  return s.groupLevel ?? { turns: turnsAt(s,R,s.day), bonus: 0, pending: 0, closed: s.day-1 };
}

function progress(g: LevelState, R: Rules) {
  const { thresholds, base } = R.groupLevel;
  const max = thresholds.length;
  const xp = Math.min(thresholds[max-1]!, g.turns*base + g.bonus);
  const level = thresholds.filter(n=>xp>=n).length;
  const start = thresholds[level-1]!, next = thresholds[level] ?? start;
  const percent = level===max ? 100 : Math.floor(100*(xp-start)/(next-start));
  return { level, max, xp, next, percent };
}

export function levelView(s: GameState, R: Rules) {
  const g = state(s,R);
  return { ...progress(g,R), raised: g.raisedDay===s.day, graduation: g.graduation, anniversary: anniversary(s,R) };
}

export function recordPerformance(s: GameState, R: Rules, grade: Grade) {
  if (s.day < R.groupLevel.tutorialDays || s.groupLevel?.graduation) return;
  const g = s.groupLevel ??= state(s,R);
  if (g.closed >= s.day) return;
  const c = R.groupLevel;
  g.pending = Math.max(g.pending, grade==='great' ? c.great : grade==='success' ? c.success : 0);
}

export function closeLevelDay(s: GameState, R: Rules) {
  const g = s.groupLevel ??= state(s,R);
  if (g.closed >= s.day || g.graduation) return;
  g.closed = s.day;
  const c = R.groupLevel;
  const rank = s.activity?.ranks.find(r=>r.day===s.day);
  if (rank) g.pending = Math.max(g.pending, rank.win ? c.win : rank.nominee ? c.nominee : 0);
  const target = turnsAt(s,R,s.day+1);
  if (target <= g.turns) return;
  const before = progress(g,R).level;
  g.bonus += Math.min(g.pending, Math.floor(c.base*c.bonusPercent/100));
  g.pending = 0;
  g.turns = target;
  if (progress(g,R).level > before) g.raisedDay = s.day+1;
}

export function graduationDue(s: GameState, R: Rules) {
  const day = anniversary(s,R);
  return day != null && s.day >= day && !s.groupLevel?.graduation;
}

export function concert(s: GameState, R: Rules): Graduation | undefined {
  if (!graduationDue(s,R)) return;
  const {level,max} = levelView(s,R);
  return { day: anniversary(s,R)!, level, venue: level===max ? 'large' : 'small', name:s.group.name };
}

export function confirmGraduation(s: GameState, R: Rules) {
  const result = concert(s,R);
  if (!result) return false;
  const g = s.groupLevel ??= state(s,R);
  g.graduation = result;
  return true;
}
