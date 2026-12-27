// 팀 역할(DEC-095 A · B, 08-spec/systems/con-05-debut-album.md §1). 화면 · 브라우저 API를 쓰지 않는다.
// - 데뷔 역할 회의: 데뷔 평가를 통과한 다음 아침, 매니저 혼자 리더 1 · 센터 1 · 보컬/댄스/랩 파트(메인 · 리드 · 서브)를 정함.
//   선생님 · 대표 한 줄 평이 힌트(숨은 실력에서 뽑지만 숫자는 안 나감).
// - 역할이 하는 일(작게, 값은 rules team): 리더 = 대표 지시 사건을 먼저 받음(멘탈 −) · 팀 갈등 사건을 풀면 크랙이 더 줄어듦(teamOnResolve) ·
//   센터 = 대중 인지 보너스 + 질투 씨앗(크랙) · 메인 = 그 축 무대 판정 비중 ↑, 실력이 팀보다 낮으면 활동기 라이브 실수 사건(liveMissMember) ·
//   서브 = 의욕이 낮으면 「분량」 서운함 톡(concept.ts teamNight).
// - 날짜: 데뷔 평가 통과 다음 아침 = 역할 회의(game.ts endDay).
// - 곡마다 센터를 다시 고르고, 파트를 다시 나눌 수 있음(콘셉트 회의 첫 단계, concept.ts). 리더 바꾸기는 없음.
// 이 파일은 다른 엔진(activity · incidents · bonds)이 읽는 작은 도우미만 둔다 — chat · feed를 부르지 않음(고리 import 막기).
import { note } from './story-mark';
import conceptsJson from '../../data/concepts.json';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import { levelRule, type BudgetLevel, type BudgetPick } from './budget-state';
import { CORE_SKILLS, clamp, pairKey, type GameState, type Incident, type Member, type SkillId } from './model';
import type { PartRank, TeamRole } from './profile';
import { hashStr } from './rng';
import { render } from '../text/josa';

export type PartAxis = 'vocal' | 'dance' | 'rap';
export const PART_AXES: PartAxis[] = ['vocal', 'dance', 'rap'];
export type TitleId = 'mass' | 'skill' | 'fan';
export type Mult = { pub: number; core: number; album: number };

export interface TeamRules {
  parts: { weight: Record<PartRank, number>; leadMax: number; upMotivation: number; upPressure: number; downMotivation: number };
  leader: { ceoOrderMental: number };
  center: { jealousyCrack: number; pickMotivation: number; pickPressure: number; dropMotivation: number };
  sub: { motivationBelow: number; chancePerNight: number; motivation: number };
  liveMiss: { gap: number; p: number; restDays: number };
  leaderConflict: { ids: string[]; crack: number; relSpread: number };
  concept: {
    cards: number;
    fit: { skill: number; mood: number; buzz: number; skillSpread: number; buzzDays: number };
    bands: { low: number; high: number };
    album: { min: number; max: number };
    repeatPub: number;
    teaserLikes: { min: number; max: number };
    accept: Record<string, { push: number; members: number }>;
    acceptPerTrust: number;
    trust: { push: number; members: number; ceo: number };
    rapport: { members: number; pushWanted: number };
    wantMotivation: number;
    lowFitStamina: number;
  };
  title: Record<TitleId, Mult>;
}

