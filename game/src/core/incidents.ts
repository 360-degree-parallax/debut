import {noteAbsence} from './link-care';
import {entrusted} from './life/delegate';
import {solvePair} from './life/bond';
import {bundled,followOf,followText,isGeneral,logWork,markFollow,noteWork,roomFor,slotsToday,takeSlot} from './life/workload';
import {absenceSafe,absenceTold,previous,remember} from './absence';
import CARE from '../../data/team-care.json';
import {doorDef,doorCue,resolveDoor} from './door-story';
import { startSearch, scheduleSearch, searchAnswer } from './taegeon-search';
import { introduction, storyReply } from './first-team-stories';
import { lifeRng, L } from './life';
import { pairKey } from './model';
import {cuts as sceneCuts} from './free-eight-copy';
import {inEight,fieldDef,pitch,newsPitch,fieldChoice,cutChoice,careChoice,allows8,say8} from './free-eight';
// 사건 · 연락(data/incidents.json). 값이 문턱을 넘으면 열리고(day-loop §3-1), 선택지로 답한다.
// 시한이 지나면 멤버가 기질대로 알아서 처리(§3-3). blocking 사건이 열려 있으면 시계가 멈춘다.
// 사건 문장은 그대로 연락(Message)으로 들어간다. 문장 채우기는 여기서(이름 · 그룹만, 조사 엔진 사용).
import { bandGains } from './gain-band';
import {contrastPairs,risingMembers} from './audience-casting';
import incidentsJson from '../../data/incidents.json';
import { RULES, type Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { applyEvent, type GameEvent } from './events';
import { rollCheck } from './judge';
import { noteSelfTraining } from './idol';
import { meetsNeed } from './manager';
import { CORE_SKILLS, type CeoStyle, type Channel, type GameState, type Incident, type Member, type PairRel, type Roll } from './model';
import type { Rng } from './rng';
import { render } from '../text/josa';
import { optionBlock, shootChosen } from './shoot-partner';
import { open } from './story-mark';
import { leaderOnIncident, liveMissMember, teamOnResolve, type PartAxis } from './team';

export interface IncidentOption {
  id: string;
  label: string;
  need?: Record<string, number>;
  effects?: Effects;
  check?: { skill: string; apt: string; mod: number };
  success?: Effects;
  fail?: Effects;
  reply: string | null;
  /** 진행 중인 일을 늘리는 선택지(기획 #371): 뒤 일정 · 대관 · 잔고가 될 때만 열림(shoot-partner.ts) */
  extend?: boolean;
  /** 고른 뒤 그 자리에서 이어지는 줄(현장 사건 장면) */
  after?: SceneLine[];
}
/** 현장 사건 장면의 한 줄. who = 멤버 id, 멤버가 아니면 임의 id + 이름표(name), 비면 지문 */
export interface SceneLine { who: string; name?: string; text: string }

export type IncidentPeriod = 'pre' | 'post';

export interface IncidentDef {
  id: string;
  side?: string; // 멤버 · 쌍 · 회사 · 팬 · 기사 · 현장(분류만)
  /** 기사 대응(DEC-093 · press.ts): scandal 스캔들 · past 과거 발굴 · slip SNS 실언. 선택지는 덮기 · 밝히기 · 기다리기 */
  press?: 'scandal' | 'past' | 'slip';
  family?: string; // 묶음(분류만). '대표 지시' = 대표가 회사 이익과 멤버를 맞바꾸라고 하는 사건
  source?: string; // 근거 문서(가안 값의 출처)
  channel: Channel;
  title: string;
  blocking: boolean;
  deadline: number; // 분
  cooldown: number; // 일
  pair?: boolean;
  /** 발생 조건 숫자(가안). hard = 문턱, soft = 가벼운 조건, p = 확률, day = 며칠째부터. 뜻은 TRIGGERS의 같은 id. */
  t?: {
    hard?: number; soft?: number; p?: number; day?: number; /** 이날부터 열림(그 전에는 주사위만) */ from?: number; stamina?: number;
    /** 시기: pre = 데뷔 전, post = 데뷔 뒤. 없으면 둘 다. */
    period?: IncidentPeriod;
    /** 숨은 대표 성향별 확률 배율(p에 곱함). 없는 성향은 1, 0이면 안 열림. */
    ceo?: Partial<Record<CeoStyle, number>>;
  };
  weight?: number;
  /** 이 사건이 열리면 대상 멤버가 스스로 연습한 날로 셈(아이돌 성장 유형 노력캐 기록). */
  selfTrain?: boolean;
  text: string;
  /** text 다음에 이어지는 줄(현장 사건 장면) */
  scene?: SceneLine[];
  default: { by: 'talk' | 'grit' | 'swing' | 'stubborn'; high: string; low: string } | { fixed: string };
  options: IncidentOption[];
}

const DATA = incidentsJson as unknown as { incidents: IncidentDef[]; familyGap?: Record<string, number> };
export const INCIDENTS: IncidentDef[] = DATA.incidents;
/** 묶음(family) → 마지막으로 열린 날부터 다시 열리기까지 날수(가안). '_'로 시작하는 키는 설명. */
export const FAMILY_GAP: Record<string, number> = Object.fromEntries(Object.entries(DATA.familyGap ?? {}).filter(([k]) => !k.startsWith('_')));
export const incidentDef = (id: string) => INCIDENTS.find((d) => d.id === id) ?? fieldDef(id) ?? doorDef(id);

export const absMin = (day: number, minute: number) => day * 1440 + minute;
export const nowAbs = (st: GameState) => absMin(st.day, st.minute);

/** 후보: 대상 멤버(0~2명) + 문턱(hard)인지 가벼운 것(soft)인지. */
export interface Candidate { members: string[]; hard: boolean }
type Trigger = (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>, orders:Finished) => Candidate[];

const pick = <T>(rng: Rng, xs: T[]): T => xs[rng.int(0, xs.length - 1)]!;
const roll = (rng: Rng, p: number | undefined) => p !== undefined && rng.next() < p;

/** 문턱을 넘은 멤버 전원(hard), 없으면 가벼운 조건의 멤버 하나를 확률 p로(soft). */
const byMember = (hard: ((m: Member) => boolean) | null, soft: ((m: Member) => boolean) | null) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] => {
    const hit = hard ? st.members.filter(hard) : [];
    if (hit.length) return hit.map((m) => ({ members: [m.id], hard: true }));
    const c = soft ? st.members.filter(soft) : [];
    if (!c.length || !roll(rng, t.p)) return [];
    return [{ members: [pick(rng, c).id], hard: false }];
  };

