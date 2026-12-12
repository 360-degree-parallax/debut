// 대화 화면의 큰 그림 자리(DEC: 겹침 방식 + 큰 장면은 통그림). data/vn-art.json 규칙대로 public/vn/ 아래 파일을 찾음.
// 찾는 차례: ① 통그림(cg) → ② 배경(bg) + 말하는 사람 상반신(bust) → ③ 없으면 null = VnStage가 지금 장면 그림 + 큰 도트 전신으로 대신함.
// 그림이 목록(virtual:art)에 있는 것만 씀 — 404를 내지 않음. 파일만 넣으면 코드 변경 없이 바뀜.
import artJson from '../../data/vn-art.json';
import { hasArt } from '../art';

interface Cfg { folder: string; ext: string[]; moods: string[]; defaultMood: string; scenes: Record<string, { bg?: string; cg?: string }> }
const CFG = artJson as unknown as Cfg;
type Has = (p: string) => boolean;

/** 장면 키 → 통그림 이름: 맵에 있으면 그 이름, 없으면 키의 '/'를 '-'로(scene/day1-intake → scene-day1-intake) */
export const cgName = (key: string, cfg: Cfg = CFG): string => cfg.scenes[key]?.cg ?? key.replace(/\//g, '-');
const firstOf = (dir: string, name: string, has: Has, cfg: Cfg): string | null => {
  for (const e of cfg.ext) { const p = `${cfg.folder}${dir}/${name}.${e}`; if (has(p)) return p; }
  return null;
};
/** 통그림 경로(없으면 null) */
export const vnCg = (key: string | undefined, has: Has = hasArt, cfg: Cfg = CFG): string | null => (key ? firstOf('cg', cgName(key, cfg), has, cfg) : null);
/** 배경 그림 경로(장면 키에 장소가 정해져 있고 파일이 있을 때) */
export const vnBg = (key: string | undefined, has: Has = hasArt, cfg: Cfg = CFG): string | null => {
  const place = key ? cfg.scenes[key]?.bg : undefined;
  return place ? firstOf('bg', place, has, cfg) : null;
};
/** 상반신 경로: 기분이 없거나 그 기분 파일이 없으면 base. 매니저(나) · 해설은 그림 없음. */
export function vnBust(who: string, mood?: string, has: Has = hasArt, cfg: Cfg = CFG): string | null {
  if (!who || who === 'manager') return null;
  const m = mood && cfg.moods.includes(mood) ? mood : cfg.defaultMood;
  return firstOf('bust', `${who}-${m}`, has, cfg) ?? (m !== cfg.defaultMood ? firstOf('bust', `${who}-${cfg.defaultMood}`, has, cfg) : null);
}
export type VnImage = { kind: 'cg'; cg: string } | { kind: 'layer'; bg: string; bust: string | null } | null;
/** 장면 + 말하는 사람(+기분) → 보일 그림. bust에는 이미 "마지막으로 말한 사람"을 넣어 줌(매니저 줄은 그대로 유지). */
export function vnImage(key: string | undefined, speaker: string | null, mood?: string, has: Has = hasArt, cfg: Cfg = CFG): VnImage {
  const cg = vnCg(key, has, cfg);
  if (cg) return { kind: 'cg', cg };
  const bg = vnBg(key, has, cfg);
  if (bg) return { kind: 'layer', bg, bust: speaker ? vnBust(speaker, mood, has, cfg) : null };
  return null;
}
