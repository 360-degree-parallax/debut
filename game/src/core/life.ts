// 탈퇴 · 기사 대응 · 연례 행사(DEC-093, 08-spec/systems/con-05-activity.md §5-1 · §5-2 · §8-1)의 공통 상태 · 값 · 글 도구.
// 엔진: exit.ts(탈퇴) · press.ts(기사 대응) · annual.ts(명절 운동대회 · 복면 노래 예능) · life-night.ts(밤 · 화면 대기열).
// 화면 · 브라우저 API를 쓰지 않는다. 숨김 값(라포 · 가드 · 기질 · 실력 숫자 · 사실 여부)은 글로도 내보내지 않는다.
// 난수: 이 판 시드(seed) + 날짜 · 사건 id로 만든 따로 난수 — 게임 난수(st.rng)를 건드리지 않음.
import lifeJson from '../../data/life.json';
import feedJson from '../../data/feed.json';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import type { GameState } from './model';
import { Rng, hashStr } from './rng';
import { render } from '../text/josa';

// ── 값(config/rules.json life, 모두 가안) ─────────────────
export interface LifeRules {
  exit: {
    bottom: number; rapportBelow: number; days: number; signalAt: number[]; recoverPerDay: number; weakFactor: number; minDays: number;
    /** 붙잡은 뒤(대화 · 돈) 그 멤버의 바닥 날을 세지 않는 날수. 없으면 0(옛 동작). */
    cooldown?: number;
    /** 「할 얘기 있어요」 사이 팀 전체 최소 간격(날). 이 안에서는 신호도 첫 번째 앞에서 멈춤. 없으면 0. */
    teamGap?: number;
    talk: { fit: number; near: number; prepNear: number; wrong: number; perAptPoint: number; perMindLevel: number; max: number };
    talkWin: { rapport: number; motivation: number; mental: number };
    promise: { days: number; margin: number; breakRapport: number; keepRapport: number; keepGuard?: number };
    money: { chance: number; perHold: number; months: number; cost: Record<MoneyKind, number>; stay: Record<MoneyKind, Partial<Record<'stamina' | 'mental' | 'motivation', number>>> };
    leave: { fandom: number; popularity: number; opinion: number; teamMotivation: number; teamMental: number };
  };
  press: {
    truth: Record<PressKind, number>;
    cover: { cost: number; trust: number; guard: number };
    resurface: { after: number; chancePerDay: number; window: number; opinion: number; fandom: number; guard: number; mental: number };
    reveal: { true: { popularity: number; fandom: number; opinion: number; rapport: number; mental: number }; false: { opinion: number; popularity: number; rapport: number } };
    wait: { days: number; trueDrift: number; falseDrift: number; fandomRef: number; defend: number };
  };
  sports: {
    days: number[]; leadDays: number; skipChance: number; minTeam: number; pickMax: number; rounds: number[];
    weight: { stamina: number; motivation: number }; luck: number;
    medal: Record<'gold' | 'silver' | 'bronze', { fandom: number; popularity: number; motivation: number }>;
    last: { motivation: number };
    injury: { stamina: number; chance: number; base: number; staminaHit: number };
  };
  masked: {
    minGap: number; chancePerDay: number; answerDays: number; leadDays: number; airLag: number; pickMax: number; rounds: number[]; luck: number;
    gain: { popularityPerRound: number; reveal: number; opinion: number };
    leak: { base: number; perTalk: number; hush: { guard: number; factor: number }; ignore: { factor: number }; tease: { factor: number; popularity: number; trust: number } };
  };
  awards: { per1000Fans: number; perPopularity: number; spread: number };
}
export const L = (R: Rules): LifeRules => R.life;

// ── 상태(GameState.life, 저장 6판 선택 칸) ───────────────
export type MoneyKind = 'share' | 'rest' | 'solo';
export type PressKind = 'scandal' | 'past' | 'slip';
export type PressChoice = 'cover' | 'reveal' | 'wait';
export type Medal = 'gold' | 'silver' | 'bronze' | 'last';

