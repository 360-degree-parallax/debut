// 11 개인 활동 판정층. 기존 제안 · 계약 · 정산(personal-settlement.ts)은 그대로 읽기만 하고, 그 위에서
// ① 일정 겹침 종류 ② 받기 · 거절 · 미루기 결과 ③ 노출 · 팀 부담 누적을 계산한다. 화면 · 브라우저 API 없음.
// 광고 · 드라마 횟수는 processed의 계약 기록에서 읽고(중복 저장 없음), 새로 저장하는 것은 화보 · 잡힌 일 · 누적 값뿐.
// 판정 함수는 순수. 상태를 바꾸는 것은 commitSolo 하나뿐이며 기존 흐름에서 부르지 않는다. 숫자는 rules.json soloCareer(가안).
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { windowOf } from './activity';
import type { GameState } from './model';
import { assignmentAt, offersFor } from './personal-settlement';

const C = rules.soloCareer;
const K = C.kinds.value;
const L = C.teamLoss.value;
export type SoloKind = keyof typeof K;
export type ConflictKind = 'fixed' | 'comeback_prep' | 'comeback_live' | 'booked';
export interface Conflict { day: number; kind: ConflictKind }
interface Mem { exposure: number; strain: number; day: number }
export interface SoloState {
  /** 화보 횟수(새 종류라 기존 기록이 없음) */
  shoots: Record<string, number>;
  /** 새로 잡은 개인 일(화보 포함, 겹침 판정용) */
  sched: { member: string; day: number; kind: SoloKind }[];
  /** 멤버별 누적: 값은 lastDay 기준, 읽을 때 감쇠 */
  mem: Record<string, Mem>;
}
export const ensureSolo = (s: GameState): SoloState => (s.soloCareer ??= { shoots: {}, sched: [], mem: {} });

/** 멤버별 지금까지 받은 일 횟수. 광고 · 드라마는 계약 기록(processed)에서, 화보는 soloCareer에서. */
export function soloCounts(s: GameState, member: string): { ads: number; shoots: number; dramas: number } {
  let ads = 0, dramas = 0;
  for (const k of s.processed) {
    const extra = k.startsWith('personal:extra:');
    if (!extra && !k.startsWith('personal:book:')) continue;
    const [, , month, who] = k.split(':');
    if (who !== member) continue;
    const id = offersFor(s, Number(month))[extra ? 1 : 0]?.id;
    if (id === K.advert) ads++;
    else if (id === K.drama) dramas++;
  }
  return { ads, shoots: s.soloCareer?.shoots[member] ?? 0, dramas };
}

/** 그 멤버가 그 날 비어 있지 않은 까닭들. 비면 겹침 없음. */
export function scheduleConflict(s: GameState, member: string, dates: number[], R: Rules = RULES): Conflict[] {
  const out: Conflict[] = [];
  const cal = s.calendar;
  for (const day of dates) {
    if (assignmentAt(s, day)?.member === member || s.soloCareer?.sched.some((x) => x.member === member && x.day === day)) out.push({ day, kind: 'booked' });
    if (cal) {
      const w = windowOf(day, cal, R);
      if (w.phase === 'live') out.push({ day, kind: 'comeback_live' });
      else if (w.phase === 'prep') out.push({ day, kind: 'comeback_prep' });
    }
    const mine = (it?: { members: string[] }) => !!it && (!it.members.length || it.members.includes(member));
    const sched = s.activity?.sched[day];
    const slots = s.hand?.day === day ? Object.values(s.hand.slots) : [];
    if (mine(sched?.am) || mine(sched?.pm) || slots.some((p) => p?.type === 'fixed' && mine(p))) out.push({ day, kind: 'fixed' });
  }
  return out;
}

export type SoloAction = 'take' | 'decline' | 'reschedule';
export interface SoloRequest { member: string; kind: SoloKind; dates: number[]; action: SoloAction; shift?: number }
export interface SoloResult {
  ok: boolean;
  reason?: 'booked' | 'shift_range' | 'still_conflict';
  conflicts: Conflict[];
  /** 받기: 팀 일정이 빠져 팀이 입는 손해(합) */
  teamLoss?: { opinion: number; motivation: number; dropped: number };
  /** 거절: 클라이언트(업무 id) 관계 변화 */
  client?: { task: string; by: number };
  /** 미루기: 옮긴 새 날짜 */
  dates?: number[];
}

export function chooseSolo(s: GameState, q: SoloRequest, R: Rules = RULES): SoloResult {
  const conflicts = scheduleConflict(s, q.member, q.dates, R);
  if (q.action === 'decline') return { ok: true, conflicts, client: { task: K[q.kind], by: C.declineClient.value } };
  if (q.action === 'take') {
    if (conflicts.some((c) => c.kind === 'booked')) return { ok: false, reason: 'booked', conflicts };
    const loss = { opinion: 0, motivation: 0, dropped: 0 };
    for (const c of conflicts) {
      const l = L[c.kind as Exclude<ConflictKind, 'booked'>];
      loss.opinion += l.opinion; loss.motivation += l.motivation; loss.dropped++;
    }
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

/** 받기 · 미루기 · 거절 결과를 누적 칸에 적는다(받기만 노출 · 부담이 쌓임). 기존 흐름에서 부르지 않음. */
export function commitSolo(s: GameState, q: SoloRequest, r: SoloResult): boolean {
  if (!r.ok) return false;
  if (q.action === 'decline') {
    const c = s.recog?.clients;
    if (r.client && c && c[r.client.task] !== undefined) c[r.client.task] = Math.max(0, c[r.client.task]! + r.client.by);
    return true;
  }
  const st = ensureSolo(s);
  const dates = r.dates ?? q.dates;
  if (q.action === 'take') {
    const m = memAt(s, q.member, s.day);
    const gain = (C.exposureGain.value as Record<string, number>)[K[q.kind]] ?? 0;
    st.mem[q.member] = { exposure: m.exposure + gain, strain: m.strain + (r.teamLoss?.dropped ?? 0) * C.strainGain.value, day: s.day };
    if (q.kind === 'shoot') st.shoots[q.member] = (st.shoots[q.member] ?? 0) + 1;
  }
  // 미루기는 날짜만 옮김(노출 · 부담은 받을 때 한 번만)
  if (q.kind === 'shoot') for (const d of dates) st.sched.push({ member: q.member, day: d, kind: q.kind });
  return true;
}