// ── 데이터(가안) ─────────────────────────────────────
export interface ConceptDef {
  id: string; name: string; mood: string[]; song: string; risk: string;
  axes: SkillId[]; buzz: string[]; ceo: Record<string, number>; pub: number; core: number; stamina: number;
}
type Band = 'low' | 'mid' | 'high';
interface ConceptData {
  concepts: ConceptDef[];
  titles: { id: TitleId; name: string; line: string }[];
  roles: {
    axes: Record<PartAxis, string>; word: Record<PartAxis, string>;
    hints: Record<PartAxis | 'center' | 'leader', string[]>;
    open: string; done: string; leaderOrder: string; sub: string[][];
    centerNew: string; centerOld: string; partUp: string; partDown: string;
    leaderHelp: string; liveSwap: string;
  };
  meeting: {
    ceoOpen: string; ceoPush: string; producer: string; want: string[];
    ceoKeep: string; ceoAccept: string; ceoSelf: string; ceoSame: string; membersHappy: string; membersTried: string; titlePicked: string;
    producerFit: Record<Band, string[]>; teaser: string; teaserLines: Record<Band, string[]>; teaserRepeat: string; buzz: Record<Band, string>;
  };
  review: Record<Band | 'repeat' | 'wanted', string>;
}
export const CONCEPT_DATA = conceptsJson as unknown as ConceptData;
export const conceptDef = (id: string | null | undefined) => CONCEPT_DATA.concepts.find((c) => c.id === id);
export const titleDef = (id: string | null | undefined) => CONCEPT_DATA.titles.find((t) => t.id === id);

// ── 상태(GameState.team, 선택 칸 — 저장 판 그대로 6) ────────────────
/** 콘셉트 회의 한 번(컴백 준비 때). 숨김 값 없음: 대표 카드 · 멤버 바람은 화면(단톡)에 보이는 것. */
export interface ConceptMeeting {
  board?: import('./album-board').Board;
  comeback: number;
  day: number;
  step: 'center' | 'budget' | 'concept' | 'title' | 'done'; // budget = DEC-129 ② 제작 예산(새 저장만, budgetOn). DEC-218: 콘셉트를 고른 뒤
  /** DEC-218: 콘셉트를 정하기 전의 대표 신임(숨김) — 예산 결재를 예전 순서(예산 → 콘셉트)와 같게 판정 */
  trustBefore?: number;
  /** DEC-218: 「크게」가 여는 카드를 골랐음(결재돼야 확정) · 결재가 안 나 그 카드는 닫힘 */
  extraWanted?: boolean;
  extraNo?: boolean;
  cards: string[]; // 콘셉트 id(보통 3장)
  ceoPick: string; // 대표가 미는 카드(대표가 말로 밝힘)
  wants: Record<string, string>; // 멤버 id → 하고 싶은 카드(단톡에 말함)
  thread: string | null; // 단톡 대화 id
  how: 'push' | 'members' | 'ceo' | null;
  pushed: string | null; // 매니저가 민 카드(멤버 뜻이면 멤버 다수 카드)
  chosen: string | null; // 대표가 정한 카드
  title: string | null;
  /** #378 「이번에 보여 줄 장면」(album-aim.ts). 선택 칸 — 없으면 직접 정함 */
  aim?: import('./album-aim').Aim;
  lines: string[]; // 회의 결과 글(대표 말 · 프로듀서 한 줄 · 반응)
  /** 데뷔곡 첫 결산 keep이 이 회의로 이어졌으면 그 id · 추천 카드 id(DEC-125 ③, 선택 칸 — 옛 저장은 없음) */
  keep?: string;
  recommend?: string | null;
  /** DEC-129 ② 제작 예산 단계가 이 회의에 있나(새 저장만 — 옛 저장 · 중간 저장은 없음 = 늘 기본). */
  budgetOn?: boolean;
  /** 크게 예산이 열어 주는 콘셉트 카드 하나(풀의 네 번째, 시드로 정해 둠) · 이미 카드에 넣었나 */
  extra?: string;
  /** 예산 결정(최종) · 마지막 보류 기록(보류된 단계, 글) */
  budget?: BudgetPick;
  budgetHeld?: { asked: BudgetLevel; line: string };
}
/** 정한 콘셉트(순환마다). fit은 숨김(0~1). */
export interface ConceptPlan {
  album?: import('./album-board').Album;
  comeback: number; day: number; concept: string; title: TitleId; fit: number; repeat: boolean; wanted: boolean; how: 'push' | 'members' | 'ceo';
  /** DEC-129 ② 제작 예산(옛 저장은 없음 = 기본) */
  budget?: BudgetPick;
  /** #378 타이틀을 확정할 때 회의의 목표를 옮겨 적음 */
  aim?: import('./album-aim').Aim;
}
export interface TeamState {
  roles: Record<string, TeamRole>;
  set: boolean; // 데뷔 역할 회의를 마쳤나
  roleOpen: boolean; // 역할 회의 장면이 열려 있나
  setDay: number | null;
  meeting: ConceptMeeting | null;
  plans: ConceptPlan[]; // 최근 8개
  subTold: string[]; // 「분량」 톡을 보낸 순환:멤버
}

