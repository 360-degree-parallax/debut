// AI 자유 대화 입력 거르기 자리(DEC-148 ①). 분류만 보고 막음 — 낱말 목록은 data/aichat-safety.json(자리, Claude가 채움). 화면 · 시계 없음.
import safetyJson from '../../data/aichat-safety.json';

export type SafetyCategory = 'sexual' | 'selfHarm' | 'meetup' | 'violence';
export const SAFETY_CATEGORIES: SafetyCategory[] = ['sexual', 'selfHarm', 'meetup', 'violence'];
export type SafetyLists = Record<SafetyCategory, string[]>;
export const SAFETY_LISTS = safetyJson.categories as SafetyLists;

const norm = (t: string) => t.replace(/\s+/g, '').toLowerCase();

/** 걸리면 첫 분류, 아니면 null. 띄어쓰기 · 대소문자는 무시. */
export function checkSafety(text: string, lists: SafetyLists = SAFETY_LISTS): SafetyCategory | null {
  const t = norm(text);
  for (const c of SAFETY_CATEGORIES) if ((lists[c] ?? []).some((w) => w && t.includes(norm(w)))) return c;
  return null;
}
