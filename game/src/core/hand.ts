import {allowed,additions,blocked,schedule,span} from './schedule';
import { originalMin } from './original-min';
import {planDuo,pendingDuo} from './duo';
import {firstWeekend,postLock} from './first-week08';
import {reservedDays} from './post-state';
// 하루 업무 카드(DEC-078, 08-spec/systems/con-05-task-cards.md → DEC-101 개편). 화면 · 브라우저 API를 쓰지 않는다.
// 하루 = 오전 · 오후 두 칸. 칸마다 손패 카드 하나 또는 「직접 일정 잡기」의 기본 프로그램(시기마다 3~5개, 늘 고를 수 있음. rules hand.programs).
// 안에서는 카드 · 프로그램 하나 = 그 칸 시간만큼 업무 하나를 큐에 거는 것(enqueue · advance · 판정 · 결과 카드는 그대로).
// 손패(DEC-101): 조건이 맞을 때만 오는 제안(키우기 · 기회) · 급한 일 · 후속. 최대 장 수 · 시한 · 다시 뽑기는 config hand(가안).
// 카드 종류 6(트레이닝 · 프로듀싱 · 스케줄 · 케어 · 교류 · 매니지먼트)은 분류 라벨일 뿐 — 업무 id로 찾음(catOf), 저장하지 않음.
// 카드 이유 문장에는 숫자를 넣지 않는다. 숨김 값(관계 · 포텐)은 고르는 데만 쓰고 글로 내보내지 않는다.
import handJson from '../../data/hand.json';
import morningJson from '../../data/morning.json';
import tutorialJson from '../../data/tutorial.json';
import type { ProgramDef, ProgramPeriod, Rules } from './config';
import { open, note, when } from './story-mark';
import { activityMorning, isLocked, slotStageChance } from './activity';
import { dequeue, enqueue, startRun } from './day';
import { comboPreview, type ComboView } from './raising';
import { forceIncident, incidentDef } from './incidents';
import { followCards, markCard } from './followup';
import { IDOL_TYPES, idolMargin } from './idol';
import { SKILL_LABEL } from './labels';
import { competenceLevel } from './manager';
import {
  SKILLS, type CardCat, type CardKind, type GameState, type HandCard, type HandState, type Member, type ResultCard,
  type SkillId, type SlotId, type SlotPick,
} from './model';
import { drillOn, featureOpen, type Feature } from './opening';
import { personalDay } from './week-plan';
import { PRESSURE_TEXT, debtStage } from './pressure-state';
import supportJson from '../../data/support.json';
import { paidKindCost } from './support-state';
import { clientWeight, noteTier, tierAtLeast, type GateId } from './recognition-state';
import { Rng } from './rng';
import { approachOf, approachOpen, forcedApproach, previewEffects, previewTask, taskDef, taskMinutes, type TaskPreview } from './tasks';
import { partnerFor } from './shoot-partner';
import { render } from '../text/josa';

interface UrgentTpl { id: string; incident: string; metric: string; dir: 'low' | 'high'; task: string; approach: string; days: number; reason: string[] }
interface ChanceTpl { task: string; approach: string; pick?: SkillId; reason: string[]; when?: string[]; /** DEC-129 ③ 이 인지도 문이 열려야 섭외가 옴 */ tier?: GateId }
interface HandData {
  rest: { id: 'dorm' | 'one' | 'out'; task: string; label: string; who: string; note: string }[];
  urgent: UrgentTpl[];
  grow: {
    taskBySkill: Record<SkillId, [string, string]>;
    weak: string[]; near: string[]; gap: string[];
    pair: { task: string; approach: string; reason: string[] };
  };
  chance: ChanceTpl[];
  lines: Record<'chanceLost' | 'urgentLost' | 'slotByIncident' | 'cardBack', string>;
  /** DEC-101 */
  kinds: Record<CardCat, string>;
  kindOf: Record<string, CardCat>;
  origin: Record<'urgent' | 'offer' | 'follow', string>;
  titles: { urgent: Record<string, string>; grow: Record<'weak' | 'near' | 'gap' | 'pair', string>; chance: Record<string, string>; follow: string };
  ui: { programRow: string; programRowNote: string; programAsk: string; pickOne: string; pickTwo: string; noMember: string; emptyHand: string; who: string; left: { today: string; tomorrow: string; days: string } };
  programNote: Record<string, string>;
  /** 와이어프레임 v2(DEC-108) 화면 고정 글(data/hand.json home, _todo codex) */
  home: Record<'title' | 'pickCard' | 'pickHead' | 'putIn' | 'startDay' | 'endDay' | 'back' | 'filterAll' | 'filterLabel' | 'success' | 'more' | 'everyone' | 'emptyTile' | 'locked' | 'waitOne' | 'waitMany' | 'waitOther' | 'arc' | 'brief' | 'paperTag' | 'placeGoal' | 'runChip' | 'peekHint' | 'resultMore' | 'gutLabel' | 'skip', string> & { places: Record<string, string>; gut: Record<'high' | 'fair' | 'shaky' | 'hard', string>; mood: Record<'up' | 'mid' | 'tense', string>; line: { skill: string; money: string }; clock: { debut: string; year: string }; band: { label: string; grade: string }; motion: Record<string, { css: string; art: string }>; today: Record<'title' | 'unread', string> };
}
export const HAND_DATA = handJson as unknown as HandData;
/** DEC-129 돈으로 사는 일 화면 글(data/support.json, 자리글). */
export const SUPPORT_TEXT = supportJson as unknown as { programNote: Record<string, string>; ui: { noMoney: string; onLeave: string; lessonLimit: string } };
export const SLOTS: SlotId[] = ['am', 'pm', 'eve'];
export const SLOT_NAME: Record<SlotId, string> = { am: '오전', pm: '오후', eve:'저녁' };
export const KIND_NAME: Record<CardKind, string> = { urgent: '급한 일', grow: '키우기', chance: '기회' };
/** 카드 종류 6의 순서와 이름(DEC-101). */
export const CATS = Object.keys(HAND_DATA.kinds) as CardCat[];
export const CAT_NAME: Record<CardCat, string> = HAND_DATA.kinds;
/** 업무의 카드 종류. 표에 없는 업무(새로 생긴 것)는 매니지먼트로 둠 — 시험이 모든 업무가 표에 있는지 지킴. */
export const catOf = (task: string): CardCat => HAND_DATA.kindOf[task] ?? 'management';
export type CardOrigin = 'urgent' | 'offer' | 'follow';
/** 카드 출처: 급한 일 · 후속(결과에서 이어짐) · 제안(조건이 맞아 들어온 키우기 · 기회 · 준비). */
export const originOf = (c: Pick<HandCard, 'kind' | 'follow'>): CardOrigin => (c.follow ? 'follow' : c.kind === 'urgent' ? 'urgent' : 'offer');
/** 카드 겉 제목. 옛 카드(제목 없음)는 업무 이름. */
export const cardTitle = (c: HandCard): string => c.title || (taskDef(c.task)?.name ?? c.task);
/** 마감 글(오늘까지 · 내일까지 · n일 남음). */
export function cardLeft(st: GameState, c: HandCard): string {
  const L = HAND_DATA.ui.left;
  return c.expires <= st.day ? L.today : c.expires === st.day + 1 ? L.tomorrow : render(L.days, { n: String(c.expires - st.day + 1) }) ?? L.days;
}
const debuted = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
/** 제안이 오는 조건 낱말(hand.json when). 모르는 낱말은 거짓. */
const whenOk = (st: GameState, when?: string[]) => !when || when.every((w) => (w === 'debuted' ? debuted(st) : false));
export const PRACTICE_TASK = 'practice_group';
export const JOINT_TASK = 'train_joint';
/** 새 저장 첫 이틀의 네 명 합동 연습(DEC-117, data/tasks.json) */
export const TEAM4_TASK = 'train_team4';

/** 카드 묶음(멤버 이름을 채운 글). */
interface Cand { kind: CardKind; task: string; approach: string | null; members: string[]; reason: string; title?: string; need: string | null; days: number; weight: number; partner?: string; /** 툴의 이벤트 id(급한 일은 없음) */ ev?: string }

