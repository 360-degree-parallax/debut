import {syncContacts} from './contact-queue';
import {prepBlock,prepName} from "./ending";
import { bundle, timetable as weekTimes } from './week-grid';
import { afterJoint, postLock } from './first-week08';
import {personalDay,editCost,saveEdit} from './week-plan';
// POST(메일) 화면의 엔진 값: 메일함 목록(건 ID로 묶음) · 제안 상세 정산 · 일정 조정(기존 시간표와 같은 제안 UID로 연결) · 회신 적용(검사 → 한 번에 바꿈).
// 화면 · 브라우저 API 없음. 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률 · 대표 신임 숫자 · 대표 성향)은 읽지 않는다.
// 예시 숫자 · 이름 · 시간을 쓰지 않는다: 값은 모두 실제 상태(손패 카드 · 주간표 · 회사 정산 미리 보기 · 받은편지)에서 나온다.
import ui from '../../data/post-ui.json';
import { RULES, type Rules } from './config';
import { mailMeta, reviewMail } from './feed';
import { cardOf, cardTitle } from './hand';
import { incidentDef } from './incidents';
import type { GameState, HandCard, Message, PostCase, PostReply } from './model';
import { settleOf } from './offer-card';
import { ensurePost, noteCard } from './post-state';
import { markAsk } from './shoot-partner';
import { hasChoiceFx, note } from './story-mark';
import { signed, signedRange, type Settle } from './settle-fmt';
import { available, dilemma, draft, issue, fitIn, participants, proposals, route, studioDay, type Job, type StudioState } from './studio';
import { taskDef, taskMinutes } from './tasks';
import { addTodo, finishTodo } from './todo';
import { render } from '../text/josa';

export const PT = ui;
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl.replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? (id === 'system' ? PT.sender.system : '');
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const endOfDay = (day: number) => day * 1440 + 1439;
const clip = (t: string, n = 28) => { const f = t.trim().split(/(?<=[.!?])\s/)[0] ?? ''; return f.length > n ? `${f.slice(0, n - 1)}…` : f; };

/** 날 번호 → 글(「DAY n」 또는 화면이 넣어 준 요일 글). */
export type DayName = (day: number) => string;
export const plainDay: DayName = (d) => fill(PT.time.dayN, { n: String(d + 1) });
/** 마감 글: 오늘까지 · 내일까지 · DAY n까지. */
export function untilText(s: GameState, day: number, dn: DayName = plainDay): string {
  const d = day <= s.day ? PT.time.today : day === s.day + 1 ? PT.time.tomorrow : dn(day);
  return fill(PT.time.until, { 날: d });
}
/** 소요 시간 글(30분 · 3시간 · 1시간 30분). */
export function minutesText(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? fill(PT.time.hourMin, { n: String(h), m: String(m) }) : h ? fill(PT.time.hour, { n: String(h) }) : fill(PT.time.min, { n: String(m) });
}

// ── 메일함 목록 ────────────────────────────────────────────
export type PostKind = 'offer' | 'incident' | 'note' | 'casting';
export type PostRowState = 'need' | 'hold' | 'booked' | 'done' | 'declined' | 'expired' | 'info';
export type SenderKind = 'company' | 'outside' | 'member' | 'system';
export interface PostRow {
  /** 건 ID: 제안 = 손패 카드 uid · 사건 메일 = inc:사건 uid · 검수 요청 = rv:검수 uid · 그 밖 = msg:메일 id */
  id: string;
  kind: PostKind;
  title: string;
  senderKind: SenderKind;
  senderName: string;
  /** 멤버가 보낸 것이면 그 멤버 id(작은 얼굴 표시용) */
  face: string | null;
  state: PostRowState;
  /** 회신 필요 = 아직 답해야 함(보류 포함) / 처리 완료 = 그 밖 */
  bucket: 'need' | 'done';
  at: number;
  /** 기한(절대 게임 분). 답 필요일 때만 */
  deadline: number | null;
  unread: boolean;
  summary: string;
  msgs: string[];
}

