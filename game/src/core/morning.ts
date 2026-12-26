// 아침 창 하나(DEC-117, 새 저장만): 한 아침에 창이 여러 개 겹치면 가장 급한 하나만 창(modal)으로, 나머지는 홈 「오늘 할 일」 줄로.
// 순서: 사건 · 전화 > 평가 장면 > 보고서(첫 주 · 대표) > 장부(월말 노트북) > 제안(회사) > 회의(역할 · 그룹명 · 콘셉트).
// 순수 함수 — 읽기만 하고 아무것도 쓰지 않는다. 글 = data/morning.json. 화면 = ui/App.tsx · ui/EvalScene.tsx.
import { crowdPoints } from './crowd';
import morningJson from '../../data/morning.json';
import { liveCall, inRoomCall, ringing } from './chat';
import { RULES } from './config';
import { conceptMeetingOpen } from './concept';
import type { EvalScene, GameState } from './model';
import { openReport } from './notebook';
import { askResults } from './raising';
import { openEval, openWeekReport } from './opening';
import { PRESSURE_TEXT } from './pressure-state';
import { songMeetingOpen } from './song';
import { roleMeetingOpen } from './team';
import { mockOpen } from './signpost';

export type MorningKind = 'incident' | 'call' | 'evaluation' | 'mock' | 'report' | 'ledger' | 'offer' | 'meeting';
/** 급한 순서(앞이 먼저). */
export const MORNING_ORDER: readonly MorningKind[] = ['incident', 'call', 'evaluation', 'mock', 'report', 'ledger', 'offer', 'meeting'];
/** 줄로 내릴 수 있는 것(사건 · 전화는 늘 창). */
export const ROW_KINDS: readonly MorningKind[] = ['evaluation', 'mock', 'report', 'ledger', 'offer', 'meeting'];
export const MORNING = morningJson as unknown as {
  askLine: string; askLineAllOk: string; askLineAllMiss: string;
  rows: Record<'evaluation' | 'report' | 'ledger' | 'offer' | 'meeting', string>; // mock(DEC-131 모의 평가) 줄 글은 data/signpost.json
  eval: Record<'pass' | 'fail' | 'target' | 'avg' | 'extendHead' | 'extendDays' | 'ok' | 'drillHead' | 'drillDays', string> & {
    ceo: Record<CeoLineKind, string>;
    /** DEC-205 월말 평가 화면: 카드 한마디 자리(멤버 → [첫, 둘째], 빈 칸 = 아직 없음) · 이름표 */
    turn: Record<string, string[] | string>;
    month: Record<'title' | 'titleAgain' | 'order' | 'lastCut' | 'four' | 'day1' | 'last' | 'today' | 'start' | 'who' | 'since' | 'sinceAgain' | 'score' | 'missed' | 'vocal' | 'dance' | 'rap' | 'team' | 'line' | 'short' | 'motivation' | 'skip' | 'next' | 'top' | 'over' | 'grew', string>;
  };
  drill: Record<'label' | 'lock', string>;
};
/** 평가 대표 한마디 종류(DEC-119): 통과 · 아슬아슬(통과든 미달이든 기준과 평균이 closeMargin 안) · 미달 */
export type CeoLineKind = 'pass' | 'close' | 'fail';

export interface MorningPick {
  /** 지금 창으로 띄울 것(없으면 null) */
  modal: MorningKind | null;
  /** 홈 「오늘 할 일」 줄로 내릴 것(급한 순) */
  rows: MorningKind[];
}

/**
 * 겹친 것 중 창 하나를 고름. want = 사용자가 줄을 눌러 먼저 열기로 한 것(있고 실제로 열려 있을 때만 그 하나가 창).
 * 사건 · 전화는 want보다 늘 먼저(급한 연락은 시계를 세움).
 */
export function pickMorning(present: Iterable<MorningKind>, want: MorningKind | null = null): MorningPick {
  const have = new Set(present);
  const ordered = MORNING_ORDER.filter((k) => have.has(k));
  const rows = (except: MorningKind | null) => ordered.filter((k) => k !== except && ROW_KINDS.includes(k));
  const urgent = ordered.find((k) => k === 'incident' || k === 'call');
  if (urgent) return { modal: urgent, rows: rows(null) };
  const modal = want && ROW_KINDS.includes(want) && have.has(want) ? want : ordered[0] ?? null;
  return { modal, rows: rows(modal) };
}