function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(st.rng);
  const out = f(rng);
  st.rng = rng.state;
  return out;
}

const nm = (st: GameState, id?: string) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
function fill(st: GameState, tpl: string, members: string[], extra: Record<string, string> = {}): string {
  const vars = { 이름: nm(st, members[0]), 이름A: nm(st, members[0]), 이름B: nm(st, members[1]), ...extra };
  return render(tpl, vars) ?? tpl.replace(/\{[^}]*\}/g, '').trim();
}
const pickText = (rng: Rng, xs: string[]) => xs[rng.int(0, xs.length - 1)] ?? '';
const keyOf = (task: string, members: string[]) => `${task}:${[...members].sort().join('+')}`;

/** 첫 주 업무 큐 해금 뒤 활동기와 공백기 모두 일 단위 손패를 쓴다. */
export function handActive(st: GameState, R: Rules): boolean {
  return featureOpen(st, 'queue', R); // PR #237: 공백기도 하루 모드 주간표로 돈다
}

function emptyHand(): HandState {
  return { day: -1, seq: 0, cards: [], rerolls: 0, slots: { am: null, pm: null, eve:null }, played: {} };
}
export function handOf(st: GameState): HandState {
  if (!st.hand) st.hand = emptyHand();
  return st.hand;
}

// ── 급한 일: 사건 문턱 가까이 간 지표 ───────────────────────
const hardOf = (incident: string) => incidentDef(incident)?.t?.hard;

/** 급한 일 선을 넘은 것들(가장 급한 것 먼저). 숫자는 고르는 데만 씀. */
export function urgentNeeds(st: GameState, R: Rules): { tpl: UrgentTpl; members: string[]; severity: number }[] {
  const out: { tpl: UrgentTpl; members: string[]; severity: number }[] = [];
  const M = R.hand.urgentMargin;
  for (const tpl of HAND_DATA.urgent) {
    const hard = hardOf(tpl.incident);
    const margin = M[tpl.metric] ?? 10;
    if (tpl.metric === 'settle') {
      if (typeof st.company.debutDay !== 'number' || !st.settle) continue;
      for (const m of st.members) if ((st.settle[m.id]?.pnl ?? 0) < 0) out.push({ tpl, members: [m.id], severity: 0.5 });
      continue;
    }
    if (hard === undefined) continue;
    const line = tpl.dir === 'low' ? hard + margin : hard - margin;
    const sev = (v: number) => (tpl.dir === 'low' ? (line - v) / margin : (v - line) / margin);
    if (tpl.metric === 'stamina' || tpl.metric === 'mental' || tpl.metric === 'motivation') {
      const k = tpl.metric;
      for (const m of st.members) { const s = sev(m.state[k]); if (s >= 0) out.push({ tpl, members: [m.id], severity: s }); }
    } else if (tpl.metric === 'guard') {
      for (const m of st.members) { const min = originalMin(st, `URGENT/${tpl.id}:${m.id}`, m.id, 'guard', line); const s = ((st.rel.mgr[m.id]?.guard ?? 0) - min) / margin; if (s >= 0) out.push({ tpl, members: [m.id], severity: s }); }
    } else if (tpl.metric === 'crack') {
      for (const p of Object.values(st.rel.pairs)) { const s = sev(p.crack); if (s >= 0) out.push({ tpl, members: [p.a, p.b], severity: s }); }
    } else if (tpl.metric === 'opinion') {
      const s = sev(st.group.opinion);
      if (s >= 0) out.push({ tpl, members: [], severity: s });
    }
  }
  return out.sort((a, b) => b.severity - a.severity);
}

/** 그 급한 일이 아직 선 너머인가(시한이 지났을 때 사건으로 키울지). */
function stillUrgent(st: GameState, card: HandCard, R: Rules): boolean {
  return urgentNeeds(st, R).some((n) => n.tpl.id === card.need && keyOf(n.tpl.task, n.members) === keyOf(card.task, card.members));
}

function urgentCands(st: GameState, R: Rules, rng: Rng): Cand[] {
  return urgentNeeds(st, R).map(({ tpl, members, severity }) => ({
    kind: 'urgent' as const, task: tpl.task, approach: tpl.approach, members, need: tpl.id, days: tpl.days,
    reason: fill(st, pickText(rng, tpl.reason), members), title: fill(st, HAND_DATA.titles?.urgent?.[tpl.id] ?? '', members), weight: 1 + severity,
  }));
}

// ── 키우기: 약한 축 · 유형 직전 · 포텐까지 많이 남은 축 · 짝 연습 ─────
function growCard(st: GameState, R: Rules, m: Member, skill: SkillId, text: string, weight: number, key: 'weak' | 'near' | 'gap', extra: Record<string, string> = {}): Cand {
  const [task, approach] = HAND_DATA.grow.taskBySkill[skill];
  return {
    kind: 'grow', task, approach, members: [m.id], need: null, days: R.hand.expireDays.grow, weight, ev: 'GROW/' + key,
    reason: fill(st, text, [m.id], { 축: SKILL_LABEL[skill], ...extra }),
    title: fill(st, HAND_DATA.titles?.grow?.[key] ?? '', [m.id], { 축: SKILL_LABEL[skill], ...extra }),
  };
}

function growCands(st: GameState, R: Rules, rng: Rng): Cand[] {
  const G = R.hand.grow;
  const out: Cand[] = [];
  const D = HAND_DATA.grow;
  for (const m of st.members) {
    const weak = SKILLS.reduce((a, k) => (m.skills[k] < m.skills[a] ? k : a), SKILLS[0]!);
    // 약한 축(DEC-101): 늘 한 장이 아니라 그 축이 멤버 평균보다 weakBehind 이상 뒤처질 때만. 그냥 약점 연습은 직접 일정 잡기에서
    const avgWeak = st.members.reduce((a, x) => a + x.skills[weak], 0) / st.members.length;
    const weakText = pickText(rng, D.weak); // 글은 늘 뽑아 난수 흐름을 그대로 둠
    if (st.members.length >= 2 && m.skills[weak] <= avgWeak - R.hand.when.weakBehind) out.push(growCard(st, R, m, weak, weakText, 1, 'weak'));
    // 유형 직전: 지금 대표가 아닌 유형 중 문턱까지 nearGap 안. 가장 모자란 축을 연습
    const v = Object.fromEntries(SKILLS.map((k) => [k, Math.round(m.skills[k])])) as Record<SkillId, number>;
    const main = st.idol[m.id]?.profile.main;
    let best: { name: string; skill: SkillId; margin: number } | null = null;
    for (const t of IDOL_TYPES) {
      if (!t.enabled || t.id === main) continue;
      const mg = idolMargin(t, v);
      if (mg >= 0 || mg < -G.nearGap) continue;
      const axis = t.conds.flatMap((c) => c.axes).reduce((a, k) => (v[k] < v[a] ? k : a));
      if (!best || mg > best.margin) best = { name: t.name, skill: axis, margin: mg };
    }
    if (best) out.push(growCard(st, R, m, best.skill, pickText(rng, D.near), 1.5, 'near', { 유형: best.name }));
    // 종목별 훈련 추천 순서 유지. 도달 가능한 실력은 전원 100.
    const target=m.practiceTargets ?? m.potential.ceiling;
    const gapK = SKILLS.reduce((a, k) => (target[k] - m.skills[k] > target[a] - m.skills[a] ? k : a), SKILLS[0]!);
    if (gapK !== weak && target[gapK] - m.skills[gapK] >= G.gapMin) out.push(growCard(st, R, m, gapK, pickText(rng, D.gap), 1, 'gap'));
  }
  // 짝 연습: 콤비가 하한 이상인 쌍 중 가장 높은 쌍
  const pairs = Object.values(st.rel.pairs).filter((p) => p.combi >= G.pairMin).sort((a, b) => b.combi - a.combi);
  const p = pairs[0];
  if (p) out.push({ kind: 'grow', task: D.pair.task, approach: D.pair.approach, members: [p.a, p.b], need: null, days: R.hand.expireDays.grow, weight: 1, ev: 'GROW/pair', reason: fill(st, pickText(rng, D.pair.reason), [p.a, p.b]), title: fill(st, HAND_DATA.titles?.grow?.pair ?? '', [p.a, p.b]) });
  return out;
}

