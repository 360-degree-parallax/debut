import { workFee } from './six-stories';
import { earn } from './exchange';
// 공백기 멤버 프로듀싱(PR #238, 2026-12-18 사용자 「권하는 안대로」). 기획: 07-ideation/member-producing-offseason.md.
// 공백기에 멤버가 먼저 LINK 음성 메모로 곡 이야기를 꺼낸다(씨앗) → 답으로 혼자 · 둘, 녹음 예산을 정한다(작업 미팅) →
// 주간표 「작업실」 블록 3번(데모 · 가이드 녹음 · 마무리) → 마무리 다음 주 금요일에 낸다(발매) → 다음 컴백 콘셉트 회의에 수록곡 후보.
// 숫자는 config/rules.json memberWork(가안), 글은 data/member-work.json(자리글). 화면 · 브라우저 API를 쓰지 않는다.
//
// 공백기 LINK · 공백기 주간표 블록은 PR #237(데뷔 뒤 주간표 하나로)가 연다. 씨앗은 공백기 + LINK가 열려 있을 때만.
import rules from '../../config/rules.json';
import copy from '../../data/member-work.json';
import type { Rules } from './config';
import { ceoApprove } from './budget';
import { calOf, nextComeback, type Calendar } from './calendar';
import { absNow, ensureChat, linkOpen, stageOfMember, voice, type Tpl } from './chat';
import type { ChatThread } from './chat-model';
import { ensureActivity } from './activity';
import { applyEvent, type Delta } from './events';
import { newsLine } from './life';
import { clamp, pairKey, type GameState, type SkillId } from './model';
import { hashStr } from './rng';
import { render } from '../text/josa';
import type { Job } from './studio';
import type { TaskResult } from './tasks';

const MW = (rules as unknown as { memberWork: Record<string, { value: unknown }> }).memberWork;
const SEED = MW.seed!.value as { minDaysLeft: number; minStage: number; expireDays: number; tipper: Record<string, string>; weights: { share: number; casting: number; motivation: number } };
const SESSION = MW.session!.value as { count: number; perWeek: number; grade: Record<string, number>; skill: number; sense: number; motivation: number };
const BUDGET = MW.budget!.value as Record<Budget, { cost: number; bonus: number }>;
const BLOCK = MW.block!.value as { afterSession: number; chance: number; combi: number; battle: number; replies: Record<string, { bonus: number; mental: number; motivation: number }> };
const RELEASE = MW.release!.value as {
  delayWeeks: number; weekday: number; solidAt: number; hitAt: number; duoHitBattle: number;
  gain: Record<Tier, number>; publicWeight: number; fandom: Record<Tier, number>; rapport: Record<Tier, number>;
  streamWeeks: number; stream: Record<Tier, number>;
};
type MemberCopy = { skill: string; angle: string; seed: string; titles: string[] };
const MEMBERS = copy.members as Record<string, MemberCopy>;

export const WORK_TASK = 'prod_session';
export type Budget = 'room' | 'studio' | 'arranger';
export type Form = 'solo' | 'combi' | 'battle';
export type Tier = 'quiet' | 'solid' | 'hit';
export type WorkStage = 'seed' | 'meet' | 'work' | 'done' | 'released' | 'rested' | 'expired';

export interface MemberWork {
  id: string;
  member: string;
  /** 대신 알려 준 멤버(태건). 씨앗 · 작업 미팅 대화가 이 멤버 방에서 열린다 */
  tipper?: string;
  stage: WorkStage;
  /** 씨앗이 온 날 · 이 곡이 속한 공백기(다음 컴백일) */
  seedDay: number;
  offseason: number;
  thread: string;
  title: string;
  /** 둘이 할 때 짝 후보(씨앗 때 정함): 콤비 · 배틀이 가장 높은 멤버 */
  cands?: { combi?: string; battle?: string };
  form?: Form;
  partner?: string;
  budget?: Budget;
  sessions: { key: string; day: number; score: number }[];
  block?: { thread: string; pick?: string; bonus: number };
  finishDay?: number;
  releaseDay?: number;
  tier?: Tier;
  streamPaid?: number;
}
export interface MemberWorkState { works: MemberWork[]; seq: number }

