// 11 개인 활동 판정층. 기존 제안 · 계약 · 정산(personal-settlement.ts)은 그대로 읽기만 하고, 그 위에서
// ① 일정 겹침 종류 ② 받기 · 거절 · 미루기 결과 ③ 노출 · 팀 부담 누적을 계산한다. 화면 · 브라우저 API 없음.
// 광고 · 드라마 횟수는 processed의 공개(published:personal:release:…) 기록에서 읽고(중복 저장 없음), 새로 저장하는 것은 화보 · 잡힌 일 · 누적 값뿐.
// 팀 고정 방송(활동 일정 · 컴백 준비 · 활동 · 고정 칸)과 겹치면 고르는 길은 「대체일 협의」 또는 「거절」뿐(불참 선택지 없음, 대체일이 없으면 거절만).
// 자유 연습과만 겹치면 「교체」 또는 「유지」. 노출 · 팀 부담 · 횟수는 실제 공개된 활동만 쌓음(잡아 둔 일 · 미공개는 안 셈).
// 판정 함수는 순수. 상태를 바꾸는 것은 commitSolo · releaseSolo · creditPublished뿐이며 기존 흐름에서 부르지 않는다. 숫자는 rules.json soloCareer(가안).
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { windowOf } from './activity';
import type { GameState } from './model';
import { assignmentAt } from './personal-settlement';

const C = rules.soloCareer;
const K = C.kinds.value;
const L = C.teamLoss.value;
export type SoloKind = keyof typeof K;
export type ConflictKind = 'fixed' | 'comeback_prep' | 'comeback_live' | 'booked' | 'practice';
/** 팀 고정 방송 · 이미 잡힌 일 = 불참으로 풀 수 없는 겹침. practice(자유 연습)만 교체 · 유지로 풂. */
export const isHard = (k: ConflictKind): boolean => k !== 'practice';
export interface Conflict { day: number; kind: ConflictKind }
interface Mem { exposure: number; strain: number; day: number }
export interface SoloState {
  /** 화보 횟수(새 종류라 기존 기록이 없음) */
  shoots: Record<string, number>;
  /** 새로 잡은 개인 일(화보 포함, 겹침 판정용) */
  sched: { member: string; day: number; kind: SoloKind; /** 받을 때 비워진 팀 일정 수(공개될 때 팀 부담으로 셈) */ dropped?: number; /** 실제 공개 · 마무리 뒤 true. 그 전에는 이력에 안 셈 */ released?: boolean }[];
  /** 이미 이력에 올린 공개 기록 키(광고 · 드라마 중복 집계 방지) */
  credited?: string[];
  /** 멤버별 누적: 값은 lastDay 기준, 읽을 때 감쇠 */
  mem: Record<string, Mem>;
}
export const ensureSolo = (s: GameState): SoloState => (s.soloCareer ??= { shoots: {}, sched: [], mem: {} });

/** 실제로 공개된 광고 · 드라마(project-release의 published 기록). 잡아 둔 일(book)은 안 셈. */
function publishedReleases(s: GameState): { key: string; due: number; job: string; member: string }[] {
  const out: { key: string; due: number; job: string; member: string }[] = [];
  for (const k of s.processed) {
    if (!k.startsWith('published:personal:release:')) continue;
    const [due, job, member] = k.slice('published:personal:release:'.length).split(':');
    if (job === K.advert || job === K.drama) out.push({ key: k, due: Number(due), job, member: member! });
  }
  return out;
}

/** 멤버별 지금까지 공개된 일 횟수. 광고 · 드라마는 계약 기록(processed)에서, 화보는 soloCareer에서. */
export function soloCounts(s: GameState, member: string): { ads: number; shoots: number; dramas: number } {
  let ads = 0, dramas = 0;
  for (const r of publishedReleases(s)) {
    if (r.member !== member) continue;
    if (r.job === K.advert) ads++;
    else if (r.job === K.drama) dramas++;
  }
  return { ads, shoots: s.soloCareer?.shoots[member] ?? 0, dramas };
}