/** 쌍 버전: 문턱을 넘은 쌍 전원, 없으면 가벼운 조건의 쌍 하나를 확률 p로. */
const byPair = (hard: ((p: PairRel) => boolean) | null, soft: ((p: PairRel) => boolean) | null, shortlist?: (s:GameState,pairs:PairRel[])=>PairRel[]) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] => {
    const pairs = Object.values(st.rel.pairs);
    const hit = hard ? pairs.filter(hard) : [];
    if (hit.length) return hit.map((p) => ({ members: [p.a, p.b], hard: true }));
    const c = soft ? pairs.filter(soft) : [];
    if (!c.length || !roll(rng, t.p)) return [];
    const p = pick(rng, shortlist ? shortlist(st,c) : c);
    return [{ members: rng.next() < 0.5 ? [p.a, p.b] : [p.b, p.a], hard: false }];
  };

/** 그룹 전체(대상 멤버 없음). */
const byGroup = (hard: (st: GameState) => boolean, soft: (st: GameState) => boolean) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] =>
    hard(st) ? [{ members: [], hard: true }] : soft(st) && roll(rng, t.p) ? [{ members: [], hard: false }] : [];

/** 그룹 조건이 맞으면 멤버 하나를 골라(sel이 있으면 그 멤버). */
const groupToMember = (soft: (st: GameState) => boolean, sel?: (st: GameState) => Member) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] =>
    st.members.length && soft(st) && roll(rng, t.p) ? [{ members: [(sel ? sel(st) : pick(rng, st.members)).id], hard: false }] : [];

const coreAvg = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;
const guardOf = (st: GameState, m: Member) => st.rel.mgr[m.id]?.guard ?? 0;
const H = (t: NonNullable<IncidentDef['t']>) => t.hard ?? Infinity;
const lowestCore = (s: GameState) => s.members.reduce((a, b) => (coreAvg(b) < coreAvg(a) ? b : a));
const lowestStamina = (s: GameState) => s.members.reduce((a, b) => (b.state.stamina < a.state.stamina ? b : a));
const topAllure = (s: GameState) => s.members.reduce((a, b) => (b.skills.allure + b.skills.stage > a.skills.allure + a.skills.stage ? b : a));

/** 활동기 4주 중인가(activity.ts가 맞춘 단계). */
const live = (s: GameState) => s.activity?.phase === 'live';
/** 오늘 포함 최근 사흘 중 사녹(새벽 출근) 날 수. */
const prerecStreak = (s: GameState) => [0, 1, 2].filter((k) => s.activity?.sched[s.day - k]?.am?.task === 'act_prerec').length;
/** 보이는 코어 팬 수(activity.ts fansOf와 같은 식). */
const coreFans = (s: GameState) => s.members.reduce((a, m) => a + (s.activity?.core[m.id] ?? 0), 0) * RULES.activity.fans.perCore;

