// 저장 · 불러오기. 버전 번호 + 변환 함수. 저장소(localStorage)는 화면 층이 맡는다.
import { SAVE_VERSION, type GameState } from './model';

const MIGRATIONS: Record<number, (s: any) => any> = {
  // 3 → 4: 창업 시작 흐름 칸을 붙임. 옛 판은 시험 멤버로 시작한 판 = 이미 데뷔한 팀(debutDay 0)으로 이어 씀
  3: (s) => ({
    ...s, version: 4, opening: null, otherCompany: [], calendar: null,
    company: { ...s.company, debutDay: s.company?.debutDay ?? 0 },
    manager: { ...s.manager, gender: s.manager?.gender ?? null },
  }),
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
