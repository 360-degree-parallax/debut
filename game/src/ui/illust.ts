// 큰 일러스트(움직이는 WebP) 자리 찾기. 대화 화면(VnStage) 밖 — 프로필 · 수첩 인물 면 · 전화 — 에서 씀. DEC-123.
// 표정: 호출한 쪽의 기분(얼굴 기분 · 장면 기분) → data/expression-alias.json 공통 이름표 → 그 사람 파일 이름. 이름표에 없으면 neutral.
// 파일이 목록(virtual:art)에 있는 것만 씀 — 없으면 null(호출한 쪽이 도트 얼굴로 대신).
import aliasJson from '../../data/expression-alias.json';
import { hasArt } from '../art';

export interface AliasCfg { folder: string; motion: string; still?: string; ext: string; people: Record<string, Record<string, string>>; moodMap: Record<string, string>; face?: Record<string, FaceBox>; cues?: { order: string[] } & Record<string, unknown> }
export interface FaceBox { x: number; y: number; zoom: number }
export const ALIAS_CFG = aliasJson as unknown as AliasCfg;
type Has = (p: string) => boolean;

/** 기분(얼굴 기분 · 대화 별칭 · 공통 이름표) → 공통 이름표. 모르는 값 · 없는 값은 neutral. */
export function commonExpr(mood?: string, cfg: AliasCfg = ALIAS_CFG): string {
  if (!mood) return 'neutral';
  if (cfg.moodMap[mood]) return cfg.moodMap[mood];
  return Object.values(cfg.people).some((p) => mood in p) ? mood : 'neutral';
}
/** 대본에 기분이 없을 때 대사 글로 공통 표정을 짐작(data/expression-alias.json cues). 맞는 게 없으면 undefined(= neutral). */
const cueRe = new Map<string, RegExp>();
export function guessMood(text: string | undefined, cfg: AliasCfg = ALIAS_CFG): string | undefined {
  const c = cfg.cues;
  if (!text || !c) return undefined;
  const t = text.trim();
  for (const k of c.order) {
    const src = c[k];
    if (typeof src !== 'string') continue;
    let re = cueRe.get(src);
    if (!re) { re = new RegExp(src); cueRe.set(src, re); }
    if (re.test(t)) return k;
  }
  return undefined;
}
/** 그 사람의 일러스트 파일 이름(확장자 없이). 이름표 밖 표정은 neutral, 그 사람이 일러스트 대상이 아니면 null. */
export function expressionFile(id: string, mood?: string, cfg: AliasCfg = ALIAS_CFG): string | null {
  const p = cfg.people[id];
  if (!p) return null;
  return p[commonExpr(mood, cfg)] ?? p.neutral ?? null;
}
/** 일러스트 경로(public 기준). 대상이 아니거나 파일이 목록에 없으면 null. 표정 파일만 없으면 neutral로 한 번 더 시도. */
export function illustFor(id: string, mood?: string, has: Has = hasArt, cfg: AliasCfg = ALIAS_CFG): string | null {
  const names = [expressionFile(id, mood, cfg), cfg.people[id]?.neutral];
  for (const n of names) {
    if (!n) continue;
    const p = `${cfg.folder}${id}/${cfg.motion}/${n}.${cfg.ext}`;
    if (has(p)) return p;
  }
  return null;
}

/** 채팅 아바타용: 정지 그림 경로 + 얼굴 자르기 값(없으면 null). 표정은 이름표 규칙대로(기본 neutral). */
export function faceCrop(id: string, mood?: string, has: Has = hasArt, cfg: AliasCfg = ALIAS_CFG, zoom = 1): { src: string; style: string } | null {
  const b0 = cfg.face?.[id];
  const box = b0 && { ...b0, zoom: b0.zoom * zoom };
  const file = expressionFile(id, mood, cfg);
  if (!box || !file || !cfg.still) return null;
  for (const n of [file, cfg.people[id]?.neutral]) {
    if (!n) continue;
    const src = `${cfg.folder}${id}/${cfg.still}/${n}.${cfg.ext}`;
    if (has(src)) return { src, style: cropStyle(box) };
  }
  return null;
}
/** 정사각 칸 안에서 얼굴 가운데가 칸 가운데에 오게(그림 768×960 = 세로가 가로의 1.25배). */
export const cropStyle = (b: FaceBox): string => `width:${b.zoom * 100}%;height:auto;left:${50 - b.x * b.zoom}%;top:${50 - b.y * 1.25 * b.zoom}%`;
