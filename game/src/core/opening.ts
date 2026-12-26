import { crowdPoints } from './crowd';
import { noteMoney } from './ledger';
import { exam, type Exam } from './month-exam';
import { applyStartValues } from './talk';
import { points } from './points';
// 창업 시작 흐름(DEC-076 · 077 · 081, con-05-opening §2 · §2-1 · §3). 화면 · 브라우저 API 없음.
// 프롤로그 → 데뷔조 셀렉(후보 8명 중 5명, DEC-081) → 첫 주(날마다 기능 하나) · 7일째 대표 보고 → 월말 두 번 → 데뷔 평가(통과 여부만).
// 캐스팅 세 길은 보충용(빈자리 채우기). 숨김 값(포텐 · 실력 · 기질 · 화법)은 selectView · candidateView가 말로만 바꿔 내보낸다.
import openingJson from '../../data/opening.json';
import THEME from '../../data/week-themes.json';
import firstCastJson from '../../data/first-cast.json';
import tutorialJson from '../../data/tutorial.json';
import { modeFor } from './calendar';
import type { Fixture, Rules } from './config';
import { ensureTrack } from './idol';
import { skillLevel, meetsNeed } from './manager';
import { applyEvent } from './events';
import { addMemory } from './memory';
import {
  CAST_ROUTES, CORE_SKILLS, SKILLS, SPEECHES, TEMPERS, clamp,
  type CastRoute, type Candidate, type EvalScene, type FixedState, type GameState, type ManagerGender, type Member, type OpeningFlow, type OpeningState, type SelectCand,
  type SkillId, type SpeechId, type TemperId, type WeekGrowth, type WeekReport,
} from './model';
import { monthEvalRecord } from './month-eval';
import { ceoStyleOf, ceoTrustChange } from './notebook';
import { Rng, hashStr } from './rng';
import { POTENTIAL_SIZES, ROSTER, castMember, joinMember, newGame, removeMember } from './setup';
import { taskDef, taskMinutes } from './tasks';
import { render } from '../text/josa';
import { noteAlumni } from './alumni';
import { faceSpec, type FaceSpec } from './face';
import { SKILL_LABEL } from './labels';

export const OPENING_TEXT = openingJson;
/** 기능 이름. link = 첫 LINK(탭 · 방)가 열리는 날 — 옛 흐름에서는 사건(incident)과 같은 날 */
export type Feature = keyof Rules['opening']['unlocks'] | 'link';
/**
 * DEC-133: 4인을 넘는 판(후보 8명 셀렉 · 시험 멤버)은 플레이어가 새로 시작하지도 불러오지도 못함. 불러온 저장이 열 수 있는 판이면 null, 아니면 이유 글.
 * 개발자 도구(?dev)는 이 검사를 건너뜀(옛 셀렉 화면 · 시험 판을 화면 검사가 씀).
 */
export const closedFlowError = (st: GameState, R: Rules): string | null =>
  st.opening?.flow === 'fixed4' && st.members.length <= R.opening.debutTeamSizeFixed4 ? null : (OPENING_TEXT as unknown as { closedFlow: string }).closedFlow;
/** 첫 담당팀 고정 4인(DEC-114, data/first-cast.json assignment) */
export const FIXED_TEAM: string[] = firstCastJson.assignment.members;

export const isFixed4 = (st: GameState): boolean => st.opening?.flow === 'fixed4';
/** 기능이 열리는 날(0 = DAY 1). 새 저장(fixed4)은 unlocksFixed4, 옛 저장은 unlocks(link는 사건 날). */
export function unlockDay(st: GameState, f: Feature, R: Rules): number {
  if (isFixed4(st)) return R.opening.unlocksFixed4[f];
  return R.opening.unlocks[f === 'link' ? 'incident' : f];
}
/** 이 판의 데뷔조 인원: 새 저장(fixed4) 4명(DEC-116), 옛 저장 5명. */
export const teamSize = (st: GameState, R: Rules): number => (isFixed4(st) ? R.opening.debutTeamSizeFixed4 : R.opening.debutTeamSize);
/** 아직 안 열린 기능이 남았나(「안내 건너뛰기」 버튼을 보일지). */
export function tipsLeft(st: GameState, R: Rules): boolean {
  if (!st.opening || st.opening.skipTips || st.opening.stage === 'done') return false;
  const table = isFixed4(st) ? R.opening.unlocksFixed4 : R.opening.unlocks;
  return Object.values(table).some((d) => d > st.day);
}

function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(st.rng);
  const out = f(rng);
  st.rng = rng.state;
  return out;
}

function shuffled(rng: Rng, ids: string[]): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** 셀렉 후보를 뺀 나머지를 보충용 길마다 나눔(누가 어느 길로 오는지는 판마다 다름). */
function splitPools(ids: string[], R: Rules): Record<CastRoute, string[]> {
  const out = {} as Record<CastRoute, string[]>;
  let at = 0;
  for (const r of CAST_ROUTES) { out[r] = ids.slice(at, at + R.opening.routeShares[r]); at += R.opening.routeShares[r]; }
  out.street.push(...ids.slice(at)); // 나머지는 길거리로
  return out;
}

const SELECT_AXES: string[] = [...TEMPERS, ...SPEECHES];

/** 셀렉 후보 한 명: 숨김 값을 다 뽑고, 면접 · 첫인상 어긋남(−1~1)과 얼굴 시드를 저장. */
function makeSelectCand(id: string, rng: Rng, R: Rules, F: Fixture): SelectCand {
  const seed = ROSTER.find((x) => x.id === id)!;
  const member = castMember(seed, rng, R, F, { skillBelowCeiling: R.opening.select.skillBelowCeiling });
  const axes = [...SELECT_AXES, ...CORE_SKILLS];
  const tilt = Object.fromEntries(axes.map((k) => [k, Math.round(rng.range(-1, 1) * 100) / 100]));
  const tiltW = Object.fromEntries(SELECT_AXES.map((k) => [k, Math.round(rng.range(-1, 1) * 100) / 100]));
  return { member, face: rng.int(0, 1e6), tilt, tiltW };
}

/**
 * 창업 판: 멤버 0명 · 프롤로그부터. 대표가 모아 둔 후보 8명(DEC-081)은 처음에 정함. 데뷔 전에는 하루 모드만.
 * flow = 'select'(기본, 옛 흐름 · 후보 8명 셀렉) | 'fixed4'(DEC-114: 고정 4인 · 셀렉 없음 · 첫 이틀 튜토리얼). 앱의 새 판은 game.ts newStoryGame이 fixed4로 만든다.
 */
