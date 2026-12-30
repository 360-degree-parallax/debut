import { earn } from './exchange';
// DEC-129 ④ 숙소 개선 · 팬 이벤트 · 대표 품의. 화면 · 브라우저 API를 쓰지 않는다.
// 큰돈은 대표 결재(공용 판정 budget.ts ceoApprove — 제작 예산(②)과 같은 길), 작은 돈은 매니저 재량. 결재받은 큰 지출의 결과는 대표 신임으로.
// 대표 성향 · 신임 숫자 · 결재 점수는 화면으로 안 나감: 대표 말 한 줄 + 이유 한 줄만. 값은 rules.json dorm · fanEvent(가안), 글은 data/dorm.json(자리글).
import { note } from './story-mark';
import { recordPerformance } from './group-level';
import { ensureActivity } from './activity';
import { ceoApprove, type Verdict } from './budget';
import type { Rules } from './config';
import { RULES } from './config';
import { ensureOps } from './company';
import { applyEvent, type Delta } from './events';
import { brief } from './life';
import { won } from './ledger';
import { clamp, type GameState, type SpendSay } from './model';
import { ceoStyleOf } from './notebook';
import { tierAtLeast } from './recognition-state';
import {
  DORM_TEXT, FAN_IDS, dormFee, dormLevel, dormMax, dormOn, dormRule, dormUpkeep, ensureDorm, needsApprovalCost, tierMult,
  type DormStyle, type FanEventRule, type FanId,
} from './dorm-state';

export * from './dorm-state';

const styleOf = (st: GameState): DormStyle => ceoStyleOf(st) as DormStyle;

export type SpendVerdict = 'approve' | 'hold' | 'reject' | 'direct' | 'blocked';
/** 한 번 해 본 결과(화면은 lines만 보임). ok = 돈이 나가고 일이 일어났나. */
export interface SpendResult { ok: boolean; verdict: SpendVerdict; lines: string[] }

/** 대표 말 + (결재가 아니면) 이유 한 줄. */
function ceoSay(kind: 'dorm' | 'fan', st: GameState, v: Verdict): string[] {
  const T = DORM_TEXT[kind].ceo[v.verdict][styleOf(st)] ?? DORM_TEXT[kind].ceo[v.verdict]['실리'];
  return v.verdict === 'approve' ? [T] : [T, DORM_TEXT.reason[v.why]];
}
const setSay = (st: GameState, which: 'dorm' | 'fan', lines: string[]): void => {
  const say: SpendSay = { day: st.day, lines };
  if (which === 'dorm') ensureDorm(st).say = say; else ensureFan(st).say = say;
};
const spend = (st: GameState, R: Rules, id: string, kind: string, cat: string, cost: number, extra: Delta[] = []): void => {
  applyEvent(st, { id, day: st.day, minute: st.minute, kind, deltas: [{ kind: 'company', key: 'balance', by: -cost, cat }, ...extra], contacts: [], memories: [] }, R);
};
const trust = (st: GameState, R: Rules, id: string, by: number): void => {
  if (by) applyEvent(st, { id, day: st.day, minute: st.minute, kind: 'spend_result', deltas: [{ kind: 'company', key: 'trust', by }], contacts: [], memories: [] }, R);
};

// ── 숙소 ──────────────────────────────────────────────
const upKey = (level: number): string => `up${level}`;

