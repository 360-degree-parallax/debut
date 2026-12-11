// 엔진 + 글을 묶는 얇은 층. 화면은 이것만 부른다.
import { RULES, TEST_FIXTURE } from './core/config';
import { advance, dequeue, endDay, enqueue, finishAll, startRun, type Hooks } from './core/day';
import { chooseIncident, type IncidentResult } from './core/incidents';
import { pairKey, type GameState, type ResultCard } from './core/model';
import { diff, snapshot, type Snapshot } from './core/report';
import { Rng } from './core/rng';
import { newGame } from './core/setup';
import type { TaskResult } from './core/tasks';
import { render } from './text/josa';
import { memberMessages, resultText } from './text/lines';
import { cellOf, pickOneLiner, type Subject } from './text/oneliners';

export const R = { ...RULES, realMsPerGameHour: TEST_FIXTURE.prototype.realMsPerGameHour }; // 시험판 속도(DEC-073)
export const F = TEST_FIXTURE;
const MAX_RESULTS = 80;

export function newTestGame(seed = 20261211): GameState {
  const st = newGame(seed, F.memberIds, R, F);
  st.briefing = ['첫날 아침이다. 업무를 고르고, 방식을 정해 큐에 건다.', `${st.checkpoint.name}까지 ${st.checkpoint.day}일.`];
  for (const { s } of subjects(st)) pickOneLiner(st, s, R); // 첫 한줄평 저장
  return st;
}

export function subjects(st: GameState): { label: string; s: Subject; who: string[] }[] {
  const out: { label: string; s: Subject; who: string[] }[] = [];
  for (const m of st.members) out.push({ label: `${m.name} → 매니저`, s: { target: 'manager', member: m.id }, who: [m.id] });
  for (const p of Object.values(st.rel.pairs)) {
    const na = st.members.find((m) => m.id === p.a)!.name, nb = st.members.find((m) => m.id === p.b)!.name;
    out.push({ label: `${na} · ${nb}`, s: { target: 'pair', a: p.a, b: p.b }, who: [p.a, p.b] });
  }
  for (const m of st.members) out.push({ label: `${m.name} → 회사`, s: { target: 'company', member: m.id }, who: [m.id] });
  return out;
}

const subjectKey = (s: Subject) => (s.target === 'pair' ? `pair:${pairKey(s.a, s.b)}` : `${s.target}:${s.member}`);

/** 한줄평 셀이 바뀐 관계(숫자 대신 글로). 바뀐 것은 새 문장을 저장. */
function relationNotes(st: GameState, members: string[] | null): string[] {
  const out: string[] = [];
  for (const { label, s, who } of subjects(st)) {
    if (members && !who.some((w) => members.includes(w))) continue;
    const c = cellOf(st, s, R);
    const prev = st.textPicks[subjectKey(s)]?.key;
    if (prev !== undefined && prev !== `${c.state}|${c.band}`) {
      const line = pickOneLiner(st, s, R);
      if (line) out.push(`${label} — ${line.text}`);
    }
  }
  return out;
}

function pushCard(st: GameState, card: ResultCard) {
  st.results.push(card);
  if (st.results.length > MAX_RESULTS) st.results.splice(0, st.results.length - MAX_RESULTS);
}

const names = (st: GameState, ids: string[]) => ids.map((id) => st.members.find((m) => m.id === id)?.name ?? id).join(' · ');

function onTask(st: GameState, r: TaskResult, before: Snapshot) {
  const text = resultText(st, r);
  st.log.push({ day: st.day, minute: st.minute, eventId: r.event.id, text });
  for (const msg of memberMessages(st, r, R)) if (!st.inbox.some((x) => x.id === msg.id)) st.inbox.push(msg);
  pushCard(st, {
    id: r.event.id, day: st.day, minute: st.minute,
    title: r.order.members.length ? `${r.def.name} — ${names(st, r.order.members)}` : r.def.name,
    approach: r.approach.label, text, roll: r.roll, changes: diff(before, snapshot(st, R)),
    relationNotes: relationNotes(st, r.order.members.length ? r.order.members : null),
  });
}

function onIncident(st: GameState, r: IncidentResult, before: Snapshot) {
  const who = r.incident.members[0] ? names(st, [r.incident.members[0]]) : '';
  const text = r.auto
    ? (who ? render(`답이 없어 {이름:이/가} 알아서 정했다: ${r.option.label}.`, { 이름: who }) : null) ?? `답하지 못한 채 지나갔다: ${r.option.label}.`
    : `「${r.option.label}」`;
  pushCard(st, {
    id: r.event.id, day: st.day, minute: st.minute, title: r.def.title + (who ? ` — ${names(st, r.incident.members)}` : ''),
    approach: r.auto ? '시한 지남' : r.option.label, text, roll: r.roll, changes: diff(before, snapshot(st, R)),
    relationNotes: relationNotes(st, r.incident.members.length ? r.incident.members : null),
  });
  for (const m of st.inbox) if (m.incident === r.incident.uid) m.read = true;
}

const hooks: Hooks = { onTask, onIncident };

/** 밤 정산 → 다음 날. 한줄평 셀이 바뀐 관계 하나 · 연락 · 평가일을 아침 브리핑에. */
function endDayWithBriefing(st: GameState) {
  const doneToday = st.log.filter((l) => l.day === st.day).length;
  const cpWas = st.checkpoint.done;
  endDay(st, R, F, hooks);
  const lines: string[] = [];
  if (!cpWas && st.checkpoint.done) lines.push(`${st.checkpoint.name}: ${st.checkpoint.result}`);
  const changed = relationNotes(st, null);
  if (changed[0]) lines.push(`관계 변화 — ${changed[0]}`);
  const open = st.incidents.filter((i) => i.status === 'open').length;
  if (open) lines.push(`답해야 할 연락 ${open}건.`);
  const unread = st.inbox.filter((m) => !m.read && !m.incident).length;
  if (unread) lines.push(`안 읽은 톡 ${unread}건.`);
  lines.push(doneToday ? `어제 업무 ${doneToday}건을 마쳤다.` : '어제는 업무 없이 지나갔다.');
  if (!st.checkpoint.done) lines.push(`${st.checkpoint.name}까지 ${st.checkpoint.day - st.day}일.`);
  st.briefing = lines;
  for (const { s } of subjects(st)) pickOneLiner(st, s, R);
}

export const act = {
  enqueue: (st: GameState, task: string, approach: string, members: string[]) => enqueue(st, task, approach, members, R),
  dequeue: (st: GameState, uid: string) => dequeue(st, uid),
  start: (st: GameState) => startRun(st),
  tick: (st: GameState, minutes: number) => advance(st, minutes, R, hooks),
  finishAll: (st: GameState) => finishAll(st, R, hooks),
  endDay: (st: GameState) => endDayWithBriefing(st),
  choose: (st: GameState, uid: string, opt: string) => {
    const before = snapshot(st, R);
    const rng = new Rng(st.rng);
    const r = chooseIncident(st, uid, opt, rng, R);
    st.rng = rng.state;
    if (r) onIncident(st, r, before);
    return r;
  },
};