export function newOpeningGame(seed: number, R: Rules, F: Fixture, flow: OpeningFlow = 'select'): GameState {
  const st = newGame(seed, [], R, F);
  st.company = { ...st.company, debutDay: null };
  const S = R.opening.select;
  const fixed = flow === 'fixed4';
  const { cands, pools } = withRng(st, (rng) => {
    if (fixed) {
      // 같은 시드의 첫 팀 능력치가 바뀌지 않게 기존 순서로 섞은 뒤 여섯 명만 배분한다.
      const shuffledIds = shuffled(rng, ROSTER.map(x => x.id).filter(id => !FIXED_TEAM.includes(id)));
      const available = shuffledIds.filter(id => firstCastJson.rivalPlan.trainees.includes(id));
      const routes = Object.fromEntries(CAST_ROUTES.map((route, index) =>
        [route, available.filter((_, i) => i % CAST_ROUTES.length === index)])) as Record<CastRoute, string[]>;
      return { cands: [] as SelectCand[], pools: routes };
    }
    const ids = shuffled(rng, ROSTER.map((x) => x.id));
    const pick = ids.slice(0, S.count);
    return { cands: pick.map((id) => makeSelectCand(id, rng, R, F)), pools: splitPools(ids.slice(S.count), R) };
  });
  st.opening = {
    stage: 'prologue', pools, offers: [], joined: {},
    skipTips: false, step: 0, extensions: 0,
    select: fixed ? null : { cands, picked: [], asked: [], left: S.questions },
    weekStart: null, weekReport: null,
    ...(fixed ? { flow: 'fixed4' as const, t4: freshFixed() } : {}),
  };
  st.otherCompany = [];
  st.calendar = null;
  st.mode = modeFor(st, 0, F, R);
  const cp = R.opening.checkpoints[0]!;
  st.checkpoint = { day: cp.day, name: cp.name, done: false, result: null };
  return st;
}

/** 고정 4인 시작 실력(rules opening.fixed4Start, 내부 단위)을 덮어씀. 난수는 이미 다 쓴 뒤라 판 흐름(시드)은 그대로. 포텐 천장을 넘지 않게 깎음. */
export function applyFixedStart(m: Member, R: Rules): void {
  const start = R.opening.fixed4Start[m.id];
  if (!start) return;
  for (const k of SKILLS) if (start[k] !== undefined) m.skills[k] = Math.min(m.potential.ceiling[k], start[k]!);
}

const freshFixed = (): FixedState => ({ intro: 'door', skipped: false, cardDays: [], first: null, second: null, recent: null, link: 'none', linkDay: null });

/**
 * 첫 담당팀 배정(DEC-114): 프롤로그(이름 · 회사 이름)를 마친 바로 뒤, 후보 선발 · 질문권 없이 data/first-cast.json의 네 명을 연습생으로 들임.
 * 셀렉 확정(confirmTeam)과 같이 첫 주 보고 기준(baseline · weekStart)을 이때 적는다. 두 번 불러도 한 번만(이미 있으면 아무것도 안 함).
 */
export function assignFixed4(st: GameState, R: Rules, F: Fixture): void {
  const o = st.opening!;
  if (st.members.length) return;
  const team = withRng(st, (rng) => FIXED_TEAM.map((id) => castMember(ROSTER.find((x) => x.id === id)!, rng, R, F, { skillBelowCeiling: R.opening.select.skillBelowCeiling })));
  for (const m of team) { applyFixedStart(m, R); joinMember(st, m, R, F); ensureTrack(st, m, R); }
  applyStartValues(st, R); // DEC-138 ②: 고정 4인 관계 시작값 · 매니저 기술 시작 경험(배정 직후, 첫 선택 전 한 번)
  o.firstLook = Object.fromEntries(team.map((m) => [m.id, []]));
  o.met = [];
  o.baseline = { day: st.day, skills: Object.fromEntries(team.map((m) => [m.id, skillSnap(m)])) };
  o.weekStart = { day: st.day, balance: st.company.balance };
}

export const inOpening = (st: GameState): st is GameState & { opening: OpeningState } => !!st.opening && st.opening.stage !== 'done';

/** 기능이 열렸나(첫 주 하루 하나씩). 창업 판이 아니거나 건너뛰기면 늘 열림. */
export function featureOpen(st: GameState, f: Feature, R: Rules): boolean {
  if (!st.opening) return true;
  if (st.opening.stage === 'prologue' || st.opening.stage === 'select') return false; // 셀렉 전엔 아무것도 안 열림
  if (st.opening.skipTips) return true;
  return st.day >= unlockDay(st, f, R);
}

/** 오늘 새로 열린 기능(아침 브리핑 한 줄씩). */
export function unlockedToday(st: GameState, R: Rules): Feature[] {
  if (!st.opening || st.opening.skipTips || st.opening.stage !== 'play') return [];
  return (Object.entries(isFixed4(st) ? R.opening.unlocksFixed4 : R.opening.unlocks) as [Feature, number][]).filter(([, d]) => d === st.day).map(([f]) => f);
}

/**
 * 첫 주 아침 장면 한 줄(서울 2033식). 날짜가 아니라 실제 상태로 고름: 오늘 열린 기능(unlocks 순서로 첫 글),
 * + 내일이 첫 주 보고 날(보고 아직 안 만듦)이면 그 줄(최대 두 줄). 안내 건너뛰기면 기능 줄은 없음. 글 = data/opening.json scenes.
 */
export function openingScene(st: GameState, R: Rules, tutorial = false): string[] {
  const o = st.opening;
  if (!o || o.stage !== 'play') return [];
  const S = OPENING_TEXT.scenes as unknown as { unlock: Record<string, string>; reportEve: string; reportDay: string };
  const out: string[] = [];
  // tutorial = 첫 7일 대화(firstweek.ts)가 단톡 소개 · 내일 보고를 말하므로 같은 뜻의 옛 한 줄은 뺌
  const f = unlockedToday(st, R).find((x) => S.unlock[x] && !(tutorial && x === 'social'));
  if (f) out.push(S.unlock[f]!);
  if (!tutorial && !o.weekReport && st.day + 1 === R.opening.weekReport.day && S.reportEve) out.push(S.reportEve); // 보고는 buildWeekReport가 그 날 아침에 만듦
  else if (o.weekReport?.day === st.day && S.reportDay) out.push(S.reportDay);
  return out;
}

// ── 프롤로그 ────────────────────────────────────────
export function finishPrologue(st: GameState, name: string, gender: ManagerGender, answer: string, R: Rules, F?: Fixture): boolean {
  const o = st.opening;
  if (!o || o.stage !== 'prologue') return false;
  const a = OPENING_TEXT.prologue.answers.find((x) => x.id === answer);
  if (!a) return false;
  st.manager.name = name.trim().slice(0, 12) || '매니저';
  st.manager.gender = gender;
  st.manager.apt[a.apt] = clamp((st.manager.apt[a.apt] ?? 50) + R.opening.prologueAptBonus);
  o.stage = o.select ? 'select' : 'play';
  if (o.flow === 'fixed4') {
    if (!F) throw new Error('고정 4인 흐름은 프롤로그 마침에 fixture(F)가 필요함');
    assignFixed4(st, R, F);
  }
  return true;
}

export function skipTips(st: GameState): void {
  if (st.opening) st.opening.skipTips = true;
}

// ── 데뷔조 셀렉(DEC-081) ────────────────────────────
type SelectText = {
  words: Record<string, { low: string[]; high: string[] }>;
  questions: { id: string; label: string; reads: string }[];
  answers: Record<string, Record<'low' | 'mid' | 'high', string[]>>;
  practice: { skill: Record<string, string> } & Record<'low' | 'mid' | 'high', string[]>;
  manner: Record<SpeechId, string[]>;
};
const SEL = OPENING_TEXT.select as unknown as SelectText;
export const SELECT_QUESTIONS = SEL.questions.map((q) => ({ id: q.id, label: q.label }));