/** 다음 단계로 올림. 구입비가 품의 기준 이상이면 대표가 결재 · 보류 · 반려, 미만이면 매니저 재량. */
export function upgradeDorm(st: GameState, R: Rules = RULES): SpendResult {
  if (!dormOn(st)) return { ok: false, verdict: 'blocked', lines: [DORM_TEXT.dorm.closed] };
  const d = ensureDorm(st);
  if (d.level >= dormMax(R)) return { ok: false, verdict: 'blocked', lines: [DORM_TEXT.dorm.max] };
  const to = d.level + 1;
  if (st.day < (d.held[upKey(to)] ?? 0)) return { ok: false, verdict: 'blocked', lines: [DORM_TEXT.dorm.held] };
  const fee = dormFee(st, to, R);
  const extraFixed = Math.round(dormRule(to, R).upkeep * tierMult(st, R)) - dormUpkeep(st, R);
  let lines: string[] = [];
  let verdict: SpendVerdict = 'direct';
  const said = () => { note(st, R, 'DORM/upgrade', String(to), 'pick'); note(st, R, 'DORM/upgrade'); };
  if (needsApprovalCost(st, fee, R)) {
    const v = ceoApprove(st, { cost: fee, bias: R.dorm.bias[styleOf(st)] + (R.dorm.size[to] ?? 0), extraFixed }, R);
    earn(st,'ceo','work');
    lines = ceoSay('dorm', st, v);
    verdict = v.verdict;
    if (v.verdict === 'hold') d.held[upKey(to)] = st.day + R.dorm.holdDays;
    if (v.verdict !== 'approve') { said(); setSay(st, 'dorm', lines); return { ok: false, verdict, lines }; }
  } else if (st.company.balance - fee < R.support.minBalance) {
    return { ok: false, verdict: 'blocked', lines: [DORM_TEXT.dorm.noMoney] };
  }
  spend(st, R, `dorm:up${to}:${st.day}`, 'dorm_up', '숙소 개선', fee);
  said();
  d.level = to; d.since = st.day; d.judged = false; d.ups += 1;
  delete d.held[upKey(to)];
  brief(st, DORM_TEXT.dorm.upMorning[to - 1] ?? ''); // DEC-165 A2: 올린 다음 날 아침 브리핑에 한 줄(글은 자리글)
  lines = [...lines, DORM_TEXT.dorm.done];
  setSay(st, 'dorm', lines);
  return { ok: true, verdict, lines };
}

export interface DormView {
  head: string; intro: string; closed: string | null;
  now: { label: string; name: string; what: string; upkeepLabel: string; upkeep: string | null };
  next: { label: string; name: string; what: string; feeLabel: string; fee: string; upkeepLabel: string; upkeep: string; approval: boolean; held: boolean; affordable: boolean; sendLabel: string } | null;
  maxText: string | null; say: string[];
}
/** 화면용(숫자는 돈만 · 결재 점수 · 신임 · 성향 없음). */
export function dormView(st: GameState, R: Rules = RULES): DormView {
  const T = DORM_TEXT.dorm;
  const lv = dormLevel(st);
  const to = lv + 1;
  const up = dormUpkeep(st, R);
  const open = dormOn(st);
  const fee = to <= dormMax(R) ? dormFee(st, to, R) : 0;
  const approval = needsApprovalCost(st, fee, R);
  return {
    head: T.head, intro: T.intro, closed: open ? null : T.closed,
    now: { label: T.now, name: T.levels[lv]?.name ?? '', what: T.levels[lv]?.what ?? '', upkeepLabel: T.upkeepLine, upkeep: up ? won(up) : null },
    next: open && to <= dormMax(R)
      ? {
        label: T.nextHead, name: T.levels[to]?.name ?? '', what: T.levels[to]?.what ?? '', feeLabel: T.feeLine, fee: won(fee),
        upkeepLabel: T.upkeepLine, upkeep: won(Math.round(dormRule(to, R).upkeep * tierMult(st, R))),
        approval, held: st.day < (st.dorm?.held[upKey(to)] ?? 0), affordable: st.company.balance >= fee, sendLabel: approval ? T.sendLabel : T.directLabel,
      }
      : null,
    maxText: open && to > dormMax(R) ? T.max : null,
    say: st.dorm?.say?.lines ?? [],
  };
}