/** 그 멤버가 그 날 비어 있지 않은 까닭들. 비면 겹침 없음. */
export function scheduleConflict(s: GameState, member: string, dates: number[], R: Rules = RULES): Conflict[] {
  const out: Conflict[] = [];
  if(s.concert?.plan&&dates.includes(s.concert.plan.day))out.push({day:s.concert.plan.day,kind:'booked'});
  const cal = s.calendar;
  for (const day of dates) {
    if ((member==='T01' && s.four?.ad?.status==='duo' && s.four.ad.shoot===day) || assignmentAt(s, day)?.member === member || s.soloCareer?.sched.some((x) => x.member === member && x.day === day)) out.push({ day, kind: 'booked' });
    if (cal) {
      const w = windowOf(day, cal, R);
      if (w.phase === 'live') out.push({ day, kind: 'comeback_live' });
      else if (w.phase === 'prep') out.push({ day, kind: 'comeback_prep' });
    }
    const mine = (it?: { members: string[] }) => !!it && (!it.members.length || it.members.includes(member));
    const sched = s.activity?.sched[day];
    const slots = s.hand?.day === day ? Object.values(s.hand.slots) : [];
    if (mine(sched?.am) || mine(sched?.pm) || slots.some((p) => p?.type === 'fixed' && mine(p))) out.push({ day, kind: 'fixed' });
    else if (slots.some((p) => p?.type === 'practice')) out.push({ day, kind: 'practice' });
  }
  return out;
}

/** take = 겹침 없이 받기 · negotiate = 대체일 협의(날짜 옮김) · decline = 거절 · swap = 자유 연습 교체 · keep = 자유 연습 유지(일은 못 받음) */
export type SoloAction = 'take' | 'negotiate' | 'decline' | 'swap' | 'keep';
export interface SoloRequest { member: string; kind: SoloKind; dates: number[]; action: SoloAction; /** negotiate: 며칠 뒤로 옮길지(altShifts 중 하나) */ shift?: number }
export interface SoloOptions {
  conflicts: Conflict[];
  /** 지금 내밀 수 있는 길. 고정 방송과 겹치면 negotiate(대체일이 있을 때만) · decline뿐. */
  choices: SoloAction[];
  /** 대체일 협의로 옮길 수 있는 일수(post.maxMoveDays 안, 옮긴 날 모두 비어 있는 것만) */
  altShifts: number[];
}
/** 이 제안에서 고를 수 있는 길과 대체일 후보. 화면은 choices에 있는 것만 보여준다(고정 방송 불참 선택지는 없음). */
export function soloOptions(s: GameState, q: Pick<SoloRequest, 'member' | 'dates'>, R: Rules = RULES): SoloOptions {
  const conflicts = scheduleConflict(s, q.member, q.dates, R);
  const altShifts: number[] = [];
  if (conflicts.length) for (let d = 1; d <= R.post.maxMoveDays; d++) if (!scheduleConflict(s, q.member, q.dates.map((x) => x + d), R).length) altShifts.push(d);
  const choices: SoloAction[] = !conflicts.length ? ['take', 'decline']
    : conflicts.some((c) => isHard(c.kind)) ? (altShifts.length ? ['negotiate', 'decline'] : ['decline'])
    : ['swap', 'keep'];
  return { conflicts, choices, altShifts };
}
export interface SoloResult {
  ok: boolean;
  reason?: 'booked' | 'not_offered' | 'shift_range' | 'still_conflict';
  conflicts: Conflict[];
  /** 받기 · 교체: 비워진 자유 연습이 팀에 주는 손해(합) */
  teamLoss?: { opinion: number; motivation: number; dropped: number };
  /** 명시적 거절: 클라이언트(업무 id) 관계 변화 */
  client?: { task: string; by: number };
  /** 대체일 협의: 옮긴 새 날짜 */
  dates?: number[];
}

