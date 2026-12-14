// AI 자유 대화 입력 거르기(DEC-148 ①, 설계 08-spec/systems/aichat-safety.md). 분류만 보고 막음 — 낱말 목록 · 예외(allow)는 data/aichat-safety.json. 화면 · 시계 없음.
import safetyJson from '../../data/aichat-safety.json';

export type SafetyCategory = 'sexual' | 'selfHarm' | 'meetup' | 'violence';
export const SAFETY_CATEGORIES: SafetyCategory[] = ['sexual', 'selfHarm', 'meetup', 'violence'];
export type SafetyLists = Record<SafetyCategory, string[]>;
export const SAFETY_LISTS = safetyJson.categories as SafetyLists;
/** 걸리는 낱말과 겹치는 보통 말(「칼군무」 「죽여준다」 같은 팬 말투). 비교 전에 지움. */
export const SAFETY_ALLOW: string[] = (safetyJson as { allow?: string[] }).allow ?? [];

const norm = (t: string) => t.replace(/\s+/g, '').toLowerCase();

/** 걸리면 첫 분류, 아니면 null. 띄어쓰기 · 대소문자는 무시. */
export function checkSafety(text: string, lists: SafetyLists = SAFETY_LISTS, allow: string[] = SAFETY_ALLOW): SafetyCategory | null {
  let t = norm(text);
  for (const a of allow) if (a) t = t.split(norm(a)).join(' ');
  for (const c of SAFETY_CATEGORIES) if ((lists[c] ?? []).some((w) => w && t.includes(norm(w)))) return c;
  return null;
}