// ── 팬 이벤트 ──────────────────────────────────────────
export function ensureFan(st: GameState): NonNullable<GameState['fanEv']> {
  return (st.fanEv ??= { last: {}, count: {}, held: {}, good: 0, bad: 0, say: null });
}
const fanRule = (id: FanId, R: Rules): FanEventRule => R.fanEvent.events.find((e) => e.id === id)!;
export const fanCost = (st: GameState, id: FanId, R: Rules = RULES): number => Math.round(fanRule(id, R).cost * tierMult(st, R));
/** 지금 인지도 단계로 이 이벤트가 열려 있나(데뷔 전 · 옛 저장은 안 열림). */
export const fanGateOpen = (st: GameState, id: FanId, R: Rules = RULES): boolean => dormOn(st) && tierAtLeast(st, R, fanRule(id, R).gate as 'low');
const cooling = (st: GameState, id: FanId, R: Rules): boolean => {
  const last = st.fanEv?.last[id];
  return typeof last === 'number' && st.day - last < fanRule(id, R).cooldown;
};
/**
 * A1(DEC-133): 주간표에서 이 팬 행사를 일정 한 칸으로 잡을 수 있나. 잡을 수 있으면 '', 아니면 이유(화면 글은 DORM_TEXT.fan의 같은 낱말).
 * 대표 결재(품의)는 행사를 여는 때 판정함 — 여기서는 문 · 쉬는 날 · 보류 · (결재 필요 없는 금액이면) 잔고만 봄.
 */
export function fanBlock(st: GameState, id: FanId, R: Rules = RULES): string {
  const T = DORM_TEXT.fan;
  if (!dormOn(st) || !FAN_IDS.includes(id)) return T.closed;
  if (!fanGateOpen(st, id, R)) return T.gateLocked;
  if (cooling(st, id, R)) return T.cooling;
  if (st.day < (st.fanEv?.held[id] ?? 0)) return T.held;
  const cost = fanCost(st, id, R);
  if (!needsApprovalCost(st, cost, R) && st.company.balance - cost < R.support.minBalance) return T.noMoney;
  return '';
}
/** 일정 한 칸으로 잡은 팬 행사가 있는 칸(업무)의 id. 팬 행사는 이 업무 하나 + 방식(= 행사 id)으로 주간표에 올라감. */
export const FAN_TASK = 'fan_host';

/** 행사날 멤버 컨디션(체력 · 의욕의 평균, 보이는 값만). */
const moodNow = (st: GameState): number => (st.members.length ? st.members.reduce((a, m) => a + (m.state.stamina + m.state.motivation) / 2, 0) / st.members.length : 0);

