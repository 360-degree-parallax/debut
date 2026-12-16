// 06 세이브 · 로드: 수동 슬롯용 요약(saveMeta) · 이어 열 곳(resumePoint) · 슬롯 글 읽기 쓰기. 저장소 접근은 ui/save-store.ts가 맡음(여기는 브라우저 API 없음).
// 슬롯 글 = exportSave 봉투(버전 · 검사합) 그대로. 새 장면 저장 칸은 만들지 않고, 지금 있는 칸을 순서대로 읽어 하나 고른다.
import rules from '../../config/rules.json';
import { pendingActivity } from './activity';
import { careerCalendar } from './calendar';
import { RULES } from './config';
import { SAVE_VERSION, type GameState } from './model';
import { exportSave, importSave } from './save';

const C = rules.saveSlots;
export const slotCount = (): number => C.count.value;
export const slotKey = (index: number): string => C.prefix.value + index;
export const validSlot = (index: number): boolean => Number.isInteger(index) && index >= 1 && index <= slotCount();

/** 슬롯 목록에 보일 요약. 돈 · 숨김 값 없음(날짜 · 단계만). */
export interface SaveMeta { day: number; week: number; phase: string; group: string; version: number }
export function saveMeta(s: GameState): SaveMeta {
  return { day: s.day, week: careerCalendar(s, RULES).week, phase: s.phase, group: s.group.name, version: s.version };
}

export type ResumePoint =
  | { kind: 'reading'; scene: string; page: number }
  | { kind: 'oneSong'; page: number }
  | { kind: 'meeting'; step: string }
  | { kind: 'pending'; what: 'rank' | 'settle' | 'award' }
  | { kind: 'week'; phase: string }
  | { kind: 'day'; phase: string };

/** 불러온 뒤 다시 열 곳. 위에서부터 첫 번째로 맞는 것(첫 주 책갈피 → 한 곡 책갈피 → 회의 → 안 본 결과 → 주간 → 그날 단계). */
export function resumePoint(s: GameState): ResumePoint {
  const reading = s.opening?.t4?.reading;
  if (reading && s.day < C.readingUntilDay.value) return { kind: 'reading', scene: reading.scene, page: reading.page };
  if (s.oneSong && !s.oneSong.done) return { kind: 'oneSong', page: s.oneSong.page };
  const step = s.team?.meeting?.step;
  if (step && step !== 'done') return { kind: 'meeting', step };
  const pend = pendingActivity(s);
  if (pend) return { kind: 'pending', what: pend.kind };
  if (s.week) return { kind: 'week', phase: s.week.phase };
  return { kind: 'day', phase: s.phase };
}

/** 슬롯에 쓸 글. */
export const encodeSlot = (s: GameState): string => exportSave(s);

export type SlotRead =
  | { kind: 'ok'; state: GameState; meta: SaveMeta; edited: boolean }
  | { kind: 'newer'; version: number }
  | { kind: 'broken' };
/** 슬롯 글 읽기. 더 새 판이 쓴 글은 newer(덮으면 안 됨), 못 읽으면 broken. */
export function decodeSlot(raw: string): SlotRead {
  let version: unknown;
  try {
    const j = JSON.parse(raw);
    version = typeof j?.state?.version === 'number' ? j.state.version : j?.version;
  } catch { return { kind: 'broken' }; }
  if (typeof version === 'number' && version > SAVE_VERSION) return { kind: 'newer', version };
  const r = importSave(raw);
  return r.ok ? { kind: 'ok', state: r.state, meta: saveMeta(r.state), edited: r.edited } : { kind: 'broken' };
}