export const TEAM = (R: Rules): TeamRules => R.team;
export function ensureTeam(st: GameState): TeamState {
  return (st.team ??= { roles: {}, set: false, roleOpen: false, setDay: null, meeting: null, plans: [], subTold: [] });
}
const isMember = (st: GameState, id: string | null | undefined) => !!id && st.members.some((m) => m.id === id);
export const blankRole = (): TeamRole => ({ leader: false, center: false, parts: {}, visual: false });
export function roleOf(st: GameState, id: string): TeamRole | undefined {
  return isMember(st, id) ? st.team?.roles[id] : undefined;
}
export function leaderId(st: GameState): string | null {
  const id = Object.keys(st.team?.roles ?? {}).find((k) => st.team!.roles[k]!.leader);
  return isMember(st, id) ? id! : null;
}
export function centerId(st: GameState): string | null {
  const id = Object.keys(st.team?.roles ?? {}).find((k) => st.team!.roles[k]!.center);
  return isMember(st, id) ? id! : null;
}
/** 지금 파트표(멤버 → 축 → 등급). 정하지 않은 칸은 서브. */
export function partsOf(st: GameState): Record<PartAxis, Record<string, PartRank>> {
  const out = { vocal: {}, dance: {}, rap: {} } as Record<PartAxis, Record<string, PartRank>>;
  for (const ax of PART_AXES) for (const m of st.members) out[ax][m.id] = st.team?.roles[m.id]?.parts[ax] ?? '서브';
  return out;
}

/** 프로필 카드 한 줄: 리더 · 센터 · 메인보컬 · 리드댄서 …(서브는 「서브」 한 번만). 숨김 값 없음. */
export function roleWords(st: GameState, id: string): string[] {
  const r = roleOf(st, id);
  if (!r) return [];
  const W = CONCEPT_DATA.roles.word;
  const out: string[] = [];
  if (r.leader) out.push('리더');
  if (r.center) out.push('센터');
  for (const ax of PART_AXES) { const k = r.parts[ax]; if (k && k !== '서브') out.push(`${k}${W[ax]}`); }
  if (st.team?.set && !PART_AXES.some((ax) => r.parts[ax] && r.parts[ax] !== '서브')) out.push('서브');
  return out;
}

// ── 데뷔 역할 회의 ───────────────────────────────────
/** 열어야 하나: 창업 판 · 데뷔함 · 아직 안 정함 · 장면이 안 열림(빠른 시작 판은 개발자 도구로만). */
export function roleMeetingDue(st: GameState): boolean {
  return !!st.opening && typeof st.company.debutDay === 'number' && !st.team?.set && !st.team?.roleOpen && st.members.length > 0;
}
export function openRoleMeeting(st: GameState): void {
  const t = ensureTeam(st);
  t.roleOpen = true;
}
export const roleMeetingOpen = (st: GameState) => !!st.team?.roleOpen && st.members.length > 0;

/** 고르는 중인 판(화면이 들고 있다가 한 번에 넘김). */
export interface RoleDraft { leader: string | null; center: string | null; parts: Record<PartAxis, Record<string, PartRank>> }