// ── 기회: 섭외 · 행사 · 촬영 · 돈 버는 일 ─────────────────
function chanceCands(st: GameState, R: Rules, rng: Rng): Cand[] {
  const out: Cand[] = [];
  for (const c of HAND_DATA.chance) {
    const t = taskDef(c.task);
    if (!t || !whenOk(st, c.when) || !tierAtLeast(st, R, c.tier)) continue; // 조건이 맞을 때만(DEC-101) · 인지도 문(DEC-129 ③)
    let members: string[] = [];
    if (t.arity === 1) {
      if (!st.members.length) continue;
      const k = c.pick;
      members = [(k ? st.members.reduce((a, b) => (b.skills[k] > a.skills[k] ? b : a)) : st.members[rng.int(0, st.members.length - 1)]!).id];
    } else if (t.arity === 2) continue;
    const reason = fill(st, pickText(rng, c.reason), members), partner = partnerFor(st, R, c.task, reason);
    out.push({ kind: 'chance', task: c.task, approach: c.approach, members, need: null, days: R.hand.expireDays.chance, weight: clientWeight(st, R, c.task), ev: 'OFFER/' + c.task, reason, ...(partner ? { partner } : {}), title: fill(st, HAND_DATA.titles?.chance?.[c.task] ?? '', members) });
  }
  return out;
}

function candsOf(st: GameState, kind: CardKind, R: Rules, rng: Rng): Cand[] {
  return kind === 'urgent' ? urgentCands(st, R, rng) : kind === 'grow' ? growCands(st, R, rng) : chanceCands(st, R, rng);
}

function pickWeighted(rng: Rng, xs: Cand[]): Cand | undefined {
  if (!xs.length) return undefined;
  let r = rng.next() * xs.reduce((a, c) => a + c.weight, 0);
  for (const c of xs) if ((r -= c.weight) <= 0) return c;
  return xs[xs.length - 1];
}

// ── 블록용 제안(DEC-178) ─────────────────────────────────
/** 주간 블록 카드로 넣을 수 있는 제안 업무인가(rules weekBlocks.offers.acts). */
export const blockOfferTask = (R: Rules, task: string) => Object.values(R.weekBlocks.offers.acts).includes(task);
/** 이번 주 계획(StudioState)의 칸에 이미 넣은 제안 카드 uid. 꽉 참 · 다시 뽑기에서 밀지 않는다. */
export function plannedCards(st: GameState): Set<string> {
  const w = st.studio, out = new Set<string>(reservedDays(st).keys()); // DEC-200 잡아 둔 날이 남은 제안도
  if (!w) return out;
  for (const j of [...(w.jobs ?? []), ...Object.values(w.calendar ?? {}), ...Object.values(w.afternoons ?? {})]) if (j?.card) out.add(j.card);
  return out;
}
/** uid에서 0~1 값(난수 흐름을 건드리지 않고 제안마다 수명을 고르게 섞는다). */
function uidShare(uid: string): number {
  let h = 2166136261;
  for (const ch of uid) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}
/**
 * 블록용 제안의 시한: 들어온 다음 주 금요일(주중에 들어오면 확정한 평일이 금요일 밤까지 쭉 돌아 다음 주에야 넣을 수 있음).
 * 일부(longShare)는 그다음 주 금요일까지. 원래 시한이 더 길면 그대로.
 */
export function blockOfferExpires(day: number, uid: string, base: number, R: Rules): number {
  const weeks = uidShare(uid) < R.weekBlocks.offers.longShare ? 2 : 1;
  return Math.max(base, Math.floor(day / 7) * 7 + 4 + 7 * weeks);
}

// 방송은 직접 편성도 가능하지만 POST로 들어온 라이브 제안은 다른 주간 제안과 같은 회신 기한을 쓴다.
const weeklyFanMail = (st: GameState, c: HandCard) =>
  st.opening?.flow==='fixed4' && (!!st.firstWeek08?.free||st.day>=7) && c.kind==='chance' &&
  c.task==='pr_fan' && c.approach==='live' && !c.follow && !c.song;

/** 이미 받은 살아 있는 메일도 같은 UID와 읽음 상태로 정정한다. 완료·만료 건은 되살리지 않는다. */
export function normalizeWeeklyFanMail(st: GameState, R: Rules): void {
  for(const c of st.hand?.cards??[]){
    if(c.expires<st.day||!weeklyFanMail(st,c))continue;
    const rec=st.post?.cases[c.uid];
    if(rec&&rec.status!=='open'&&rec.status!=='hold')continue;
    c.expires=blockOfferExpires(c.day,c.uid,c.expires,R);
    if(rec)rec.expires=c.expires;
  }
}

function addCard(st: GameState, h: HandState, c: Cand, R: Rules): HandCard {
  const uid = `h${st.day}.${h.seq++}`;
  const base = st.day + Math.max(1, c.days) - 1;
  const card: HandCard = {
    uid, kind: c.kind, task: c.task, approach: c.approach, members: c.members,
    reason: c.reason, need: c.need, day: st.day, expires: c.kind === 'chance' && blockOfferTask(R, c.task) ? blockOfferExpires(st.day, uid, base, R) : base,
    ...(c.title ? { title: c.title } : {}), ...(c.partner ? { partner: c.partner } : {}),
  };
  h.cards.push(card);
  // 꽉 차면 가장 오래된 키우기 → 기회 순으로 밀려남. 급한 일 · 블록에 넣은 제안은 밀지 않음
  const keep = plannedCards(st);
  while (h.cards.length > R.hand.draw.max) {
    const drop = h.cards.find((x) => x.kind === 'grow' && x !== card && !x.song && !keep.has(x.uid)) ?? h.cards.find((x) => x.kind === 'chance' && x !== card && !x.song && !x.milestone && !keep.has(x.uid));
    if (!drop) break;
    h.cards.splice(h.cards.indexOf(drop), 1);
  }
  return card;
}

/**
 * 데뷔곡 수정안 리허설 카드(DEC-125, song.ts가 부름): 손패에 한 장 넣음(이미 있으면 새로 안 만들고 그 장을 돌려줌).
 * 시한(expires)은 부르는 쪽이 정함. 이 카드는 다시 뽑기 · 꽉 참으로 안 밀림. 하루 칸 하나를 쓰는 건 다른 카드와 같음.
 */
export function addSongCard(st: GameState, R: Rules, o: { task: string; approach: string | null; members: string[]; title: string; reason: string; expires: number }): HandCard | null {
  if (!taskDef(o.task)) return null;
  const h = handOf(st);
  const have = h.cards.find((c) => c.song && c.task === o.task);
  if (have) return have;
  const card: HandCard = {
    uid: `h${st.day}.${h.seq++}`, kind: 'grow', task: o.task, approach: o.approach, members: o.members, reason: o.reason, need: null,
    day: st.day, expires: Math.max(st.day, o.expires), song: true, ...(o.title ? { title: o.title } : {}),
  };
  h.cards.push(card);
  const keep = plannedCards(st);
  while (h.cards.length > R.hand.draw.max) {
    const drop = h.cards.find((x) => x.kind === 'grow' && !x.song && !keep.has(x.uid)) ?? h.cards.find((x) => x.kind === 'chance' && !x.song && !x.milestone && !keep.has(x.uid));
    if (!drop) break;
    h.cards.splice(h.cards.indexOf(drop), 1);
  }
  return card;
}

/**
 * n장 뽑기. 급한 일이 있으면 1장은 급한 일(allowUrgent), 나머지는 키우기 · 기회 중 손패에 적은 쪽.
 * 같은 업무 + 같은 멤버 카드는 두 장 두지 않음. 후보가 없으면 덜 뽑힘(연습생 0명이어도 오류 없음).
 */
