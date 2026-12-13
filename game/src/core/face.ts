// 멤버 얼굴(DEC-100 P0-1 「캐릭터가 보이게」). 화면 · 브라우저 API 없음.
// 한 사람 = 한 얼굴: 얼굴은 멤버 id 하나로만 정한다. 셀렉 목록 · 면접 · 보충 후보 · LINK 방 · 전화 · 수첩 · 프로필 · 결과 · 오늘이
// 모두 faceSpec(id)만 부른다(예전엔 셀렉은 판마다 뽑은 시드, LINK · 프로필은 id 해시라 같은 사람 얼굴이 달라 보였음).
// 그림(portrait)이 data/roster-profile.json에 있으면 화면이 그 그림을 쓰고, 없거나 못 불러오면 도트 얼굴(가안).
import openingJson from '../../data/opening.json';
import { profileOf } from './profile';
import { hashStr } from './rng';
import { hasArt } from '../art';

/** 얼굴 칸(12×12) — 0 빈칸 · 1 피부 · 2 머리 · 3 눈 · 4 입 · 5 볼 · 6 옷. 그림이 없어 시드로 만든 임시 도트(가안). */
export interface FaceView { rows: string[]; colors: string[] }
/** 화면에 넘기는 얼굴: 도트 + 그림 경로(없으면 null). */
export interface FaceSpec extends FaceView { portrait: string | null }
/** 통화 표정(가안). flat = 그대로. */
export type FaceMood = 'flat' | 'smile' | 'down' | 'cry';

const pickBy = <T>(list: T[], key: string): T => list[hashStr(key) % list.length]!;

/** 얼굴 시드 = 멤버 id 해시. LINK · 프로필이 예전부터 쓰던 값이라 옛 저장의 얼굴도 그대로. */
export const faceSeedOf = (id: string): number => hashStr(id);

/** 시드 → 도트 얼굴. 같은 시드면 늘 같은 얼굴. */
export function faceOf(seed: number): FaceView {
  const F = openingJson.face as unknown as { skin: string[]; hair: string[]; shirt: string[]; eye: string; mouth: string; cheek: string };
  const h = (k: string) => hashStr(`${seed}:${k}`);
  const g: number[][] = Array.from({ length: 12 }, () => Array(12).fill(0));
  const set = (r: number, c: number, v: number) => { if (r >= 0 && r < 12 && c >= 0 && c < 12) g[r]![c] = v; };
  for (let r = 2; r <= 9; r++) for (let c = 2; c <= 9; c++) if (!((r === 2 || r === 9) && (c === 2 || c === 9))) set(r, c, 1); // 얼굴
  set(10, 5, 1); set(10, 6, 1); // 목
  for (let c = 2; c <= 9; c++) set(11, c, 6); // 옷
  const len = h('len') % 4; // 0 짧음 · 1 옆머리 · 2 긴 머리 · 3 묶음
  const bang = 1 + (h('bang') % 3); // 앞머리 깊이
  for (let c = 3; c <= 8; c++) set(0, c, 2);
  for (let c = 2; c <= 9; c++) set(1, c, 2);
  for (let r = 2; r < 2 + bang; r++) for (let c = 2; c <= 9; c++) if (r < 4 || (c + r + bang) % 3 !== 0) set(r, c, 2);
  const side = [4, 6, 10, 3][len]!;
  for (let r = 2; r <= side; r++) { set(r, 1, 2); set(r, 10, 2); }
  if (len === 3) { set(0, 10, 2); set(1, 11, 2); set(0, 11, 2); }
  const eyeGap = h('eye') % 2; // 눈 사이
  const ey = 5 + (bang >= 3 ? 0 : h('ey') % 2);
  set(ey, 4 - eyeGap, 3); set(ey, 7 + eyeGap, 3);
  if (h('ew') % 3 === 0) { set(ey, 5 - eyeGap, 3); set(ey, 6 + eyeGap, 3); }
  const my = 8;
  const mw = h('mouth') % 3;
  if (mw === 0) set(my, 5, 4); else if (mw === 1) { set(my, 5, 4); set(my, 6, 4); } else { set(my, 4, 4); set(my + 0, 7, 4); set(my, 5, 4); set(my, 6, 4); }
  if (h('cheek') % 2) { set(7, 3, 5); set(7, 8, 5); }
  return {
    rows: g.map((r) => r.join('')),
    colors: ['transparent', pickBy(F.skin, `${seed}s`), pickBy(F.hair, `${seed}h`), F.eye, F.mouth, F.cheek, pickBy(F.shirt, `${seed}c`)],
  };
}

/** 표정: 입 모양 · 눈물 한 칸만 바꿈(머리 · 색은 그대로라 같은 사람으로 보임). */
export function withMood(f: FaceView, mood: FaceMood | string): FaceView {
  if (mood !== 'smile' && mood !== 'down' && mood !== 'cry') return f;
  const rows = f.rows.map((r) => [...r]);
  if (mood === 'smile') { rows[8] = rows[8]!.map((c, i) => (i >= 4 && i <= 7 ? '4' : c === '4' ? '1' : c)); rows[7]![4] = '4'; rows[7]![7] = '4'; }
  if (mood === 'down' || mood === 'cry') { rows[8] = rows[8]!.map((c) => (c === '4' ? '1' : c)); rows[9]![5] = '4'; rows[9]![6] = '4'; }
  if (mood === 'cry') rows[6]![4] = '3';
  return { ...f, rows: rows.map((r) => r.join('')) };
}

/** 그림 경로(roster-profile portrait). 없으면 null. */
export const portraitOf = (id: string): string | null => profileOf(id)?.portrait ?? null;

/** 표정 값 → 그림 접미사. smile · happy 계열 = smile, down · sad · cry(울먹) 계열 = down, 나머지(flat 등) = 무표정(null). */
const MOOD_ART: Record<string, 'smile' | 'down'> = { smile: 'smile', happy: 'smile', joy: 'smile', down: 'down', sad: 'down', cry: 'down', tear: 'down' };
export const moodArt = (mood: string): 'smile' | 'down' | null => MOOD_ART[mood] ?? null;

/** 표정 그림 경로: `T04.webp` → `T04-smile.webp`. 목록(virtual:art)에 없으면 무표정 그림 그대로(404 없음). */
export function moodPortrait(portrait: string | null, mood: string): string | null {
  const m = portrait ? moodArt(mood) : null;
  if (!portrait || !m) return portrait;
  const alt = portrait.replace(/\.(png|webp)$/i, (e) => `-${m}${e}`);
  return alt !== portrait && hasArt(alt) ? alt : portrait;
}

/** 멤버 id → 화면 얼굴. 모든 화면이 이것만 쓴다. */
export function faceSpec(id: string, mood: FaceMood | string = 'flat'): FaceSpec {
  return { ...withMood(faceOf(faceSeedOf(id)), mood), portrait: moodPortrait(portraitOf(id), mood) };
}
