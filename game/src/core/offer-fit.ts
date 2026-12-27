// POST 「이번 주에 넣어 보기」(기획 #370 M1): 받은 촬영 제안 한 건을 이번 주에 넣는 실제 안을 최대 두 개(빈 시간 · 가장 적게 옮기기) 견준다.
// 새 자리를 만들지 않는다: 오늘은 post.planOffer · applyPlan, 금요일 여유 칸은 post-book.bookSlots가 허락한 것만. 확정도 sendReply · bookOffer가 한다.
// 보기만 해서는 아무것도 바뀌지 않는다(돈 · 난수 · 일정 · 할 일 · 단골). 화면 · 브라우저 API 없음. 숨김 값은 읽지 않는다.
import { note } from './story-mark';
import { calOf, weekday } from './calendar';
import { cashFlow } from './cash-flow';
import type { Fixture, Rules } from './config';
import { cardOf } from './hand';
import type { GameState } from './model';
import { applyPlan, bookedUids, minutesText, offerCards, planOffer, sendReply, PT, type DayName, type MoveOpt } from './post';
import { bookOffer, bookSlots } from './post-book';
import { draft, issue, jobCost, participants, proposals, type Job, type StudioState } from './studio';
import { pending } from './studio-scenes';
import { taskDef, taskMinutes } from './tasks';
import { bundle, dayJobs, jobName, timetable, type Half } from './week-grid';
import { editCost } from './week-plan';

const FIRST_TEAM = ['T01', 'T02', 'T03', 'T20'];

export interface FitRow { time: string; name: string; who: string[]; everyone: boolean; length: string; tag: 'kept' | 'new' | 'out' | 'in' }
export interface FitDay { day: number; rows: FitRow[] }
export interface FitOption {
  key: string;
  kind: 'empty' | 'move';
  via: { by: 'reply'; move: MoveOpt | null } | { by: 'book' };
  day: number;
  half: Half;
  /** 바뀌는 날만. 왼쪽 = 원래, 오른쪽 = 바뀐 뒤 */
  before: FitDay[];
  after: FitDay[];
  moved: { name: string; from: number; to: number; who: string[]; everyone: boolean } | null;
  /** 옮기면 오늘 지킬 수 없는, 멤버가 이미 부탁한 일 */
  lost: { who: string; name: string }[];
  /** 옮겨서 생기는 영향(의욕 · 위약금). 기존 편집 규칙이 만드는 글 그대로, 없으면 '' */
  change: string;
  /** 확정할 때 바로 나가는 돈(위약금 등) */
  fee: number;
  /** 이 일을 하는 날 나가는 돈 */
  cost: number;
  /** 이번 주 끝까지 확인된 지출을 다 뺐을 때 남는 돈. 출연료는 넣지 않음 */
  floor: number;
}
export interface Fit {
  uid: string;
  balance: number;
  /** 그대로 두었을 때 이번 주 끝에 남는 돈(출연료 제외) */
  keepFloor: number;
  options: FitOption[];
  /** 안이 하나도 없을 때 막힌 첫 이유 */
  blocked: { why: 'money' | 'time'; text: string } | null;
}