/** 일정(오늘 칸 · 큐 · 진행 중)에 이미 들어간 제안 카드 uid. */
export function bookedUids(s: GameState): Set<string> {
  const out = new Set<string>();
  for (const j of s.studio?.jobs ?? []) if (j.card) out.add(j.card);
  for (const q of s.queue) if (q.card) out.add(q.card);
  if (s.running?.order.card) out.add(s.running.order.card);
  return out;
}

/** 메일함에 보이는 제안 카드(기회형 = 바깥에서 들어온 제안). */
const isOffer = (c: HandCard) => c.kind === 'chance' && !c.follow && !c.song;
export const offerCards = (s: GameState): HandCard[] => postLock(s) ? [] : (s.hand?.cards ?? []).filter((c) => isOffer(c) && c.expires >= s.day);

function senderOf(task: string): { kind: SenderKind; name: string } {
  const area = taskDef(task)?.area ?? '';
  const name = (PT.sender.area as Record<string, string>)[area] ?? PT.sender.default;
  return { kind: area === '회사' ? 'company' : 'outside', name };
}

/** 제안 한 건(기록 또는 살아 있는 카드)의 합친 값. 기록이 없으면 카드에서. */
interface OfferSrc { uid: string; task: string; title: string; members: string[]; reason: string; day: number; expires: number; rec: PostCase | undefined; card: HandCard | undefined }
function offerSources(s: GameState): OfferSrc[] {
  if (postLock(s)) return [];
  const recs = s.post?.cases ?? {};
  const out = new Map<string, OfferSrc>();
  for (const c of offerCards(s)) out.set(c.uid, { uid: c.uid, task: c.task, title: cardTitle(c), members: c.members, reason: c.reason, day: c.day, expires: c.expires, rec: recs[c.uid], card: c });
  for (const r of Object.values(recs)) if (!out.has(r.uid)) out.set(r.uid, { uid: r.uid, task: r.task, title: r.title, members: r.members, reason: r.reason, day: r.day, expires: r.expires, rec: r, card: undefined });
  return [...out.values()];
}

export function offerState(s: GameState, o: Pick<OfferSrc, 'uid' | 'expires' | 'rec' | 'card'>, booked = bookedUids(s)): PostRowState {
  const st = o.rec?.status;
  if (st === 'declined') return 'declined';
  if (st === 'booked' || booked.has(o.uid)) return 'booked';
  if (!o.card || o.expires < s.day) return 'expired';
  return st === 'hold' ? 'hold' : 'need';
}

function offerRow(s: GameState, R: Rules, o: OfferSrc, booked: Set<string>, dn: DayName): PostRow {
  const state = offerState(s, o, booked);
  const snd = senderOf(o.task);
  const mins = taskMinutes({ task: o.task, approach: o.card ? (proposals(s, R).find((p) => p.job.card === o.uid)?.job.approach ?? '') : '' });
  const need = state === 'need' || state === 'hold';
  const summary = need ? `${untilText(s, o.expires, dn)} · ${minutesText(mins)}` : state === 'booked' ? `${PT.state.booked} · ${minutesText(mins)}` : state === 'expired' ? PT.state.expired : PT.state.declined;
  return {
    id: o.uid, kind: 'offer', title: o.title, senderKind: snd.kind, senderName: snd.name, face: null, state, bucket: need ? 'need' : 'done',
    at: o.day * 1440 + R.dayStartMinute, deadline: need ? endOfDay(o.expires) : null, unread: !o.rec?.read && need, summary, msgs: [],
  };
}

