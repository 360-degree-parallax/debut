// AI 자유 대화 가짜 답(DEC-148 ④): 모델 없이 자리글 말풍선 1~3개를 시드로 고름. 화면 · 시계 · 난수 상태 없음 — 같은 입력 · 같은 시드 → 같은 답.
// 진짜 대사는 Codex가 data/aichat-ui.json mockLines에 채움. 멤버 id는 시드에만 섞음(말투 구분은 모델이 붙은 뒤).
import uiJson from '../../data/aichat-ui.json';
import { Rng, hashStr } from './rng';

export const MOCK_POOL: string[] = uiJson.mockLines;

export function mockReply(member: string, text: string, seed: number, pool: string[] = MOCK_POOL): string[] {
  if (!pool.length) return [];
  const rng = new Rng((hashStr(`${member}:${text}`) ^ seed) >>> 0);
  const n = 1 + Math.floor(rng.next() * 3);
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(pool[Math.floor(rng.next() * pool.length)]!);
  return out;
}