const pickBy = <T>(list: T[], key: string): T => list[hashStr(key) % list.length]!;

/** 어긋남 폭: 발굴 + 통찰력(관찰) 단계가 높을수록 작음(가안). */
export function selectSkew(st: GameState, R: Rules): number {
  const K = R.opening.select.skew;
  const lv = skillLevel(st, 'scout', R) + skillLevel(st, 'observe', R);
  return Math.max(K.floor, K.base - lv * K.perLevel);
}

function trueAxis(m: Member, axis: string): number {
  if ((TEMPERS as string[]).includes(axis)) return m.temper[axis as TemperId];
  if ((SPEECHES as string[]).includes(axis)) return m.speech[axis as SpeechId];
  return m.skills[axis as SkillId] ?? 50;
}

/** 셀렉 후보 · 보충 후보 공통: 숨김 값을 가진 사람 + 얼굴 시드 + 어긋남. */
type Seen = Pick<SelectCand, 'member' | 'face' | 'tilt' | 'tiltW'>;

/** 매니저 눈에 보인 값(숨김, 글을 고르는 데만 씀). 면접이라 잘 보이려는 쪽(bias) + 시드 어긋남. */
export function perceived(st: GameState, c: Seen, axis: string, R: Rules, impression = false): number {
  const S = R.opening.select;
  const skew = selectSkew(st, R) + (impression ? S.skew.impressionExtra : 0);
  const t = (impression ? c.tiltW[axis] : c.tilt[axis]) ?? 0;
  const bias = CORE_SKILLS.includes(axis as SkillId) ? 0 : S.bias[axis] ?? 0;
  return clamp(trueAxis(c.member, axis) + bias + t * skew);
}

const bandOf = (v: number, R: Rules): 'low' | 'mid' | 'high' => {
  const B = R.opening.select.answerBands;
  return v < B.low ? 'low' : v > B.high ? 'high' : 'mid';
};

/** 첫인상 단어 3~4개: 눈에 띄는(50에서 먼) 축부터. 진짜 기질과 조금 어긋남. */
export function impressionWords(st: GameState, c: Seen, R: Rules): string[] {
  const [lo, hi] = R.opening.select.words;
  const ranked = SELECT_AXES
    .map((a) => ({ a, v: perceived(st, c, a, R, true) }))
    .sort((x, y) => Math.abs(y.v - 50) - Math.abs(x.v - 50) || x.a.localeCompare(y.a));
  const n = lo + (hashStr(`w:${c.member.id}:${c.face}`) % (hi - lo + 1));
  return ranked.slice(0, n).map(({ a, v }) => pickBy(SEL.words[a]![v >= 50 ? 'high' : 'low'], `${c.face}:${a}`));
}

/** 면접 답: 읽는 축의 띠로 문장 틀 하나 + 화법이 가장 두드러진 쪽의 몸짓 한 줄. 숫자 없음. */
export function answerText(st: GameState, c: Seen, qId: string, R: Rules): string {
  const q = SEL.questions.find((x) => x.id === qId)!;
  const key = `${c.face}:${qId}`;
  let line: string;
  if (q.reads === 'core') {
    const best = [...CORE_SKILLS].sort((a, b) => perceived(st, c, b, R) - perceived(st, c, a, R))[0]!;
    const tpl = pickBy(SEL.practice[bandOf(perceived(st, c, 'grit', R), R)], key);
    line = render(tpl, { 실력: SEL.practice.skill[best]! }) ?? tpl;
  } else {
    line = pickBy(SEL.answers[qId]![bandOf(perceived(st, c, q.reads, R), R)], key);
  }
  const top = [...SPEECHES].sort((a, b) => perceived(st, c, b, R) - perceived(st, c, a, R))[0]!;
  return `「${line}」 ${pickBy(SEL.manner[top], key)}`;
}

// 얼굴은 core/face.ts — 멤버 id 하나로 정함(DEC-100 P0-1). c.face 시드는 첫인상 단어 · 면접 답 고르기에만 씀.
export { faceOf, faceSpec, type FaceSpec, type FaceView } from './face';

/** 셀렉 화면에 보이는 것만: 이름 · 도트 얼굴 · 첫인상 단어 · 받은 면접 답 · 골랐는지. 포텐 · 실력 · 기질 · 화법 값은 없음. */
export interface SelectView {
  id: string;
  name: string;
  face: FaceSpec;
  words: string[];
  answers: { q: string; label: string; text: string }[];
  picked: boolean;
}
export function selectView(st: GameState, c: SelectCand, R: Rules): SelectView {
  const sel = st.opening!.select!;
  return {
    id: c.member.id, name: c.member.name, face: faceSpec(c.member.id), words: impressionWords(st, c, R),
    answers: sel.asked.filter((a) => a.cand === c.member.id).map((a) => ({ q: a.q, label: SEL.questions.find((x) => x.id === a.q)?.label ?? '', text: a.text })),
    picked: sel.picked.includes(c.member.id),
  };
}
export const selectViews = (st: GameState, R: Rules): SelectView[] => (st.opening?.select?.cands ?? []).map((c) => selectView(st, c, R));

export type AskBlock = '단계' | '없는 후보' | '없는 질문' | '질문권' | '이미 물음';
/** 면접 질문권 하나를 씀(8명 공통 3번). 같은 후보에게 같은 질문은 한 번. */
export function askQuestion(st: GameState, id: string, qId: string, R: Rules): AskBlock | null {
  const sel = st.opening?.stage === 'select' ? st.opening.select : null;
  if (!sel) return '단계';
  const c = sel.cands.find((x) => x.member.id === id);
  if (!c) return '없는 후보';
  if (!SEL.questions.some((q) => q.id === qId)) return '없는 질문';
  if (sel.left <= 0) return '질문권';
  if (sel.asked.some((a) => a.cand === id && a.q === qId)) return '이미 물음';
  sel.asked.push({ cand: id, q: qId, text: answerText(st, c, qId, R) });
  sel.left -= 1;
  return null;
}

/** 데뷔조에 넣기 · 빼기(5명까지). */
export function togglePick(st: GameState, id: string, R: Rules): boolean {
  const sel = st.opening?.stage === 'select' ? st.opening.select : null;
  if (!sel || !sel.cands.some((c) => c.member.id === id)) return false;
  if (sel.picked.includes(id)) { sel.picked = sel.picked.filter((x) => x !== id); return true; }
  if (sel.picked.length >= R.opening.debutTeamSize) return false;
  sel.picked.push(id);
  return true;
}

export type TeamBlock = '단계' | '인원';
/** 공개 실력 사진(수첩 막대와 같은 값). 첫 주 보고의 성장 기준. */
const skillSnap = (m: Member): Record<SkillId, number> => Object.fromEntries(SKILLS.map((k) => [k, m.skills[k]])) as Record<SkillId, number>;