/** 받은편지(메일 · 알림 채널)를 건 ID로 묶은 행: 사건 메일은 사건 uid, 검수 요청은 검수 uid, 나머지는 한 통이 한 건. */
function mailRows(s: GameState, R: Rules, dn: DayName): PostRow[] {
  const groups = new Map<string, Message[]>();
  const msgs = s.inbox.filter((m) => m.channel === 'mail' || m.channel === 'system').slice(-80);
  for (const m of msgs) {
    if (reviewMail(s, m)) continue; // DEC-200: 검수 요청은 PULSE에서만
    const id = m.incident ? `inc:${m.incident}` : `msg:${m.id}`;
    groups.set(id, [...(groups.get(id) ?? []), m]);
  }
  const rows: PostRow[] = [];
  for (const [id, ms] of groups) {
    const last = ms[ms.length - 1]!;
    const first = ms[0]!;
    const meta = mailMeta(s, last);
    const inc = last.incident ? s.incidents.find((i) => i.uid === last.incident) : undefined;
    const def = inc ? incidentDef(inc.id) : undefined;
    const kind: PostKind = inc ? 'incident' : 'note';
    const personal=last.id.startsWith('personal:')?s.feed?.personal?.private[last.id.slice(9)]:undefined;
    const state: PostRowState = personal?(personal.answer!==undefined?'done':personal.day===s.day?'need':'expired'):meta.answer === 'need' ? 'need' : meta.answer === 'done' ? 'done' : meta.answer === 'expired' ? 'expired' : 'info';
    const deadline = personal&&state==='need'?endOfDay(personal.day):state === 'need' ? (meta.deadline ?? null) : null;
    const isMember = s.members.some((m) => m.id === last.from);
    const title = last.id.startsWith('story:')?first.text.split('\n')[0]!:personal?PT.row.review+' · '+clip(last.text,18):def?.title ?? clip(first.text);
    const at = last.day * 1440 + last.minute;
    const summary = last.id.startsWith('story:')?clip(last.text.split('\n')[1]??'',24):state === 'need' ? (deadline !== null ? untilText(s, Math.floor(deadline / 1440), dn) : PT.state.need) : state === 'expired' ? PT.state.expired : state === 'done' ? PT.state.done : clip(last.text, 24);
    rows.push({
      id, kind, title, senderKind: isMember ? 'member' : 'system', senderName: nameOf(s, last.from) || PT.sender.system, face: isMember ? last.from : null,
      state, bucket: state === 'need' ? 'need' : 'done', at, deadline, unread: ms.some((m) => !m.read), summary, msgs: ms.map((m) => m.id),
    });
  }
  return rows;
}

/** DEC-220 섭외 메일: 다음 달 개인 활동 제안 한 건 = 한 통. 규칙은 core/personal-settlement.ts 그대로. */
export const castingId = (month: number, extra: boolean) => `cast:${month}:${extra ? 1 : 0}`;
function castingRows(s: GameState, dn: DayName): PostRow[] {
  const mail = castingMail(s);
  if (!mail) return [];
  return mail.offers.flatMap((offer, i): PostRow[] => {
    const extra = i === 1, month = mail.rep.month, id = castingId(month, extra);
    const booked = bookedMember(s, month, extra);
    const state: PostRowState = booked ? 'booked' : mail.open ? 'need' : 'expired';
    const summary = state === 'need' ? untilText(s, mail.until, dn) : state === 'booked' ? PT.state.booked : PT.state.expired;
    return [{ id, kind: 'casting', title: offer.title, senderKind: 'outside', senderName: castingBrief(s, month, offer.id).client, face: null,
      state, bucket: state === 'need' ? 'need' : 'done', at: mail.rep.day * 1440 + 1439, deadline: state === 'need' ? endOfDay(mail.until) : null,
      unread: state === 'need' && !s.processed.includes('castRead:' + id), summary, msgs: [] }];
  });
}

/** 메일함 전체 행(필터 · 정렬 전). 처리 끝난 건은 doneKeepDays보다 오래되면 뺌. */
import {questionRow} from './call-work';
import {castingMail, bookedMember} from './personal-settlement';
import {castingBrief} from './project-casting';
export function postRows(s:GameState,R:Rules,dn:DayName=plainDay):PostRow[]{
  const q=s.chat?.delivery;
  return rawPostRows(s,R,dn).flatMap(r=>{
    const at=q?.day===s.day?q.slots[r.id]:undefined;
    if(at===undefined||r.state!=='info')return [r];
    return s.phase==='night'||at<=s.day*1440+s.minute?[{...r,at}]:[];
  });
}
export function rawPostRows(s: GameState, R: Rules, dn: DayName = plainDay): PostRow[] {
  if (postLock(s)) return [];
  const booked = bookedUids(s);
  const rows = [...offerSources(s).map((o) => offerRow(s, R, o, booked, dn)), ...castingRows(s, dn), ...mailRows(s, R, dn)];
  const question=questionRow(s);
  if(question)rows.push(question);
  const keep = R.post.doneKeepDays;
  return rows.filter((r) => r.bucket === 'need' || r.unread || s.day - Math.floor(r.at / 1440) <= keep);
}