export const ensureWorks = (st: GameState): MemberWorkState => (st.memberWorks ??= { works: [], seq: 0 });
/** 아직 끝나지 않은 곡(씨앗 · 미팅 · 작업 · 발매 대기). 한 번에 하나. */
export const openWork = (st: GameState): MemberWork | undefined => st.memberWorks?.works.find((w) => ['seed', 'meet', 'work', 'done'].includes(w.stage));
/** 작업실 블록을 쓸 수 있는 곡(작업 미팅까지 끝남). 컴백 준비가 시작돼도 그대로 남아 다음 공백기에 이어서 한다. */
export const workingNow = (st: GameState): MemberWork | undefined => st.memberWorks?.works.find((w) => w.stage === 'work');
const nameOf = (st: GameState, id: string | undefined) => st.members.find((m) => m.id === id)?.name ?? '';
const roomOf = (w: MemberWork) => w.tipper ?? w.member;
const fill = (t: string, v: Record<string, string>) => render(t, v) ?? t.replace(/\{[^}]*\}/g, '');
const varsOf = (st: GameState, w: MemberWork): Record<string, string> => {
  const v: Record<string, string> = { 이름: nameOf(st, w.member), 곡: w.title };
  for (const [k, id] of [['상대', w.partner], ['이름A', w.cands?.combi], ['이름B', w.cands?.battle]] as const) if (id) v[k] = nameOf(st, id);
  return v;
};
const weekOf = (day: number) => Math.floor(day / 7);
/** 주간표의 요일 칸(월 0 ~ 금 4, DEC-210 하루씩). */
const blockOfDay = (day: number) => { const d = day % 7; return d < 5 ? d : -1; };

// ── 씨앗 ─────────────────────────────────────────────
/** 이번 공백기에 남은 날(다음 컴백 준비 시작 전까지). 다음 컴백이 없으면 Infinity. */
export function offseasonDaysLeft(st: GameState, cal: Calendar, R: Rules): number {
  const c = nextComeback(st.day, cal);
  if (c == null) return Infinity;
  return Math.min(c - R.offseason.calendar.prepDays, cal.prepStart?.[c] ?? Infinity) - st.day;
}
/** 바깥 작사 · 작곡 캐스팅을 해 본 적이 있나(개인 활동 공개 기록). */
const hasCasting = (st: GameState, id: string) => st.processed.some((k) => /^personal:release:\d+:(lyrics|music):/.test(k) && k.split(':')[4] === id);
/** 지난 팀 앨범에서 이 멤버의 파트 몫(%). 기록이 없으면 고르게 나눈 몫. */
function lastShare(st: GameState, id: string): number {
  const team = (st.albumShelf ?? []).filter((e) => e.kind !== 'member').sort((a, b) => b.day - a.day)[0];
  return team?.parts?.[id] ?? 100 / Math.max(1, st.members.length);
}