/** 회의 판 검사: 리더 1 · 센터 1 · 축마다 메인 1 · 리드 leadMax 이하. 오류 글 또는 null. */
export function checkDraft(st: GameState, d: RoleDraft, R: Rules, needLeader = true): string | null {
  if (needLeader && !isMember(st, d.leader)) return '리더를 정해 주세요.';
  if (!isMember(st, d.center)) return '센터를 정해 주세요.';
  for (const ax of PART_AXES) {
    const row = d.parts[ax] ?? {};
    const ranks = st.members.map((m) => row[m.id] ?? '서브');
    const mains = ranks.filter((x) => x === '메인').length;
    const name = CONCEPT_DATA.roles.axes[ax];
    if (mains !== 1) return `${name} 메인을 한 명 정해 주세요.`;
    if (ranks.filter((x) => x === '리드').length > TEAM(R).parts.leadMax) return `${name} 리드는 ${TEAM(R).parts.leadMax}명까지.`;
  }
  return null;
}

const nm = (st: GameState, id: string | null | undefined) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
const fillT = (t: string, v: Record<string, string>) => render(t, v) ?? t.replace(/\{[^}]*\}/g, '').trim();
const topOf = (ms: Member[], f: (m: Member) => number): Member =>
  ms.reduce((a, b) => (f(b) > f(a) || (f(b) === f(a) && b.id < a.id) ? b : a));
const top = (st: GameState, f: (m: Member) => number): Member => topOf(st.members, f);
const screenFeel = (m: Member) => m.skills.allure + m.skills.stage;

/** 선생님 · 대표 한 줄 평(축마다 + 센터 + 리더). 숨은 실력 · 기질에서 고르지만 숫자는 안 나감. */
export function roleHints(st: GameState): { key: PartAxis | 'center' | 'leader'; text: string }[] {
  if (!st.members.length) return [];
  const H = CONCEPT_DATA.roles.hints;
  const seed = st.members.map((m) => m.id).join(',');
  const pickT = (xs: string[], k: string) => xs[hashStr(`${seed}|${k}`) % xs.length]!;
  const out: { key: PartAxis | 'center' | 'leader'; text: string }[] = [];
  for (const ax of PART_AXES) out.push({ key: ax, text: fillT(pickT(H[ax], ax), { 이름: top(st, (m) => m.skills[ax]).name }) });
  out.push({ key: 'center', text: fillT(pickT(H.center, 'c'), { 이름: top(st, screenFeel).name }) });
  const pairSum = (id: string) => Object.values(st.rel.pairs).filter((p) => p.a === id || p.b === id).reduce((s, p) => s + p.combi, 0);
  out.push({ key: 'leader', text: fillT(pickT(H.leader, 'l'), { 이름: top(st, (m) => m.temper.grit + pairSum(m.id) * 0.5).name }) });
  return out;
}

function apply(st: GameState, id: string, deltas: Delta[], R: Rules) {
  if (deltas.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind: 'team', deltas, contacts: [], memories: [] }, R);
}
/** 멘탈은 기복으로 흔들림 배율(effects.ts와 같은 규칙). */
const mentalBy = (m: Member | undefined, v: number) => v * (0.5 + (m?.temper.swing ?? 50) / 100);

/** 센터 질투 씨앗: 화면 감이 센터보다 높은 멤버와 크랙 +. 없으면 고집이 가장 센 멤버와 절반. */
export function centerSeed(st: GameState, center: string, R: Rules): Delta[] {
  const C = TEAM(R).center;
  const c = st.members.find((m) => m.id === center);
  if (!c) return [];
  const others = st.members.filter((m) => m.id !== center);
  const over = others.filter((m) => screenFeel(m) > screenFeel(c));
  if (over.length) return over.map((m) => ({ kind: 'pair', a: center, b: m.id, axis: 'crack', by: C.jealousyCrack }));
  if (!others.length) return [];
  const s = topOf(others, (m) => m.temper.stubborn);
  return [{ kind: 'pair', a: center, b: s.id, axis: 'crack', by: C.jealousyCrack / 2 }];
}