export type PostFilter = 'all' | 'need' | 'done';
/** 회신 필요는 기한이 가까운 것부터, 나머지는 최신순. 전체 = 회신 필요(기한 순) → 나머지(최신순). */
export function sortRows(rows: PostRow[]): PostRow[] {
  const need = rows.filter((r) => r.bucket === 'need').sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity) || b.at - a.at);
  const rest = rows.filter((r) => r.bucket !== 'need').sort((a, b) => b.at - a.at);
  return [...need, ...rest];
}
export function filterRows(rows: PostRow[], f: PostFilter, query = ''): PostRow[] {
  const q = query.trim();
  const hit = (r: PostRow) => !q || `${r.title} ${r.senderName} ${r.summary}`.includes(q);
  return sortRows(rows.filter((r) => hit(r) && (f === 'all' || r.bucket === f)));
}

/** 같은 날 마감하는 회신 필요 건(UX-07). 2건 이상인 날만. 묶어서 보여 줄 뿐, 수락 · 보류 · 거절은 건마다 따로 한다(일괄 처리 없음). */
export interface DeadlineGroup { day: number; ids: string[] }
export function deadlineGroups(rows: PostRow[]): DeadlineGroup[] {
  const by = new Map<number, string[]>();
  for (const r of sortRows(rows)) {
    if (r.bucket !== 'need' || r.deadline === null) continue;
    const d = Math.floor(r.deadline / 1440);
    by.set(d, [...(by.get(d) ?? []), r.id]);
  }
  return [...by].filter(([, ids]) => ids.length > 1).map(([day, ids]) => ({ day, ids }));
}

/** 하단 POST 탭 배지: 회신 필요(보류 포함) 건 수 = 행동, 없고 안 읽은 건이 있으면 점. 같은 제안은 한 번만 센다. */
export function postCounts(s: GameState, R: Rules): { action: number; info: number } {
  const rows = postRows(s, R);
  return { action: rows.filter((r) => r.bucket === 'need').length, info: rows.filter((r) => r.bucket !== 'need' && r.unread).length };
}

/** 건을 열었다(읽음). 열람과 처리는 따로 — 읽어도 회신 필요는 그대로. */
export function markRowRead(s: GameState, row: Pick<PostRow, 'id' | 'kind' | 'msgs'>): void {
  if (row.kind === 'offer') {
    const c = cardOf(s, row.id);
    if (c) noteCard(s, c, cardTitle(c));
    const rec = s.post?.cases[row.id];
    if (rec) rec.read = true;
    return;
  }
  if (row.kind === 'casting') { if (!s.processed.includes('castRead:' + row.id)) s.processed.push('castRead:' + row.id); return; }
  for (const m of s.inbox) if (row.msgs.includes(m.id)) m.read = true;
}

/** 새로 보이는 제안 카드를 기록으로 옮기고 · 사라진 카드의 상태를 정리해야 하나(화면이 effect에서 부름). */
export function needsSync(s: GameState): boolean {
  if (postLock(s)) return false;
  const booked = bookedUids(s);
  const live = new Set(offerCards(s).map((c) => c.uid));
  if ([...live].some((u) => !s.post?.cases[u])) return true;
  return Object.values(s.post?.cases ?? {}).some((r) => (r.status === 'open' || r.status === 'hold') && (booked.has(r.uid) || !live.has(r.uid)));
}
export function syncPost(s: GameState): boolean {
  if (!needsSync(s)) return false;
  const booked = bookedUids(s);
  for (const c of offerCards(s)) noteCard(s, c, cardTitle(c));
  markAsk(s);
  const live = new Set(offerCards(s).map((c) => c.uid));
  for (const r of Object.values(ensurePost(s).cases)) {
    if (r.status !== 'open' && r.status !== 'hold') continue;
    if (booked.has(r.uid)) r.status = 'booked';
    else if (!live.has(r.uid)) { r.status = 'expired'; finishTodo(s, `post:${r.uid}`); }
  }
  syncContacts(s);
  return true;
}