/** 데뷔조 확정: 고른 5명이 연습생으로 들어오고, 나머지는 떠남(다른 회사로). 돌려주는 값 = 장면 글. */
export function confirmTeam(st: GameState, R: Rules, F: Fixture): { error: TeamBlock | null; lines: string[] } {
  const o = st.opening;
  const sel = o?.stage === 'select' ? o.select : null;
  if (!o || !sel) return { error: '단계', lines: [] }; // 두 번 누름 · 이미 확정 → 아무것도 안 바뀜
  if (sel.picked.length !== R.opening.debutTeamSize) return { error: '인원', lines: [] };
  const L = OPENING_TEXT.select;
  const team = sel.cands.filter((c) => sel.picked.includes(c.member.id));
  const rest = sel.cands.filter((c) => !sel.picked.includes(c.member.id));
  for (const c of team) { joinMember(st, c.member, R, F); ensureTrack(st, c.member, R); }
  for (const c of rest) (st.otherCompany ??= []).push({ id: c.member.id, name: c.member.name, route: null, day: st.day, why: '셀렉 탈락' });
  noteAlumni(st, R, rest.map((c) => c.member), 'select', team.map((c) => c.member.id)); // 떠난 멤버 근황(DEC-098)
  const names = team.map((c) => c.member.name).join(' · ');
  const lines = [L.picked.replace('{이름들}', names), ...(rest.length ? [L.left.replace('{n}', String(rest.length))] : []), ...L.firstDay];
  st.log.push({ day: st.day, minute: st.minute, eventId: `select:${st.day}`, text: lines[0]! });
  o.firstLook = Object.fromEntries(team.map((c) => [c.member.id, impressionWords(st, c, R)])); // 팀 소개 카드(DEC-100 P0-1)
  o.met = [];
  o.baseline = { day: st.day, skills: Object.fromEntries(team.map((c) => [c.member.id, skillSnap(c.member)])) }; // 첫 주 보고 성장 기준
  o.stage = 'play';
  o.select = null;
  o.weekStart = { day: st.day, balance: st.company.balance };
  return { error: null, lines };
}

// ── 첫날 팀 소개 카드(DEC-100 P0-1) ─────────────────
type TeamCardText = { lead: string[]; greet: Record<string, string[]>; nudge: string; nudgeDone: string };
const TEAM_CARD = (OPENING_TEXT.select as unknown as { teamCard: TeamCardText }).teamCard;

/** 팀 소개 카드에 보이는 것: 얼굴 · 이름 · 포지션 · 셀렉 때 본 첫인상 단어 · 첫인사 한 줄. 숨김 값 없음. */
export interface TeamIntroView {
  lead: string;
  members: { id: string; name: string; position: string | null; face: FaceSpec; words: string[]; greet: string }[];
  /** 먼저 다가가 보라고 짚는 멤버(아직 아무도 안 열었으면). null = 유도 끝 */
  nudge: string | null;
  nudgeText: string;
}
/** 셀렉을 마친 첫날(업무 큐가 열리기 전)에만. 그 밖에는 null. 글 고르기는 해시라 난수 순서를 안 바꿈. */
export function teamIntroView(st: GameState, R: Rules): TeamIntroView | null {
  const o = st.opening;
  if (!o || o.stage !== 'play' || featureOpen(st, 'queue', R) || !st.members.length) return null;
  const seed = `${st.rng}`;
  const met = o.met ?? [];
  const nudge = met.length ? null : st.members[hashStr(`team:nudge:${seed}`) % st.members.length]!.id;
  const vars = (name: string): Record<string, string> => ({ ...(name ? { 이름: name } : {}), 회사: st.company.name });
  const fill = (t: string, name: string) => render(t, vars(name)) ?? t.replace(/\{[^}]*\}/g, ''); // 빈 칸이면 자리만 뺌
  const nudgeName = nudge ? st.members.find((m) => m.id === nudge)!.name : '';
  return {
    lead: fill(pickBy(TEAM_CARD.lead, `team:lead:${seed}`), ''),
    members: st.members.map((m) => ({
      id: m.id, name: m.name, position: m.position ?? null, face: faceSpec(m.id), words: o.firstLook?.[m.id] ?? [],
      greet: fill(pickBy(TEAM_CARD.greet[m.id] ?? TEAM_CARD.greet['default']!, `team:greet:${m.id}`), m.name),
    })),
    nudge,
    nudgeText: fill(nudge ? TEAM_CARD.nudge : TEAM_CARD.nudgeDone, nudgeName),
  };
}

/** 팀 소개 카드에서 멤버 프로필을 엶 = 첫 상호작용(기록만, 효과 없음). */
export function meetMember(st: GameState, id: string): boolean {
  const o = st.opening;
  if (!o || !st.members.some((m) => m.id === id)) return false;
  const met = (o.met ??= []);
  if (!met.includes(id)) met.push(id);
  return true;
}

// ── 캐스팅 ─────────────────────────────────────────
/** 오늘 남은 업무 시간(분). 큐에 건 것 · 캐스팅으로 쓴 시간을 뺌. */
export function minutesLeft(st: GameState, R: Rules): number {
  const queued = st.queue.reduce((a, q) => a + taskMinutes(q), 0);
  return R.workdayMinutes - (st.minute - R.dayStartMinute) - queued;
}

export type CastBlock = '닫힘' | '단계' | '시간' | '잔고' | '기술' | '후보 없음' | '빈자리 없음' | '오늘 후보';

/** 길을 지금 쓸 수 있나. null이면 가능. */
/** 캐스팅 단계: 연습생기, 또는 데뷔 뒤 탈퇴로 빈자리가 생겼을 때(DEC-093, life.refill). */
export const castStage = (st: GameState, R: Rules): boolean =>
  st.opening?.stage === 'play' || (st.opening?.stage === 'done' && !!st.life?.refill && st.members.length < teamSize(st, R));

export function routeBlock(st: GameState, route: CastRoute, R: Rules): CastBlock | null {
  const o = st.opening;
  if (!o || !castStage(st, R)) return '닫힘';
  if (!featureOpen(st, route, R)) return '닫힘';
  if (st.phase !== 'morning' && st.phase !== 'queue') return '단계';
  if (o.pools[route].length === 0) return '후보 없음';
  if (st.members.length >= teamSize(st, R)) return '빈자리 없음'; // 보충용(DEC-081): 데뷔조 5명이 차 있으면 안 씀
  const C = R.opening;
  const left = minutesLeft(st, R);
  if (route === 'audition') {
    if (st.minute !== R.dayStartMinute || st.queue.length > 0) return '시간'; // 하루를 통째로
    if (st.company.balance < C.audition.fee) return '잔고';
    return null;
  }
  if (route === 'released' && !meetsNeed(st, C.released.need, R)) return '기술';
  const def = route === 'street' ? C.street : C.released;
  if (left < def.minutes) return '시간';
  if (route === 'street' && st.company.balance < C.street.cost) return '잔고';
  return null;
}

