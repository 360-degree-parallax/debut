// 큰 일러스트(움직이는 WebP) 자리 찾기. 대화 화면(VnStage) 밖 — 프로필 · 수첩 인물 면 · 전화 — 에서 씀. DEC-123.
// 표정: 호출한 쪽의 기분(얼굴 기분 · 장면 기분) → data/expression-alias.json 공통 이름표 → 그 사람 파일 이름. 이름표에 없으면 neutral.
// 파일이 목록(virtual:art)에 있는 것만 씀 — 없으면 null(호출한 쪽이 도트 얼굴로 대신).
import aliasJson from '../../data/expression-alias.json';
import { hasArt } from '../art';

export interface AliasCfg { folder: string; motion: string; ext: string; people: Record<string, Record<string, string>>; moodMap: Record<string, string> }
const CFG = aliasJson as unknown as AliasCfg;
type Has = (p: string) => boolean;

/** 기분(얼굴 기분 · 대화 별칭 · 공통 이름표) → 공통 이름표. 모르는 값 · 없는 값은 neutral. */
export function commonExpr(mood?: string, cfg: AliasCfg = CFG): string {
  if (!mood) return 'neutral';
  if (cfg.moodMap[mood]) return cfg.moodMap[mood];
  return Object.values(cfg.people).some((p) => mood in p) ? mood : 'neutral';
}
/** 그 사람의 일러스트 파일 이름(확장자 없이). 이름표 밖 표정은 neutral, 그 사람이 일러스트 대상이 아니면 null. */
export function expressionFile(id: string, mood?: string, cfg: AliasCfg = CFG): string | null {
  const p = cfg.people[id];
  if (!p) return null;
  return p[commonExpr(mood, cfg)] ?? p.neutral ?? null;
}
/** 일러스트 경로(public 기준). 대상이 아니거나 파일이 목록에 없으면 null. 표정 파일만 없으면 neutral로 한 번 더 시도. */
export function illustFor(id: string, mood?: string, has: Has = hasArt, cfg: AliasCfg = CFG): string | null {
  const names = [expressionFile(id, mood, cfg), cfg.people[id]?.neutral];
  for (const n of names) {
    if (!n) continue;
    const p = `${cfg.folder}${id}/${cfg.motion}/${n}.${cfg.ext}`;
    if (has(p)) return p;
  }
  return null;
}