// ── 제안 상세: 정산 ────────────────────────────────────────
export type Tone = 'pos' | 'neg' | 'zero' | 'mixed';
export interface SettleLines {
  /** 수입(빨강 +) · 지출(파랑 −) · 예상 순수입(가장 크게). 없으면 null */
  income: string | null;
  cost: string | null;
  net: { text: string; tone: Tone } | null;
  /** 줄이 하나도 없을 때(정산 미정 · 비용 없음) 한 줄 */
  note: string | null;
}
/** Settle(offer-card.settleOf) 값을 줄로. 미확정 범위와 비용은 이미 순수입에 들어 있어 따로 더하지 않는다. */
export function settleLines(st: Settle): SettleLines {
  if (st.kind === 'unknown') return { income: null, cost: null, net: null, note: PT.detail.unknown };
  if (st.kind === 'none') return { income: null, cost: null, net: null, note: PT.detail.none };
  const income = st.inHi > 0 ? (st.inLo === st.inHi ? signed(st.inHi) : signedRange(st.inLo, st.inHi)) : null;
  const cost = st.cost > 0 ? signed(-st.cost) : null;
  if (st.kind === 'range') return { income, cost, net: { text: signedRange(st.netLo, st.netHi), tone: 'mixed' }, note: null };
  return { income, cost, net: { text: signed(st.netHi), tone: st.netHi > 0 ? 'pos' : st.netHi < 0 ? 'neg' : 'zero' }, note: null };
}

export interface OfferDetail {
  uid: string; title: string; reason: string; state: PostRowState;
  senderName: string; senderKind: SenderKind;
  deadlineText: string; expires: number;
  job: Job | null; minutes: number; start: string | null;
  who: string[]; everyone: boolean;
  settle: SettleLines | null;
  task: string;
  history: PostReply[];
  read: boolean;
}
export function offerDetail(s: GameState, R: Rules, uid: string, dn: DayName = plainDay): OfferDetail | null {
  const o = offerSources(s).find((x) => x.uid === uid);
  if (!o) return null;
  const state = offerState(s, o);
  const job = proposals(s, R).find((p) => p.job.card === uid)?.job ?? null;
  const ids = job ? participants(s, job) : o.members;
  const everyone = !!job && ids.length > 1 && ids.length >= s.members.length && s.members.every((m) => ids.includes(m.id));
  const snd = senderOf(o.task);
  const minutes = job ? taskMinutes(job) : taskMinutes({ task: o.task, approach: '' });
  const history: PostReply[] = [{ kind: 'inquiry', day: o.day, minute: R.dayStartMinute, text: fill(PT.reply.inquiry, { 제목: o.title }) }, ...(o.rec?.replies ?? [])];
  return {
    uid, title: o.title, reason: o.reason, state, senderName: snd.name, senderKind: snd.kind, deadlineText: untilText(s, o.expires, dn), expires: o.expires,
    job, minutes, start: null, who: ids.map((id) => nameOf(s, id)).filter(Boolean), everyone, settle: job ? settleLines(settleOf(s, job, R)) : null, task: o.task,
    history, read: !!o.rec?.read,
  };
}
/** 건 상세의 그림 배경 후보를 고르는 데 쓰는 업무 이름. */
export const taskName = (task: string) => taskDef(task)?.name ?? task;

// ── 일정 조정 ──────────────────────────────────────────────
export interface TimeRow { time: string; name: string; who: string; minutes: number; tag: 'kept' | 'new' | 'moved' }
const whoText = (s: GameState, j: Job) => {
  const ids = participants(s, j);
  if (!ids.length) return '';
  if (ids.length > 1 && ids.length >= s.members.length && s.members.every((m) => ids.includes(m.id))) return PT.detail.everyone;
  return ids.map((id) => nameOf(s, id)).filter(Boolean).join(' · ');
};
export function timetable(s: GameState, jobs: Job[], tagOf: (j: Job) => TimeRow['tag'] = () => 'kept', R: Rules = RULES): TimeRow[] {
  return weekTimes(jobs, R).map(({job, start}) => ({
    time: hhmm(s.minute + start), name: taskName(job.task), who: whoText(s, job), minutes: taskMinutes(job), tag: tagOf(job),
  }));
}

