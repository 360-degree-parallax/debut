// 저장 · 불러오기. 버전 번호 + 변환 함수. 저장소(localStorage)는 화면 층이 맡는다.
import { SAVE_VERSION, type GameState } from './model';

const MIGRATIONS: Record<number, (s: any) => any> = {
  // 예: 1: (s) => ({ ...s, version: 2, newField: 기본값 }),
  3: (s) => ({ ...s, version: 4 }), // 월말 노트북 칸은 모두 선택 — 없으면 엔진이 처음 쓸 때 만듦
};

export function serialize(st: GameState): string {
  return JSON.stringify(st);
}

export function deserialize(text: string): GameState {
  let s = JSON.parse(text);
  if (typeof s?.version !== 'number') throw new Error('저장 파일 형식이 아님');
  while (s.version < SAVE_VERSION) {
    const f = MIGRATIONS[s.version];
    if (!f) throw new Error(`저장 버전 ${s.version}을 바꿀 방법이 없음`);
    s = f(s);
  }
  if (s.version > SAVE_VERSION) throw new Error(`더 새 버전의 저장(${s.version})`);
  return s as GameState;
}

export function clone(st: GameState): GameState {
  return structuredClone(st);
}
