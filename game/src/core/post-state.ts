// POST(메일) 제안 기록의 바닥 층: 모델만 읽는다(다른 엔진 모듈을 불러오지 않음 → studio.ts가 안전하게 부름). 화면 · 브라우저 API 없음.
// 제안 한 건 = 손패 카드 uid 하나 = 건 ID. 문의 · 회신 · 확정 · 정산은 이 ID 하나로 한 줄에 묶인다(제목 · 보낸 이로 합치지 않음).
import type { GameState, HandCard, PostState } from './model';

export function ensurePost(s: GameState): PostState {
  return (s.post ??= { cases: {} });
}

/** 잡아 둔 날이 아직 지나지 않은 제안 카드 uid → 날(DEC-200). */
export function reservedDays(s: GameState): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of Object.values(s.post?.cases ?? {})) if (r.status === 'booked' && r.slot && r.slot.day >= s.day) out.set(r.uid, r.slot.day);
  return out;
}

/** 새 주 일정표에 미리 넣을 칸(요일 → 일). 손패에 카드가 남아 있는 것만. */
export function bookedCalendar(s: GameState, week: number) {
  const out: Record<number, { task: string; approach: string; members: string[]; card: string; half: 'am' }> = {};
  for (const r of Object.values(s.post?.cases ?? {})) {
    if (r.status !== 'booked' || !r.slot || Math.floor(r.slot.day / 7) !== week) continue;
    const card = s.hand?.cards.find((c) => c.uid === r.uid);
    if (card) out[r.slot.day % 7] = { task: card.task, approach: r.slot.approach, members: [...card.members], card: card.uid, half: 'am' };
  }
  return out;
}

/** 카드가 처음 보이면 기록을 만든다(이미 있으면 그대로). 새로 만들었으면 true. */
export function noteCard(s: GameState, c: HandCard, title: string): boolean {
  const st = ensurePost(s);
  if (st.cases[c.uid]) return false;
  st.cases[c.uid] = { uid: c.uid, task: c.task, title, members: [...c.members], reason: c.reason, day: c.day, expires: c.expires, read: false, status: 'open', replies: [], moved: null, ...(c.partner ? { partner: c.partner } : {}) };
  return true;
}

/** 일정이 시작되어 카드가 손패에서 빠질 때(studio.launch) 부른다: 기록이 없으면 만들고 「확정」으로. */
export function markBooked(s: GameState, c: HandCard, title: string): void {
  noteCard(s, c, title);
  const rec = ensurePost(s).cases[c.uid]!;
  rec.status = 'booked';
  rec.read = true;
}

/** LINK 답으로 이번 주 일정에 넣은 카드(DEC-227). 주간 일정의 제안 목록에 다시 내지 않는다. */
export function linkBooked(s: GameState): Set<string> {
  const w = s.studio;
  const planned = new Set([...(w?.jobs ?? []), ...Object.values(w?.calendar ?? {}), ...Object.values(w?.afternoons ?? {})].map((j) => j?.card));
  return new Set((s.chat?.threads ?? []).filter((t) => t.vars.put === '1' && planned.has(t.vars.card)).map((t) => t.vars.card!));
}