type Adjustment={jobIndex:number;day:number;split?:boolean};
export interface MoveOpt extends Adjustment {jobName:string}
function splitPractice(s:GameState,w:StudioState,job:Job,index:number,R:Rules){
  const old=w.jobs[index],id=job.members[0];
  if(!old||!id||job.task!=='field_escort'||old.card||old.watch||old.ending||w.week===0||
    !['train_team4','train_solo'].includes(old.task)||w.pinned?.includes((s.day%7)+'-'+weekTimes(w.jobs,R)[index]!.half))return;
  const parts=bundle(old);
  if(!parts.some(j=>j.members.includes(id))||parts.some(j=>j.task!==old.task))return;
  const alongside=parts.map(({task,approach,members,shortform})=>({task,approach,members:members.filter(m=>m!==id),...(shortform?{shortform}:{})})).filter(j=>j.members.length);
  if(!alongside.length)return;
  const jobs=w.jobs.map((j,i)=>i===index?{...job,half:old.half,alongside}:j);
  const next={...w,jobs};
  if(!issue(s,next,R))return next;
}
export type PlanState = 'ok' | 'gone' | 'booked' | 'blocked';
export interface Plan {
  state: PlanState;
  job: Job | null;
  w: StudioState | null;
  /** 일정 조정 화면을 건너뛰는 제안(단순 문의) */
  skip: boolean;
  conflict: boolean;
  /** 겹치는 기존 일정(옮기면 풀리는 것) */
  overlap: { row: TimeRow; index: number } | null;
  moves: MoveOpt[];
  /** 옮겨도 못 푸는 이유(없으면 빈 글) */
  hard: string;
}
const NONE: Omit<Plan, 'state'> = { job: null, w: null, skip: false, conflict: false, overlap: null, moves: [], hard: '' };

/** 옮겨 둘 수 있는 날(이번 주, 오늘 뒤, 이미 예약이 없는 날). 가까운 날부터 maxMoveDays개. */
export function moveDays(s: GameState, w: StudioState, R: Rules): number[] {
  const d = studioDay(s), out: number[] = [];
  for (let i = d + 1; i <= 6 && out.length < R.post.maxMoveDays; i++) {
    const locked = personalDay(s,w.week*7+i) || !!w.calendar[i] || !!w.afternoons?.[i] || (w.week === 0 && R.opening.fixed4.cardDays.includes(i)) || dilemma({ ...s, day: w.week * 7 + i }, w, R) || (i === 3 && route(w) === 0);
    if (!locked) out.push(w.week * 7 + i);
  }
  return out;
}

export function planOffer(s: GameState, R: Rules, uid: string): Plan {
  if (postLock(s)) return { ...NONE, state: 'blocked' };
  const card = cardOf(s, uid);
  if (!card || !isOffer(card) || card.expires < s.day) return { ...NONE, state: 'gone' };
  const proposal = proposals(s, R).find((p) => p.job.card === uid);
  if (!proposal) return { ...NONE, state: 'gone' };
  const job = afterJoint(s, proposal.job);
  const skip = R.post.simpleTasks.includes(card.task);
  if (!available(s, R)) return { ...NONE, state: 'blocked', job, skip };
  const w = draft(s, R);
  if (w.jobs.some((j) => j.card === uid)) return { ...NONE, state: 'booked', job, w, skip };
  const err = issue(s, { ...w, jobs: fitIn(s, w, w.jobs, job, R) }, R);
  if (!err) return { ...NONE, state: 'ok', job, w, skip };
  // 겹침: 카드가 아닌 기존 일정 하나를 다른 날로 옮기면 풀리는지 본다(튜토리얼 · 승재 녹화처럼 고정된 날은 옮기지 않음)
  const locked = dilemma(s, w, R);
  const days = moveDays(s, w, R);
  const rest = (i: number) => w.jobs.filter((_, n) => n !== i);
  const all = locked || !days.length ? [] : w.jobs.map((j, i) => ({ j, i })).filter(({ j, i }) => !j.card && !issue(s, { ...w, jobs: fitIn(s, w, rest(i), job, R) }, R));
  // 옮기고 맨 뒤에 바로 붙는 안이 먼저. 저녁 일정에 막혀 그런 안이 없을 때만 앞쪽 빈 칸에 끼우는 안을 준다
  const plain = all.filter(({ i }) => !issue(s, { ...w, jobs: [...rest(i), job] }, R)), fix = plain.length ? plain : all;
  const moves: MoveOpt[] = fix.flatMap(({ j, i }) => days
    .filter(day=>!j.ending||(!prepBlock({...s,day},j)&&!w.pinned?.includes((day-w.week*7)+'-am')))
    .map(day=>({jobIndex:i,day,jobName:j.ending?prepName[j.ending.kind]:taskName(j.task)})));
  if(!locked)w.jobs.forEach((j,jobIndex)=>{
    if(splitPractice(s,w,job,jobIndex,R))moves.push({jobIndex,day:s.day,split:true,jobName:nameOf(s,job.members[0]!)+'만 불참 · 나머지 연습 유지'});
  });
  const first = fix.find(f=>f.i===moves[0]?.jobIndex)??(moves[0]?{i:moves[0].jobIndex}:undefined);
  const overlap = first ? { row: timetable(s, w.jobs, undefined, R)[first.i]!, index: first.i } : null;
  return { state: 'ok', job, w, skip, conflict: true, overlap, moves, hard: moves.length ? '' : err };
}

