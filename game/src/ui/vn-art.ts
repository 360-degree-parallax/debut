// 대화 화면의 큰 그림 자리. 그림 목록 원본 = data/dialogue-art.json(Codex 인덱스: 세로 배경 · 인물 상반신 표정), 장면 → 장소 배치 = data/vn-art.json.
// 찾는 차례: ① 통그림(public/vn/cg) → ② 배경 + 말하는 사람 상반신 → ③ 없으면 null = VnStage가 지금 장면 그림 + 큰 도트 전신으로 대신함.
// 상반신 기분: 줄의 기분 → 별칭 → 그 사람의 default. 그림이 목록(virtual:art)에 있는 것만 씀 — 404를 내지 않음.
import artJson from '../../data/vn-art.json';
import dialogueJson from '../../data/dialogue-art.json';
import { hasArt } from '../art';
import { expressionFile } from './illust';
import { dress } from './wear';

export interface DialogueArt {
  backgrounds: Record<string, { name?: string; asset: string }>;
  standing: Record<string, { name?: string; default: string; expressions: Record<string, string> }>;
}
interface Cfg { folder: string; ext: string[]; moodAlias: Record<string, string>; scenes: Record<string, { bg?: string; cg?: string }>; art: DialogueArt }
const CFG: Cfg = { ...(artJson as unknown as Omit<Cfg, 'art'>), art: dialogueJson as unknown as DialogueArt };
type Has = (p: string) => boolean;

/** 장면 키 → 통그림 이름: 맵에 있으면 그 이름, 없으면 키의 '/'를 '-'로(scene/day1-intake → scene-day1-intake) */
export const cgName = (key: string, cfg: Cfg = CFG): string => cfg.scenes[key]?.cg ?? key.replace(/\//g, '-');
/** 통그림 경로(없으면 null) */
export function vnCg(key: string | undefined, has: Has = hasArt, cfg: Cfg = CFG): string | null {
  if (!key) return null;
  for (const e of cfg.ext) { const p = `${cfg.folder}cg/${cgName(key, cfg)}.${e}`; if (has(p)) return p; }
  return null;
}
/** 세로 배경 경로(장면 키에 장소가 정해져 있고 인덱스 파일이 있을 때) */
export function vnBg(key: string | undefined, has: Has = hasArt, cfg: Cfg = CFG): string | null {
  const place = key ? cfg.scenes[key]?.bg : undefined;
  const a = place ? cfg.art.backgrounds[place]?.asset : undefined;
  return a && has(a) ? a : null;
}
export interface VnBust { src: string; /** 도트 상반신(정수배로 키움 · pixelated) */ pixel: boolean }
/** 대사 원문 표정, 장면 별칭, 인물별 픽셀 표정, 기본 표정 순으로 조회한다. */
export function vnBust(who: string, mood?: string, has: Has = hasArt, cfg: Cfg = CFG, scene?: string): VnBust | null {
  if (!who || who === 'manager') return null;
  const s = cfg.art.standing[who];
  if (!s && /^T(0[1-9]|1[0-9]|2[0-4])$/.test(who)) {
    const src = `roster/pixel/vn-1221/${who}.png`;
    if (has(src)) return { src, pixel: true };
  }
  if (s) {
    const tries = [mood, mood ? cfg.moodAlias[mood] : undefined, expressionFile(who, mood), s.default];
    for (const m of tries) {
      const p = m ? s.expressions[m] : undefined;
      if (p && has(p)) return { src: dress(p, scene), pixel: true };
    }
  }
  return null;
}
export type VnImage = { kind: 'cg'; cg: string } | { kind: 'layer'; bg: string | null; bust: VnBust | null } | null;
/** 장면 + 말하는 사람(+기분) → 보일 그림. 배경 그림이 없으면 bg=null(호출한 쪽이 장면 그림으로 대신). 상반신도 배경도 없으면 null. */
export function vnImage(key: string | undefined, speaker: string | null, mood?: string, has: Has = hasArt, cfg: Cfg = CFG): VnImage {
  const cg = vnCg(key, has, cfg);
  if (cg) return { kind: 'cg', cg };
  const bg = vnBg(key, has, cfg);
  const bust = speaker ? vnBust(speaker, mood, has, cfg) : null;
  return bg || bust ? { kind: 'layer', bg, bust } : null;
}
/** 장면 키의 장소 id(연습실 등). 정해진 게 없으면 null. 조명 · 반짝임을 켤지 정할 때 씀. */
export const vnPlace = (key: string | undefined, cfg: Cfg = CFG): string | null => (key ? cfg.scenes[key]?.bg ?? null : null);
/** 이 사람은 상반신 그림이 있는가(기분 상관없이 default로) */
export const hasBust = (who: string, has: Has = hasArt, cfg: Cfg = CFG): boolean => !!vnBust(who, undefined, has, cfg);
