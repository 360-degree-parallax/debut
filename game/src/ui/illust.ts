// 대화 · 프로필 · 전화에서 같은 픽셀 상반신 목록을 쓴다.
import dialogue from '../../data/dialogue-art.json';
const portraits: Record<string, {expressions: Record<string,string>}> = dialogue.standing;
import aliasJson from '../../data/expression-alias.json';
import { hasArt } from '../art';

export interface AliasCfg { people: Record<string, Record<string, string>>; moodMap: Record<string, string>; face?: Record<string, FaceBox>; cues?: { order: string[] } & Record<string, unknown> }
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
  return (mood ? p[mood] : undefined) ?? p[commonExpr(mood, cfg)] ?? p.neutral ?? null;
}
/** 일러스트 경로(public 기준). 대상이 아니거나 파일이 목록에 없으면 null. 표정 파일만 없으면 neutral로 한 번 더 시도. */
export function illustFor(id: string, mood?: string, has: Has = hasArt, cfg: AliasCfg = ALIAS_CFG): string | null {
  const expressions = portraits[id]?.expressions;
  if (!expressions) return null;
  const file = expressionFile(id, mood, cfg);
  const src = file && expressions[file];
  if (src && has(src)) return src;
  return expressions.neutral && has(expressions.neutral) ? expressions.neutral : null;
}

/** 채팅 아바타용: 정지 그림 경로 + 얼굴 자르기 값(없으면 null). 표정은 이름표 규칙대로(기본 neutral). */
export function faceCrop(id: string, mood?: string, has: Has = hasArt, cfg: AliasCfg = ALIAS_CFG, zoom = 1): { src: string; style: string } | null {
  const b0 = cfg.face?.[id];
  const box = b0 && { ...b0, zoom: b0.zoom * zoom };
  const src = illustFor(id, mood, has, cfg);
  return box && src ? { src, style: cropStyle(box) } : null;
}
/** 원본 너비 기준 좌표를 정사각 아바타 가운데로 맞춘다. */
export const cropStyle = (b: FaceBox): string => `width:${b.zoom * 100}%;height:auto;left:${50 - b.x * b.zoom}%;top:${50 - b.y * b.zoom}%`;