function draw(st: GameState, route: CastRoute, n: number, R: Rules, F: Fixture): Candidate[] {
  const o = st.opening!;
  const C = R.opening;
  const out: Candidate[] = [];
  withRng(st, (rng) => {
    for (let i = 0; i < n && o.pools[route].length; i++) {
      const id = o.pools[route].shift()!;
      const seed = ROSTER.find((x) => x.id === id)!;
      const opts = route === 'street'
        ? { skillBelowCeiling: C.street.skillBelowCeiling, sizeShift: Math.round(rng.range(C.street.sizeShift[0] - 0.49, C.street.sizeShift[1] + 0.49)) }
        : { skillBelowCeiling: route === 'audition' ? C.audition.skillBelowCeiling : C.released.skillBelowCeiling };
      const member = castMember(seed, rng, R, F, opts);
      const win = Object.fromEntries(SKILLS.map((k) => [k, rng.next()])) as Record<SkillId, number>;
      out.push({ member, route, day: st.day, win });
    }
  });
  o.offers.push(...out);
  return out;
}

/** 길에 나가 후보를 만남(보충용). 돌려주는 값 = 새 후보(막히면 빈 배열). */
export function castRoute(st: GameState, route: CastRoute, R: Rules, F: Fixture): Candidate[] {
  if (routeBlock(st, route, R)) return [];
  const C = R.opening;
  if (route === 'street') {
    st.minute += C.street.minutes;
    noteMoney(st, -C.street.cost, '거리 캐스팅', 'casting');
    st.company.balance -= C.street.cost;
    st.manager.xp.scout = (st.manager.xp.scout ?? 0) + C.street.scoutXp;
    return draw(st, route, 1, R, F);
  }
  if (route === 'released') {
    st.minute += C.released.minutes;
    st.manager.xp.network = (st.manager.xp.network ?? 0) + C.released.networkXp;
    return draw(st, route, 1, R, F);
  }
  // 오디션: 하루를 다 씀 → 바로 밤
  const n = withRng(st, (rng) => rng.int(C.audition.count[0], C.audition.count[1]));
  noteMoney(st, -C.audition.fee, '오디션', 'casting');
    st.company.balance -= C.audition.fee;
  st.manager.xp.scout = (st.manager.xp.scout ?? 0) + C.audition.scoutXp;
  st.queue = [];
  st.minute = R.dayStartMinute + R.workdayMinutes;
  st.phase = 'night';
  return draw(st, route, n, R, F);
}

export type SignBlock = '없는 후보' | '빈자리 없음' | '단계';

/** 후보를 연습생으로 들임. 방출 연습생은 상처 기억 하나를 갖고 옴. */
export function signCandidate(st: GameState, id: string, R: Rules, F: Fixture): SignBlock | null {
  const o = st.opening;
  if (!o || (o.stage !== 'play' && !(o.stage === 'done' && o.offers.some((x) => x.member.id === id)))) return '단계';
  const c = o.offers.find((x) => x.member.id === id);
  if (!c) return '없는 후보';
  if (st.members.length >= teamSize(st, R)) return '빈자리 없음';
  o.offers = o.offers.filter((x) => x !== c);
  const m = c.member;
  joinMember(st, m, R, F);
  o.joined[m.id] = c.route;
  if (o.baseline && !o.weekReport && !o.baseline.skills[m.id]) o.baseline.skills[m.id] = skillSnap(m); // 첫 주 중 보충: 들어온 날 기준
  ensureTrack(st, m, R);
  if (c.route === 'released') {
    addMemory(st, `cast:${st.day}:${m.id}`, st.day, {
      owner: m.id, targets: ['company'], targetType: 'company',
      tag: R.opening.released.memoryTag, importance: R.opening.released.memoryImportance,
    });
  }
  st.log.push({ day: st.day, minute: st.minute, eventId: `cast:${st.day}:${m.id}`, text: render(OPENING_TEXT.lines.signed, { 이름: m.name }) ?? '' });
  return null;
}

/** 후보를 보냄 → 다른 회사로. */
export function passCandidate(st: GameState, id: string, R?: Rules): boolean {
  const o = st.opening;
  const c = o?.offers.find((x) => x.member.id === id);
  if (!o || !c) return false;
  o.offers = o.offers.filter((x) => x !== c);
  (st.otherCompany ??= []).push({ id, name: c.member.name, route: c.route, day: st.day, why: '거절' });
  if (R) noteAlumni(st, R, [c.member], 'pass', []); // 떠난 멤버 근황(DEC-098)
  return true;
}

// ── 후보 카드(화면에 보이는 것만) ───────────────────
/**
 * 보충 후보도 셀렉과 같은 규칙(DEC-081): 도트 얼굴 · 첫인상 단어 · 몇 개 안 되는 면접 답만. 실력 · 포텐 숫자는 없음.
 * 얼굴 시드와 어긋남은 후보 id로 정함(난수를 쓰지 않아 저장 모양이 그대로) — 같은 사람은 늘 같은 얼굴 · 같은 인상.
 */
export function castSeen(c: Candidate): Seen {
  const id = c.member.id;
  const t = (k: string, w: string) => Math.round(((hashStr(`cast:${w}:${id}:${k}`) % 201) / 100 - 1) * 100) / 100;
  return {
    member: c.member, face: hashStr(`cast:face:${id}`) % 1_000_000,
    tilt: Object.fromEntries([...SELECT_AXES, ...CORE_SKILLS].map((k) => [k, t(k, 'a')])),
    tiltW: Object.fromEntries(SELECT_AXES.map((k) => [k, t(k, 'w')])),
  };
}

/** 이 후보에게 물을 수 있는 남은 질문 수(길마다, rules opening.castQuestions). */
export const castQuestionsLeft = (c: Candidate, R: Rules): number => Math.max(0, (R.opening.castQuestions[c.route] ?? 0) - (c.asked?.length ?? 0));

export type CastAskBlock = '없는 후보' | '없는 질문' | '질문권' | '이미 물음';
/** 보충 후보에게 면접 질문 하나(길마다 몇 번만). 시간은 안 씀(만난 자리에서 묻는 것). */
export function askCandidate(st: GameState, id: string, qId: string, R: Rules): CastAskBlock | null {
  const c = st.opening?.offers.find((x) => x.member.id === id);
  if (!c) return '없는 후보';
  if (!SEL.questions.some((q) => q.id === qId)) return '없는 질문';
  if (castQuestionsLeft(c, R) <= 0) return '질문권';
  if (c.asked?.some((a) => a.q === qId)) return '이미 물음';
  (c.asked ??= []).push({ q: qId, text: answerText(st, castSeen(c), qId, R) });
  return null;
}

export interface CandidateView {
  id: string;
  name: string;
  route: CastRoute;
  routeHint: string;
  face: FaceSpec;
  words: string[];
  answers: { q: string; label: string; text: string }[];
  left: number; // 남은 질문 수
  hurt: boolean;
}

/** 포텐 숫자 → 말 칸(작음 · 보통 · 큼 · 아주 큼). 칸 경계 = rules potentialSize 사이 가운데. */
export function potentialIndex(v: number, R: Rules): number {
  const vals = POTENTIAL_SIZES.map((s) => R.potentialSize[s] ?? 70);
  let i = 0;
  for (let k = 1; k < vals.length; k++) if (v >= (vals[k - 1]! + vals[k]!) / 2) i = k;
  return i;
}

