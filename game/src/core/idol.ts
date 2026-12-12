// 아이돌 유형(DEC-074). 실력 7축으로 계산한 이름표를 프로필에 붙인다. 화면 · 브라우저 API를 쓰지 않는다.
// - 경쟁력 유형 23종(data/idol-types.json types) · 성장 유형(growth)은 기록으로 계산되는 것만 켬.
// - 월말에 한 번 판정. 처음 공개 프로필은 newGame 때 지금 값으로 바로 1회.
// - 숨김 값(포텐 · 센스 · 기질 · 화법)은 읽지 않는다. 문턱 숫자는 플레이어 글에 내보내지 않는다.
// - 유형은 표시만. 성장 · 판정 보너스 없음.
// 기준: 08-spec/systems/con-05-idol-types-proposal.md §2 · §3 · §4. 숫자는 가안(config/rules.json idol · data/idol-types.json).
import idolJson from '../../data/idol-types.json';
import tasksJson from '../../data/tasks.json';
import type { Rules } from './config';
import { CORE_SKILLS, SKILLS, SKILL_GROUPS, type GameState, type Grade, type IdolAct, type IdolProfile, type IdolTrack, type Member, type Roll, type SkillId } from './model';

export type IdolFamily = '본업' | '현장력' | '스타성';
export interface IdolCond { axes: SkillId[]; op: 'each' | 'avg'; min: number }
export interface IdolType {
  id: string;
  name: string;
  family: IdolFamily;
  priority: number;
  enabled: boolean;
  conds: IdolCond[];
  top?: boolean; // 아이돌의정석: 화면이 무지개 테두리 + 별
  note?: string;
}
export type GrowthKind =
  | 'rise' | 'awaken' | 'reversal' | 'effort' | 'clutch' | 'rediscover' | 'grit' // 배지
  | 'plateau' | 'unfinished' | 'overlooked'; // 수첩 관찰 문구만(부정 힌트)
export interface GrowthType {
  id: string;
  name: string;
  family: '성장';
  enabled: boolean;
  kind?: GrowthKind;
  badge?: boolean; // false = 수첩 관찰 문구만(정체기)
  event?: boolean; // 사건성: 바로 표시, 다음 월말 미달이면 해제
  order?: number; // 성장 유형끼리 앞설 순서(작을수록 먼저)
  params?: Record<string, number>;
  line?: string; // 수첩 관찰 문구(badge false). 숫자 · 문턱 없이
  note?: string;
}

const DATA = idolJson as unknown as { types: IdolType[]; growth: GrowthType[]; actAreas: string[] };
export const IDOL_TYPES: IdolType[] = DATA.types;
export const GROWTH_TYPES: GrowthType[] = DATA.growth;
/** 판정에 쓰는 경쟁력 유형(기록이 없는 킬링파트장인 등은 뺌). */
const ACTIVE = IDOL_TYPES.filter((t) => t.enabled);
/** 배지로 보일 수 있는 성장 유형(정체기 같은 관찰 문구는 뺌). */
const GROWTH_BADGES = GROWTH_TYPES.filter((g) => g.enabled && g.badge && g.kind).sort((a, b) => (a.order ?? 9) - (b.order ?? 9));
/** 수첩 관찰 문구(배지 아님): 정체기 → 미완성에이스 → 저평가주 순서. */
const NOTES = GROWTH_TYPES.filter((g) => g.enabled && !g.badge && g.kind).sort((a, b) => (a.order ?? 9) - (b.order ?? 9));
const TASK_LIST = (tasksJson as unknown as { tasks: { id: string; area: string }[] }).tasks;
/** 연습 업무(area '실력') id. 이 업무를 한 날 = 연습한 날. */
const TRAIN_TASKS = new Set(TASK_LIST.filter((t) => t.area === '실력').map((t) => t.id));
/** 실제 활동 업무(현장 · 대외 · 여론 등, data actAreas). 멤버를 정해 맡긴 판정만 기록. */
const ACT_TASKS = new Set(TASK_LIST.filter((t) => DATA.actAreas.includes(t.area)).map((t) => t.id));
const GRADE_SCORE: Record<Grade, number> = { great: 3, success: 2, fail: 1, botch: 0 };

export interface IdolChange { member: string; before: IdolProfile; after: IdolProfile }

type Skills = Record<SkillId, number>;
const EMPTY: IdolProfile = { main: null, sub: null, growth: null };