export function drawCards(st: GameState, n: number, R: Rules, opts: { allowUrgent?: boolean; exclude?: Set<string>; noTask?: string } = {}): HandCard[] {
  const h = handOf(st);
  const out: HandCard[] = [];
  const allowUrgent = opts.allowUrgent ?? true;
  withRng(st, (rng) => {
    for (let i = 0; i < n; i++) {
      // DEC-235 들어줬고 아직 처리 전인 급한 일과 같은 카드는 다시 안 뽑음
      const booked = (st.urgentBooked ?? []).filter((b) => !b.done).map((b) => b.card);
      const has = new Set([...h.cards, ...booked].map((c) => keyOf(c.task, c.members)));
      const ok = (c: Cand) => !has.has(keyOf(c.task, c.members)) && !opts.exclude?.has(keyOf(c.task, c.members)) && !!taskDef(c.task) && c.task !== opts.noTask && (!c.ev || open(st, c.ev));
      const order: CardKind[] = [];
      if (i === 0 && allowUrgent) order.push('urgent');
      const g = h.cards.filter((c) => c.kind === 'grow').length, ch = h.cards.filter((c) => c.kind === 'chance').length;
      const first: CardKind = g < ch ? 'grow' : ch < g ? 'chance' : rng.next() < 0.5 ? 'grow' : 'chance';
      order.push(first, first === 'grow' ? 'chance' : 'grow');
      let picked: Cand | undefined;
      for (const kind of order) {
        picked = pickWeighted(rng, candsOf(st, kind, R, rng).filter(ok));
        if (picked) break;
      }
      if (!picked) break;
      if (picked.kind === 'urgent' && h.cards.length >= R.hand.draw.max && h.cards.every((c) => c.kind === 'urgent')) break;
      const card=addCard(st,h,picked,R);
      if(weeklyFanMail(st,card))card.expires=blockOfferExpires(card.day,card.uid,card.expires,R);
      out.push(card);
    }
  });
  return out;
}

// ── 아침: 시한 지난 카드 정리 + 새 카드 ─────────────────
export interface MorningNote { lines: string[]; news: string[] }

/** 오늘 처음이면 시한 지난 카드를 치우고 새 카드를 받음. 이미 받았으면 아무것도 안 함. */
export function ensureHand(st: GameState, R: Rules): MorningNote {
  const note: MorningNote = { lines: [], news: [] };
  if (firstWeekend(st) || !handActive(st, R)) return note;
  const h = handOf(st);
  normalizeWeeklyFanMail(st,R);
  if (h.day === st.day) return note;
  // DAY 1에 미리 뽑은 제안은 첫 배치 가능일로 이월. 기존 저장의 열람 기록도 같은 UID로 유지.
  if (postLock(st) === 'joint') {
    for (const c of h.cards) {
      if (c.day !== 0 || c.kind !== 'chance' || c.follow || c.song) continue;
      const rec = st.post?.cases[c.uid];
      if (rec && rec.status !== 'open') continue;
      c.expires += st.day - c.day;
      c.day = st.day;
      if (rec) { rec.day = c.day; rec.expires = c.expires; }
    }
  }
  const first = h.day < 0;
  for (const c of [...h.cards]) {
    if (c.expires >= st.day) continue;
    h.cards.splice(h.cards.indexOf(c), 1);
    const name = taskDef(c.task)?.name ?? c.task;
    if (c.kind === 'chance') note.news.push(fill(st, HAND_DATA.lines.chanceLost, c.members, { 업무: name }));
    if (c.kind === 'urgent') {
      const who = c.members.length ? ` — ${c.members.map((id) => nm(st, id)).join(' · ')}` : '';
      note.lines.push(fill(st, HAND_DATA.lines.urgentLost, c.members, { 업무: name, 대상: who }));
      // 미룬 급한 일: 아직 선 너머면 그 사건이 바로 열림(첫 주 사건이 열리기 전엔 미룸만)
      const inc = HAND_DATA.urgent.find((u) => u.id === c.need)?.incident;
      if (inc && when(st, 'INC/' + inc) && featureOpen(st, 'incident', R) && stillUrgent(st, c, R)) { // 옮긴 사건은 이 길로도 앞당겨 열리지 않는다
        const def = incidentDef(inc);
        forceIncident(st, inc, def?.pair || c.members.length ? c.members : []);
      }
    }
  }
  noteTier(st, R); // DEC-129 ③ 새로 열린 인지도 단계 저장
  h.day = st.day;
  h.rerolls = 0;
  h.slots = { am: null, pm: null, eve:null };
  h.played = {};
  // 결과 후속 대응 카드(P0-3, followup.ts): 그날 뽑기 몫 안에서 먼저
  let fu = 0;
  for (const c of followCards(st, R, h.cards)) {
    const card = addCard(st, h, { kind: c.kind, task: c.task, approach: c.approach, members: c.members, reason: c.reason, need: null, days: c.days, weight: 1 }, R);
    card.follow = c.follow;
    const ft = fill(st, HAND_DATA.titles?.follow ?? '', c.members, { 업무: taskDef(c.task)?.name ?? c.task });
    if (ft) card.title = ft;
    markCard(st, c.follow, card.uid);
    fu++;
  }
  fu += fixedJointCard(st, h, R); // 첫 이틀 튜토리얼(DEC-114): 첫 합동 연습 카드 보장 — 그날 뽑기 몫 안에서 먼저
  // 보장 날에는 다른 짝의 합동 연습 카드가 무작위로 또 섞이지 않게(첫 합동 연습이 헷갈리지 않도록)
  const guarded = st.opening?.flow === 'fixed4' && R.opening.fixed4.cardDays.includes(st.day);
  drawCards(st, Math.max(0, (first ? R.hand.draw.firstDay : R.hand.draw.perDay) - fu), R, guarded ? { noTask: JOINT_TASK } : {});
  pressureCards(st, h, R); // DEC-128 돈 압박 둘째 단계: 돈 되는 일 카드
  milestoneCards(st, h, R); // DEC-196 인기 눈금을 처음 넘기면 제안 한 번
  activityMorning(st, R, first); // 활동기 고정 일정이 칸을 잠금 · 준비 카드(DEC-085)
  drillMorning(st, R); // 월말 미달 특별 훈련 주간: 오전 칸 잠금(DEC-119)
  return note;
}

/**
 * DEC-196 인기 중간 목표: 데뷔 전 인기가 눈금(rules weekBlocks.milestones)에 처음 닿으면 그 일 제안이 한 번 확실히 들어온다.
 * 같은 일 · 같은 사람 제안이 이미 있으면 그 장이 눈금 몫(시한만 더 긴 쪽). 다른 난수는 쓰지 않는다(글은 첫 줄 고정).
 */
function milestoneCards(st: GameState, h: HandState, R: Rules): void {
  if (st.opening?.stage !== 'play' || st.company.debutDay != null || !st.members.length) return;
  for (const x of R.weekBlocks.milestones) {
    if (st.group.popularity < x.at || h.milestones?.includes(x.at) || !open(st, 'OFFER/' + x.task)) continue;
    const t = taskDef(x.task), tpl = HAND_DATA.chance.find((c) => c.task === x.task);
    if (!t || !tpl || t.arity === 2) continue;
    (h.milestones ??= []).push(x.at);
    const pick = tpl.pick;
    const members = t.arity === 1 ? [(pick ? st.members.reduce((a, b) => (b.skills[pick] > a.skills[pick] ? b : a)) : st.members[0]!).id] : [];
    const uid = `h${st.day}.${h.seq++}`;
    const expires = blockOfferExpires(st.day, uid, st.day + Math.max(1, R.hand.expireDays.chance) - 1, R);
    const have = h.cards.find((c) => c.kind === 'chance' && c.task === x.task && !c.follow && !c.song && keyOf(c.task, c.members) === keyOf(x.task, members));
    if (have) { have.milestone = true; have.expires = Math.max(have.expires, expires); continue; }
    const title = fill(st, HAND_DATA.titles?.chance?.[x.task] ?? '', members);
    h.cards.push({
      uid, kind: 'chance', task: x.task, approach: tpl.approach ?? null, members, reason: fill(st, tpl.reason[0] ?? '', members),
      need: null, day: st.day, expires, milestone: true, ...(title ? { title } : {}),
    });
  }
}