/** 이 제안에 비교 화면을 붙이나: 답을 기다리는 촬영 · 다섯째 주부터 · 첫 팀 네 명이 다 있을 때. */
export function fitOpen(s: GameState, R: Rules, uid: string): boolean {
  const card = offerCards(s).find((c) => c.uid === uid);
  if (!card || !R.post.fit.tasks.includes(card.task) || s.day < R.post.fit.firstDay) return false;
  if (!FIRST_TEAM.every((id) => s.members.some((m) => m.id === id))) return false;
  const st = s.post?.cases[uid]?.status;
  if (st === 'booked' || st === 'declined' || bookedUids(s).has(uid)) return false;
  // 주간 일정에서 이미 이번 주 칸에 넣은 제안
  const w = s.studio;
  return !w || w.week !== Math.floor(s.day / 7) || ![...Object.values(w.calendar), ...Object.values(w.afternoons ?? {})].some((j) => j?.card === uid);
}

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function crew(s: GameState, j: Job): { who: string[]; everyone: boolean } {
  const ids = [...new Set(bundle(j).flatMap((x) => participants(s, x)))];
  return { who: ids.map((id) => s.members.find((m) => m.id === id)?.name ?? '').filter(Boolean), everyone: ids.length > 1 && s.members.every((m) => ids.includes(m.id)) };
}
function rowsOf(s: GameState, R: Rules, jobs: Job[], day: number, tag: (j: Job) => FitRow['tag']): FitDay {
  const base = day === s.day ? s.minute : R.dayStartMinute;
  return { day, rows: timetable(jobs, R).map(({ job, start }) => ({ time: clock(base + start), name: jobName(job), ...crew(s, job), length: minutesText(taskMinutes(job)), tag: tag(job) })) };
}
/** 이번 주 끝까지 확인된 지출(고정비 · 잡아 둔 일정 비용)을 다 뺀 돈. 이미 낸 것과 예상 출연료는 넣지 않음. */
function floorOf(s: GameState, R: Rules, w: StudioState, fee: number): number {
  return cashFlow({ ...s, studio: w }, R).remaining - fee;
}
/** 옮기면 안 되는 일: 휴가 · 회사 일 · 매니저가 보기로 한 연습 · 고정한 칸. (들어온 제안 카드는 planOffer가 이미 뺌) */
function fixedJob(s: GameState, R: Rules, w: StudioState, index: number): boolean {
  const j = w.jobs[index]!;
  const half = timetable(w.jobs, R)[index]!.half;
  return !!j.watch || j.task === 'care_leave' || bundle(j).some((x) => taskDef(x.task)?.area === '회사') || !!w.pinned?.includes(`${s.day % 7}-${half}`);
}
function lostAsk(s: GameState, w: StudioState, j: Job): FitOption['lost'] {
  const p = pending(w);
  if (!p) return [];
  return bundle(j).filter((x) => x.members.includes(p.id) && (x.task === 'care_talk' || (x.task === 'train_solo' && x.approach === p.mode)))
    .map((x) => ({ who: s.members.find((m) => m.id === p.id)?.name ?? '', name: jobName(x) })).filter((x) => x.who);
}

function todayOption(s: GameState, R: Rules, uid: string, move: MoveOpt | null): FitOption | { error: string } {
  const a = applyPlan(s, R, uid, move);
  if ('error' in a) return a;
  const w = draft(s, R), edit = editCost(s, w, a.next, R);
  const job = a.next.jobs.find((j) => j.card === uid)!;
  const row = timetable(a.next.jobs, R).find((r) => r.job.card === uid)!;
  const mv = move ? w.jobs[move.jobIndex]! : null, to = move?.day ?? 0, cost = jobCost(s, job, R);
  const before = [rowsOf(s, R, w.jobs, s.day, (j) => (j === mv ? 'out' : 'kept'))];
  const after = [rowsOf(s, R, a.next.jobs, s.day, (j) => (j.card === uid ? 'new' : 'kept'))];
  if (mv) {
    before.push({ day: to, rows: [] });
    after.push(rowsOf(s, R, dayJobs(a.next, to % 7), to, () => 'in'));
  }
  const floor = floorOf(s, R, a.next, edit.fee);
  return {
    key: ['reply', s.day, row.half, move?.jobIndex ?? '-', to, edit.fee, cost, floor].join(':'), kind: mv ? 'move' : 'empty', via: { by: 'reply', move },
    day: s.day, half: row.half, before, after, moved: mv && move ? { name: jobName(mv), from: s.day, to, ...crew(s, mv) } : null,
    lost: mv ? lostAsk(s, w, mv) : [], change: edit.text, fee: edit.fee, cost, floor,
  };
}
function fridayOption(s: GameState, R: Rules, uid: string): FitOption | null {
  const slot = bookSlots(s, R, uid).find((x) => x.id === 'fr');
  const job = proposals(s, R).find((p) => p.job.card === uid)?.job;
  if (!slot || !job) return null;
  const w = draft(s, R), entry: Job = { ...job, half: 'am' }, cost = jobCost(s, job, R);
  const floor = floorOf(s, R, { ...w, calendar: { ...w.calendar, [slot.day % 7]: entry } }, 0);
  return {
    key: ['book', slot.day, 'am', cost, floor].join(':'), kind: 'empty', via: { by: 'book' }, day: slot.day, half: 'am',
    before: [{ day: slot.day, rows: [] }], after: [rowsOf(s, R, [entry], slot.day, () => 'new')], moved: null, lost: [], change: '', fee: 0, cost, floor,
  };
}