/** 지금 시기: 데뷔일이 정해졌고 그날이 지났으면 post. */
export function periodOf(st: GameState): IncidentPeriod {
  const d = st.company.debutDay;
  return typeof d === 'number' && st.day >= d ? 'post' : 'pre';
}
/** 시기 조건을 통과하는가. */
export const periodOk = (st: GameState, t: NonNullable<IncidentDef['t']>) => !t.period || t.period === periodOf(st);
/** 숨은 대표 성향에 따른 확률 배율. 성향이 비었으면(옛 저장) 실리로 봄. */
export function ceoScale(st: GameState, t: NonNullable<IncidentDef['t']>): number {
  if (!t.ceo) return 1;
  const style = (st.company.ceoStyle || '실리') as CeoStyle;
  return t.ceo[style] ?? 1;
}
/** 같은 묶음 사건이 최근 gap일 안에 열렸으면 쉼. */
export function familyResting(st: GameState, def: IncidentDef): boolean {
  const gap = def.family ? FAMILY_GAP[def.family] : undefined;
  if (!gap) return false;
  return st.incidents.some((i) => i.day > st.day - gap && incidentDef(i.id)?.family === def.family);
}
/** 그룹 전체 쉼(DEC-094): rules incidents.restById의 사건은 누구에게든 한 번 열리면 그 날 수 동안 다시 안 열림(멤버마다 쿨다운과 따로). */
export function idResting(st: GameState, id: string, R: Rules = RULES): boolean {
  // 공백기에는 정산 질문 사이에 최소 한 달을 둔다. 개별 제한을 끈 설정은 그대로 둔다.
  const base = R.incidents.restById?.[id];
  const rest = id === 'settle_q' && st.mode === 'offseason' && base ? Math.max(base, R.idol.monthDays) : base;
  return !!rest && st.incidents.some((i) => i.id === id && i.day > st.day - rest);
}
/** 시기 · 대표 성향을 반영한 발생 조건(p만 바뀜). 안 열리면 null. */
export function gateTrigger(st: GameState, t: NonNullable<IncidentDef['t']>): NonNullable<IncidentDef['t']> | null {
  if (!periodOk(st, t)) return null;
  const k = ceoScale(st, t);
  if (k <= 0) return null;
  return k === 1 || t.p === undefined ? t : { ...t, p: t.p * k };
}

// 부수 효과가 남기는 마지막 로그 대신 방금 마친 동시 일정 전체를 본다.
type Finished = readonly {task:string; members:string[]}[];
export function stageMembers(orders:Finished):string[]|null {
  const stage=orders.find(o=>['act_showcase','act_prerec','act_live'].includes(o.task));
  return stage?.members ?? null;
}