// ── 회신 ───────────────────────────────────────────────────
export type Reply = { kind: 'accept'; move?: Adjustment | null } | { kind: 'hold' } | { kind: 'decline'; /** 제안에 맞춘 거절 글(기획 #370). 없으면 늘 쓰던 글 */ text?: string };

/** 회신으로 바뀌는 일정(수락만): 합친 뒤 시간표 · 옮긴 일정. 막히면 이유. */
export interface Applied { changeText:string; next: StudioState; before: TimeRow[]; after: TimeRow[]; moved: { name: string; day: number } | null }
export function applyPlan(s: GameState, R: Rules, uid: string, move?: Adjustment | null): Applied | { error: string } {
  const plan = planOffer(s, R, uid);
  if (plan.state === 'gone') return { error: PT.detail.gone };
  if (plan.state === 'booked') return { error: PT.detail.booked };
  if (plan.state === 'blocked') return { error: PT.detail.blocked };
  const { w, job } = plan;
  if (!w || !job) return { error: PT.detail.gone };
  let next: StudioState = { ...w, jobs: fitIn(s, w, w.jobs, job, R) };
  let moved: Applied['moved'] = null;
  if (plan.conflict) {
    const opt = move ? plan.moves.find((m) => m.jobIndex === move.jobIndex && m.day === move.day && !!m.split===!!move.split) : undefined;
    if (!opt) return { error: plan.hard || PT.adjust.none };
    const mv = w.jobs[opt.jobIndex]!;
    if(opt.split){
      const partial=splitPractice(s,w,job,opt.jobIndex,R);
      if(!partial)return {error:PT.adjust.none};
      next=partial;
    }else{
    next = { ...w, jobs: fitIn(s, w, w.jobs.filter((_, n) => n !== opt.jobIndex), job, R), calendar: { ...w.calendar, [opt.day - w.week * 7]: mv.ending?{...mv,half:"am"}:mv } };
    moved = { name: opt.jobName, day: opt.day };
    }
  }
  const err = issue(s, next, R); // 마감 · 가능 시간 · 참여자 · 자금 · 중복을 한 번 더 본다
  if (err) return { error: err };
  const tag = (j: Job): TimeRow['tag'] => (j.card === uid ? 'new' : 'kept');
  const change=editCost(s,w,next,R);
  if(change.error)return {error:change.error};
  return { next, changeText:change.text, before: timetable(s, w.jobs, undefined, R), after: timetable(s, next.jobs, tag, R).flatMap((row,i)=>{
    const j=next.jobs[i]!;
    if(!j.card||!j.alongside?.length)return [row];
    return [row,{...row,tag:'kept' as const,name:'연습 유지',who:j.alongside.flatMap(a=>a.members).map(id=>nameOf(s,id)).join(' · '),minutes:taskMinutes(j.alongside[0]!)}];
  }), moved };
}