/**
 * DEC-128 돈 압박 둘째 단계(잔고 마이너스가 debtDaysLimitTraining 넘게 이어짐, 새 저장만): 돈 되는 일 카드(기존 기회 카드: 섭외 미팅 · 그룹 촬영 · 출연료 협상)를
 * 손패에 paidCards장까지 채움. 시한 paidCardDays일, 제목 · 이유는 「대표가 잡아 온 일정」(data/pressure.json, 자리글). 이미 있는 카드는 그대로.
 */
function pressureCards(st: GameState, h: HandState, R: Rules): void {
  if (debtStage(st) !== 2) return;
  const P = R.pressure;
  const paid = (c: HandCard) => P.paidTasks.includes(c.task);
  const keep = plannedCards(st);
  let need = P.paidCards - h.cards.filter(paid).length;
  const tasks = P.paidTasks.filter((t) => taskDef(t) && !(t === 'ext_fee' && !debuted(st)) && open(st, 'OFFER/' + t));
  for (let i = 0; need > 0 && i < tasks.length; i++) {
    const task = tasks[(st.day + i) % tasks.length]!;
    const t = taskDef(task)!;
    if (h.cards.some((c) => c.task === task)) continue;
    const tpl = HAND_DATA.chance.find((c) => c.task === task);
    const members = t.arity === 1 ? [st.members.reduce((a, b) => (b.skills.stage + b.skills.allure > a.skills.stage + a.skills.allure ? b : a)).id] : [];
    if (t.arity === 2 || (t.arity === 1 && !members[0])) continue;
    const uid = `h${st.day}.${h.seq++}`, base = st.day + Math.max(1, P.paidCardDays) - 1;
    const card: HandCard = {
      uid, kind: 'chance', task, approach: tpl?.approach ?? null, members,
      reason: fill(st, PRESSURE_TEXT.card.reason[0] ?? '', members, { 업무: t.name }), need: null, day: st.day,
      expires: blockOfferTask(R, task) ? blockOfferExpires(st.day, uid, base, R) : base, // DEC-178 블록용 제안 수명
      title: PRESSURE_TEXT.card.title,
    };
    h.cards.push(card);
    need--;
    while (h.cards.length > R.hand.draw.max + P.paidCards) { // 돈 되는 일 카드는 밀지 않음
      const drop = h.cards.find((x) => x.kind === 'grow' && !x.song && !keep.has(x.uid)) ?? h.cards.find((x) => x.kind === 'chance' && !x.song && !x.milestone && !paid(x) && !keep.has(x.uid));
      if (!drop) break;
      h.cards.splice(h.cards.indexOf(drop), 1);
    }
  }
}

/**
 * 특별 훈련 주간(DEC-119, 새 저장만): 주간 안의 아침마다 rules opening.drill.slot 칸을 보충 연습(고정 일정 모양)으로 잠금.
 * 잠긴 칸은 고르기 · 비우기 · 대체가 안 됨(placeCard · placeProgram · placeFixed · clearSlot이 isLocked를 봄). 이미 다른 고정 일정이 있으면 그대로 둠.
 * 토 · 일(매니저의 방)에는 잠그지 않음 — 토요일 방에서 고르면 한 번(weekend-room.ts drillSaturday, DEC-231).
 * 대상 = 담당 네 명(모자라면 잠그지 않음). 기본 방식은 rules, 방식 바꾸기만 가능(고정 일정 공통).
 */
export function drillMorning(st: GameState, R: Rules): void {
  const h = st.hand;
  const D = R.opening.drill;
  const t = taskDef(D.task);
  if (!h || !t || !drillOn(st) || personalDay(st) || isLocked(st, D.slot) || st.members.length < t.arity) return;
  const members = st.members.slice(0, t.arity).map((m) => m.id);
  const label = morningJson.drill.label;
  h.slots[D.slot] = { type: 'fixed', task: D.task, approach: defaultApproach(st, D.task, D.approach, R) ?? t.approaches[0]!.id, members, time: D.time, label, drill: true };
}

/**
 * 첫 이틀 튜토리얼(fixed4, DEC-114): rules opening.fixed4.cardDays(day 0 · 1)마다 합동 연습(train_joint) 카드 한 장을 보장.
 * 이미 손패에 합동 연습 카드가 있으면 더 주지 않고(중복 지급 없음), 보장한 날은 기록해 같은 날 다시 불러도(이어하기) 한 번만.
 * 돌려주는 값 = 새로 준 장 수(그날 뽑기 몫에서 뺌). 새 저장만 — 옛 저장은 0.
 */
function fixedJointCard(st: GameState, h: HandState, R: Rules): number {
  const t4 = st.opening?.flow === 'fixed4' ? st.opening.t4 : null;
  const F4 = R.opening.fixed4;
  if (st.firstWeek08?.free || !t4 || !F4.cardDays.includes(st.day) || t4.cardDays.includes(st.day)) return 0;
  t4.cardDays.push(st.day);
  if (h.cards.some((c) => (c.task === TEAM4_TASK || c.task === JOINT_TASK) && c.expires >= st.day)) return 0;
  if (!F4.jointTeam.every((id) => st.members.some((m) => m.id === id)) || !taskDef(F4.jointTask)) return 0;
  const T = st.day === F4.cardDays[0] ? tutorialJson.card.day0 : tutorialJson.card.day1;
  addCard(st, h, { kind: 'grow', task: F4.jointTask, approach: 'order', members: [...F4.jointTeam], need: null, days: F4.cardLifeDays, weight: 1, reason: T.reason, title: T.title }, R);
  return 1;
}

// ── 다시 뽑기 ────────────────────────────────────────
export function rerollLimit(st: GameState, R: Rules): number {
  const X = R.hand.reroll;
  return X.base + (competenceLevel(st, 'schedule', R) >= X.scheduleLevel ? X.bonus : 0);
}
/** 남은 다시 뽑기. 첫 주에는 다시 뽑기가 열리기 전(rules opening.unlocks.reroll)엔 0. */
export const rerollsLeft = (st: GameState, R: Rules) => (featureOpen(st, 'reroll', R) ? Math.max(0, rerollLimit(st, R) - (st.hand?.rerolls ?? 0)) : 0);

/** 급한 일이 아닌 카드를 모두 버리고 같은 수만큼 새로(키우기 · 기회만). 칸에 넣은 카드도 버림. */
export function reroll(st: GameState, R: Rules): boolean {
  const h = handOf(st);
  if (!planning(st) || rerollsLeft(st, R) <= 0) return false;
  const keep = plannedCards(st); // DEC-178: 주간 블록에 넣은 제안은 남김
  const gone = h.cards.filter((c) => c.kind !== 'urgent' && !c.song && !c.milestone && !keep.has(c.uid));
  if (!gone.length) return false;
  const exclude = new Set(gone.map((c) => keyOf(c.task, c.members)));
  h.cards = h.cards.filter((c) => c.kind === 'urgent' || c.song || c.milestone || keep.has(c.uid));
  for (const s of SLOTS) { const p = h.slots[s]; if (p?.type === 'card' && !h.cards.some((c) => c.uid === p.card)) h.slots[s] = null; }
  h.rerolls++;
  drawCards(st, gone.length, R, { allowUrgent: false, exclude });
  return true;
}

// ── 칸 채우기 ────────────────────────────────────────
const planning = (st: GameState) => !firstWeekend(st) && (st.phase === 'morning' || st.phase === 'queue');

export function cardOf(st: GameState, uid: string): HandCard | undefined {
  return st.hand?.cards.find((c) => c.uid === uid);
}

/** 카드의 기본 방식: 권하는 방식이 열려 있으면 그것, 아니면 처음 열린 방식. */
export function defaultApproach(st: GameState, task: string, prefer: string | null, R: Rules): string | null {
  const t = taskDef(task);
  if (!t) return null;
  const p = prefer ? t.approaches.find((a) => a.id === prefer) : undefined;
  if (p && approachOpen(st, p, R)) return p.id;
  return t.approaches.find((a) => approachOpen(st, a, R))?.id ?? null;
}

