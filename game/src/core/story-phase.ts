// 시기 꼬리표(p1 · p2 · p3 · any): 글 데이터에 붙은 꼬리표를 지금 이야기 단계와 맞춰 봄. 화면 · 브라우저 API를 쓰지 않는다.
// 꼬리표 뜻은 07-ideation/content-plan-2026-12-13.md §7 「시기 묶음」:
//   p1 첫 달(DAY 8~28, 첫 월말 평가 긴장) · p2 준비(DAY 29~56, 콘셉트 · 곡 · 녹음 · 두 번째 평가) · p3 데뷔 직전(DAY 57~84, 팀 이름 · 티저 · 뮤비 · 쇼케이스) · any 언제나.
// 날짜를 그대로 쓰지 않고 실제 평가 진행(opening.step, rules opening.checkpoints = 내부 day 27 · 55 · 83)으로 단계를 정한다.
// 평가가 미뤄지거나(특별 훈련 · 데뷔 연장) 데뷔가 끝나도 아직 안 일어난 일 · 이미 지난 일을 말하지 않게 하려는 것.
// 시작은 LINK 사건과 같은 날(rules link.firstDay = 내부 day 7 = DAY 8). 그 전(첫 주 튜토리얼)과 데뷔 뒤에는 꼬리표 없는 글 · any만 나온다.
// 쓰는 곳: PULSE 멤버 글 초안(feed.ts) · 단톡(chat.ts gather) · 실시간 선톡(realtime-dm.ts).
import type { Rules } from './config';
import type { GameState } from './model';

export type StoryPhase = 'p1' | 'p2' | 'p3';

/** 지금 이야기 단계. 첫 주 · 데뷔 뒤 = null(시기 글 없음). */
export function storyPhase(st: GameState, R: Rules): StoryPhase | null {
  if (st.day < R.link.firstDay) return null;
  if (typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay) return null;
  const cps = R.opening.checkpoints;
  // 평가 기록이 없는 옛 저장은 평가 날짜로 셈(평가 날 아침에 평가가 끝나므로 그날부터 다음 단계)
  const step = st.opening ? st.opening.step : cps.filter((c) => !c.debut && st.day >= c.day).length;
  if (step <= 0) return 'p1';
  return step >= cps.length - 1 ? 'p3' : 'p2';
}

/** 꼬리표가 지금 맞나. 꼬리표 없음 · any = 언제나. 모르는 꼬리표는 안 냄. */
export function phaseFits(tag: string | undefined, st: GameState, R: Rules): boolean {
  if (!tag || tag === 'any') return true;
  return tag === storyPhase(st, R);
}