/** 씨앗 후보 점수(높을수록 먼저). 아직 차례가 안 온 멤버가 늘 앞(1부 안에 넷이 한 번씩). */
export function seedCandidates(st: GameState, R: Rules): { id: string; score: number }[] {
  const had = new Set((st.memberWorks?.works ?? []).map((w) => w.member));
  const W = SEED.weights;
  return st.members
    .filter((m) => MEMBERS[m.id] && stageOfMember(st, m.id, R) >= SEED.minStage)
    .map((m) => ({ id: m.id, score: (had.has(m.id) ? -1000 : 0) + W.share * lastShare(st, m.id) + (hasCasting(st, m.id) ? W.casting : 0) + W.motivation * m.state.motivation }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/** 공백기 씨앗: 조건이 되면 LINK 음성 메모 한 통. 열린 곡이 있거나 이번 공백기에 이미 한 곡이면 없음. */
export function trySeed(st: GameState, R: Rules, cal: Calendar): MemberWork | null {
  if (openWork(st)) return null;
  const off = nextComeback(st.day, cal) ?? -1;
  if (st.memberWorks?.works.some((w) => w.offseason === off)) return null;
  if (offseasonDaysLeft(st, cal, R) < SEED.minDaysLeft) return null;
  const pick = seedCandidates(st, R)[0];
  if (!pick) return null;
  const S = ensureWorks(st);
  const def = MEMBERS[pick.id]!;
  const titles = st.six?.song ? def.titles.filter(t => !t.startsWith('잔상')) : def.titles;
  const id = `mw${S.seq++}`;
  const tipper = SEED.tipper[pick.id];
  const tip = tipper && st.members.some((m) => m.id === tipper) ? tipper : undefined;
  if (!tip && !def.seed) return null;
  const w: MemberWork = { id, member: pick.id, ...(tip ? { tipper: tip } : {}), stage: 'seed', seedDay: st.day, offseason: off, thread: '',
    title: titles[hashStr(id + pick.id + st.day) % titles.length] ?? def.angle, cands: partners(st, pick.id), sessions: [] };
  w.thread = openThread(st, w, 'seed', tip ? copy.tip : def.seed, R);
  S.works.push(w);
  return w;
}

/** 이 곡의 대화 한 통(답을 기다림). 글은 mwTpl이 데이터에서 만든다. */
function openThread(st: GameState, w: MemberWork, kind: 'seed' | 'block', text: string, R: Rules): string {
  const ch = ensureChat(st);
  const room = kind === 'block' ? w.member : roomOf(w);
  const id = `c${st.day}.${ch.seq++}:mw:${kind}:${w.id}`;
  const at = absNow(st) + 1;
  const vars = varsOf(st, w);
  const lines = voice(st, room, text, vars, id, R).map((t, i) => ({ at: at + i, from: room, text: t }));
  ch.threads.push({ id, kind: 'member', room, tpl: `mw:${kind}:${w.id}`, members: [room], at, lines, turn: 0, status: 'wait', read: false, chosen: [], vars: { ...vars, ...(w.tipper && kind === 'seed' ? { _tip: '1' } : {}) } });
  return id;
}

// ── LINK: 씨앗 → 작업 미팅(혼자 · 둘 → 예산), 막힘 ─────────────
/** 둘이 할 때 짝: 콤비가 가장 높은 멤버 · 배틀이 가장 높은 멤버. */
export function partners(st: GameState, member: string): { combi?: string; battle?: string } {
  const others = st.members.filter((m) => m.id !== member).map((m) => ({ id: m.id, p: st.rel.pairs[pairKey(member, m.id)] }));
  const best = (k: 'combi' | 'battle') => [...others].sort((a, b) => (b.p?.[k] ?? 0) - (a.p?.[k] ?? 0) || a.id.localeCompare(b.id))[0]?.id;
  const combi = best('combi');
  const battle = others.length > 1 ? [...others].filter((x) => x.id !== combi).sort((a, b) => (b.p?.battle ?? 0) - (a.p?.battle ?? 0) || a.id.localeCompare(b.id))[0]?.id : undefined;
  return { ...(combi ? { combi } : {}), ...(battle ? { battle } : {}) };
}
const workOf = (st: GameState, t: ChatThread) => st.memberWorks?.works.find((w) => w.id === t.tpl.split(':')[2]);

/** LINK 대화 틀(chat.ts tplOf가 'mw:'로 부름). 씨앗 대화 = 씨앗 답 → 혼자 · 둘 → 예산 세 줄기. 막힘 = 한 줄기.
 *  둘이 할 짝 후보가 없는 답(콤비 · 배틀)은 대화 칸(vars)에 이름이 없으면 뺀다. */
export function mwTpl(t: ChatThread): Tpl | undefined {
  const kind = t.tpl.split(':')[1];
  const R = copy.replies;
  if (kind === 'block') return { id: t.tpl, trig: 'life', topic: 'mw', open: '', turns: [{ replies: R.block.map((r) => ({ ...r })) }] };
  if (kind !== 'seed') return undefined;
  const tip = t.tpl.split(':')[2] && t.vars['_tip'] === '1';
  return { id: t.tpl, trig: 'life', topic: 'mw', open: '', turns: [
    { replies: (tip ? R.tip : R.seed).map((r) => ({ ...r })) },
    { replies: R.form.filter((r) => r.id === 'solo' || !!t.vars[r.id === 'combi' ? '이름A' : '이름B']).map((r) => ({ ...r })) },
    { replies: R.budget.map((r) => ({ ...r })) },
  ] };
}

const ev = (st: GameState, R: Rules, id: string, kind: string, deltas: Delta[]) =>
  deltas.length ? applyEvent(st, { id, day: st.day, minute: st.minute, kind, deltas, contacts: [], memories: [] }, R) : undefined;

/** 답 뒤(chat.ts replyChat 끝, 줄기 번호를 올린 다음에 부름). */
export function mwAfterReply(st: GameState, t: ChatThread, optId: string, R: Rules): void {
  if (!t.tpl.startsWith('mw:')) return;
  const w = workOf(st, t);
  if (!w) return;
  const kind = t.tpl.split(':')[1];
  if (kind === 'block') {
    const b = BLOCK.replies[optId];
    if (!w.block || w.block.pick || !b) return;
    w.block.pick = optId;
    w.block.bonus = b.bonus;
    ev(st, R, `mw:block:${w.id}:${optId}`, 'member_work', [
      ...(b.mental ? [{ kind: 'state', member: w.member, stat: 'mental', by: b.mental } as Delta] : []),
      ...(b.motivation ? [{ kind: 'state', member: w.member, stat: 'motivation', by: b.motivation } as Delta] : []),
    ]);
    return;
  }
  const step = t.chosen.length; // 고른 답 수 = 끝낸 줄기 수
  if (step === 1) {
    if (optId === 'go') {
      w.stage = 'meet';
      ev(st, R, `mw:go:${w.id}`, 'member_work', [{ kind: 'mgr', member: w.member, axis: 'rapport', by: 2 }]);
    } else {
      w.stage = 'rested';
      ev(st, R, `mw:rest:${w.id}`, 'member_work', [{ kind: 'mgr', member: w.member, axis: 'guard', by: 1 }]);
      t.turn = -1; t.status = 'done';
    }
  } else if (step === 2) {
    w.form = optId === 'combi' || optId === 'battle' ? optId : 'solo';
    const partner = w.form === 'combi' ? w.cands?.combi : w.form === 'battle' ? w.cands?.battle : undefined;
    if (partner) w.partner = partner; else delete w.partner;
    t.vars = { ...t.vars, ...varsOf(st, w) };
  } else if (step === 3) {
    setBudget(st, w, (['room', 'studio', 'arranger'] as const).find((b) => b === optId) ?? 'room', t, R);
  }
}

/** 녹음 예산. 돈 드는 둘은 대표 결재 한 줄(반려 · 보류면 연습실). 결재 줄은 같은 대화 끝에 시스템 줄로. */
function setBudget(st: GameState, w: MemberWork, want: Budget, t: ChatThread, R: Rules): void {
  let budget: Budget = want;
  const cost = BUDGET[want].cost;
  if (cost > 0) {
    const v = ceoApprove(st, { cost, bias: 0 }, R);
    earn(st,'ceo','work');
    t.lines.push({ at: (t.lines.at(-1)?.at ?? absNow(st)) + 1, from: 'system', text: copy.ceo[v.verdict], kind: 'note' });
    if (v.verdict === 'approve') ev(st, R, `mw:budget:${w.id}`, 'member_work', [{ kind: 'company', key: 'balance', by: -cost, cat: '멤버 작업 녹음' }]);
    else budget = 'room';
  }
  w.budget = budget;
  w.stage = 'work';
}

// ── 주간표 「작업실」 블록 ─────────────────────────────────
/** 이 주에 쓴 작업실 블록 수. */
export const sessionsThisWeek = (w: MemberWork, day: number) => w.sessions.filter((x) => weekOf(x.day) === weekOf(day)).length;
/** 「작업실」 카드가 목록에 보이나: 공백기 · 작업 중인 곡이 있을 때. */
export const workCardShown = (st: GameState) => st.mode === 'offseason' && !!workingNow(st);
/** 잠금 이유(없으면 ''). weekday = 블록 첫날 요일(0 = 월). */
export function workCardLock(st: GameState, weekday: number, planned: number[] = []): string {
  const w = workingNow(st);
  if (!w) return copy.card.lockDone;
  const day = st.day - (st.day % 7) + weekday;
  const used = new Set<number>(w.sessions.filter(x => weekOf(x.day) === weekOf(day)).map(x => blockOfDay(x.day)));
  const block = blockOfDay(day);
  for (const b of planned) used.add(b);
  if (used.has(block)) return '';
  if (used.size >= SESSION.perWeek) return copy.card.lockWeek;
  const earlier = w.sessions.length - sessionsThisWeek(w, day);
  return earlier + used.size >= SESSION.count ? copy.card.lockDone : '';
}
/** 작업실 블록의 일: 곡 주인(+ 짝)은 작업실, 나머지는 정해 둔 개인 연습(집중 레슨과 같은 모양). 곡이 없으면 null. */
export function workJob(st: GameState, solo: (id: string) => Job): Job | null {
  const w = workingNow(st);
  if (!w || !st.members.some((m) => m.id === w.member)) return null;
  const crew = [w.member, ...(w.partner && st.members.some((m) => m.id === w.partner) ? [w.partner] : [])];
  const rest: Job[] = [
    ...crew.slice(1).map((id) => ({ task: WORK_TASK, approach: 'partner', members: [id] })),
    ...st.members.filter((m) => !crew.includes(m.id)).map((m) => solo(m.id)),
  ];
  return { task: WORK_TASK, approach: 'lead', members: [w.member], ...(rest.length ? { alongside: rest } : {}) };
}

/** 한 번의 작업 점수 = 판정 점수 + 멤버 대표 실력 · 센스 · 의욕. */
export function sessionScore(st: GameState, member: string, grade: string): number {
  const m = st.members.find((x) => x.id === member);
  if (!m) return 0;
  const skill = (MEMBERS[member]?.skill ?? 'vocal') as SkillId;
  return (SESSION.grade[grade] ?? 0) + SESSION.skill * (m.skills[skill] ?? 0) + SESSION.sense * m.sense + SESSION.motivation * m.state.motivation;
}

/** 업무 결과 하나(game.ts onTask). 곡 주인의 작업실 일만 센다 — 블록마다 한 번(같은 블록 이틀째는 안 셈). */
export function recordMemberWork(st: GameState, r: TaskResult, R: Rules): void {
  if (r.order.task !== WORK_TASK || r.order.approach !== 'lead') return;
  const w = workingNow(st);
  if (!w || !r.order.members.includes(w.member) || st.mode !== 'offseason' || blockOfDay(st.day) < 0) return;
  const key = `${weekOf(st.day)}:${blockOfDay(st.day)}`;
  if (w.sessions.some((x) => x.key === key) || w.sessions.length >= SESSION.count) return;
  w.sessions.push({ key, day: st.day, score: sessionScore(st, w.member, r.roll.grade) });
  if (w.sessions.length === BLOCK.afterSession && !w.block && blockRolls(st, w)) {
    w.block = { thread: '', bonus: 0 };
    w.block.thread = openThread(st, w, 'block', copy.block, R);
  }
  if (w.sessions.length >= SESSION.count) {
    w.stage = 'done';
    w.finishDay = st.day;
    w.releaseDay = st.day - (st.day % 7) + 7 * RELEASE.delayWeeks + RELEASE.weekday;
  }
}
/** 막힘 메시지가 오나(결정적). 둘이면 콤비가 높을수록 덜, 배틀이 높을수록 더. */
function blockRolls(st: GameState, w: MemberWork): boolean {
  const p = w.partner ? st.rel.pairs[pairKey(w.member, w.partner)] : undefined;
  const chance = BLOCK.chance + (p ? BLOCK.combi * p.combi + BLOCK.battle * p.battle : 0);
  return (hashStr(`mw:block:${w.id}`) % 100) / 100 < chance;
}

// ── 발매 ─────────────────────────────────────────────
/** 곡 품질 = 작업 점수 평균 + 예산 덤 + 막힘 답 덤. */
export function workQuality(w: MemberWork): number {
  const avg = w.sessions.reduce((a, x) => a + x.score, 0) / Math.max(1, w.sessions.length);
  return avg + (w.budget ? BUDGET[w.budget].bonus : 0) + (w.block?.bonus ?? 0);
}
export const tierOf = (q: number): Tier => (q >= RELEASE.hitAt ? 'hit' : q >= RELEASE.solidAt ? 'solid' : 'quiet');

/** 발매: 멤버 코어팬 크게 · 대중 인지 조금, 팀 팬덤 조금(여론 벌 없음), 관계 +, 앨범 진열장 「멤버 작업물」, 기사 한 줄. */
export function releaseWork(st: GameState, w: MemberWork, R: Rules): void {
  if (w.stage !== 'done') return;
  const tier = tierOf(workQuality(w));
  w.tier = tier;
  w.stage = 'released';
  workFee(st,R,'work:'+w.id,MEMBERS[w.member]?.skill ?? '',w.member);
  w.streamPaid = 0;
  const duo = tier === 'hit' && w.form === 'battle' && w.partner ? 1 + RELEASE.duoHitBattle * (st.rel.pairs[pairKey(w.member, w.partner)]?.battle ?? 0) : 1;
  const gain = RELEASE.gain[tier] * duo;
  const a = ensureActivity(st, R);
  if (a) {
    a.pub[w.member] = clamp((a.pub[w.member] ?? 0) + gain * RELEASE.publicWeight);
    a.core[w.member] = clamp((a.core[w.member] ?? 0) + gain * (1 - RELEASE.publicWeight));
  }
  const crew = [w.member, ...(w.partner ? [w.partner] : [])];
  ev(st, R, `mw:release:${w.id}`, 'member_work', [
    ...(RELEASE.fandom[tier] ? [{ kind: 'group', key: 'fandom', by: RELEASE.fandom[tier] } as Delta] : []),
    ...crew.map((id) => ({ kind: 'mgr', member: id, axis: 'rapport', by: RELEASE.rapport[tier] } as Delta)),
  ]);
  (st.albumShelf ??= []).push({
    kind: 'member', credit: w.member, cycle: -1, day: st.day, name: w.title, theme: MEMBERS[w.member]?.angle ?? '', visual: '', sound: '', title: null,
    members: crew,
  });
  newsLine(st, `mw:${w.id}`, fill(copy.news[tier], varsOf(st, w)));
}

/** 음원 수입: 발매 뒤 4주, 주마다 한 번(발매 요일). */
function payStream(st: GameState, w: MemberWork, R: Rules): void {
  if (w.stage !== 'released' || !w.tier || w.releaseDay == null) return;
  const since = st.day - w.releaseDay;
  const paid = w.streamPaid ?? 0;
  if (since <= 0 || since % 7 !== 0 || paid >= RELEASE.streamWeeks) return;
  w.streamPaid = paid + 1;
  ev(st, R, `mw:stream:${w.id}:${w.streamPaid}`, 'member_work', [{ kind: 'company', key: 'balance', by: RELEASE.stream[w.tier], cat: '멤버 음원' }]);
}

/** 밤 정산(day.ts endDay): 씨앗 만료 · 발매 · 음원 수입 · 공백기 새 씨앗. */
export function memberWorkNight(st: GameState, R: Rules, F: { calendar: Calendar }): void {
  const S = st.memberWorks;
  if (S) for (const w of S.works) {
    if ((w.stage === 'seed' || w.stage === 'meet') && st.day - w.seedDay >= SEED.expireDays) {
      w.stage = 'expired';
      const t = st.chat?.threads.find((x) => x.id === w.thread);
      if (t && t.status === 'wait') { t.turn = -1; t.status = 'done'; }
    }
    if (w.stage === 'done' && w.releaseDay != null && st.day >= w.releaseDay) { w.releaseDay = st.day; releaseWork(st, w, R); }
    else payStream(st, w, R);
  }
  if (st.mode === 'offseason' && linkOpen(st, R)) trySeed(st, R, calOf(st, F));
}

// ── 다음 컴백 콘셉트 회의: 수록곡 후보 ──────────────────────
/** 낸 멤버 곡 중 아직 팀 앨범에 안 들어간 것(수록곡 후보). 타이틀은 여전히 대표가 정한다. */
export function bSideCandidates(st: GameState): { id: string; member: string; name: string; title: string; text: string }[] {
  return (st.memberWorks?.works ?? []).filter((w) => w.stage === 'released').map((w) => ({
    id: w.id, member: w.member, name: nameOf(st, w.member), title: w.title, text: fill(copy.meeting, varsOf(st, w)),
  }));
}