/** 파트가 바뀐 멤버의 의욕 · 압박(다시 나누기). 축마다 등급 차이를 더함. */
export function partChange(st: GameState, before: Record<PartAxis, Record<string, PartRank>>, after: Record<PartAxis, Record<string, PartRank>>, R: Rules): { deltas: Delta[]; up: string[]; down: string[] } {
  const P = TEAM(R).parts;
  const lv = (r: PartRank | undefined) => (r === '메인' ? 2 : r === '리드' ? 1 : 0);
  const deltas: Delta[] = [], up: string[] = [], down: string[] = [];
  for (const m of st.members) {
    const d = PART_AXES.reduce((s, ax) => s + lv(after[ax]?.[m.id]) - lv(before[ax]?.[m.id]), 0);
    if (d > 0) {
      up.push(m.id);
      deltas.push({ kind: 'state', member: m.id, stat: 'motivation', by: P.upMotivation }, { kind: 'state', member: m.id, stat: 'mental', by: -mentalBy(m, P.upPressure) });
    } else if (d < 0) {
      down.push(m.id);
      deltas.push({ kind: 'state', member: m.id, stat: 'motivation', by: -P.downMotivation * (1.5 - m.temper.grit / 100) });
    }
  }
  return { deltas, up, down };
}

/** 역할 정하기(데뷔 역할 회의). 오류 글 또는 null. 센터 질투 씨앗 · 브리핑 한 줄. */
export function setRoles(st: GameState, d: RoleDraft, R: Rules): string | null {
  const err = checkDraft(st, d, R);
  if (err) return err;
  const t = ensureTeam(st);
  const roles: Record<string, TeamRole> = {};
  for (const m of st.members) {
    const parts: TeamRole['parts'] = {};
    for (const ax of PART_AXES) parts[ax] = d.parts[ax]?.[m.id] ?? '서브';
    roles[m.id] = { leader: m.id === d.leader, center: m.id === d.center, parts, visual: false };
  }
  t.roles = roles;
  t.set = true;
  t.roleOpen = false;
  t.setDay = st.day;
  apply(st, `team:roles:${st.day}`, centerSeed(st, d.center!, R), R);
  const line = fillT(CONCEPT_DATA.roles.done, { 리더: nm(st, d.leader), 센터: nm(st, d.center) });
  st.briefing.push(line);
  st.log.push({ day: st.day, minute: st.minute, eventId: `team:roles:${st.day}`, text: line });
  note(st, R, 'TEAM/roles', d.leader!, 'leader'); note(st, R, 'TEAM/roles', d.center!, 'center');
  for (const ax of PART_AXES) for (const m of st.members) if (roles[m.id]!.parts[ax] === '메인') note(st, R, 'TEAM/roles', m.id, 'main-' + ax);
  note(st, R, 'TEAM/roles');
  return null;
}

// ── 효과: 무대 판정 · 리더 · 콘셉트 ────────────────────
/** 무대 판정의 본업 점수: 축마다 파트 가중 평균(메인 · 리드 비중 ↑)의 평균. 역할이 없으면 본업 평균 그대로. */
export function stageCore(st: GameState, R: Rules): number {
  if (!st.members.length) return 0;
  const W = TEAM(R).parts.weight;
  const parts = st.team ? partsOf(st) : null;
  let sum = 0;
  for (const ax of CORE_SKILLS) {
    let num = 0, den = 0;
    for (const m of st.members) {
      const w = parts ? W[parts[ax as PartAxis][m.id] ?? '서브'] ?? 1 : 1;
      num += m.skills[ax] * w;
      den += w;
    }
    sum += den ? num / den : 0;
  }
  return sum / CORE_SKILLS.length;
}

/** 대표 지시 사건이 열릴 때(incidents.ts openOne): 리더가 먼저 받음 → 리더 멘탈 − · 리더 톡 한 줄. */
export function leaderOnIncident(st: GameState, inc: Incident, family: string | undefined, R: Rules): void {
  if (family !== '대표 지시') return;
  const id = leaderId(st);
  if (!id) return;
  const m = st.members.find((x) => x.id === id);
  apply(st, `team:leader:${inc.uid}`, [{ kind: 'state', member: id, stat: 'mental', by: -mentalBy(m, TEAM(R).leader.ceoOrderMental) }], R);
  const mid = `${inc.uid}#leader`;
  if (!st.inbox.some((x) => x.id === mid)) {
    st.inbox.push({ id: mid, day: st.day, minute: st.minute, channel: 'dm', from: id, to: 'manager', text: CONCEPT_DATA.roles.leaderOrder, read: false });
  }
}