/** 보낼 회신 글(미리 보기에도 같은 글을 씀). */
export function replyText(s: GameState, R: Rules, uid: string, r: Reply, dn: DayName = plainDay): string {
  const d = offerDetail(s, R, uid, dn);
  const title = d?.title ?? '';
  if (r.kind === 'decline') return r.text ?? fill(PT.reply.decline, { 제목: title });
  if (r.kind === 'hold') return fill(PT.reply.hold, { 제목: title, 날: dn(d?.expires ?? s.day) });
  const a = applyPlan(s, R, uid, r.move);
  const row = !('error' in a) ? a.after.find((x) => x.tag === 'new') : undefined;
  const when = row ? `${PT.time.today} ${row.time}` : PT.time.today;
  if (!('error' in a) && a.moved) return fill(PT.reply.acceptMove, { 제목: title, 일정: when });
  return fill(PT.reply.accept, { 제목: title, 일정: when });
}

export type Sent = { ok: true; text: string; applied: Applied | null } | { ok: false; error: string };
/** 회신 적용. 모든 검사를 먼저 끝내고 통과했을 때만 한 번에 바꾼다(실패하면 일정 · 기록 모두 그대로). */
export function sendReply(s: GameState, R: Rules, uid: string, r: Reply, dn: DayName = plainDay): Sent {
  if (postLock(s)) return { ok: false, error: PT.detail.blocked };
  const card = cardOf(s, uid);
  if (!card || !isOffer(card) || card.expires < s.day) return { ok: false, error: PT.detail.gone };
  const text = replyText(s, R, uid, r, dn);
  const at = { day: s.day, minute: s.minute };
  let applied: Applied | null = null;
  if (r.kind === 'accept') {
    const a = applyPlan(s, R, uid, r.move);
    if ('error' in a) return { ok: false, error: a.error };
    const error=saveEdit(s,draft(s,R),a.next,R);
    if(error)return {ok:false,error};
    applied = a;
  }
  // ── 여기부터 바꿈 ──
  noteCard(s, card, cardTitle(card));
  const rec = ensurePost(s).cases[uid]!;
  rec.read = true;
  // 이미 보류한 메일에 또 보류하면 새 답이 아니다
  if (r.kind !== rec.status) {
    const offer = 'OFFER/' + card.task;
    note(s, R, offer, r.kind);
    note(s, R, offer);
    note(s, R, 'POST/offer', r.kind, 'main', hasChoiceFx(offer, r.kind));
    note(s, R, 'POST/offer');
    if (r.kind === 'accept' && r.move) note(s, R, 'POST/offer', 'move', 'overlap');
    if (card.partner && r.kind !== 'hold') { note(s, R, 'SHOOT/offer', r.kind === 'accept' ? 'yes' : 'no'); note(s, R, 'SHOOT/offer'); }
  }
  if (r.kind === 'accept' && applied) {
    applied.next = s.studio!;
    rec.status = 'booked';
    rec.moved = applied.moved ? { task: '', name: applied.moved.name, day: applied.moved.day } : null;
    rec.replies.push({ kind: 'accept', ...at, text }, { kind: 'confirm', ...at, text: fill(PT.reply.confirm, { 제목: rec.title }) });
    finishTodo(s, `post:${uid}`);
  } else if (r.kind === 'hold') {
    if (rec.status !== 'hold') rec.replies.push({ kind: 'hold', ...at, text });
    rec.status = 'hold';
    addTodo(s, 'promise', { id: `post:${uid}`, label: fill(PT.todo.hold, { 제목: rec.title, 날: dn(rec.expires) }) });
  } else if (r.kind === 'decline') {
    rec.status = 'declined';
    rec.replies.push({ kind: 'decline', ...at, text });
    if (s.hand) s.hand.cards = s.hand.cards.filter((c) => c.uid !== uid); // 거절한 제안은 HOME 손패에서도 빠짐(기존 일정은 그대로)
    finishTodo(s, `post:${uid}`);
  }
  syncContacts(s);
  return { ok: true, text, applied };
}