/** 지금 열려 있는 것들. chatOpen = 전화가 울릴 수 있는 탭이 열렸나(메세지 탭 잠금 아님). */
export function morningKinds(st: GameState, chatOpen: boolean): MorningKind[] {
  const out: MorningKind[] = [];
  if (st.incidents.some((i) => i.status === 'open' && i.blocking)) out.push('incident');
  if (chatOpen && (ringing(st) || (liveCall(st) && !inRoomCall(st)))) out.push('call');
  if (openEval(st)) out.push('evaluation');
  if (mockOpen(st, RULES)) out.push('mock'); // DEC-131 모의 평가(데뷔 평가 10일 전)
  if (openWeekReport(st)) out.push('report');
  if (openReport(st)) out.push('ledger');
  if (st.ops?.offer) out.push('offer');
  if (roleMeetingOpen(st) || songMeetingOpen(st) || conceptMeetingOpen(st)) out.push('meeting');
  return out;
}

export interface EvalView {
  name: string;
  day: number;
  pass: boolean;
  stamp: string;
  rows: { label: string; value: string }[];
  /** 데뷔 평가 미달: 연장 장면(기존 글 opening.json lines.debutFail · debutShort + 연장 일수) */
  extension: { head: string; days: string; short: number; stage: boolean } | null;
  /** DEC-119: 평가 대표 한마디(고른 종류 + 글 key). 화면은 평가 장면이 그림 */
  ceoLine: { kind: CeoLineKind; text: string };
  /** DEC-119: 이 평가 미달로 특별 훈련 주간이 시작됐으면(새 저장 월말 미달만) 기간 · 글. 아니면 null */
  drill: { from: number; to: number; days: number; head: string; text: string } | null;
}

/** 평가 대표 한마디 종류: |본업 평균 − 기준| ≤ closeMargin(rules opening.drill, 가안)이면 아슬아슬, 아니면 통과 · 미달. 평균은 소수 한 자리로 저장돼 있음. */
export function ceoLineKind(e: Pick<EvalScene, 'pass' | 'avg' | 'target'>, margin = RULES.opening.drill.closeMargin): CeoLineKind {
  const gap = Math.round(Math.abs(e.avg - e.target) * 10) / 10;
  return gap <= margin ? 'close' : e.pass ? 'pass' : 'fail';
}

/** 평가 카드 내용(공개 값만: 팀 본업 평균 · 기준 · 통과 여부 · 연장 일수). 신임 변화량 · 숨김 값은 안 내보냄. */
export function evalView(e: EvalScene): EvalView {
  const T = MORNING.eval;
  return {
    name: e.name, day: e.day, pass: e.pass, stamp: e.pass ? T.pass : T.fail,
    rows: [{ label: T.target, value: String(e.target) }, { label: T.avg, value: e.avg.toFixed(1) },
      ...(e.stage ? [{ label: PRESSURE_TEXT.evalStage.label, value: `${crowdPoints(e.stage.value, 'popularity', RULES)} / ${crowdPoints(e.stage.target, 'popularity', RULES)}` }] : [])], // DEC-128: 둘째 기준(인기) 줄
    extension: e.extension ? { head: T.extendHead, days: T.extendDays.replace('{n}', String(e.extension.days)), short: e.extension.short, stage: !!e.stage && !e.stage.pass && e.avg >= e.target } : null,
    ceoLine: (() => { const kind = ceoLineKind(e); return { kind, text: T.ceo[kind] }; })(),
    drill: e.drill ? { ...e.drill, days: e.drill.to - e.drill.from + 1, head: T.drillHead, text: T.drillDays.replace('{n}', String(e.drill.to - e.drill.from + 1)) } : null,
  };
}

/**
 * DEC-122 ①: 지난주 주간 요청 결과를 아침 창에 한 줄로(창을 더 만들지 않고, 떠 있는 창 위에 한 줄). 안 본 결과가 없으면 null.
 * 숫자는 해낸 · 못 한 건수만(숨김 값 없음). 보여 준 뒤 markAskResultsSeen은 화면이 창이 닫힐 때 부른다 — 카드 판 띠와 같은 「한 번만 봄」 칸을 씀.
 */
export function morningAskLine(st: GameState): string | null {
  const r = askResults(st);
  if (!r.length) return null;
  const ok = r.filter((x) => x.ok).length, miss = r.length - ok;
  const t = !miss ? MORNING.askLineAllOk : !ok ? MORNING.askLineAllMiss : MORNING.askLine;
  return t.replace('{A}', String(ok)).replace('{B}', String(miss)).replace('{n}', String(r.length));
}