/** 발굴 단계가 높을수록 좁은 범위. 창 위치(win)는 후보마다 저장해 두어 새로고침해도 같음. */
export function potentialRange(v: number, win: number, scout: number, R: Rules): [number, number] {
  const n = POTENTIAL_SIZES.length;
  const W = R.opening.scoutWindow;
  const w = Math.min(n - 1, W[Math.min(scout, W.length - 1)] ?? 0);
  const t = potentialIndex(v, R);
  const loMin = Math.max(0, t - w), loMax = Math.min(t, n - 1 - w);
  const lo = loMin + Math.min(loMax - loMin, Math.floor(win * (loMax - loMin + 1)));
  return [lo, lo + w];
}

export function candidateView(st: GameState, c: Candidate, R: Rules): CandidateView {
  const seen = castSeen(c);
  return {
    id: c.member.id, name: c.member.name, route: c.route,
    routeHint: (OPENING_TEXT.routeHint as Record<CastRoute, string>)[c.route],
    face: faceSpec(c.member.id), words: impressionWords(st, seen, R),
    answers: (c.asked ?? []).map((a) => ({ q: a.q, label: SEL.questions.find((x) => x.id === a.q)?.label ?? '', text: a.text })),
    left: castQuestionsLeft(c, R),
    hurt: c.route === 'released',
  };
}

// ── 밤 정산: 안 정한 후보 · 평가 ─────────────────────
/** 본업 평균 상위 n명의 평균(데뷔 평가). */
export function topCoreAverage(st: GameState, n: number): number {
  const avgs = st.members.map((m) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length).sort((a, b) => b - a).slice(0, n);
  return avgs.reduce((a, b) => a + b, 0) / Math.max(1, avgs.length);
}

/**
 * endDay가 날짜를 넘긴 뒤 부름. 그날 안 정한 후보는 다른 회사로, 7일째면 첫 주 보고, 평가일이면 평가.
 * 돌려주는 값 = 아침 브리핑 줄.
 */
export function openingNight(st: GameState, R: Rules, F: Fixture): string[] {
  const o = st.opening;
  if (!o || (o.stage !== 'play' && !o.offers.length)) return [];
  const lines: string[] = [];
  for (const c of o.offers) {
    (st.otherCompany ??= []).push({ id: c.member.id, name: c.member.name, route: c.route, day: c.day, why: '놓침' });
    lines.push(render(OPENING_TEXT.lines.missed, { 이름: c.member.name }) ?? '');
  }
  noteAlumni(st, R, o.offers.map((c) => c.member), 'miss', []); // 떠난 멤버 근황(DEC-098)
  o.offers = [];
  buildWeekReport(st, R); // 7일째 아침: 대표 첫 주 보고(한 번)
  const cp = st.checkpoint;
  const C = R.opening;
  const def = C.checkpoints[Math.min(o.step, C.checkpoints.length - 1)]!;
  if (cp.done || st.day < cp.day || o.stage !== 'play') return lines;
  const L = OPENING_TEXT.lines;
  if (!def.debut) {
    const test = exam(st, R);
    const pass = test.avg >= def.target && test.ok;
    cp.done = true;
    cp.result = `${pass ? '통과' : '미달'} — 연습생 ${isFixed4(st) ? '평가' : '본업'} 평균 ${points(test.avg, R)} / 기준 ${points(def.target, R)}`;
    if (isFixed4(st)) {
      noteEval(st, { step: o.step, name: cp.name, day: st.day, pass, avg: test.avg, target: def.target, debut: false, extension: null, month: monthEvalRecord(st), ...evalReason(test, pass, R) }); // 새 저장: 한 줄 대신 평가 장면(DEC-117)
      if (!pass) startDrill(st, R); // 월말 미달: 특별 훈련 주간(DEC-119)
    }
    else lines.push(`${cp.name}: ${cp.result}`);
    o.step++;
    const next = C.checkpoints[o.step];
    if (next) st.checkpoint = { day: next.day + o.extensions * C.extension.days, name: next.name, done: false, result: null };
    return lines;
  }
  // 데뷔 평가: 고른 데뷔조가 통과하는지만(DEC-081). 끝에서 다시 고르지 않음
  const need = teamSize(st, R);
  const short = st.members.length < need;
  const test = exam(st, R);
  const avg = test.avg;
  const target = debutTarget(def.target, o.extensions, R);
  const stage = stageNeed(st, R); // DEC-128: 새 저장은 인기도 기준을 넘어야 함(공개 값)
  const pass = !short && test.ok && avg >= target && (!stage || stage.pass);
  cp.done = true;
  cp.result = short
    ? `미달 — 데뷔조 ${st.members.length}명(${need}명 필요)`
    : `${pass ? '통과' : '미달'} — 데뷔조 ${isFixed4(st) ? "평가 점수" : "본업 평균"} ${points(avg, R)} / 기준 ${points(target, R)}${stage ? ` · 인기 ${crowdPoints(stage.value, 'popularity', R)} / 기준 ${crowdPoints(stage.target, 'popularity', R)}` : ''}`;
  const fixed = isFixed4(st);
  if (!fixed || pass) lines.push(`${cp.name}: ${cp.result}`);
  if (pass) {
    if (fixed) noteEval(st, { step: o.step, name: cp.name, day: st.day, pass, avg, target, debut: true, extension: null, ...(stage ? { stage } : {}), ...evalReason(test, pass, R) }); // 통과 판정은 그대로, 새 결과는 평가 확인 뒤 첫 무대가 이어진다.
    finishDebut(st, R, F);
    lines.push(L.debutPass.replace('{n}', String(need)), L.debutDone);
    return lines;
  }
  o.extensions++;
  st.company.trust = clamp(st.company.trust - C.extension.trustPenalty);
  if (fixed) noteEval(st, { step: o.step, name: cp.name, day: st.day, pass, avg, target, debut: true, extension: { days: C.extension.days, trust: C.extension.trustPenalty, n: o.extensions, short: short ? need - st.members.length : 0 }, ...(stage ? { stage } : {}), ...evalReason(test, pass, R) }); // 한 줄 대신 연장 장면
  else lines.push(short ? L.debutShort.replace('{n}', String(need - st.members.length)) : L.debutFail);
  st.checkpoint = { day: st.day + C.extension.days, name: `${def.name}(연장 ${o.extensions})`, done: false, result: null };
  return lines;
}

/**
 * 특별 훈련 주간 시작(DEC-119, 새 저장만 · 월말 미달만 — 데뷔 평가는 연장 규칙 그대로): 평가 날부터 rules opening.drill.days일.
 * 같은 평가에 두 번 시작하지 않음(noteEval이 이미 있는 평가면 그 평가 기록 그대로). 대표 신임은 건드리지 않음.
 */
function startDrill(st: GameState, R: Rules): void {
  const o = st.opening!;
  const D = R.opening.drill;
  const e = o.evals?.[o.evals.length - 1];
  if (!e || e.day !== st.day || e.step !== o.step || e.drill) return;
  const range = { from: st.day, to: st.day + D.days - 1 };
  o.drill = { ...range, task: D.task };
  e.drill = range;
}