/** 키우기 제안을 넣은 채 일정이 굳으면 적는다. 카드에는 툴 id가 없어 제목의 끝말로 가린다(저장 모양 그대로). 제목이 없는 옛 카드는 적지 않는다 */
export function noteGrow(st: GameState, R: Rules, cards: HandCard[], from?: number): void {
  for (const c of cards) {
    if (c.kind !== 'grow' || c.follow) continue;
    const k = Object.entries(HAND_DATA.titles?.grow ?? {}).find(([, t]) => c.title?.endsWith(t.slice(t.lastIndexOf('}') + 1)))?.[0];
    if (k && (from === undefined || (st.story?.seen['GROW/' + k] ?? -1) < from)) { note(st, R, 'GROW/' + k, 'put'); note(st, R, 'GROW/' + k); }
  }
}

export function placeCard(st: GameState, slot: SlotId, uid: string, R: Rules): boolean {
  const h = handOf(st);
  const c = cardOf(st, uid);
  if (!planning(st) || !c || ((!st.opening || st.opening.flow==='fixed4') && (!allowed(c.task,slot) || !fitsSpan(st,slot,c.task,R))) || c.kind === 'urgent' || isLocked(st, slot)) return false; // 급한 일은 칸에 넣지 않고 들어주기(DEC-235)
  if (!canAfford(st, R, c.task, slot) || lessonFull(st, R, c.task, slot) || leaveConflict(st, R, slot, c.task, c.members)) return false; // DEC-129 돈 · 휴가
  for (const s of SLOTS) { const p = h.slots[s]; if (p?.type === 'card' && p.card === uid) h.slots[s] = null; } // 한 장은 한 칸에만
  h.slots[slot] = { type: 'card', card: uid, approach: defaultApproach(st, c.task, c.approach, R) };
  return true;
}

// ── 직접 일정 잡기(DEC-101) ───────────────────────────
/** 지금 시기: 데뷔 전 = 데뷔 준비 · 데뷔 뒤 활동기 · 공백기. rules hand.programs의 키. */
export function programPeriod(st: GameState): ProgramPeriod {
  if (!debuted(st)) return 'debutPrep';
  return st.mode === 'offseason' || st.activity?.phase === 'gap' ? 'offseason' : 'activity';
}
export interface ProgramView {
  id: string; task: string; approach: string; name: string; cat: CardCat;
  /** 대상 멤버 수(0 · 1 · 2 · 4) */
  arity: 0 | 1 | 2 | 4;
  /** 못 고르면 false: 멤버가 모자라거나(why 'member') 돈이 모자람(why 'money'). 그 밖에는 늘 고를 수 있음 */
  ok: boolean;
  /** DEC-129 돈이 드는 줄이면 한 번 값(원), 아니면 0 */
  cost: number;
  why: 'member' | 'money' | 'limit' | null;
}
/** DEC-129 돈으로 사는 줄(레슨 · 케어)이 보이는 때: 기능이 열린 뒤 · 새 저장 · 활동기 하루 모드(손패가 쓰이는 때). */
export const supportOpen = (st: GameState, R: Rules): boolean => handActive(st, R) && featureOpen(st, R.support.openFeature as Feature, R);
/** DEC-129 업무 한 번의 돈(원). 돈이 안 드는 업무는 0. */
export const taskCost = (task: string, R: Rules): number => { const k = taskDef(task)?.paid; return k ? paidKindCost(k, R) : Math.max(0,-(schedule[task]?.always?.['co.balance']??0)); };
/** 오늘 칸에 이미 걸린 돈(except 칸은 빼고). */
export function plannedSpend(st: GameState, R: Rules, except?: SlotId): number {
  let sum = 0;
  for (const slot of SLOTS) {
    if (slot === except || !st.hand?.slots[slot]) continue;
    const o = slotOrder(st, slot, R);
    if (o) sum += taskCost(o.task, R);
  }
  return sum;
}
/** 이번 주(7일 묶음) 마친 외부 레슨 수 + 오늘 다른 칸에 이미 건 수(except 칸은 뺌). */
export function lessonsUsed(st: GameState, R: Rules, except?: SlotId): number {
  const w0 = Math.floor(st.day / 7) * 7;
  let n = 0;
  for (const p of st.processed) {
    const m = /^d(\d+):lesson_ext\./.exec(p);
    if (m && Number(m[1]) >= w0 && Number(m[1]) <= st.day && !(Number(m[1]) === st.day && st.phase !== 'morning')) n++;
  }
  for (const slot of SLOTS) {
    if (slot === except || !st.hand?.slots[slot]) continue;
    if (slotOrder(st, slot, R)?.task === 'lesson_ext') n++;
  }
  return n;
}
/** 외부 레슨 주간 한도(rules support.lesson.perWeek)가 찼나. 다른 업무는 늘 false. */
export const lessonFull = (st: GameState, R: Rules, task: string, except?: SlotId): boolean => task === 'lesson_ext' && lessonsUsed(st, R, except) >= R.support.lesson.perWeek;
/** 주간표(studio.ts) 일정에 걸린 외부 레슨까지 합쳐 한도를 넘나: 이번 주 마친 수(손패 칸 포함) + 주간표 일정 수가 perWeek 초과. 손패 길과 같은 셈(lessonsUsed)을 씀. */
export const lessonOver = (st: GameState, R: Rules, jobs: { task: string }[]): boolean =>
  lessonsUsed(st, R) + jobs.filter((j) => j.task === 'lesson_ext').length > R.support.lesson.perWeek;
/** 돈을 쓰고도 잔고가 minBalance 아래로 안 내려가나(칸 하나를 바꾸는 중이면 except로 그 칸은 뺌). */
export const canAfford = (st: GameState, R: Rules, task: string, except?: SlotId): boolean => {
  const c = taskCost(task, R);
  return c <= 0 || st.company.balance - plannedSpend(st, R, except) - c >= R.support.minBalance;
};
/** DEC-129 짧은 휴가: 같은 날 다른 칸에서 휴가 중인 멤버(없으면 null). */
function leaveOther(st: GameState, slot: SlotId): string | null {
  const o = SLOTS.filter((x) => x !== slot).map((x) => st.hand?.slots[x]).find((p) => p?.type === 'program' && p.task === 'care_leave');
  return o?.type === 'program' ? o.members[0] ?? null : null;
}
/** 휴가 규칙: 휴가 멤버는 같은 날 다른 칸에 못 들어감(휴가 칸을 새로 넣을 때는 다른 칸이 그 멤버를 이미 쓰면 못 넣음). */
export function leaveConflict(st: GameState, R: Rules, slot: SlotId, task: string, members: string[]): boolean {
  if (task === 'care_leave') {
    return SLOTS.some(x=>x!==slot&&!!st.hand?.slots[x]&&!!members[0]&&!!slotOrder(st,x,R)?.members.includes(members[0]));
  }
  const who = leaveOther(st, slot);
  return !!who && members.includes(who);
}
/** 이 시기의 기본 프로그램(3~5개) + (기능이 열렸으면) 레슨 · 케어 줄. 늘 고를 수 있음 — 멤버가 모자란 것 · 돈이 모자란 것만 ok=false. slot을 주면 그 칸을 바꾸는 중으로 셈. */
export function programsFor(st: GameState, R: Rules, slot?: SlotId): ProgramView[] {
  const out: ProgramView[] = [];
  const defs = [...(R.hand.programs[programPeriod(st)] as ProgramDef[]), ...(supportOpen(st, R) ? R.support.programs : [])];
  if(slot&&st.day>=7)for(const x of additions)defs.push({id:x.id,task:x.id,approach:x.approaches[0]!.id});
  for (const d of defs) {
    if(slot&&(!allowed(d.task,slot)||!fitsSpan(st,slot,d.task,R)))continue;
    const t = taskDef(d.task);
    if (!t) continue;
    const enough = st.members.length >= t.arity;
    const cost = taskCost(d.task, R);
    const why = !enough ? 'member' : lessonFull(st, R, d.task, slot) ? 'limit' : !canAfford(st, R, d.task, slot) ? 'money' : null;
    out.push({ id: d.id, task: d.task, approach: d.approach, name: t.name, cat: catOf(d.task), arity: t.arity, ok: !why, cost, why });
  }
  return out;
}
/** 프로그램 id의 권하는 방식(기본 프로그램 + 레슨 · 케어 줄). */
const progPrefer = (st: GameState, R: Rules, id: string): string | null =>
  ([...(R.hand.programs[programPeriod(st)] as ProgramDef[]), ...R.support.programs]).find((d) => d.id === id)?.approach ?? null;