export function chooseSolo(s: GameState, q: SoloRequest, R: Rules = RULES): SoloResult {
  const o = soloOptions(s, q, R);
  const conflicts = o.conflicts;
  if (!o.choices.includes(q.action)) return { ok: false, reason: q.action === 'take' && conflicts.some((c) => c.kind === 'booked') ? 'booked' : 'not_offered', conflicts };
  if (q.action === 'keep') return { ok: true, conflicts };
  if (q.action === 'decline') return { ok: true, conflicts, client: { task: K[q.kind], by: C.declineClient.value } };
  if (q.action === 'take') return { ok: true, conflicts, teamLoss: { opinion: 0, motivation: 0, dropped: 0 } };
  if (q.action === 'swap') {
    const loss = { opinion: 0, motivation: 0, dropped: 0 };
    for (const c of conflicts) { loss.opinion += L.practice.opinion; loss.motivation += L.practice.motivation; loss.dropped++; }
    return { ok: true, conflicts, teamLoss: loss };
  }
  const shift = q.shift ?? 0;
  if (!Number.isInteger(shift) || shift < 1 || shift > R.post.maxMoveDays) return { ok: false, reason: 'shift_range', conflicts };
  const dates = q.dates.map((d) => d + shift);
  const after = scheduleConflict(s, q.member, dates, R);
  return after.length ? { ok: false, reason: 'still_conflict', conflicts: after } : { ok: true, conflicts, dates };
}

const decayed = (v: number, from: number, to: number, half: number) => v * 0.5 ** (Math.max(0, to - from) / half);
const memAt = (s: GameState, member: string, day: number): Mem => {
  const m = s.soloCareer?.mem[member];
  const D = C.decay.value;
  return m ? { exposure: decayed(m.exposure, m.day, day, D.exposureHalfDays), strain: decayed(m.strain, m.day, day, D.strainHalfDays), day } : { exposure: 0, strain: 0, day };
};
export const exposureOf = (s: GameState, member: string, day = s.day) => memAt(s, member, day).exposure;
export const teamStrainOf = (s: GameState, member: string, day = s.day) => memAt(s, member, day).strain;

/** 고른 결과를 적는다. 받기 · 교체 · 협의는 일정만 잡아 둠(노출 · 팀 부담은 releaseSolo로 실제 공개될 때). 유지는 변경 없음, 명시적 거절만 클라이언트 관계에 반영. 기존 흐름에서 부르지 않음. */
export function commitSolo(s: GameState, q: SoloRequest, r: SoloResult): boolean {
  if (!r.ok) return false;
  if (q.action === 'keep') return true;
  if (q.action === 'decline') {
    const c = s.recog?.clients;
    if (r.client && c && c[r.client.task] !== undefined) c[r.client.task] = Math.max(0, c[r.client.task]! + r.client.by);
    return true;
  }
  const st = ensureSolo(s);
  for (const d of r.dates ?? q.dates) {
    if (st.sched.some((x) => x.member === q.member && x.day === d && x.kind === q.kind)) continue;
    st.sched.push({ member: q.member, day: d, kind: q.kind, dropped: r.teamLoss?.dropped ?? 0 });
  }
  return true;
}

/** 잡아 둔 일이 실제로 공개 · 마무리됐을 때 한 번만 이력(노출 · 팀 부담 · 화보 횟수)에 올림. 같은 일을 두 번 불러도 한 번. 맞는 일정이 없으면 false. */
export function releaseSolo(s: GameState, member: string, kind: SoloKind, day: number): boolean {
  const e = s.soloCareer?.sched.find((x) => x.member === member && x.kind === kind && x.day === day && !x.released);
  if (!e) return false;
  e.released = true;
  addHistory(s, member, kind, e.dropped ?? 0);
  if (kind === 'shoot') ensureSolo(s).shoots[member] = (s.soloCareer!.shoots[member] ?? 0) + 1;
  return true;
}
function addHistory(s: GameState, member: string, kind: SoloKind, dropped: number): void {
  const st = ensureSolo(s);
  const m = memAt(s, member, s.day);
  const gain = (C.exposureGain.value as Record<string, number>)[K[kind]] ?? 0;
  st.mem[member] = { exposure: m.exposure + gain, strain: m.strain + dropped * C.strainGain.value, day: s.day };
}
/** 이미 공개된 광고 · 드라마(published 기록)를 노출에 한 번씩만 올림. 하루 한 번 불러도 되고 여러 번 불러도 중복 없음. 올린 개수를 돌려줌. */
export function creditPublished(s: GameState): number {
  let n = 0;
  for (const r of publishedReleases(s)) {
    if (s.soloCareer?.credited?.includes(r.key)) continue;
    const st = ensureSolo(s);
    (st.credited ??= []).push(r.key);
    addHistory(s, r.member, r.job === K.drama ? 'drama' : 'advert', 0);
    n++;
  }
  return n;
}
