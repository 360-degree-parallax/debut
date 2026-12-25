// HOME 오전 · 오후 칸의 일정 이름과 시각. 화면(ui/home-view · ui/day-arc-view)과 다시 켰을 때 문자(return-line)가 같이 씀.
// 읽기만 함(값 · 난수 안 바꿈). 화면 · 브라우저 API를 쓰지 않는다.
import { ACT_DATA, SHOWS } from './activity';
import type { Rules } from './config';
import { cardTitle } from './hand';
import type { GameState, SlotId } from './model';
import type { Job } from './studio';
import { taskDef } from './tasks';

/** 분 → 「08:00」. */
export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** 주간표(Studio) 일정의 칸 · 시작 분. 시작이 오전 칸 길이 안이면 오전, 아니면 오후(Studio.launch와 같은 규칙). */
export function jobRows(s: GameState, R: Rules, jobs: Job[], minutesOf: (j: Job) => number): { job: Job; slot: SlotId; start: number; minutes: number }[] {
  let elapsed = 0;
  return jobs.map((job) => {
    if (job.half === 'pm') elapsed = Math.max(elapsed, R.hand.slotMinutes.am);
    const slot: SlotId = elapsed < R.hand.slotMinutes.am ? 'am' : 'pm';
    const row = { job, slot, start: s.minute + elapsed, minutes: minutesOf(job) };
    elapsed += row.minutes;
    return row;
  });
}

/** 손패 칸의 시각: 고정 일정은 일정 글의 앞 시각, 아니면 칸 시작 시각. */
export function slotTime(s: GameState, R: Rules, slot: SlotId): string {
  const p = s.hand?.day === s.day ? s.hand.slots[slot] : null;
  const fixed = p?.type === 'fixed' ? /^(\d{2}:\d{2})/.exec(p.time)?.[1] : undefined;
  return fixed ?? hhmm(R.dayStartMinute + (slot === 'pm' ? R.hand.slotMinutes.am : 0));
}

/** 음악방송 일정이면 프로그램 이름과 지난주 순위(있을 때만). */
export function showOf(s: GameState, slot: SlotId): { name: string; lastRank: number | null } | null {
  const a = s.activity;
  const it = a?.sched[s.day]?.[slot];
  if (!a || !it?.show || !/^act_(prerec|live)$/.test(it.task)) return null;
  const name = SHOWS.find((x) => x.id === it.show)?.name ?? ACT_DATA.lines.gap!;
  const last = a.ranks.filter((r) => r.cycle === a.cycle && r.day < s.day).at(-1);
  return { name, lastRank: last?.rank ?? null };
}

/** 손패 칸에 잡힌 일의 이름(방송 → 고정 일정 → 카드 → 업무 순). */
export function handSlotName(s: GameState, slot: SlotId, task: string): string {
  const p = s.hand?.slots[slot];
  const card = p?.type === 'card' ? s.hand!.cards.find((c) => c.uid === p.card) : undefined;
  return showOf(s, slot)?.name ?? (p?.type === 'fixed' ? p.label : card ? cardTitle(card) : taskDef(task)?.name ?? task);
}
