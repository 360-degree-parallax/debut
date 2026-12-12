// 매니저 역량 5 × 세부 기술 15 · 자질(가안, manager-company §9-3 · §10). 화면 이름은 labels.ts COMPETENCE_LABEL(DEC-102).
import type { Rules } from './config';
import { COMPETENCE_LABEL } from './labels';
import type { GameState } from './model';

export const COMPETENCES = [
  { id: 'schedule', name: COMPETENCE_LABEL.schedule, skills: [['route', '동선'], ['coord', '조율'], ['speed', '손빠름']] },
  { id: 'care', name: COMPETENCE_LABEL.care, skills: [['health', '건강'], ['mind', '마음'], ['mediate', '중재']] },
  { id: 'train', name: COMPETENCE_LABEL.train, skills: [['coach', '지도'], ['plan', '기획'], ['scout', '발굴']] },
  { id: 'external', name: COMPETENCE_LABEL.external, skills: [['negotiate', '협상'], ['press', '언론'], ['network', '인맥']] },
  { id: 'insight', name: COMPETENCE_LABEL.insight, skills: [['observe', '관찰'], ['sense', '감지'], ['office', '사내']] },
] as const;

export const SKILL_NAME: Record<string, string> = Object.fromEntries(COMPETENCES.flatMap((c) => c.skills.map(([id, n]) => [id, n])));
export const APT_NAME: Record<string, string> = { head: '머리', talk: '말발', feel: '감성', nerve: '배짱' };

export function skillLevel(st: GameState, skill: string, R: Rules): number {
  const xp = st.manager.xp[skill] ?? 0;
  return R.skillLevels.filter((t) => xp >= t).length;
}

/** 역량 단계 0~5 = 세 기술 단계 합(0~9)을 5단으로. 결과 평판(§10-1)은 아직 안 넣음. */
export function competenceLevel(st: GameState, compId: string, R: Rules): number {
  const c = COMPETENCES.find((x) => x.id === compId);
  if (!c) return 0;
  const sum = c.skills.reduce((a, [id]) => a + skillLevel(st, id, R), 0);
  return Math.round((sum / 9) * 5);
}

export function meetsNeed(st: GameState, need: Record<string, number> | undefined, R: Rules): boolean {
  return !need || Object.entries(need).every(([k, lv]) => skillLevel(st, k, R) >= lv);
}

export function needText(need: Record<string, number> | undefined): string {
  return need ? Object.entries(need).map(([k, lv]) => `${SKILL_NAME[k] ?? k} ${lv}`).join(' · ') + ' 필요' : '';
}