// 사건 id → 발생 조건. 숫자는 data/incidents.json의 t(가안).
const TRIGGERS: Record<string, Trigger> = {
  sick: (st, rng, t) => byMember((m) => m.state.stamina <= H(t), null)(st, rng, t),
  late_night: (st, rng, t) => byMember((m) => m.state.mental <= H(t), (m) => m.state.mental < (t.soft ?? 0))(st, rng, t),
  skip_practice: (st, rng, t) => byMember((m) => m.state.motivation <= H(t), (m) => m.state.motivation < (t.soft ?? 0))(st, rng, t),
  guard_check: (st, rng, t) => byMember((m) => guardOf(st, m) >= H(t), (m) => guardOf(st, m) >= (t.soft ?? 100))(st, rng, t),
  settle_q: (st, rng, t) => byMember(null, () => true)(st, rng, t),
  // 의욕이 넘치는데 체력은 바닥: 혼자 밤 연습(과로)
  night_practice: (st, rng, t) => byMember(
    (m) => m.state.motivation >= H(t) && m.state.stamina <= (t.stamina ?? 0),
    (m) => m.state.motivation >= (t.soft ?? 100) && m.state.stamina <= (t.stamina ?? 0) + 15,
  )(st, rng, t),
  family_call: (st, rng, t) => byMember(null, (m) => m.state.mental < (t.soft ?? 0))(st, rng, t),
  // 인기가 조금 붙으면 비교 글: 본업 평균이 가장 낮은 멤버
  compare_post: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100), (s) => s.members.reduce((a, b) => (coreAvg(b) < coreAvg(a) ? b : a)))(st, rng, t),
  group_silence: (st, rng, t) => byPair((p) => p.crack >= H(t), (p) => p.crack >= (t.soft ?? 100))(st, rng, t),
  part_dispute: (st, rng, t) => byPair(null, (p) => p.battle >= (t.soft ?? 100), contrastPairs)(st, rng, t),
  duo_request: (st, rng, t) => byPair(null, (p) => p.combi >= (t.soft ?? 100))(st, rng, t),
  // DEC-394: 9주차 월요일(from)부터. 그 전에는 주사위만 굴리고 버림(다른 사건의 난수 흐름이 바뀌지 않게)
  ceo_order: (st, rng, t) => { const c = byGroup(() => false, () => true)(st, rng, t); return st.day < (t.from ?? 0) ? [] : c; },
  budget_cut: (st, rng, t) => byGroup((s) => s.company.balance < H(t), (s) => s.company.trust < (t.soft ?? 0))(st, rng, t),
  fan_letter: (st, rng, t) => groupToMember((s) => s.group.fandom >= (t.soft ?? 100))(st, rng, t),
  sasaeng: (st, rng, t) => groupToMember((s) => s.group.fandom >= (t.soft ?? 100))(st, rng, t),
  live_slip: (st, rng, t) => byMember(null, (m) => m.skills.comm < (t.soft ?? 0))(st, rng, t),
  opinion_drop: (st, rng, t) => byGroup((s) => s.group.opinion <= H(t), (s) => s.group.popularity >= (t.soft ?? 100))(st, rng, t),
  rumor_article: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100))(st, rng, t),
  // 칭찬 반응: 장악 + 매혹이 가장 높은 멤버
  good_review: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100), (s) => s.members.reduce((a, b) => (b.skills.stage + b.skills.allure > a.skills.stage + a.skills.allure ? b : a)))(st, rng, t),
  // 실제 무대 업무 직후에만
  stage_mishap: (st, rng, t, orders) => {
    const who = stageMembers(orders);
    if (!who || !st.members.length || !roll(rng, t.p)) return [];
    return [{ members: [who.length ? pick(rng, who) : pick(rng, st.members).id], hard: false }];
  },
  variety_offer: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100), s=>pick(rng,risingMembers(s)))(st, rng, t),
  // ── 대표 지시(회사 이익 ↔ 멤버). 확률은 t.ceo 배율로 대표 성향마다 다름 ──
  ceo_extra_gig: (st, rng, t) => byGroup(() => false, () => true)(st, rng, t),
  ceo_push_one: (st, rng, t) => groupToMember((s) => s.members.length >= 2, topAllure)(st, rng, t),
  ceo_private: (st, rng, t) => groupToMember(() => true)(st, rng, t),
  ceo_sponsor: (st, rng, t) => byGroup(() => false, () => true)(st, rng, t),
  ceo_settle_delay: (st, rng, t) => byGroup(() => false, () => true)(st, rng, t),
  ceo_rest_order: (st, rng, t) => byGroup(() => false, (s) => s.members.some((m) => m.state.stamina < (t.soft ?? 0)))(st, rng, t),
  ceo_award_push: (st, rng, t) => groupToMember((s) => lowestStamina(s).state.stamina < (t.soft ?? 0), lowestStamina)(st, rng, t),
  ceo_trainee_warn: (st, rng, t) => groupToMember((s) => s.members.length >= 2, lowestCore)(st, rng, t),
  // ── 무대 아래(DEC-083): 매니저만 보는 얼굴 ──
  alone_practice: (st, rng, t) => byMember(null, (m) => m.state.motivation >= (t.soft ?? 100))(st, rng, t),
  // 월말 평가 며칠 전(soft = 달 안 날짜 하한)
  eval_eve: (st, rng, t) => groupToMember((s) => s.day % RULES.idol.monthDays >= (t.soft ?? Infinity), lowestCore)(st, rng, t),
  parent_call: (st, rng, t) => groupToMember(() => true)(st, rng, t),
  dorm_snack: (st, rng, t) => byPair(null, (p) => p.combi >= (t.soft ?? 100))(st, rng, t),
  skip_meal: (st, rng, t) => byMember(null, (m) => m.state.stamina < (t.soft ?? 0))(st, rng, t),
  // 생일(DEC-092): 무작위로 열지 않음 — 생일 날짜 아침에 bonds.ts birthdayMorning이 forceIncident로 엶(한 해 한 번).
  // 주사위는 예전처럼 한 번 굴리고 버림(난수 흐름을 그대로 둬 옛 시드 · 밸런스 시뮬 결과가 바뀌지 않게)
  birthday: (st, rng, t) => { groupToMember(() => true)(st, rng, t); return []; },
  hair_shop: (st, rng, t) => byMember(null, (m) => m.state.stamina < (t.soft ?? 0))(st, rng, t),
  after_stage: (st, rng, t, orders) => {
    const who = stageMembers(orders);
    if (!who || !st.members.length || !roll(rng, t.p)) return [];
    return [{ members: [who.length ? pick(rng, who) : pick(rng, st.members).id], hard: false }];
  },
  name_search: (st, rng, t) => byMember(null, (m) => m.state.mental < (t.soft ?? 0))(st, rng, t),
  // ── 활동기 그늘(DEC-085 §5): 활동 단계는 activity.ts가 맞춘 st.activity.phase, 문턱은 rules activity.incidents ──
  ceo_fansign_more: (st, rng, t) => byGroup(() => false, live)(st, rng, t),
  ceo_prerec_streak: (st, rng, t) => byGroup(() => false, (s) => live(s) && prerecStreak(s) >= RULES.activity.incidents.prerecStreak)(st, rng, t),
  ceo_diet_order: (st, rng, t) => groupToMember((s) => s.activity?.phase === 'prep' || live(s), topAllure)(st, rng, t),
  ceo_overseas_add: (st, rng, t) => byGroup(() => false, live)(st, rng, t),
  act_sasaeng_cam: (st, rng, t) => groupToMember((s) => live(s) && coreFans(s) >= RULES.activity.incidents.sasaengCore)(st, rng, t),
  act_schedule_cancel: (st, rng, t) => byMember((m) => live(st) && m.state.stamina <= RULES.activity.incidents.cancelStamina, null)(st, rng, t),
  act_fan_obsess: (st, rng, t) => byMember(null, (m) => live(st) && m.state.mental < RULES.activity.incidents.obsessMental)(st, rng, t),
  // ── DEC-093: 엔진이 직접 여는 사건(저절로는 안 열림) — 운동대회 부상(annual.ts) · 탈퇴 뒤 빈자리(exit.ts) ──
  sports_injury: () => [],
  // 기획 #371: 메일로 잡은 화보 촬영이 끝나기 20분 전(shoot-partner.ts)
  shoot_two_left: () => [],
  exit_after: () => [],
  // ── DEC-095 메인의 짐: 그 축 메인 실력이 팀보다 낮으면 활동기에 라이브 실수(확률 · 쉼은 rules team.liveMiss) ──
  live_mistake_vocal: (st, rng) => liveMiss(st, rng, 'vocal'),
  live_mistake_dance: (st, rng) => liveMiss(st, rng, 'dance'),
  live_mistake_rap: (st, rng) => liveMiss(st, rng, 'rap'),
};
function liveMiss(st: GameState, rng: Rng, ax: PartAxis): Candidate[] {
  const id = liveMissMember(st, ax, RULES);
  return id && roll(rng, RULES.team.liveMiss.p) ? [{ members: [id], hard: false }] : [];
}
export const TRIGGER_IDS = Object.keys(TRIGGERS);

