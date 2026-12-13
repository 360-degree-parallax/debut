// 매니저 수첩 관찰 노트(DEC-153 N4). 장면에서 보고 들은 것을 멤버별로 한 줄씩 적는다. 글은 data/notebook-notes.json(Codex).
// 화면 · 브라우저 API 없음. 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률 · 대표 신임 숫자 · 대표 성향)은 읽지도 적지도 않는다 —
// 기억 태그(memory.ts)에서는 「그 멤버가 매니저에 대해 가진 기억이 있다」는 사실만 읽고, 노트 글은 데이터의 고정 문장이다.
import notesJson from '../../data/notebook-notes.json';
import type { GameState } from './model';
import { ensureBook } from './todo';

export interface NoteDef {
  key: string;
  member: string;
  text: string;
  /** 같은 멤버가 매니저에 대해 이 기억 태그를 가지면 자동으로 적힘(memory.ts) */
  mem?: string;
  /** 단서 묶음 id(N7, clue.ts) */
  clue?: string;
}
interface NotesData { ui: { head: string; empty: string; clue: string; clueReady: string }; notes: NoteDef[] }
export const NOTES = notesJson as unknown as NotesData;
export const noteDef = (key: string): NoteDef | undefined => NOTES.notes.find((n) => n.key === key);

/** 노트 한 줄을 적음(데이터에 있는 키만 · 한 번만). 새로 적었으면 true */
export function addNote(st: GameState, key: string): boolean {
  if (!noteDef(key)) return false;
  const b = ensureBook(st);
  if (b.notes.some((n) => n.key === key)) return false;
  b.notes.push({ key, day: st.day });
  return true;
}

/** 기억 태그에 묶인 노트를 적음(매니저에 대한 기억만 · 만료 전). 새로 적은 개수 */
export function syncMemNotes(st: GameState): number {
  let n = 0;
  for (const d of NOTES.notes) {
    if (!d.mem) continue;
    const has = st.memories.some((m) => m.owner === d.member && m.tag === d.mem && m.targetType === 'manager' && m.status !== 'expired');
    if (has && addNote(st, d.key)) n++;
  }
  return n;
}

export interface NoteView { key: string; text: string; day: number; clue: boolean }
/** 한 멤버의 노트(적은 순서) */
export function noteViews(st: GameState, member: string): NoteView[] {
  return (st.book?.notes ?? []).flatMap((n) => {
    const d = noteDef(n.key);
    return d && d.member === member ? [{ key: n.key, text: d.text, day: n.day, clue: !!d.clue }] : [];
  });
}
