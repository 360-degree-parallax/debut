// 엔진 + 글을 묶는 얇은 층. 화면은 이것만 부른다.
import { RULES, TEST_FIXTURE } from './core/config';
import { advance, endDay, enqueue, finishAll, startRun, dequeue } from './core/day';
import { pairKey, type GameState, type TaskKind } from './core/model';
import { newGame } from './core/setup';
import type { TaskResult } from './core/tasks';
import { memberMessages, resultLine } from './text/lines';
import { pickOneLiner, type Subject } from './text/oneliners';

export const R = RULES;
export const F = TEST_FIXTURE;

export function newTestGame(seed = 20261211): GameState {
  const st = newGame(seed, F.memberIds, R, F);
  st.briefing = ['첫날 아침이다. 오늘 할 업무를 큐에 건다.'];
  for (const { s } of subjects(st)) pickOneLiner(st, s, R); // 첫 한줄평 저장
  return st;
}

export function subjects(st: GameState): { label: string; s: Subject }[] {
  const out: { label: string; s: Subject }[] = [];
  for (const m of st.members) out.push({ label: `${m.name} → 매니저`, s: { target: 'manager', member: m.id } });
  for (const p of Object.values(st.rel.pairs)) {
    const na = st.members.find((m) => m.id === p.a)!.name, nb = st.members.find((m) => m.id === p.b)!.name;
    out.push({ label: `${na} · ${nb}`, s: { target: 'pair', a: p.a, b: p.b } });
  }
  for (const m of st.members) out.push({ label: `${m.name} → 회사`, s: { target: 'company', member: m.id } });
  return out;
}

function subjectKey(s: Subject) {
  return s.target === 'pair' ? `pair:${pairKey(s.a, s.b)}` : `${s.target}:${s.member}`;
}

function narrate(st: GameState, r: TaskResult) {
  st.log.push({ day: st.day, minute: st.minute, eventId: r.event.id, text: resultLine(st, r) });
  for (const msg of memberMessages(st, r, R)) if (!st.inbox.some((x) => x.id === msg.id)) st.inbox.push(msg);
}

/** 밤 정산 → 다음 날. 한줄평 셀이 바뀐 관계 중 하나를 아침 브리핑에(gameplay.md 노출 규칙). */
function endDayWithBriefing(st: GameState) {
  const before = new Map(subjects(st).map(({ s }) => [subjectKey(s), st.textPicks[subjectKey(s)]?.key]));
  const doneToday = st.log.filter((l) => l.day === st.day).length;
  endDay(st, R, F);
  const lines: string[] = [];
  const changed = subjects(st).filter(({ s }) => {
    const prev = before.get(subjectKey(s));
    const now = pickOneLiner(st, s, R);
    return prev !== undefined && now && now.cell !== prev;
  });
  const first = changed[0];
  if (first) lines.push(`관계 변화 — ${first.label}: ${pickOneLiner(st, first.s, R)!.text}`);
  const unread = st.inbox.filter((m) => !m.read).length;
  if (unread) lines.push(`안 읽은 연락 ${unread}건.`);
  lines.push(doneToday ? `어제 업무 ${doneToday}건을 마쳤다.` : '어제는 업무 없이 지나갔다.');
  st.briefing = lines;
  // 처음 보는 관계는 한줄평을 저장해 둠(다음 비교 기준)
  for (const { s } of subjects(st)) pickOneLiner(st, s, R);
}

export const act = {
  enqueue: (st: GameState, kind: TaskKind, members: string[]) => enqueue(st, kind, members, R, F),
  dequeue: (st: GameState, uid: string) => dequeue(st, uid),
  start: (st: GameState) => startRun(st, F),
  tick: (st: GameState, minutes: number) => advance(st, minutes, R, F, narrate),
  finishAll: (st: GameState) => finishAll(st, R, F, narrate),
  endDay: (st: GameState) => endDayWithBriefing(st),
};
