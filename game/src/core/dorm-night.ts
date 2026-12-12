// DEC-129 ④ 숙소 유지비를 못 내 한 단계 내려갔을 때, 대표가 LINK로 한 줄 알림(한 번). 월말 정산(dorm-state.ts dormMonth)이 notice를 남기고 여기서 비움.
import type { Rules } from './config';
import { DORM_TEXT } from './dorm-state';
import type { GameState } from './model';
import { say } from './pressure';
import { hashStr } from './rng';

export function dormNotice(st: GameState, _R: Rules): void {
  const d = st.dorm;
  if (!d || d.notice !== 'drop') return;
  d.notice = null;
  const xs = DORM_TEXT.dorm.drop.ceo;
  say(st, 'ceo', 'dorm-drop', 'ceo', xs[hashStr(`dormdrop${st.day}`) % xs.length] ?? '', [], 'dorm');
}