/** 지금 날이 특별 훈련 주간인가(새 저장만). */
export const drillOn = (st: GameState): boolean => {
  const d = isFixed4(st) ? st.opening?.drill : undefined;
  return !!d && st.day >= d.from && st.day <= d.to;
};

/** 평가 장면 기록(새 저장만, DEC-117). 같은 평가(step · 연장 차수 · 날)는 한 번만. 숫자는 공개 값(팀 본업 평균 · 기준). */
function noteEval(st: GameState, e: Omit<EvalScene, 'seen'>): void {
  const o = st.opening!;
  const list = (o.evals ??= []);
  if (list.some((x) => x.step === e.step && x.day === e.day)) return;
  const avg = Math.round(e.avg * 10) / 10;
  // 월말 화면(DEC-205)은 평균과 기준을 나란히 보이므로, 미달인데 반올림으로 기준과 같아 보이지 않게 함(데뷔 평가는 그대로)
  list.push({ ...e, avg: e.month && !e.pass && e.avg < e.target ? Math.min(avg, Math.round((e.target - 0.1) * 10) / 10) : avg, seen: false });
}

/** 평가 장면의 조건 한 줄과 판정 때의 조건 값(DEC-415). 조건이 없으면(옛 식 · 연장 뒤) 없음. 실력 값은 표시 점수, 체력은 그대로 */
function evalReason(test: Exam, pass: boolean, R: Rules): { reason?: string; gates?: Exam['gates'] } {
  if (!test.gates.length) return {};
  const T = THEME.ui.ready;
  const n = (id: string, v: number) => (id === 'stamina' ? Math.floor(v) : points(v, R));
  const rows = test.gates.map((g) => `${T.gates[g.id]} ${n(g.id, g.value)}/${n(g.id, g.target)}${g.ok ? '' : ' ↓'}`);
  return { reason: [pass ? T.pass : T.fail, ...rows].join(' · '), gates: test.gates };
}

/** 아직 안 본 평가 장면(가장 오래된 것). 새 저장만 — 옛 저장 · 기록 없음 = null. */
export const openEval = (st: GameState): EvalScene | null => (isFixed4(st) ? st.opening?.evals?.find((e) => !e.seen) ?? null : null);

/** 평가 장면 카드를 닫음. 돌려주는 값 = 닫을 것이 있었나. */
export function closeEval(st: GameState): boolean {
  const e = openEval(st);
  if (!e) return false;
  e.seen = true;
  return true;
}

/**
 * DEC-128: 데뷔 평가의 둘째 기준 — 보이는 값 「인기」(group.popularity). 새 저장(fixed4)만, 데뷔 평가만. 연장마다 기준이 ease씩 내려감(최대 easeMax).
 * 값은 rules opening.debutStage(가안). 숨김 값은 안 씀. 해당 없으면 null.
 */
export function stageNeed(st: GameState, R: Rules, extensions = st.opening?.extensions ?? 0): { value: number; target: number; pass: boolean } | null {
  const D = R.opening.debutStage;
  if (!D || !isFixed4(st)) return null;
  const target = Math.max(0, D.popularity - Math.min(D.easeMax, D.ease * extensions));
  const value = Math.round(st.group.popularity * 100) / 100;
  return { value, target, pass: value >= target };
}

/** 연장한 데뷔 평가 기준(DEC-094): 연장 한 번마다 ease만큼 낮춤, 최대 easeMax. 값은 rules opening.extension(가안). */
export function debutTarget(base: number, extensions: number, R: Rules): number {
  const E = R.opening.extension;
  return base - Math.min(E.easeMax ?? 0, (E.ease ?? 0) * extensions);
}

/**
 * 데뷔: 데뷔일 · 달력(데뷔 = 첫 활동기). 데뷔조는 셀렉으로 이미 정함.
 * 옛 저장(셀렉 전 판)에서 연습생이 5명보다 많으면 본업 평균 상위 5명만 남기고 나머지는 떠남.
 */
function finishDebut(st: GameState, R: Rules, F: Fixture): void {
  const o = st.opening!;
  const n = teamSize(st, R);
  if (st.members.length > n) {
    const core = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0);
    const keep = [...st.members].sort((a, b) => core(b) - core(a)).slice(0, n).map((m) => m.id);
    for (const m of st.members.filter((x) => !keep.includes(x.id))) {
      (st.otherCompany ??= []).push({ id: m.id, name: m.name, route: o.joined[m.id] ?? null, day: st.day, why: '데뷔조 탈락' });
      noteAlumni(st, R, [m], 'cut', keep); // 떠난 멤버 근황(DEC-098)
      removeMember(st, m.id);
    }
    const gone = (id: string) => !keep.includes(id) && id !== 'manager' && id !== 'company';
    for (const i of st.incidents) if (i.status === 'open' && i.members.some(gone)) i.status = 'done';
    st.tags = st.tags.filter((t) => !t.subject.split('|').some(gone) && !gone(t.target));
    st.queue = st.queue.filter((q) => !q.members.some(gone));
  }
  o.stage = 'done';
  st.company.debutDay = st.day;
  st.calendar = { comebacks: [st.day + R.opening.debutComebackOffset], day0Weekday: st.calendar?.day0Weekday ?? F.calendar.day0Weekday };
  st.mode = modeFor(st, st.day, F, R);
}

// ── 7일째 대표 첫 주 보고 ─────────────────────────────
type WeekText = {
  counts: string; state: Record<'low' | 'mid' | 'high', string>;
  ceo: Record<string, Record<'up' | 'flat' | 'down', string[]>>;
  trust: Record<'up' | 'flat' | 'down', string>;
  goal: string; growthHead: string; noBaseline: string; noGrowth: string; goalHead: string;
};
const WK = OPENING_TEXT.weekReport as unknown as WeekText;

/** 그 기간 업무 횟수(연습 맡기기 · 쉬기 · 카드 업무). processed id = d{날}:{업무}.{방식}:{멤버}:{큐}. */
export function weekCounts(st: GameState, from: number, to: number): WeekReport['counts'] {
  const out = { practice: 0, rest: 0, cards: 0 };
  for (const p of st.processed) {
    const m = /^d(\d+):([a-z_]+)\./.exec(p);
    if (!m) continue;
    const day = Number(m[1]);
    if (day < from || day >= to || !taskDef(m[2]!)) continue;
    if (m[2] === 'practice_group') out.practice++;
    else if (m[2]!.startsWith('rest_')) out.rest++;
    else out.cards++;
  }
  return out;
}