/** 판정은 화면에 보이는 값(반올림)으로. 79.6이 '80'으로 보이는데 미달이 되지 않게. */
function shown(m: Member): Skills {
  return Object.fromEntries(SKILLS.map((k) => [k, Math.round(m.skills[k])])) as Skills;
}

const axesOf = (t: IdolType) => new Set(t.conds.flatMap((c) => c.axes));

/** 조건마다 (값 - 진입 문턱)의 최솟값. 0 이상 = 진입, -유지폭 이상 = 유지. */
export function idolMargin(t: IdolType, v: Skills): number {
  let worst = Infinity;
  for (const c of t.conds) {
    const vals = c.axes.map((k) => v[k]);
    const x = c.op === 'avg' ? vals.reduce((a, b) => a + b, 0) / vals.length : Math.min(...vals);
    worst = Math.min(worst, x - c.min);
  }
  return worst;
}

interface Cand { t: IdolType; margin: number }

/** priority ↓ → 초과폭 최솟값 ↓ → 기존 대표 먼저 → ID ↑ */
function sortCands(cands: Cand[], oldMain: string | null): Cand[] {
  return [...cands].sort((a, b) =>
    b.t.priority - a.t.priority
    || b.margin - a.margin
    || (a.t.id === oldMain ? -1 : b.t.id === oldMain ? 1 : 0)
    || a.t.id.localeCompare(b.t.id));
}

/** 유지 중인 경쟁력 유형으로 대표 · 보조를 고른다. 같은 priority 교체 도전(challenge)도 여기서. */
function pickMainSub(track: IdolTrack, v: Skills, R: Rules): Pick<IdolProfile, 'main' | 'sub'> {
  const cands = sortCands(
    ACTIVE.filter((t) => track.valid.includes(t.id)).map((t) => ({ t, margin: idolMargin(t, v) })),
    track.profile.main,
  );
  const cur = cands.find((c) => c.t.id === track.profile.main);
  let main: Cand | null;
  if (!cur) {
    main = cands[0] ?? null;
    track.challenge = null;
  } else if (cands[0]!.t.priority > cur.t.priority) {
    main = cands[0]!; // 더 높은 priority면 바로 교체
    track.challenge = null;
  } else {
    // 같은 priority: 초과폭 차이가 replaceGap 이상인 상태가 confirmMonths번 이어져야 교체
    const rival = cands.find((c) => c !== cur && c.t.priority === cur.t.priority);
    if (rival && rival.margin - cur.margin >= R.idol.replaceGap) {
      const n = track.challenge?.id === rival.t.id ? track.challenge.n + 1 : 1;
      if (n >= R.idol.confirmMonths) { main = rival; track.challenge = null; }
      else { main = cur; track.challenge = { id: rival.t.id, n }; }
    } else {
      main = cur;
      track.challenge = null;
    }
  }
  if (!main) return { main: null, sub: null };
  // 보조: 대표의 조건 축과 겹치지 않는 후보 중 첫 번째. 아이돌의정석은 7축을 다 써서 보조 없음
  const used = axesOf(main.t);
  const sub = main.t.top ? undefined : cands.find((c) => c !== main && [...axesOf(c.t)].every((k) => !used.has(k)));
  return { main: main.t.id, sub: sub?.t.id ?? null };
}

function newTrack(m: Member, day: number): IdolTrack {
  const v = shown(m);
  return {
    profile: { ...EMPTY },
    valid: ACTIVE.filter((t) => idolMargin(t, v) >= 0).map((t) => t.id), // 처음엔 지금 값으로 바로
    enter: {}, miss: {}, challenge: null,
    snaps: [{ day, skills: { ...m.skills } }],
    growDays: [], trainDays: [],
  };
}

export function ensureTrack(st: GameState, m: Member, R: Rules): IdolTrack {
  let tr = st.idol[m.id];
  if (!tr) {
    tr = newTrack(m, st.day);
    tr.profile = { ...pickMainSub(tr, shown(m), R), growth: null };
    st.idol[m.id] = tr;
  }
  return tr;
}

/** 새 게임: 멤버마다 추적을 만들고 처음 공개 프로필을 지금 값으로 1회 판정. */
export function initIdol(st: GameState, R: Rules): void {
  st.idol = st.idol ?? {};
  for (const m of st.members) {
    delete st.idol[m.id];
    ensureTrack(st, m, R);
  }
}

// ---- 성장 관측(28일 창) ----