// ── 메인의 짐(라이브 실수) · 리더의 이득(팀 갈등 해결) ────────────
/** 라이브 실수 사건 id(축마다 하나, data/incidents.json). */
export const LIVE_MISS_IDS: Record<PartAxis, string> = { vocal: 'live_mistake_vocal', dance: 'live_mistake_dance', rap: 'live_mistake_rap' };
const LIVE_MISS_AXIS: Record<string, PartAxis> = Object.fromEntries(PART_AXES.map((ax) => [LIVE_MISS_IDS[ax], ax]));

/**
 * 라이브 실수 후보(incidents.ts TRIGGERS가 부름): 역할을 정했고 · 활동기(live) 중이고 · 최근 restDays일 안에 라이브 실수가 없을 때,
 * 그 축 메인의 숨은 실력이 나머지 멤버 평균보다 gap 이상 낮으면 그 멤버 id. 아니면 null(난수를 쓰지 않음 → 옛 시드 그대로).
 */
export function liveMissMember(st: GameState, ax: PartAxis, R: Rules): string | null {
  if (!st.team?.set || st.activity?.phase !== 'live' || st.members.length < 2) return null;
  const L = TEAM(R).liveMiss;
  const ids = Object.values(LIVE_MISS_IDS);
  if (st.incidents.some((i) => ids.includes(i.id) && i.day > st.day - L.restDays)) return null;
  const main = st.members.find((m) => st.team!.roles[m.id]?.parts[ax] === '메인');
  if (!main) return null;
  const others = st.members.filter((m) => m.id !== main.id);
  const avg = others.reduce((s, m) => s + m.skills[ax], 0) / others.length;
  return avg - main.skills[ax] >= L.gap ? main.id : null;
}

/** 리더 ↔ 당사자 관계(숨김) → 0~1. 콤비가 높고 크랙이 낮을수록 1에 가까움. */
function leaderBond(st: GameState, leader: string, members: string[], R: Rules): number {
  const ps = members.map((id) => st.rel.pairs[pairKey(leader, id)]).filter((p): p is NonNullable<typeof p> => !!p);
  if (!ps.length) return 0.5;
  const combi = ps.reduce((s, p) => s + p.combi, 0) / ps.length;
  const crack = ps.reduce((s, p) => s + p.crack, 0) / ps.length;
  return clamp(0.5 + (combi - crack) / TEAM(R).leaderConflict.relSpread, 0, 1);
}

/**
 * 사건을 매니저가 풀었을 때(incidents.ts settle). 돌려주는 글은 결과 카드에 붙는 한 줄(숫자 · 숨김 값 없음).
 * - 리더의 이득: 팀 갈등 사건(leaderConflict.ids)에서 크랙이 줄었고 리더가 당사자가 아니면, 크랙 감소를 리더 관계만큼 더 줄임.
 * - 라이브 실수 「파트를 바꾸자고 한다」(swap): 그 축 메인을 가장 잘하는 다른 멤버와 맞바꿈(파트 다시 나누기 의욕 값 그대로).
 */
export function teamOnResolve(st: GameState, inc: Incident, optId: string, deltas: readonly Delta[], auto: boolean, R: Rules): string | null {
  if (auto || !st.team?.set) return null;
  const ax = LIVE_MISS_AXIS[inc.id];
  if (ax) return optId === 'swap' ? swapMain(st, inc, ax, R) : null;
  const C = TEAM(R).leaderConflict;
  if (!C.ids.includes(inc.id)) return null;
  const lead = leaderId(st);
  if (!lead || inc.members.includes(lead)) return null;
  const cuts = deltas.filter((d): d is Extract<Delta, { kind: 'pair' }> => d.kind === 'pair' && d.axis === 'crack' && d.by < 0);
  if (!cuts.length) return null;
  const k = leaderBond(st, lead, inc.members, R);
  if (k <= 0) return null;
  apply(st, `team:leaderHelp:${inc.uid}`, cuts.map((d) => ({ ...d, by: d.by * C.crack * k })), R);
  return fillT(CONCEPT_DATA.roles.leaderHelp, { 리더: nm(st, lead) });
}