/** 「할 얘기 있어요」 한 번. reasons = 이유 글 키(data/life.json exit.reasons). */
export interface ExitCase {
  member: string; name: string; day: number;
  reasons: string[];
  step: 'talk' | 'money' | 'done';
  talk: string | null; money: string | null;
  /** rift = 떠나지 않고 풀지 못한 일로 남음(고정 네 사람 판) */
  result: 'stay' | 'money' | 'leave' | 'rift' | null;
  lines: string[];
}
export interface PromiseRec { member: string; day: number; due: number; status: 'open' | 'kept' | 'broken' }
export interface ContractRec { member: string; kind: MoneyKind; perMonth: number; from: number; until: number }
export interface PressCase {
  uid: string; incident: string; kind: PressKind; members: string[]; day: number;
  truth: boolean; // 숨김
  choice: PressChoice; waitLeft: number; resurfaced: boolean;
}
export interface SportsEvent {
  key: string; // 해 · 몇 번째
  name: string; // 설 특집 · 추석 특집
  day: number; // 녹화(대회) 날
  status: 'invited' | 'picked' | 'declined' | 'skipped' | 'done';
  members: string[];
  rounds: boolean[];
  medal: Medal | null;
  hurt: string[];
  seen: boolean;
}
export interface MaskedShow {
  id: string;
  offerDay: number;
  status: 'offer' | 'picked' | 'declined' | 'expired' | 'recorded' | 'aired';
  members: string[];
  recordDay: number | null;
  airDay: number | null;
  results: { member: string; reached: number; king: boolean }[]; // reached = 통과한 라운드 수
  leak: { member: string; day: number; choice: 'hush' | 'ignore' | 'tease' | null } | null;
  factor: number; // 공개 효과 배율(새면 줄어듦)
  seen: string[]; // 본 장면: record · air
}
export interface LifeState {
  seed: number;
  low: Record<string, number>; // 멤버 → 바닥에 머문 날(숨김)
  signals: Record<string, number>; // 멤버 → 이번 위기에 보낸 신호 수
  signAt?: Record<string, number[]>; // 멤버 → 이번 위기의 신호가 나온 밤(차례대로, 모르면 -1). 저장 선택 칸(exit-watch.ts)
  signSeen?: Record<string, number>; // 멤버 → 아침 화면에서 열어 본 신호 수. 저장 선택 칸
  weak: Record<string, number>; // 멤버 → 다음 위기가 빨라지는 원인 수(약속 깸 · 돈으로 잡음)
  holds: Record<string, number>; // 멤버 → 돈으로 잡은 횟수
  calm?: Record<string, number>; // 멤버 → 이 날 전까지 바닥 날을 세지 않음(붙잡은 뒤 쉬는 기간, 저장 선택 칸)
  lastExit?: number; // 마지막 「할 얘기 있어요」를 끝낸 날(팀 간격, 저장 선택 칸)
  exit: ExitCase | null;
  exits: { member: string; name: string; day: number; result: ExitCase['result'] }[];
  promises: PromiseRec[];
  contracts: ContractRec[];
  left: { member: string; name: string; day: number }[];
  refill: boolean; // 탈퇴로 빈자리 → 보충 캐스팅 열림
  /** 고정 네 사람 판: 상담에서 풀지 못한 일(team-care.ts, 저장 선택 칸) */
  rifts?: import('./team-care').Rift[];
  press: PressCase[];
  sports: SportsEvent[];
  masked: MaskedShow[];
  brief: string[]; // 다음 아침 브리핑 줄(game.ts가 가져감)
}

export function freshLife(st: GameState): LifeState {
  return {
    seed: hashStr(`life:${st.rng}:${st.day}`), low: {}, signals: {}, weak: {}, holds: {}, exit: null, exits: [], promises: [], contracts: [],
    left: [], refill: false, press: [], sports: [], masked: [], brief: [],
  };
}
export function ensureLife(st: GameState): LifeState {
  if (!st.life) st.life = freshLife(st);
  return st.life;
}