interface Window { gain: Skills; prevGain: Skills | null; growDays: number; day: number; W: number }

/** 최근 창 = 창 안 가장 이른 스냅샷 → 지금, 직전 창 = 그 앞 스냅샷 → 창 시작. */
function observe(m: Member, tr: IdolTrack, day: number, W: number): Window | null {
  const past = tr.snaps.filter((s) => s.day < day);
  const base = past.find((s) => s.day >= day - W);
  if (!base) return null;
  const prev = past.find((s) => s.day < base.day && s.day >= base.day - W);
  const diff = (a: Skills, b: Skills) => Object.fromEntries(SKILLS.map((k) => [k, a[k] - b[k]])) as Skills;
  return {
    gain: diff(m.skills, base.skills),
    prevGain: prev ? diff(base.skills, prev.skills) : null,
    growDays: tr.growDays.filter((d) => d >= day - W && d < day).length,
    day, W,
  };
}

/** 판정 하나의 기대 등급 점수(대성공 3 · 성공 2 · 실패 1 · 대실패 0). 식은 judge.gradeOf와 같은 칸 나눔. */
export function expectedScore(target: number, R: Rules): number {
  const J = R.judge;
  const t = Math.max(0, Math.min(100, target));
  const great = Math.min(t, Math.max(1, Math.round(t * J.greatShare)));
  const botch = Math.min(100 - t, Math.max(1, Math.round((100 - t) * J.botchShare)));
  return (3 * great + 2 * (t - great) + 1 * (100 - t - botch)) / 100;
}

const inWin = (d: number, from: number, to: number) => d >= from && d < to;
const actsIn = (tr: IdolTrack, from: number, to: number): IdolAct[] => (tr.acts ?? []).filter((a) => inWin(a.d, from, to));
const meanDiff = (acts: IdolAct[]) => acts.reduce((a, x) => a + x.g - x.x, 0) / acts.length;

function growthMet(g: GrowthType, m: Member, tr: IdolTrack, w: Window): boolean {
  const p = g.params ?? {};
  if (g.kind === 'rise') return Math.max(...SKILLS.map((k) => w.gain[k])) >= p.minGain! && w.growDays >= p.minGrowDays!;
  if (g.kind === 'awaken') {
    const prev = w.prevGain;
    if (!prev || w.growDays < p.minGrowDays!) return false;
    return SKILLS.some((k) => w.gain[k] >= p.minGain! && prev[k] >= p.minPrevGain! && w.gain[k] >= p.ratio! * prev[k]);
  }
  if (g.kind === 'reversal') {
    const first = tr.snaps[0]!.skills;
    return SKILL_GROUPS.some(({ skills }) => {
      const firstTop = Math.max(...skills.map((k) => first[k]));
      const nowTop = Math.max(...skills.map((k) => m.skills[k]));
      return skills.some((k) => first[k] < firstTop && w.gain[k] >= p.minGain! && nowTop - m.skills[k] <= p.nearTop!);
    });
  }
  const from = w.day - w.W;
  if (g.kind === 'effort') {
    // 노력캐: 연습한 날이 많고, 그중 스스로 남은 날이 있음(숨은 근성은 읽지 않음)
    const trained = tr.trainDays.filter((d) => inWin(d, from, w.day)).length;
    const self = (tr.selfDays ?? []).filter((d) => inWin(d, from, w.day)).length;
    return trained >= p.minTrainDays! && self >= p.minSelfDays!;
  }
  if (g.kind === 'clutch') {
    // 실전파: 실제 활동에서 기대보다 좋은 결과가 이어짐
    const acts = actsIn(tr, from, w.day);
    return acts.length >= p.minActs! && meanDiff(acts) >= p.minDiff!;
  }
  if (g.kind === 'rediscover') {
    // 재발견: 직전 창엔 활동이 있어도 대성공이 없다가, 최근 창에 대성공이 몰림
    const prev = actsIn(tr, from - w.W, from);
    const now = actsIn(tr, from, w.day);
    return prev.length >= p.minPrevActs! && !prev.some((a) => a.g === 3) && now.filter((a) => a.g === 3).length >= p.minGreat!;
  }
  if (g.kind === 'grit') {
    // 독기캐: 실패한 뒤 연습을 이어 가 실제로 오름
    const fails = actsIn(tr, from, w.day).filter((a) => a.g <= 1);
    if (fails.length < p.minFails!) return false;
    const first = Math.min(...fails.map((a) => a.d));
    const after = tr.trainDays.filter((d) => d > first && d < w.day).length;
    return after >= p.minTrainAfter! && Math.max(...SKILLS.map((k) => w.gain[k])) >= p.minGain!;
  }
  return false;
}