/**
 * 기본 프로그램을 칸에 넣음. 연습 맡기기(practice_group)와 쉬게 하기(rest_*)는 예전 칸 모양({type:'practice'} · {type:'rest'})으로 둠.
 * 대상이 있는 프로그램은 멤버(arity명)를 함께 받음.
 */
export function fitsSpan(st:GameState,slot:SlotId,id:string,R:Rules){
  const at=SLOTS.indexOf(slot);
  return SLOTS.every((h,i)=>{
    if(h===slot||!st.hand?.slots[h])return true;
    if(i>at)return i>=at+span(id);
    return i+span(slotOrder(st,h,R)?.task??'')<=at;
  });
}
export function placeProgram(st: GameState, slot: SlotId, id: string, members: string[], R: Rules): boolean {
  if (!planning(st) || isLocked(st, slot)) return false;
  const def = programsFor(st, R, slot).find((p) => p.id === id);
  if (!def || !def.ok || !allowed(def.task,slot)||!fitsSpan(st,slot,def.task,R)) return false;
  const h = handOf(st);
  if (def.task === PRACTICE_TASK) { h.slots[slot] = { type: 'practice' }; return true; }
  if (def.task.startsWith('rest_')) { h.slots[slot] = { type: 'rest', approach: 'dorm', member: null }; return true; }
  const uniq = [...new Set(members)];
  if (uniq.length !== def.arity || uniq.length !== members.length || uniq.some((m) => !st.members.some((x) => x.id === m))) return false;
  const before=SLOTS.filter(x=>x!==slot&&h.slots[x]).flatMap(x=>slotOrder(st,x,R)??[]);
  if(def.task.startsWith('slot_')&&blocked(st,{task:def.task,approach:def.approach,members:uniq},before))return false;
  if (leaveConflict(st, R, slot, def.task, uniq)) return false; // DEC-129 휴가 멤버는 그날 다른 칸에 못 들어감
  h.slots[slot] = { type: 'program', id, task: def.task, approach: defaultApproach(st, def.task, def.approach, R), members: uniq };
  return true;
}

export function placeFixed(st: GameState, slot: SlotId, pick: SlotPick): boolean {
  if (!planning(st) || pick.type === 'card' || pick.type === 'fixed' || pick.type === 'program' || isLocked(st, slot)) return false;
  handOf(st).slots[slot] = pick.type === 'rest' ? { ...pick } : { type: 'practice' };
  return true;
}

/** 방식 고르기. 첫 주 '방식' 기능이 열리기 전에는 기본 방식만. */
export function setApproach(st: GameState, slot: SlotId, approach: string, R: Rules, member?: string | null): boolean {
  const p = handOf(st).slots[slot];
  if (!planning(st) || !p) return false;
  if (p.type === 'fixed') { // 고정 일정: 방식(출퇴근길 · 대면/영상통화 등)만
    const a = taskDef(p.task)?.approaches.find((x) => x.id === approach);
    if (!a || !approachOpen(st, a, R)) return false;
    p.approach = approach;
    return true;
  }
  if (p.type === 'program') {
    const forced = forcedApproach(st, p.task);
    if (forced) { p.approach = forced; return approach === forced; } // DAY 2 합동 연습은 order 고정
    if (!featureOpen(st, 'approach', R)) return false;
    const a = taskDef(p.task)?.approaches.find((x) => x.id === approach);
    if (!a || !approachOpen(st, a, R)) return false;
    p.approach = approach;
    return true;
  }
  if (p.type === 'card') {
    const fc = cardOf(st, p.card);
    const forced = fc ? forcedApproach(st, fc.task) : null;
    if (forced) { p.approach = forced; return approach === forced; } // DAY 2 합동 연습은 order 고정
    if (!featureOpen(st, 'approach', R)) return false;
    const c = cardOf(st, p.card);
    const a = c && taskDef(c.task)?.approaches.find((x) => x.id === approach);
    if (!a || !approachOpen(st, a, R)) return false;
    p.approach = approach;
    return true;
  }
  if (p.type === 'rest' && HAND_DATA.rest.some((r) => r.id === approach)) {
    p.approach = approach as 'dorm' | 'one' | 'out';
    p.member = approach === 'one' ? (member ?? p.member ?? st.members[0]?.id ?? null) : null;
    return true;
  }
  return false;
}

export function clearSlot(st: GameState, slot: SlotId): void {
  if (planning(st) && !isLocked(st, slot)) handOf(st).slots[slot] = null;
}

/** 칸이 실제로 걸 업무(빈 칸 = 연습 맡기기). 못 거는 칸(멤버 없음 등)은 null. */
export function slotOrder(st: GameState, slot: SlotId, R: Rules): { task: string; approach: string; members: string[]; card?: HandCard } | null {
  const p = st.hand?.slots[slot] ?? null;
  if (p?.type === 'fixed') return { task: p.task, approach: p.approach, members: p.members };
  if (p?.type === 'card') {
    const c = cardOf(st, p.card);
    if (c) {
      const appr = forcedApproach(st, c.task) ?? (featureOpen(st, 'approach', R) ? p.approach ?? defaultApproach(st, c.task, c.approach, R) : defaultApproach(st, c.task, c.approach, R));
      if (appr) return { task: c.task, approach: appr, members: c.members, card: c };
    }
  }
  if (p?.type === 'program') {
    const prefer = progPrefer(st, R, p.id);
    const dflt = defaultApproach(st, p.task, prefer, R);
    const appr = featureOpen(st, 'approach', R) ? p.approach ?? dflt : dflt;
    if (appr && p.members.every((id) => st.members.some((m) => m.id === id))) return { task: p.task, approach: appr, members: p.members };
  }
  if (p?.type === 'rest') {
    const r = HAND_DATA.rest.find((x) => x.id === p.approach)!;
    if (r.id !== 'one') return { task: r.task, approach: r.id, members: [] };
    const who = p.member && st.members.some((m) => m.id === p.member) ? p.member : st.members[0]?.id;
    if (who) return { task: r.task, approach: r.id, members: [who] };
  }
  return { task: PRACTICE_TASK, approach: 'routine', members: [] };
}