/** 이번 주에 넣는 안. 빈 시간 하나 · 옮기기 하나(동률은 비용 → 이른 날 → 원래 순서). 붙일 수 없는 제안이면 null. */
export function fitOffer(s: GameState, R: Rules, uid: string): Fit | null {
  if (!fitOpen(s, R, uid)) return null;
  const plan = planOffer(s, R, uid);
  const errors: string[] = [];
  const empty: FitOption[] = [], moves: FitOption[] = [];
  const put = (list: FitOption[], o: FitOption | { error: string } | null) => { if (!o) return; if ('error' in o) errors.push(o.error); else list.push(o); };
  if (plan.state === 'ok' && !plan.conflict) put(empty, todayOption(s, R, uid, null));
  if (plan.state === 'ok' && plan.conflict) for (const m of plan.moves) if (!m.split && !fixedJob(s, R, plan.w!, m.jobIndex)) put(moves, todayOption(s, R, uid, m));
  put(empty, fridayOption(s, R, uid));
  const best = (list: FitOption[]) => [...list].sort((a, b) => a.fee - b.fee || (a.moved?.to ?? a.day) - (b.moved?.to ?? b.day))[0];
  const options = [best(empty), best(moves)].filter((x): x is FitOption => !!x);
  const base = draft(s, R);
  const fit: Fit = { uid, balance: s.company.balance, keepFloor: floorOf(s, R, base, 0), options, blocked: null };
  if (options.length) return fit;
  const cost = plan.job ? jobCost(s, plan.job, R) : 0;
  const money = cost > 0 && s.company.balance - cost < R.support.minBalance;
  fit.blocked = money
    ? { why: 'money', text: issue(s, { ...base, jobs: [plan.job!] }, R) || PT.adjust.none }
    : { why: 'time', text: errors[0] || (plan.state === 'blocked' ? PT.detail.blocked : plan.hard) || PT.fit.noTime };
  return fit;
}

/** 화보 촬영 제안의 메일 글(다섯째 주부터 · 첫 팀). 그 밖의 제안은 null = 늘 쓰던 글. */
export function offerMail(s: GameState, R: Rules, uid: string, reason: string): string | null {
  const day = s.post?.cases[uid]?.day ?? cardOf(s, uid)?.day ?? -1;
  return reason === PT.fit.mailFor && day >= R.post.fit.firstDay && FIRST_TEAM.every((id) => s.members.some((m) => m.id === id)) ? PT.fit.mail : null;
}
/** 거절 글: 이번 주에 정말 넣을 시간이 없었을 때와 그 밖. 비교 화면이 붙는 제안이 아니면 undefined = 늘 쓰던 글. */
export function declineText(s: GameState, R: Rules, uid: string): string | undefined {
  const fit = fitOffer(s, R, uid);
  return fit ? (fit.blocked?.why === 'time' ? PT.fit.declineFull : PT.fit.decline) : undefined;
}

export type FitDone = { ok: true; day: number } | { ok: false; error: string };
/** 확정. 그 사이 일정 · 비용 · 기한이 바뀌었으면 아무것도 고치지 않고 이유만 돌려준다(화면이 다시 계산). */
export function confirmFit(s: GameState, R: Rules, uid: string, key: string, when: string, dn?: DayName): FitDone {
  const o = fitOffer(s, R, uid)?.options.find((x) => x.key === key);
  if (!o) {
    const now = fitOffer(s, R, uid);
    if (!now) return { ok: false, error: PT.detail.gone };
    // 자리는 그대로인데 돈만 바뀌었으면 바뀜 안내, 자리가 먼저 찼으면 다시 찾았다는 안내
    const place = (k: string) => k.split(':').slice(0, k.startsWith('book') ? 3 : 5).join(':');
    return { ok: false, error: !now.options.length ? now.blocked!.text : now.options.some((x) => place(x.key) === place(key)) ? PT.fit.changed : PT.fit.taken };
  }
  if (o.via.by === 'book') {
    const booked = bookOffer(s, R, uid, 'fr', proposals(s, R).find((p) => p.job.card === uid)!.job.approach, when);
    if (booked.ok) { note(s, R, 'POST/offer', 'empty', 'fit'); note(s, R, 'POST/offer'); }
    return booked;
  }
  const r = sendReply(s, R, uid, { kind: 'accept', move: o.via.move }, dn);
  if (!r.ok) return r;
  note(s, R, 'POST/offer', o.kind === 'move' ? 'shift' : 'empty', 'fit');
  return { ok: true, day: o.day };
}
/** 화면에 쓰는 요일 번호(월 = 0). */
export const fitWeekday = (s: GameState, F: Fixture, day: number) => weekday(day, calOf(s, F));