/** 연속 횟수 세기: 들어올 때 enter, 나갈 때 miss. confirm번 이어지면 바뀜. */
function step(tr: IdolTrack, id: string, inOk: boolean, keepOk: boolean, confirm: number): void {
  if (tr.valid.includes(id)) {
    delete tr.enter[id];
    if (keepOk) { delete tr.miss[id]; return; }
    tr.miss[id] = (tr.miss[id] ?? 0) + 1;
    if (tr.miss[id]! >= confirm) { tr.valid = tr.valid.filter((x) => x !== id); delete tr.miss[id]; }
  } else {
    delete tr.miss[id];
    if (!inOk) { delete tr.enter[id]; return; }
    tr.enter[id] = (tr.enter[id] ?? 0) + 1;
    if (tr.enter[id]! >= confirm) { tr.valid.push(id); delete tr.enter[id]; }
  }
}

/**
 * 월말 판정(endDay가 월말에 부름). 바뀐 멤버만 돌려준다.
 * 같은 날 두 번 부르면 두 번째는 아무것도 하지 않음(같은 달 중복 계산 금지).
 */
export function evaluateMonth(st: GameState, R: Rules): IdolChange[] {
  const out: IdolChange[] = [];
  const I = R.idol;
  for (const m of st.members) {
    const fresh = !st.idol[m.id];
    const tr = ensureTrack(st, m, R);
    if (fresh) {
      if (tr.profile.main) out.push({ member: m.id, before: { ...EMPTY }, after: { ...tr.profile } });
      continue;
    }
    if (tr.snaps.some((s) => s.day === st.day)) continue;
    const before = { ...tr.profile };
    const v = shown(m);
    // 경쟁력 유형: 진입 = 문턱 이상, 유지 = 문턱 - keepMargin 이상(평균 문턱도 같음)
    for (const t of ACTIVE) {
      const mg = idolMargin(t, v);
      step(tr, t.id, mg >= 0, mg >= -I.keepMargin, I.confirmMonths);
    }
    // 성장 유형: 사건성은 바로 표시 · 다음 월말 미달이면 해제, 나머지는 2회 연속
    const w = observe(m, tr, st.day, I.windowDays);
    for (const g of GROWTH_BADGES) {
      const met = !!w && growthMet(g, m, tr, w);
      if (g.event) {
        delete tr.enter[g.id];
        if (met && !tr.valid.includes(g.id)) tr.valid.push(g.id);
        if (!met) tr.valid = tr.valid.filter((x) => x !== g.id);
      } else step(tr, g.id, met, met, I.confirmMonths);
    }
    // 스냅샷: 처음 것 + 최근 3개만 남김
    tr.snaps.push({ day: st.day, skills: { ...m.skills } });
    if (tr.snaps.length > 4) tr.snaps = [tr.snaps[0]!, ...tr.snaps.slice(-3)];
    const keepFrom = st.day - 2 * I.windowDays;
    tr.growDays = tr.growDays.filter((d) => d >= keepFrom);
    tr.trainDays = tr.trainDays.filter((d) => d >= keepFrom);
    if (tr.selfDays) tr.selfDays = tr.selfDays.filter((d) => d >= keepFrom);
    if (tr.acts) tr.acts = tr.acts.filter((a) => a.d >= keepFrom);
    const growth = GROWTH_BADGES.find((g) => tr.valid.includes(g.id))?.id ?? null;
    tr.profile = { ...pickMainSub(tr, v, R), growth };
    const after = { ...tr.profile };
    if (before.main !== after.main || before.sub !== after.sub || before.growth !== after.growth) out.push({ member: m.id, before, after });
  }
  return out;
}

// ---- 기록(events.ts가 부름) ----

function addDay(list: number[], day: number): void {
  if (!list.includes(day)) list.push(day);
}

/** 실력이 실제로 오른 날. */
export function noteGrowth(st: GameState, memberId: string, day: number, R: Rules): void {
  const m = st.members.find((x) => x.id === memberId);
  if (m) addDay(ensureTrack(st, m, R).growDays, day);
}