/** 「하루 시작」: 두 칸을 큐에 걸고 시작. 칸에 건 카드는 손패에서 빠짐. 못 거는 칸은 연습 맡기기로. */
export function startHandDay(st: GameState, R: Rules): boolean {
  if (!planning(st)) return false;
  const h = handOf(st);
  for (const o of [...st.queue]) dequeue(st, o.uid); // 예전 큐가 남아 있으면 비움
  let spent = 0; // DEC-129 오늘 칸에 건 돈(잔고는 칸이 끝날 때 줄어서)
  for (const slot of SLOTS) {
    if((!st.opening || st.opening.flow==='fixed4') && SLOTS.slice(0,SLOTS.indexOf(slot)).some((x,i)=>h.slots[x]&&span(slotOrder(st,x,R)?.task??'')>SLOTS.indexOf(slot)-i))continue;
    if(slot==='eve'&&!h.slots.eve)continue; // 옛 저장에서 비어 있는 저녁에 연습을 추가하지 않는다.
    let o = slotOrder(st, slot, R)!;
    if (taskCost(o.task, R) > 0 && st.company.balance - spent - taskCost(o.task, R) < R.support.minBalance) o = { task: PRACTICE_TASK, approach: 'routine', members: [] }; // DEC-129 그새 돈이 모자라면 연습 맡기기로
    let err = enqueue(st, o.task, o.approach, o.members, R);
    if (err && o.task !== PRACTICE_TASK && err !== '시간' && h.slots[slot]?.type !== 'fixed') {
      o = { task: PRACTICE_TASK, approach: 'routine', members: [] };
      err = enqueue(st, o.task, o.approach, o.members, R);
    }
    if (err) continue; // 하루를 통째로 쓴 날(오디션 등)
    spent += taskCost(o.task, R);
    const q = st.queue[st.queue.length - 1]!;
    q.minutes = R.hand.slotMinutes[slot]*(st.opening && st.opening.flow!=='fixed4'?1:span(o.task));
    q.slot = slot;
    if (o.card) {
      q.card = o.card.uid;
      noteGrow(st, R, [o.card]);
      h.played[slot] = o.card;
      h.cards = h.cards.filter((c) => c.uid !== o.card!.uid);
    }
  }
  // 보충 주간에는 스튜디오 편성을 거치지 않는다. 실제로 잠긴 보충 연습 한 칸에만 연결.
  const drill=st.queue.find(q=>q.task===R.opening.drill.task);
  if(drill&&st.studio&&drillOn(st)&&!st.queue.some(q=>q.task==='care_leave')){
    const pair=planDuo(st,[drill],R);
    if(pair)st.studio.duo=pendingDuo(pair.scene,st.day,drill.uid);
  }
  startRun(st);
  return true;
}

/**
 * 급한 사건이 칸 시작 때 열리면 그 칸은 사건 대응으로 씀(config hand.incidentUsesSlot, 가안).
 * 넣었던 카드는 손패로 돌아감. advance 뒤마다 부름(game.ts tick). 결과 카드 하나를 남김.
 */
export function slotTakenByIncident(st: GameState, R: Rules): ResultCard | null {
  const r = st.running;
  if (!R.hand.incidentUsesSlot || st.phase !== 'running' || !r?.order.slot) return null;
  if (st.minute !== r.startedAt || st.minute <= R.dayStartMinute) return null;
  const inc = st.incidents.find((i) => i.status === 'open' && i.blocking && i.day === st.day && i.minute === st.minute);
  if (!inc) return null;
  const slot = r.order.slot;
  const h = handOf(st);
  const back = h.played[slot];
  const lines = [fill(st, HAND_DATA.lines.slotByIncident, [], { 칸: SLOT_NAME[slot], 사건: incidentDef(inc.id)?.title ?? '' })];
  if (back) {
    if (!h.cards.some((c) => c.uid === back.uid)) h.cards.push(back);
    delete h.played[slot];
    lines.push(fill(st, HAND_DATA.lines.cardBack, [], { 업무: taskDef(back.task)?.name ?? back.task }));
  }
  const next = st.queue.shift();
  st.running = next ? { order: next, startedAt: st.minute, endsAt: st.minute + taskMinutes(next) } : null;
  if (!next) st.phase = 'night';
  const card: ResultCard = {
    id: `d${st.day}:slot-${slot}:${inc.uid}`, day: st.day, minute: st.minute, title: `${SLOT_NAME[slot]} · 사건 대응`,
    approach: null, text: lines.join(' '), roll: null, changes: [], relationNotes: [],
  };
  st.results.push(card);
  return card;
}

// ── 미리 보기 · 칸 계획(DEC-100 P0-2) ──────────────────
/** 칸에 건 업무의 미리 보기: 실행 때 쓰는 판정(활동 무대는 activity.ts stageChance)과 같은 식. 순수 함수. */
/** slot을 주면 시간 = 칸 시간(startHandDay가 칸 시간으로 고정 — 업무 · 방식의 원래 시간 차이는 칸 모드에선 안 씀). */
export function previewOrder(st: GameState, order: { task: string; approach: string; members: string[] }, R: Rules, slot?: SlotId): TaskPreview | null {
  const p0 = previewTask(st, order, R);
  const p = p0 && slot ? { ...p0, minutes: R.hand.slotMinutes[slot] } : p0;
  const sc = slotStageChance(st, order.task, R);
  if (!p || sc === null) return p;
  const def = taskDef(order.task)!;
  const appr = approachOf(def, order.approach) ?? def.approaches[0]!;
  return { ...p, chance: sc, skill: null, ...previewEffects(st, def, appr, R, false) }; // 무대 판정은 방식 배율을 안 씀(resolveOrder)
}

/** 칸 하나의 계획: 무엇이 걸렸나 · 미리 보기 · 충돌. 화면이 칸 줄에 그대로 씀(숨김 값 없음). */
export type SlotConflict = 'sameMember' | 'shift';
export interface SlotPlan {
  slot: SlotId;
  /** empty = 아직 안 고름(그대로 두면 연습 맡기기) */
  kind: 'empty' | SlotPick['type'];
  locked: boolean;
  order: { task: string; approach: string; members: string[] } | null;
  preview: TaskPreview | null;
  /** sameMember = 같은 멤버가 두 칸 연달아 · shift = 오전 결과로 오후 가능성이 달라질 수 있음 */
  conflicts: SlotConflict[];
  /** DEC-120 ⑤ 오후 칸에만: 오전 업무와 정해진 짝이면 조합(글 키 · 오르는 공개 값 이름) */
  combo: ComboView | null;
}
export function slotPlans(st: GameState, R: Rules): SlotPlan[] {
  const out: SlotPlan[] = SLOTS.map((slot) => {
    const p = st.hand?.slots[slot] ?? null;
    const o = slotOrder(st, slot, R);
    const order = o ? { task: o.task, approach: o.approach, members: o.members } : null;
    return { slot, kind: p ? p.type : 'empty', locked: isLocked(st, slot), order, preview: order ? previewOrder(st, order, R, slot) : null, conflicts: [], combo: null };
  });
  for(let i=0;i<out.length;i++){
    const current=out[i]!;
    if(!current.order||current.kind==='empty')continue;
    for(let k=1;k<span(current.order.task)&&i+k<out.length;k++){
      const linked=out[i+k]!;
      if(linked.kind==='empty'){linked.locked=true;linked.order=null;linked.preview=null}
    }
  }
  const [am, pm] = out as [SlotPlan, SlotPlan];
  if (am.order && pm.order) pm.combo = comboPreview(st, am.order, pm.order, R);
  const both = am.order && pm.order ? am.order.members.filter((id) => pm.order!.members.includes(id)) : [];
  if (both.length && am.kind !== 'empty' && pm.kind !== 'empty') pm.conflicts.push('sameMember');
  // 오후 가능성: 같은 기술 경험 · 같은 멤버와의 사이가 바뀔 수 있으면 표시
  if (pm.preview?.check && am.preview) {
    const sameSkill = !!am.preview.check && am.preview.skill?.id === pm.preview.skill?.id && !!pm.preview.skill;
    if (sameSkill || (both.length && am.preview.bond)) pm.conflicts.push('shift');
  }
  return out;
}

// ── 개발자 도구 ──────────────────────────────────────
/** 손패를 비우고 새로 뽑음(개발용). */
export function devRedraw(st: GameState, R: Rules): void {
  const h = handOf(st);
  h.cards = [];
  h.slots = { am: null, pm: null, eve:null };
  drawCards(st, R.hand.draw.firstDay, R);
}

/** 첫 멤버 체력을 급한 일 선 안으로 내리고 급한 일 카드를 받음(개발용). 멤버가 없으면 여론으로. */
export function devUrgent(st: GameState, R: Rules): HandCard | null {
  const hard = hardOf('sick') ?? 22;
  const m = st.members[0];
  if (m) m.state.stamina = Math.min(m.state.stamina, hard + Math.floor(R.hand.urgentMargin.stamina! / 2));
  else st.group.opinion = Math.min(st.group.opinion, (hardOf('opinion_drop') ?? 40) + 2);
  return drawCards(st, 1, R).find((c) => c.kind === 'urgent') ?? null;
}