const keyOf = (id: string, members: string[]) => `${id}:${[...members].sort().join('+')}`;

export function fillText(st: GameState, text: string, members: string[]): string {
  const nm = (id?: string) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
  const vars = { 이름: nm(members[0]), 이름A: nm(members[0]), 이름B: nm(members[1]), 그룹: st.group.name };
  return render(text, vars) ?? text.replace(/\{[^}]*\}/g, '');
}

export function openEight(st:GameState,media=false){
 const cue=media?newsPitch(st):st.running?pitch(st,st.running.order):undefined;
 if(!cue){
   if(!media&&st.running&&inEight(st)&&st.day>=7&&st.day%7<5){
     const id=doorCue(st,st.running.order);
     if(id)return openOne(st,doorDef(id)!,[],true);
   }
   return;
 }
 const def=incidentDef(cue.id)!;
 const inc=openOne(st,def,cue.who?[cue.who]:[],true);
 inc.page8=cue.page;
 inc.blocking=true;
 if(media&&cue.id==='live_slip')say8(st,inc.uid+'context',cue.who,sceneCuts[cue.page.code]!.direct);
 const msg=st.inbox.find(m=>m.incident===inc.uid)!;
 msg.text=cue.text.replaceAll('|','\n');
 return inc;
}

function openOne(st: GameState, def: IncidentDef, members: string[], hard: boolean): Incident {
  const k = keyOf(def.id, members);
  const inc: Incident = {
    uid: `i${st.day}.${st.minute}${hard ? 'h' : ''}:${k}`, id: def.id, members, day: st.day, minute: st.minute,
    deadline: nowAbs(st) + def.deadline, blocking: def.blocking, status: 'open', chosen: null,
  };
  startSearch(st, inc);
  const back = followText(st, def.id, members, RULES); // 지난 답에 따라 되돌아온 연락(#446)
  const storyText=inc.taeSearch ? "진태건이 어제 라이브 영상을 보여 줬다." : introduction(st,inc,def.id==='opinion_drop'&&inEight(st)&&
    lifeRng(st,'press',inc.uid).next()<L(RULES).press.truth.past);
  members=inc.members;
  st.incidents.push(inc);
  st.cooldown[k] = st.day + def.cooldown;
  if (back && !storyText) markFollow(st, def.id, members, RULES);
  if (def.selfTrain) for (const id of members) noteSelfTraining(st, id, st.day);
  leaderOnIncident(st, inc, def.family, RULES); // 대표 지시는 리더가 먼저 받음(DEC-095)
  const again = def.id === 'skip_practice' && members[0] && previous(st, members[0]) ? previous(st, members[0]) + ' ' : '';
  const from = def.channel === 'dm' && members[0] ? members[0] : 'system';
  st.inbox.push({
    id: `${inc.uid}#msg`, day: st.day, minute: st.minute, channel: def.channel, from, to: 'manager',
    text: again + (storyText ?? fillText(st, back ?? def.text, members)) + (again && ' ' + CARE.absence.guide), read: false, incident: inc.uid,
  });
  return inc;
}