/** 7일째 아침(rules opening.weekReport.day)에 한 번. 신임 변화는 작게(월말 식 × trustScale), 화면엔 글만. */
export function buildWeekReport(st: GameState, R: Rules): WeekReport | null {
  const o = st.opening;
  const W = R.opening.weekReport;
  if (!o || o.stage !== 'play' || o.weekReport || st.day !== (st.firstWeek08 ? 7 : W.day)) return null;
  const from = o.weekStart?.day ?? 0;
  const counts = weekCounts(st, from, st.day);
  const band = (v: number) => (v < W.stateBands.low ? 'low' : v >= W.stateBands.high ? 'high' : 'mid');
  const states = st.members.map((m) => ({ member: m.id, word: WK.state[band(Math.min(m.state.stamina, m.state.mental, m.state.motivation))] }));
  // 점수(−1~1): 돈 · 사람 · 일(체면 줄 자리)
  const C = R.notebook.ceoScore;
  const fixedDay = Object.values(R.notebook.fixedCostPerDay[st.company.tier] ?? {}).reduce((a, b) => a + b, 0);
  const net = st.company.balance - (o.weekStart?.balance ?? st.company.balance);
  const money = Math.max(-1, Math.min(1, Math.round((net + fixedDay * (st.day - from)) / C.moneyUnit)));
  const avg = st.members.reduce((a, m) => a + (m.state.stamina + m.state.mental + m.state.motivation) / 3, 0) / Math.max(1, st.members.length);
  const people = avg >= C.peopleHigh ? 1 : avg < C.peopleLow ? -1 : 0;
  const face = counts.cards >= W.busyCards ? 1 : counts.cards === 0 ? -1 : 0;
  const style = ceoStyleOf(st);
  const raw = ceoTrustChange(style, { money, people, face }, R) * W.trustScale;
  const trustBy = Math.round(Math.max(-W.trustMax, Math.min(W.trustMax, raw)) * 10) / 10;
  const mood = trustBy >= 0.5 ? 'up' : trustBy <= -0.5 ? 'down' : 'flat';
  if (trustBy) {
    applyEvent(st, { id: `week1:ceo`, day: st.day, minute: st.minute, kind: 'ceo_week', deltas: [{ kind: 'company', key: 'trust', by: trustBy }], contacts: [], memories: [] }, R);
  }
  const ceo = pickBy(WK.ceo[style]![mood], `week:${st.day}:${style}`);
  o.weekReport = { day: st.day, counts, states, ceo, mood, trustBy, closed: false, growth: weekGrowth(st), ...(o.t4 ? { compare: { first: o.t4.first ?? null, recent: o.t4.recent ?? null } } : {}) };
  return o.weekReport;
}

/** 셀렉 때 적어 둔 기준 → 지금 공개 실력. 기준이 없으면 null(옛 저장 — 지금 값으로 지어내지 않음). 표시 1점 미만 변화는 뺌. */
export function weekGrowth(st: GameState, top = 3): WeekGrowth[] | null {
  const base = st.opening?.baseline;
  if (!base) return null;
  return st.members.filter((m) => base.skills[m.id]).map((m) => {
    const b = base.skills[m.id]!;
    const items = SKILLS
      .map((k) => ({ skill: k, before: Math.round(b[k] * 100) / 100, after: Math.round(m.skills[k] * 100) / 100 }))
      .filter((x) => x.after !== x.before)
      .sort((x, y) => (y.after - y.before) - (x.after - x.before) || SKILLS.indexOf(x.skill) - SKILLS.indexOf(y.skill))
      .slice(0, top);
    return { member: m.id, items };
  });
}

export const openWeekReport = (st: GameState): WeekReport | null => (st.opening?.weekReport && !st.opening.weekReport.closed ? st.opening.weekReport : null);
export function closeWeekReport(st: GameState): void {
  if (st.opening?.weekReport) st.opening.weekReport.closed = true;
}

/** 첫 주 보고 화면 글. 숫자는 횟수 · 공개 실력(수첩 막대와 같은 값) · 평가 기준 · 남은 날만. */
export interface WeekReportText {
  counts: string;
  states: { name: string; word: string }[];
  ceo: string;
  trust: string;
  /** null = 기록 없음(옛 저장). 멤버마다 바뀐 실력(비면 변화 없음) */
  growth: { name: string; items: { label: string; before: number; after: number; by: number }[] }[] | null;
  /** 첫 평가 목표 한 줄(checkpoint · rules에서). 평가가 끝났으면 null */
  goal: string | null;
  /** 첫 이틀 튜토리얼(fixed4, 새 저장만): 첫 합동 연습 기록 → 최근 합동 연습. 기록이 없는 쪽은 「기록 부족」. 옛 저장 · 보고에 칸이 없으면 null */
  compare: { head: string; first: string; recent: string; change: string | null; firstLabel: string; recentLabel: string } | null;
}
const GRADE_RANK: Record<string, number> = { botch: 0, fail: 1, success: 2, great: 3 };
const okGrade = (g: string) => g === 'success' || g === 'great';
/** 합동 연습 결과 한 번 → 기록 줄(data/tutorial.json record). 첫 합동 연습은 첫날 줄, 방식이 있는 뒤 기록은 둘째 날 줄. */
export function jointLine(rec: { grade: string; approach: string | null }, first: boolean): string {
  const T = tutorialJson.record;
  if (first) return okGrade(rec.grade) ? T.day0.ok : T.day0.bad;
  return !okGrade(rec.grade) ? T.day1.bad : rec.approach === 'free' ? T.day1.free : T.day1.order;
}
export function weekReportText(st: GameState, rep: WeekReport, R: Rules): WeekReportText {
  const nameOf = (id: string) => st.members.find((m) => m.id === id)?.name ?? '';
  const cp = st.checkpoint;
  const def = R && st.opening ? R.opening.checkpoints[Math.min(st.opening.step, R.opening.checkpoints.length - 1)] : undefined;
  const goal = !cp.done && def
    ? WK.goal.replace('{name}', cp.name).replace('{n}', String(Math.max(0, cp.day - st.day))).replace('{target}', String(points(def.target, R))).replace('{avg}', String(points(exam(st, R).avg, R)))
    : null;
  return {
    counts: WK.counts.replace('{practice}', String(rep.counts.practice)).replace('{rest}', String(rep.counts.rest)).replace('{cards}', String(rep.counts.cards)),
    states: rep.states.map((x) => ({ name: nameOf(x.member), word: x.word })).filter((x) => x.name),
    ceo: rep.ceo,
    trust: WK.trust[rep.mood],
    growth: rep.growth
      ? rep.growth.map((g) => ({
          name: nameOf(g.member),
          items: g.items.map((x) => ({ label: SKILL_LABEL[x.skill], before: x.before, after: x.after, by: Math.round((x.after - x.before) * 100) / 100 })),
        })).filter((g) => g.name)
      : null,
    goal,
    compare: rep.compare ? compareText(rep.compare) : null,
  };
}
function compareText(c: NonNullable<WeekReport['compare']>): NonNullable<WeekReportText['compare']> {
  const T = tutorialJson.report;
  const same = !!c.first && !!c.recent && c.first.event === c.recent.event; // 합동 연습이 한 번뿐이면 최근 = 첫 기록 → 비교할 것이 없음
  const first = c.first ? jointLine(c.first, true) : T.none;
  const recent = c.recent && !same ? jointLine(c.recent, false) : T.none;
  let change: string | null = null;
  if (c.first && c.recent && !same) {
    const d = (GRADE_RANK[c.recent.grade] ?? 0) - (GRADE_RANK[c.first.grade] ?? 0);
    change = d > 0 ? T.change.up : d < 0 ? T.change.down : T.change.same;
  }
  return { head: T.head, first, recent, change, firstLabel: T.first, recentLabel: T.recent };
}