/** 팬 이벤트를 연다. 품의 기준 이상이면 대표 결재, 미만이면 매니저 재량(잔고만 봄). 결과 컨디션으로 효과 · 신임이 정해짐. */
export function openFanEvent(st: GameState, id: FanId, R: Rules = RULES): SpendResult {
  const T = DORM_TEXT.fan;
  if (!dormOn(st) || !FAN_IDS.includes(id)) return { ok: false, verdict: 'blocked', lines: [T.closed] };
  const e = fanRule(id, R);
  if (!fanGateOpen(st, id, R)) return { ok: false, verdict: 'blocked', lines: [T.gateLocked] };
  const F = ensureFan(st);
  if (cooling(st, id, R)) return { ok: false, verdict: 'blocked', lines: [T.cooling] };
  if (st.day < (F.held[id] ?? 0)) return { ok: false, verdict: 'blocked', lines: [T.held] };
  const cost = fanCost(st, id, R);
  const picked = () => { note(st, R, 'DORM/fan', id.slice(5), 'pick'); note(st, R, 'DORM/fan'); };
  let lines: string[] = [];
  let verdict: SpendVerdict = 'direct';
  const approval = needsApprovalCost(st, cost, R);
  if (approval) {
    const v = ceoApprove(st, { cost, bias: R.fanEvent.bias[styleOf(st)] + (R.fanEvent.size[id] ?? 0) }, R);
    earn(st,'ceo','work');
    lines = ceoSay('fan', st, v);
    verdict = v.verdict;
    if (v.verdict === 'hold') F.held[id] = st.day + R.dorm.holdDays;
    if (v.verdict !== 'approve') { picked(); setSay(st, 'fan', lines); return { ok: false, verdict, lines }; }
  } else if (st.company.balance - cost < R.support.minBalance) {
    return { ok: false, verdict: 'blocked', lines: [T.noMoney] };
  } else lines = [T.direct];
  picked();
  // 행사날 컨디션 → 잘됨 · 보통 · 망함
  const M = R.fanEvent.mood;
  const mood = moodNow(st);
  const grade = mood >= M.good ? 'good' : mood < M.bad ? 'bad' : 'normal';
  const mult = M.mult[grade];
  const deltas: Delta[] = [];
  for (const m of st.members) {
    deltas.push({ kind: 'state', member: m.id, stat: 'stamina', by: e.stamina });
    deltas.push({ kind: 'state', member: m.id, stat: 'motivation', by: e.motivation * mult });
  }
  if (e.fandom) deltas.push({ kind: 'group', key: 'fandom', by: e.fandom * mult });
  if (e.popularity) deltas.push({ kind: 'group', key: 'popularity', by: e.popularity * mult });
  spend(st, R, `fan:${id}:${st.day}`, 'fan_event', '팬 이벤트', cost, deltas);
  const a = ensureActivity(st, R);
  if (a) for (const m of st.members) a.core[m.id] = clamp((a.core[m.id] ?? 0) + e.core * mult * (1 - (a.core[m.id] ?? 0) / 130)); // 활동 무대 fansign과 같은 모양(숨김 코어팬)
  if (grade !== 'bad') recordPerformance(st,R,grade === 'good' ? 'great' : 'success');
  F.last[id] = st.day;
  F.count[id] = (F.count[id] ?? 0) + 1;
  if (grade === 'good') F.good += 1; else if (grade === 'bad') F.bad += 1;
  if (approval) trust(st, R, `fan:${id}:${st.day}:result`, grade === 'good' ? R.fanEvent.result.trustGood[id] : grade === 'bad' ? R.fanEvent.result.trustBad[id] : 0);
  lines = [...lines, T.done[grade]];
  setSay(st, 'fan', lines);
  return { ok: true, verdict, lines };
}

export interface FanView {
  head: string; intro: string; closed: string | null; say: string[];
  events: { id: FanId; name: string; what: string; costLabel: string; cost: string; approval: boolean; locked: boolean; lockText: string; cooling: boolean; coolText: string; held: boolean; heldText: string; affordable: boolean; label: string }[];
}
export function fanView(st: GameState, R: Rules = RULES): FanView {
  const T = DORM_TEXT.fan;
  const open = dormOn(st);
  return {
    head: T.head, intro: T.intro, closed: open ? null : T.closed, say: st.fanEv?.say?.lines ?? [],
    events: FAN_IDS.map((id) => {
      const cost = fanCost(st, id, R);
      const approval = needsApprovalCost(st, cost, R);
      return {
        id, name: T.events[id].name, what: T.events[id].what, costLabel: T.costLine, cost: won(cost), approval,
        locked: !fanGateOpen(st, id, R), lockText: T.gateLocked, cooling: cooling(st, id, R), coolText: T.cooling,
        held: st.day < (st.fanEv?.held[id] ?? 0), heldText: T.held, affordable: st.company.balance >= cost, label: approval ? T.sendLabel : T.directLabel,
      };
    }),
  };
}

/** 개발자 도구: 데뷔한 새 저장 + 돈 · 신임 · 인기를 채워 숙소 · 팬 이벤트가 바로 보이게. */
export function devDorm(st: GameState, R: Rules = RULES): void {
  ensureDorm(st).dev = true; // 빠른 시작(시험 멤버) 같은 옛 판에서도 열리게
  if (typeof st.company.debutDay !== 'number' || st.company.debutDay > st.day) st.company.debutDay = st.day;
  st.company.balance = Math.max(st.company.balance, 20_000_000);
  st.company.trust = Math.max(st.company.trust, 70);
  st.group.popularity = Math.max(st.group.popularity, 45);
  ensureActivity(st, R);
  ensureOps(st);
}