/**
 * 조건이 맞은 사건 중 하나를 연다(한 번에 최대 max개). 문턱(hard) 후보가 가벼운(soft) 후보보다 먼저.
 * 같은 무리 안에서는 가중치로 뽑는다: 최근 며칠 안에 자주 열린 사건일수록 덜 뽑힘(한 사건이 몰리지 않게).
 * 하루 상한(전체 · 가벼운 것 · 같은 사건)은 config incidents(가안).
 */
export function checkIncidents(st: GameState, rng: Rng, max = 1, R: Rules = RULES, orders:Finished=[]): Incident[] {
  const L = R.incidents;
  const opened: Incident[] = [];
  const today = st.incidents.filter((i) => i.day === st.day);
  const recent = st.incidents.filter((i) => i.day > st.day - L.recentDays);
  let nToday = today.length;
  let softToday = today.filter((i) => !isHard(i)).length + slotsToday(st); // 맡기거나 묶어 비운 자리도 쓴 것으로 센다(#446)
  if (nToday >= L.perDay) return opened;
  const cands: { def: IncidentDef; c: Candidate }[] = [];
  for (const def of INCIDENTS) {
    const trig = TRIGGERS[def.id];
    const t = gateTrigger(st, def.t ?? {});
    if (!trig || !t || st.day < (t.day ?? 0) || familyResting(st, def) || !open(st, 'INC/' + def.id)) continue;
    if (today.filter((i) => i.id === def.id).length >= L.sameIdPerDay) continue;
    if (idResting(st, def.id, R)) continue;
    for (const c of trig(st, rng, t, orders)) {
      if(def.id==='skip_practice'&&st.incidents.some(i=>i.page8&&i.id==='sick'&&i.chosen!=='endure'&&i.day>=st.day-st.day%7&&i.members[0]===c.members[0]))continue;
      if(def.id==='duo_request'&&inEight(st)){
        const key=pairKey(c.members[0]!,c.members[1]!);
        const prior=st.incidents.filter(i=>i.story?.pair===key);
        if(key==='T01|T03'&&(st.day<14||st.day>=42&&!prior.length))continue;
        if(st.duoSync?.[key]?.video||prior.length>=2||prior.some(i=>i.story?.prepared))continue;
      }
      if (def.id === 'skip_practice' && c.members[0] && (absenceSafe(st, c.members[0]) || absenceTold(st, c.members[0]))) continue;
      if (!roomFor(st, def.id, R, c.members) || followOf(st, def.id, c.members, R) === 'settled') continue; // 일반 업무 하루 · 주 상한, 지난 답으로 해결된 일(#446)
      const k = keyOf(def.id, c.members);
      if ((st.cooldown[k] ?? -1) > st.day) continue;
      if (st.incidents.some((i) => i.status === 'open' && keyOf(i.id, i.members) === k)) continue;
      cands.push({ def, c });
    }
  }
  while (opened.length < max && nToday < L.perDay) {
    const hard = cands.filter((x) => x.c.hard);
    const pool = hard.length ? hard : softToday < L.softPerDay ? cands : [];
    if (!pool.length) break;
    const w = pool.map(({ def }) => (def.weight ?? 1) / (1 + L.recentPenalty * recent.filter((i) => i.id === def.id).length));
    let r = rng.next() * w.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (idx < pool.length - 1 && (r -= w[idx]!) > 0) idx++;
    const { def, c } = pool[idx]!;
    // 기존 추첨 순서를 보존한다. 근거가 없는 기사를 다른 연락으로 다시 뽑지 않는다.
    if(inEight(st)&&['sick','good_review','live_slip'].includes(def.id)){
      if(def.id==='sick'&&st.phase==='running'&&!st.queue.length){
        const book=st.filmBook??={tried:[],takes:[]};
        book.lowAtClose=st.day;
        const card=st.results.at(-1),m=st.members.find(x=>x.id===c.members[0]);
        if(card?.day===st.day&&m)card.text+='\n'+m.name+' · 퇴근 시 체력 '+Math.round(m.state.stamina);
      }
      break;
    }
    if(def.id==='fan_letter'&&st.teamOps&&entrusted(st.teamOps,'letters')){
      if(st.teamOps.numbers.letterDay!==st.day){
        st.teamOps.numbers.letters=(st.teamOps.numbers.letters??0)+10
        st.teamOps.numbers.letterDay=st.day
        takeSlot(st);logWork(st,st.teamOps,'letter',10)
        st.cooldown[keyOf(def.id,c.members)]=st.day+7
        const m=st.members.find(x=>x.id===c.members[0])
        if(m)m.state.mental=Math.min(100,m.state.mental+1)
      }
      break
    }
    // 일주일 안에 또 온 같은 유형은 묶고, 그 자리를 다른 일반 업무로 채우지 않는다. 문턱을 넘은 위기 사건은 이어서 본다(#446)
    if (bundled(st, def.id, R, c.members)) {
      st.cooldown[keyOf(def.id, c.members)] = st.day + def.cooldown; // 열린 것과 같은 간격으로 쉰다
      if (!c.hard) break;
      for (let i = cands.length - 1; i >= 0; i--) if (isGeneral(cands[i]!.def.id, R)) cands.splice(i, 1);
      continue;
    }
    const inc = openOne(st, def, c.members, c.hard);
    if (!c.hard) softToday++;
    nToday++;
    opened.push(inc);
    recent.push(inc);
    for (let i = cands.length - 1; i >= 0; i--) {
      const d = cands[i]!.def;
      if (d.id === def.id || (def.family && d.family === def.family && FAMILY_GAP[def.family])) cands.splice(i, 1);
    }
  }
  return opened;
}

