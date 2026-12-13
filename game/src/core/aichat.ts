// AI 대화 문(DEC-146): 나이 확인(1단계, 자기 신고 · 계정 단위)과 관계 일일 상한. 화면 · 시계 없음.
// 값은 config/rules.json의 aiChat(가안). AI 대화 화면은 아직 없음 — 문 상태만 노출하고 상한 도우미는 나중에 연결.
import type { Wallet } from './wallet';

export interface AiChatRules { minAgeFreeChat: number; relationDailyCap: number }

/** 무료 AI 대화를 열어도 되는가: 나이를 밝혔고 기준 이상. */
export const freeChatAllowed = (w: Wallet, R: AiChatRules): boolean => w.age !== null && w.age >= R.minAgeFreeChat;

/** 하루 상한 안에서 실제로 반영할 증가분. 오늘 이미 받은 만큼을 빼고 남은 칸까지만(음수 · 0 입력은 0). */
export function capDaily(gainedToday: number, gain: number, cap: number): number {
  if (!(gain > 0) || !(cap > 0)) return 0;
  return Math.max(0, Math.min(gain, cap - Math.max(0, gainedToday)));
}

/** 나이 신고(만 나이, 0~120 정수). 틀린 값이면 false. 자기 신고라 확인은 하지 않음(1단계). */
export function declareAge(w: Wallet, age: number): boolean {
  if (!Number.isInteger(age) || age < 0 || age > 120) return false;
  w.age = age;
  return true;
}
