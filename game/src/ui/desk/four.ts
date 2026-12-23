import type { GameState } from '../../core/model';
/** 첫 팀 네 명(그림 속 사람이 실제 그 멤버일 때만 네 명 그림). */
export const FOUR = ['T01', 'T02', 'T03', 'T20'];
export const fixedFour = (s: GameState) => s.members.length === 4 && FOUR.every((id) => s.members.some((m) => m.id === id));
