// POST(메일) 제안 기록의 바닥 층: 모델만 읽는다(다른 엔진 모듈을 불러오지 않음 → studio.ts가 안전하게 부름). 화면 · 브라우저 API 없음.
// 제안 한 건 = 손패 카드 uid 하나 = 건 ID. 문의 · 회신 · 확정 · 정산은 이 ID 하나로 한 줄에 묶인다(제목 · 보낸 이로 합치지 않음).
import type { GameState, HandCard, PostCase, PostState } from './model';

export function ensurePost(s: GameState): PostState {
  return (s.post ??= { cases: {} });
}

/** 카드가 처음 보이면 기록을 만든다(이미 있으면 그대로). 새로 만들었으면 true. */
export function noteCard(s: GameState, c: HandCard, title: string): boolean {
  const st = ensurePost(s);
  if (st.cases[c.uid]) return false;
  st.cases[c.uid] = { uid: c.uid, task: c.task, title, members: [...c.members], reason: c.reason, day: c.day, expires: c.expires, read: false, status: 'open', replies: [], moved: null };
  return true;
}

/** 일정이 시작되어 카드가 손패에서 빠질 때(studio.launch) 부른다: 기록이 없으면 만들고 「확정」으로. */
export function markBooked(s: GameState, c: HandCard, title: string): void {
  noteCard(s, c, title);
  const rec = ensurePost(s).cases[c.uid]!;
  rec.status = 'booked';
  rec.read = true;
}

export const postCaseOf = (s: GameState, uid: string): PostCase | undefined => s.post?.cases[uid];
