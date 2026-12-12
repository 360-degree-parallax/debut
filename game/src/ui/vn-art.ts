// 대화 화면의 큰 그림(일러스트) 자리: data/vn-art.json 규칙대로 public/vn/ 아래 파일을 찾음. 파일이 없으면 null → VnStage가 배경 + 도트 전신으로 대신함.
// 후보 순서: 장면+말하는 사람(+기분) → 장면 → 말하는 사람(+기분). 그림이 목록(virtual:art)에 있는 것만 씀 — 404를 내지 않음.
import artJson from '../../data/vn-art.json';
import { hasArt } from '../art';

const CFG = artJson as unknown as { folder: string; ext: string[] };

/** 후보 키(확장자 · 폴더 없이) — 앞이 먼저 */
export function vnKeys(scene: string | undefined, who: string, mood?: string): string[] {
  const k: string[] = [];
  const w = who && who !== 'manager' ? who : '';
  if (scene && w) { if (mood) k.push(`${scene}--${w}-${mood}`); k.push(`${scene}--${w}`); }
  if (scene) k.push(scene);
  if (w) { if (mood) k.push(`speaker/${w}-${mood}`); k.push(`speaker/${w}`); }
  return k;
}
/** 있는 첫 그림 경로(public/ 기준). has는 시험용으로 바꿔 끼움. */
export function vnImage(scene: string | undefined, who: string, mood?: string, has: (p: string) => boolean = hasArt): string | null {
  for (const key of vnKeys(scene, who, mood)) for (const e of CFG.ext) { const p = `${CFG.folder}${key}.${e}`; if (has(p)) return p; }
  return null;
}