/** 문턱으로 열린 사건인지(uid에 표시: i날.분h:…). 하루 가벼운 사건 수를 셀 때 씀. */
const isHard = (i: Incident) => /^i\d+\.\d+h:/.test(i.uid);

export const openIncidents = (st: GameState) => st.incidents.filter((i) => i.status === 'open');

/**
 * DEC-197 「하루씩」으로 확정한 주. 급하지 않은 사건은 분 단위 기한이 하루 진행 중에 지나도 처리하지 않고
 * 그날이 끝날 때(endDay)까지 열어 둔다(하루를 한 번에 진행해 답할 기회 없이 만료되던 문제). 사건 값은 그대로.
 */
export const dayHeld = (st: GameState) => !!st.studio?.plan?.daily && st.studio.week === Math.floor(st.day / 7);
const waitsDay = (st: GameState, i: Incident) => !i.blocking && dayHeld(st);
/** 지난주를 하루씩 보낸 판의 월요일, 일정을 확정하기 전. 확정하면 바로 dayHeld가 되므로 보이는 기한도 미리 같게 */
const heldSoon = (st: GameState, i: Incident) => !i.blocking && st.day % 7 === 0 && !!st.studio?.plan?.daily && st.studio.week === Math.floor(st.day / 7) - 1;
/** 화면에 보여 줄 기한(분, 절대). 그날 끝까지 기다리는 사건은 그날 23:59 */
export const dueOf = (st: GameState, i: Incident) => waitsDay(st, i) || heldSoon(st, i) ? absMin(st.day, 1439) : i.deadline;
/** 평일 하루 진행을 멈추는 사건(SPEC-flow §3 「일이 있는 날」): 오늘 첫 사건이 아직 열려 있을 때. 한 날에 하나뿐 */
export function dayStop(st: GameState): Incident | undefined {
  if (st.day % 7 >= 5 || !dayHeld(st)) return;
  const first = st.incidents.find((i) => i.day === st.day);
  return first?.status === 'open' && !first.blocking ? first : undefined;
}
export const hasBlocking = (st: GameState) => st.incidents.some((i) => i.status === 'open' && i.blocking);

export function optionOpen(st: GameState, o: IncidentOption, R: Rules): boolean {
  return meetsNeed(st, o.need, R) && !optionBlock(st, o, R);
}

export interface IncidentResult { incident: Incident; def: IncidentDef; option: IncidentOption; roll: Roll | null; event: GameEvent; auto: boolean; /** 팀 역할 한 줄(리더가 도움 · 파트 바꿈, DEC-095) */ note?: string }

export function incidentFor(inc: Incident) {
  const def = incidentDef(inc.id);
  if (!inc.taeSearch || !def) return def;
  return { ...def, title: '어제 라이브', options: def.options.map(o => ({
    ...o, label: searchAnswer(o.id)?.label ?? o.label, reply: null
  })) };
}