function swapMain(st: GameState, inc: Incident, ax: PartAxis, R: Rules): string | null {
  const who = inc.members[0];
  const t = st.team!;
  if (!who || t.roles[who]?.parts[ax] !== '메인') return null;
  const me = st.members.find((m) => m.id === who)!;
  const others = st.members.filter((m) => m.id !== who && t.roles[m.id]);
  if (!others.length) return null;
  const best = topOf(others, (m) => m.skills[ax]);
  if (best.skills[ax] <= me.skills[ax]) return null;
  const before = partsOf(st);
  t.roles[who]!.parts[ax] = t.roles[best.id]!.parts[ax] ?? '서브';
  t.roles[best.id]!.parts[ax] = '메인';
  apply(st, `team:liveSwap:${inc.uid}`, partChange(st, before, partsOf(st), R).deltas, R);
  return fillT(CONCEPT_DATA.roles.liveSwap, { 축: CONCEPT_DATA.roles.axes[ax], 이름: me.name, 새이름: best.name });
}

/** 이 컴백의 콘셉트 계획(정했으면). */
export const planFor = (st: GameState, comeback: number | null | undefined) =>
  comeback == null ? undefined : st.team?.plans.find((p) => p.comeback === comeback);

/** 맞음(0~1, 숨김) → 앨범 배율. */
export function fitAlbum(fit: number, R: Rules): number {
  const A = TEAM(R).concept.album;
  return A.min + (A.max - A.min) * clamp(fit, 0, 1);
}
export const fitBand = (fit: number, R: Rules): Band => (fit < TEAM(R).concept.bands.low ? 'low' : fit >= TEAM(R).concept.bands.high ? 'high' : 'mid');

/** activity.ts가 곱하는 배율: 앨범 완성도(쌓일 때) · 대중 인지 · 코어팬. 콘셉트를 안 정했으면 모두 1. */
export function conceptEffect(st: GameState, comeback: number | null | undefined, R: Rules): Mult {
  const p = planFor(st, comeback);
  const c = conceptDef(p?.concept);
  if (!p || !c) return { pub: 1, core: 1, album: 1 };
  const T = TEAM(R).title[p.title] ?? { pub: 1, core: 1, album: 1 };
  const B = levelRule(p.budget?.level, R); // DEC-129 ② 제작 예산(없으면 기본 = 모두 1)
  return {
    album: fitAlbum(p.fit, R) * T.album * B.album,
    pub: c.pub * T.pub * (p.repeat ? TEAM(R).concept.repeatPub : 1) * B.pub,
    core: c.core * T.core * B.core,
  };
}

/** 결산 「이번 콘셉트 평」(글만, 숨김 값 없음). */
export function conceptReview(st: GameState, comeback: number | null | undefined, R: Rules): { name: string; title: string; text: string } | null {
  const p = planFor(st, comeback);
  const c = conceptDef(p?.concept);
  if (!p || !c) return null;
  const V = CONCEPT_DATA.review;
  const parts = [V[fitBand(p.fit, R)]];
  if (p.repeat) parts.push(V.repeat);
  if (p.wanted) parts.push(V.wanted);
  return { name: p.album?.visual??c.name, title: titleDef(p.title)?.name ?? '', text: parts.join(' ') };
}

/** 역할 회의에서 아직 비어 있어 확정을 막는 것(비면 확정 가능). axes = 화면의 파트 이름. */
export function roleMissing(draft:{leader:string|null;center:string|null;parts:Record<string,Record<string,string>>},axes:{key:string;label:string}[]):string[]{
  return [...(draft.leader?[]:['리더']),...(draft.center?[]:['센터']),
    ...axes.filter(ax=>!Object.values(draft.parts[ax.key]??{}).includes('메인')).map(ax=>ax.label+' 메인')];
}
