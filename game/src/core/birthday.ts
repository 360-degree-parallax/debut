// 생일 「열두 시 정각」(DEC-232): 전날 밤 자정 톡 → 생일날 14:00 → 저녁 케이크. 화면 · 브라우저 API를 쓰지 않는다.
// 새 수치 없음: 사건 data/incidents.json birthday의 msg · party 효과를 그대로 씀. 자정에 msg, 저녁에 party − msg.
// 상태는 bonds.party(선택 칸 — 저장 판 번호 그대로). 난수를 쓰지 않음.
import { RULES } from './config';
import { note } from './story-mark';
import { birthdaysOn } from './profile';
import { dateOf, ensureBonds } from './bonds';
import type { Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { applyEvent } from './events';
import { adjustRapport } from './recognition-state';
import { acquire } from './gallery';
import { incidentDef } from './incidents';
import { actMeta } from './activity';
import { dayJobs } from './week-grid';
import { openEval } from './opening';
import type { GameState } from './model';

/** 장면 글이 있는 멤버(첫 팀 네 명). 그 밖의 생일은 예전 단톡 사건 그대로. */
export const BIRTHDAY_CAST = ['T01', 'T02', 'T03', 'T20'];
export type Moment = 'eve' | 'noon' | 'evening';
export type Timing = 'early' | 'exact' | 'late';
export interface PartyState {
  id: string;
  /** 생일 날(게임 day) · 그 해 */
  day: number;
  year: number;
  /** 지금 열려 있는 장면(저장하고 다시 열어도 이어짐) */
  open: Moment | null;
  /** 자정에 보낸 결과. sec = 정각과의 차이(초, 소수 첫째 자리) */
  sent?: { t: Timing; sec: number; rapport: number };
  slept?: true;
  /** 14:00에 고른 답 번호 */
  noon?: number;
  /** 저녁까지 끝남 */
  done?: true;
}

export const partyOf = (st: GameState): PartyState | undefined => st.bonds?.party;

/** 정각과의 차이(ms, 음수 = 먼저 누름) → 갈래와 초. */
export function timingOf(deltaMs: number, R: Rules): { t: Timing; sec: number } {
  const w = R.profile.midnight.exactMs;
  return { t: deltaMs < -w ? 'early' : deltaMs > w ? 'late' : 'exact', sec: Math.round(Math.abs(deltaMs) / 100) / 10 };
}

/** 그날 큰 일정(공연 · 방송 · 평가)이 있으면 14:00 장면은 건너뜀. */
export function bigDay(st: GameState): boolean {
  if (st.concert?.plan?.day === st.day) return true;
  if (openEval(st) || st.opening?.evals?.some((e) => e.day === st.day)) return true;
  if (st.checkpoint && !st.checkpoint.done && st.checkpoint.day === st.day) return true;
  if (st.activity?.stages.some((x) => x.day === st.day)) return true;
  const w = st.studio;
  return !!w && w.week === Math.floor(st.day / 7) && dayJobs(w, st.day % 7).some((j) => !!actMeta(j.task)?.stage);
}

/** 내일 생일이라 자정 톡을 열 멤버. */
function eveOf(st: GameState, R: Rules): { id: string; year: number } | null {
  if (st.opening?.stage === 'prologue' || st.opening?.stage === 'select') return null;
  const d = dateOf(st.day + 1, R);
  const id = birthdaysOn(d.month, d.date, st.members.map((m) => m.id)).find((x) => BIRTHDAY_CAST.includes(x));
  if (!id || st.bonds?.birthdays[id] === d.year) return null;
  const p = partyOf(st);
  return p && p.id === id && p.year === d.year ? null : { id, year: d.year };
}

/** 생일 당일, 자정에 보낸 멤버가 아직 팀에 있을 때의 상태. */
function today(st: GameState): PartyState | null {
  const p = partyOf(st);
  return p && p.day === st.day && p.sent && !p.done && st.members.some((m) => m.id === p.id) ? p : null;
}

/** 14:00 장면을 지금 열 수 있나(큰 일정이면 건너뜀). */
export const noonDue = (st: GameState): boolean => {
  const p = today(st);
  return !!p && p.noon === undefined && !bigDay(st);
};

/** 하루를 마치기 전에 보여 줄 장면. */
export function birthdayDue(st: GameState, R: Rules): Moment | null {
  if (st.phase === 'running') return null;
  if (today(st)) return noonDue(st) ? 'noon' : 'evening';
  return eveOf(st, R) ? 'eve' : null;
}

export function openBirthday(st: GameState, R: Rules, kind: Moment): boolean {
  if (kind === 'eve') {
    const next = eveOf(st, R);
    if (!next) return false;
    ensureBonds(st).party = { ...next, day: st.day + 1, open: 'eve' };
    return true;
  }
  const p = today(st);
  if (!p || (kind === 'noon' && !noonDue(st))) return false;
  p.open = kind;
  return true;
}

export function closeBirthday(st: GameState): void {
  const p = partyOf(st);
  if (p) p.open = null;
}

const effectsOf = (id: string): Effects => incidentDef('birthday')!.options.find((o) => o.id === id)!.effects ?? {};
/** 저녁에 더할 몫 = party − msg(기억 태그는 따로 올림). */
export function cakeEffects(): Effects {
  const party = effectsOf('party'), msg = effectsOf('msg'), out: Effects = {};
  for (const k of new Set([...Object.keys(party), ...Object.keys(msg)])) {
    const by = (party[k] ?? 0) - (msg[k] ?? 0);
    if (!k.startsWith('mem:') && by) out[k] = by;
  }
  return out;
}
export const cakeCost = (): number => -(cakeEffects()['co.balance'] ?? 0);
/** 케이크를 살 돈이 있는가. 없으면 「나머지 멤버가 준비했다」. */
export const canBuyCake = (st: GameState): boolean => st.company.balance >= cakeCost();

const eventId = (p: PartyState, part: string) => `birthday:${p.id}:${p.year}:${part}`;
const base = (st: GameState, p: PartyState, part: string) => ({ id: eventId(p, part), day: st.day, minute: st.minute, kind: 'birthday' });

/** 자정에 보냄: msg 효과 한 번. */
export function sendBirthday(st: GameState, R: Rules, t: Timing, sec: number): boolean {
  const p = partyOf(st);
  if (!p || p.open !== 'eve' || p.sent || p.slept || !st.members.some((m) => m.id === p.id)) return false;
  const rapport = st.rel.mgr[p.id]?.rapport ?? 0;
  applyEvent(st, buildEvent(st, base(st, p, 'msg'), effectsOf('msg'), { members: [p.id], scale: 1 }, R), R);
  p.sent = { t, sec, rapport };
  note(st, R, `BDAY/${p.id}.eve`, t, 'wait'); note(st, R, `BDAY/${p.id}.eve`);
  return true;
}

/** 「먼저 잘게」: 다음 날 예전 단톡 사건이 그대로 열림. */
export function sleepBirthday(st: GameState): void {
  const p = partyOf(st);
  if (p && !p.sent) { p.slept = true; p.open = null; note(st, RULES, `BDAY/${p.id}.eve`, 'sleep', 'wait'); note(st, RULES, `BDAY/${p.id}.eve`); }
}

export function pickNoon(st: GameState, i: number): boolean {
  const p = today(st);
  if (!p || p.open !== 'noon' || p.noon !== undefined) return false;
  p.noon = i;
  const at = st.company.debutDay != null && st.day >= st.company.debutDay ? 'after' : 'before';
  note(st, RULES, `BDAY/${p.id}.noon`, at + i, at); note(st, RULES, `BDAY/${p.id}.noon`);
  return true;
}

/** 사진첩 그림 id(ui/gallery-defs.ts와 같음). */
export const photoIdOf = (id: string, year: number, at: Moment) => `bday:${id}:${year}:${at}`;

/** 「사진첩에 넣기」: party와의 차이를 더하고 그날 사진을 남김. 한 번만. */
export function finishBirthday(st: GameState, R: Rules): boolean {
  const p = today(st);
  if (!p || p.open !== 'evening') return false;
  note(st, R, `BDAY/${p.id}.evening`);
  const eff = cakeEffects();
  if (!canBuyCake(st)) delete eff['co.balance'];
  const ev = buildEvent(st, base(st, p, 'cake'), eff, { members: [p.id], scale: 1 }, R);
  // 신뢰도는 지금 값에 따라 덜 오를 수 있어(DEC-159), 자정 전 값에서 party를 한 번에 받은 것과 같게 맞춤
  const rel = st.rel.mgr[p.id];
  for (const d of ev.deltas) if (rel && d.kind === 'mgr' && d.axis === 'rapport') {
    const was = p.sent!.rapport;
    const want = adjustRapport(R, was, effectsOf('party')['m.rapport'] ?? 0) - adjustRapport(R, was, effectsOf('msg')['m.rapport'] ?? 0);
    d.by = want / (adjustRapport(R, rel.rapport, 1) || 1);
  }
  applyEvent(st, ev, R);
  // 회사 기억 태그: 자정에 남긴 것을 party의 중요도로 올림(두 개가 되지 않게)
  for (const k of Object.keys(effectsOf('party'))) {
    const [head, tag, imp] = k.split(':');
    if (head !== 'mem') continue;
    const m = st.memories.find((x) => x.eventId === eventId(p, 'msg') && x.tag === tag);
    if (m) m.importance = Number(imp) as typeof m.importance;
  }
  const d = p.day * 1440;
  acquire(st, photoIdOf(p.id, p.year, 'eve'), d);
  if (p.noon !== undefined) acquire(st, photoIdOf(p.id, p.year, 'noon'), d + 14 * 60);
  acquire(st, photoIdOf(p.id, p.year, 'evening'), d + 20 * 60);
  p.done = true;
  return true;
}

/** 개발 도구: 다음 생일 전날 밤으로 옮기고 자정 톡을 엶. 생일이 없으면 false. */
export function devBirthday(st: GameState, R: Rules): boolean {
  for (let i = 0; i < R.profile.calendar.yearDays; i++) {
    const d = dateOf(st.day + i + 1, R);
    const id = birthdaysOn(d.month, d.date, st.members.map((m) => m.id)).find((x) => BIRTHDAY_CAST.includes(x));
    if (!id) continue;
    const b = ensureBonds(st);
    delete b.birthdays[id];
    delete b.party;
    st.day += i;
    st.phase = 'night';
    st.running = null;
    st.queue = [];
    return openBirthday(st, R, 'eve');
  }
  return false;
}