/** 연습 업무(area '실력')를 한 날. 대상 = 사건 변화에 나온 멤버. */
export function noteTraining(st: GameState, kind: string, memberIds: string[], day: number, R: Rules): void {
  if (!TRAIN_TASKS.has(kind)) return;
  for (const id of new Set(memberIds)) {
    const m = st.members.find((x) => x.id === id);
    if (m) addDay(ensureTrack(st, m, R).trainDays, day);
  }
}

/** 스스로 연습한 날(사건 selfTrain이 열릴 때). */
export function noteSelfTraining(st: GameState, memberId: string, day: number): void {
  const tr = st.idol?.[memberId];
  if (tr) addDay((tr.selfDays ??= []), day);
}

/** 실제 활동 업무(actAreas)의 판정 결과. 맡은 멤버마다 등급 점수 · 기대 점수를 남김. */
export function noteActivity(st: GameState, kind: string, memberIds: string[], roll: Roll, day: number, R: Rules): void {
  if (!ACT_TASKS.has(kind)) return;
  const x = Math.round(expectedScore(roll.target, R) * 100) / 100;
  for (const id of new Set(memberIds)) {
    const m = st.members.find((y) => y.id === id);
    if (m) (ensureTrack(st, m, R).acts ??= []).push({ d: day, g: GRADE_SCORE[roll.grade], x });
  }
}

// ---- 화면용 ----

/** 배지 이름 · 계열. top = 아이돌의정석(무지개 테두리 + 별). 배지가 아닌 id면 undefined. */
export function idolBadge(id: string): { name: string; family: IdolFamily | '성장'; top: boolean } | undefined {
  const t = IDOL_TYPES.find((x) => x.id === id);
  if (t) return { name: t.name, family: t.family, top: !!t.top };
  const g = GROWTH_TYPES.find((x) => x.id === id && x.badge);
  if (g) return { name: g.name, family: '성장', top: false };
  return undefined;
}

/** 관찰 문구 조건 하나. 창 = 최근 W일. */
function noteMet(g: GrowthType, st: GameState, m: Member, tr: IdolTrack, W: number): boolean {
  const p = g.params ?? {};
  const from = st.day - W;
  if (g.kind === 'plateau') {
    // 정체기: 최근 창에 연습한 날이 많은데 모든 축이 거의 그대로(연습 축 기록이 없어 7축 전체로 봄)
    const trained = tr.trainDays.filter((d) => inWin(d, from, st.day)).length;
    if (trained < p.minTrainDays!) return false;
    const base = [...tr.snaps].reverse().find((s) => s.day <= from); // 창 하나를 다 덮는 가장 최근 스냅샷
    return !!base && SKILLS.every((k) => m.skills[k] - base.skills[k] < p.maxGain!);
  }
  if (g.kind === 'unfinished') {
    // 미완성에이스: 본업은 높은데 실제 활동에선 기대보다 결과가 덜 나옴
    const core = CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;
    const acts = actsIn(tr, from, st.day);
    return core >= p.minCore! && acts.length >= p.minActs! && meanDiff(acts) <= p.maxDiff!;
  }
  if (g.kind === 'overlooked') {
    // 저평가주: 7축 평균은 높은데 개인 활동 기회가 그룹 가운데값의 일부만
    if (st.members.length < p.minGroup!) return false;
    const avg = SKILLS.reduce((a, k) => a + m.skills[k], 0) / SKILLS.length;
    if (avg < p.minAvg!) return false;
    const counts = st.members.map((x) => { const t = st.idol[x.id]; return t ? actsIn(t, from, st.day).length : 0; }).sort((a, b) => a - b);
    const mid = counts.length % 2 ? counts[(counts.length - 1) / 2]! : (counts[counts.length / 2 - 1]! + counts[counts.length / 2]!) / 2;
    return mid >= p.minMedian! && actsIn(tr, from, st.day).length <= mid * p.ratio!;
  }
  return false;
}

/**
 * 매니저 수첩 한 줄(정체기 · 미완성에이스 · 저평가주 같은 관찰). 숫자 · 문턱은 넣지 않음. 없으면 null.
 * 배지가 아니라 부정 힌트라서 수첩 문구로만(기획 §4).
 */
export function observationLine(st: GameState, memberId: string, R?: Rules): string | null {
  const m = st.members.find((x) => x.id === memberId);
  const tr = st.idol[memberId];
  if (!m || !tr) return null;
  const W = R?.idol.windowDays ?? 28;
  const g = NOTES.find((x) => noteMet(x, st, m, tr, W));
  return g?.line ?? null;
}