function settle(st: GameState, inc: Incident, optId: string, rng: Rng, R: Rules, auto: boolean): IncidentResult | null {
  const def = incidentFor(inc);
  const opt = def?.options.find((o) => o.id === optId);
  if (!def || !opt || inc.status !== 'open') return null;
  let roll: Roll | null = null;
  let eff: Effects = opt.effects ?? {};
  let scale = 1;
  const visit=inc.page8&&inc.id==='sick'&&optId==='clinic';
  if(!allows8(st,inc,optId,R))return null;
  if (opt.check && !visit) {
    if (auto) eff = opt.fail ?? {}; // 멤버가 혼자 처리하면 판정 없이 실패 쪽
    else {
      roll = rollCheck(st, { ...opt.check, members: inc.members }, rng, R);
      const good = roll.grade === 'great' || roll.grade === 'success';
      eff = (good ? opt.success : opt.fail) ?? {};
      scale = R.gradeScale[roll.grade];
    }
  }
  if(inc.page8&&optId==='use')eff={};
  if(inc.page8?.short&&optId==='rest')eff={'m.stamina':18};
  if(inc.story?.pair&&optId==='plan'){
    eff={...eff};
    delete eff['group.fandom']; // 실제 두 사람 영상이 공개될 때만
  }
  const ev = buildEvent(st, { id: `${inc.uid}>${opt.id}`, day: st.day, minute: st.minute, kind: inc.id }, eff, { members: inc.members, scale }, R);
  if (!auto) for (const d of ev.deltas) {
    if (d.kind === 'skill' && d.by > 0) d.by *= R.studio.eventRate;
  }
  bandGains(ev.deltas, inc.id, R);
  if (roll) ev.deltas.push({ kind: 'xp', skill: opt.check!.skill, by: roll.grade === 'great' ? 2 : 1 });
  if (!auto) solvePair(st, inc.id, opt.id, inc.members, !roll || roll.grade === 'great' || roll.grade === 'success', R);
  applyEvent(st, ev, R);
  if(!auto&&inc.id==='skip_practice'&&inc.members[0])noteAbsence(st,inc.members[0]); // DEC-416: 며칠 뒤 LINK로 다시
  const note = teamOnResolve(st, inc, opt.id, ev.deltas, auto, R); // 리더의 갈등 해결 + · 라이브 실수 파트 바꾸기(DEC-095)
  inc.status = auto ? 'expired' : 'done';
  inc.chosen = opt.id;
  if (inc.id === 'skip_practice' && inc.members[0]) remember(st, inc.members[0], opt.id, inc.uid);
  noteWork(st, inc.id, inc.members, opt.id, roll ? roll.grade === 'great' || roll.grade === 'success' : undefined, auto, R);
  shootChosen(st, inc, opt.id, auto, R);
  const who = inc.members[0];
  if(inc.taeSearch && !auto){
    scheduleSearch(st,opt.id);
  }else if(inc.id.startsWith('door_')){
    if(!auto)resolveDoor(st,inc,opt.id);
  }else if(inc.page8&&!auto){
    const reply=inc.id==='sick'?careChoice(st,inc,opt.id):inc.page8.take?cutChoice(st,inc,opt.id):fieldChoice(st,inc,opt.id);
    if(reply)say8(st,inc.uid+'answer',who!,reply);
  }else if(inc.story&&!auto){
    const reply=storyReply(inc,opt.id,!roll||roll.grade==='success'||roll.grade==='great');
    if(reply&&who)st.inbox.push({id:inc.uid+'#reply',day:st.day,minute:st.minute,from:who,to:'manager',
      channel:def.channel==='group'?'group':'dm',text:reply,read:false});
  }else if (opt.reply && who && !auto) {
    st.inbox.push({ id: `${inc.uid}#reply`, day: st.day, minute: st.minute + 1, channel: def.channel === 'group' ? 'group' : 'dm', from: who, to: 'manager', text: opt.reply, read: false });
  }
  return { incident: inc, def, option: opt, roll, event: ev, auto, ...(note ? { note } : {}) };
}

/** 플레이어가 선택지를 고름. 잠긴 선택지는 거절(null). */
export function chooseIncident(st: GameState, uid: string, optId: string, rng: Rng, R: Rules): IncidentResult | null {
  const inc = st.incidents.find((i) => i.uid === uid);
  const opt = inc && incidentDef(inc.id)?.options.find((o) => o.id === optId);
  if (!inc || !opt || !optionOpen(st, opt, R)) return null;
  return settle(st, inc, optId, rng, R, false);
}

/** 시한이 지난 사건: 기질 기준 기본값으로 멤버가 처리. force면 시한과 상관없이(밤 정산). */
export function expireIncidents(st: GameState, rng: Rng, R: Rules, force = false): IncidentResult[] {
  const out: IncidentResult[] = [];
  for (const inc of openIncidents(st)) {
    if (!force && (inc.deadline > nowAbs(st) || waitsDay(st, inc))) continue;
    const def = incidentDef(inc.id)!;
    let optId: string;
    if ('fixed' in def.default) optId = def.default.fixed;
    else {
      const m = st.members.find((x) => x.id === inc.members[0]);
      optId = m && m.temper[def.default.by] >= 50 ? def.default.high : def.default.low;
    }
    const r = settle(st, inc, optId, rng, R, true);
    if (r) out.push(r);
  }
  return out;
}

export function nextDeadline(st: GameState): number | null {
  const ds = openIncidents(st).filter((i) => !waitsDay(st, i)).map((i) => i.deadline);
  return ds.length ? Math.min(...ds) : null;
}

/**
 * 미룬 급한 일(하루 카드, DEC-078)이 사건으로 커짐. 확률 없이 바로 연다(문턱 사건으로 셈).
 * 이미 열려 있거나 쉬는 기간(cooldown)이면 열지 않음 → null.
 */
export function forceIncident(st: GameState, id: string, members: string[]): Incident | null {
  const def = incidentDef(id);
  if (!def) return null;
  const k = keyOf(def.id, members);
  if ((st.cooldown[k] ?? -1) > st.day || idResting(st, def.id)) return null;
  if (st.incidents.some((i) => i.status === 'open' && keyOf(i.id, i.members) === k)) return null;
  return openOne(st, def, members, true);
}