// ── 글 · 도구 ─────────────────────────────────────────
export const LIFE_TEXT = lifeJson as unknown as {
  exit: {
    signals: { chat: string[]; chatNote: string; practice: string; buzzNote: string };
    title: string; open: string; openBrief: string;
    reasons: Record<string, { text: string; fit: string }>;
    talk: { id: string; label: string; right: boolean }[];
    talkWin: string; talkLose: string; moneyIntro: string;
    money: { id: string; label: string }[];
    moneyWin: string; moneyLose: string; moneyBroke: string;
    leave: string; leaveNews: string; afterBrief: string; promiseKept: string; promiseBroke: string; contractEnd: string;
  };
  press: {
    kinds: Record<string, PressKind>; kindName: Record<PressKind, string>; hint: Record<PressChoice, string>;
    coverMoney: string; coverNetwork: string; revealTrue: string; revealFalse: string; wait: string; waitCalm: string; waitGrow: string;
    resurface: string; resurfaceBrief: string;
  };
  sports: {
    names: string[]; show: string; invite: string; pickHint: string; decline: string; skipped: string; events: string[];
    roundWin: string; roundLose: string; medal: Record<Medal, string>; result: string; medalLine: string; lastLine: string; hurt: string; news: string;
  };
  masked: {
    show: string; offer: string; pickHint: string; decline: string; expired: string; rounds: string[]; pass: string; out: string; king: string;
    recorded: string; leak: string; leakChoices: { id: 'hush' | 'ignore' | 'tease'; label: string }[]; reveal: string; revealSpoiled: string; news: string;
  };
  awards: { kinds: string[]; scene: string; lose: string[]; win: string };
};
const REPORTER = (feedJson as { reporter: string }).reporter;

export const nameOf = (st: GameState, id: string | undefined) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
/** 글 칸 채우기: 이름 · 그룹 · 회사 · 기자 + extra. 빈 칸이 남으면 지움. */
export function say(st: GameState, tpl: string, member?: string, extra: Record<string, string> = {}): string {
  const v = { 이름: nameOf(st, member) || st.group.name || '우리 팀', 그룹: st.group.name || '우리 팀', 회사: st.company.name || '회사', 기자: REPORTER, ...extra };
  return render(tpl, v) ?? tpl.replace(/\{[^}]*\}/g, '').trim();
}
export const lifeRng = (st: GameState, ...salt: (string | number)[]) => new Rng(hashStr(`${ensureLife(st).seed}:${salt.join(':')}`));

export function apply(st: GameState, R: Rules, id: string, kind: string, deltas: Delta[]): void {
  const ds = deltas.filter((d) => d.by !== 0 && Number.isFinite(d.by));
  if (ds.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind, deltas: ds, contacts: [], memories: [] }, R);
}

/** 기사(소식) 한 줄. 같은 id는 한 번만. */
export function newsLine(st: GameState, id: string, text: string): void {
  const mid = `life:${id}`;
  if (st.inbox.some((m) => m.id === mid)) return;
  st.inbox.push({ id: mid, day: st.day, minute: st.minute, channel: 'news', from: 'system', to: 'manager', text, read: false });
}
export function brief(st: GameState, line: string): void {
  const b = ensureLife(st).brief;
  if (line && !b.includes(line)) b.push(line);
  if (b.length > 8) b.splice(0, b.length - 8); // 공백기 주간처럼 오래 안 가져가도 쌓이지 않게
}
/** game.ts가 아침 브리핑을 만들 때 가져감(가져가면 비움). */
export function takeLifeBrief(st: GameState): string[] {
  const b = st.life?.brief ?? [];
  if (st.life) st.life.brief = [];
  return b;
}
export const debutedNow = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
