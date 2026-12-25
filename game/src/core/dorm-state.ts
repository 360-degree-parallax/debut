// DEC-129 ④ 숙소 개선 · 팬 이벤트의 값 읽기 + 월말 유지비. 가져오는 것이 적어 company · day · pressure 어디서든 불러도 고리가 안 생김.
// 품의(대표 결재) · 구입 · 이벤트 열기는 dorm.ts. 값은 rules.json dorm · fanEvent(가안), 글은 data/dorm.json(자리글). 화면 · 브라우저 API 없음.
import dormJson from '../../data/dorm.json';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import type { GameState } from './model';

export type DormStyle = '실리' | '인정' | '명분';
export interface DormLevelRule { fee: number; upkeep: number; stamina: number; mental: number; boredomDays: number; motivation: number; chemi: number }
export interface DormRules {
  levels: DormLevelRule[];
  tierMult: Record<string, number>;
  minAfter: number; approvalFrom: number; holdDays: number;
  bias: Record<DormStyle, number>; size: number[];
  result: { trustGood: number[]; trustBad: number[] };
}
/** 우리가 여는 팬 행사(host_*). ③ 손패 업무 fan_meeting(바깥에서 들어온 팬미팅 제안)과 따로. */
export type FanId = 'host_small' | 'host_event' | 'host_big';
export const FAN_IDS: FanId[] = ['host_small', 'host_event', 'host_big'];
export interface FanEventRule { id: FanId; cost: number; gate: string; cooldown: number; core: number; fandom: number; popularity: number; motivation: number; stamina: number }
export interface FanRules {
  events: FanEventRule[];
  mood: { good: number; bad: number; mult: { good: number; normal: number; bad: number } };
  result: { trustGood: Record<FanId, number>; trustBad: Record<FanId, number> };
  bias: Record<DormStyle, number>; size: Record<FanId, number>;
}

type Verdict3 = 'approve' | 'hold' | 'reject';
export const DORM_TEXT = dormJson as unknown as {
  dorm: {
    head: string; intro: string; now: string; upkeepLine: string; max: string; closed: string; sendLabel: string; directLabel: string; nextHead: string; feeLine: string; held: string; noMoney: string;
    levels: { name: string; what: string }[];
    ceo: Record<Verdict3, Record<DormStyle, string>>;
    done: string; upMorning: string[]; drop: { note: string; ceo: string[] }; result: { good: string; bad: string };
  };
  fan: {
    head: string; intro: string; inSchedule: string; costLine: string; gateLocked: string; cooling: string; held: string; noMoney: string; sendLabel: string; directLabel: string; closed: string;
    events: Record<FanId, { name: string; what: string }>;
    ceo: Record<Verdict3, Record<DormStyle, string>>;
    done: Record<'good' | 'normal' | 'bad', string>; direct: string;
  };
  reason: Record<'money' | 'months' | 'trust', string>;
};

/** 데뷔 뒤 · 새 저장(opening.flow 'fixed4')만 열림. 옛 저장은 칸 자체가 없는 채로 읽음. dorm.dev = 개발자 도구가 옛 판에서 켠 표시(시험 전용). */
export const dormOn = (st: GameState): boolean => (st.opening?.flow === 'fixed4' || st.dorm?.dev === true) && typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;

export const dormLevel = (st: GameState): number => st.dorm?.level ?? 0;
export const dormMax = (R: Pick<Rules, 'dorm'>): number => R.dorm.levels.length - 1;
export const tierMult = (st: GameState, R: Pick<Rules, 'dorm'>): number => R.dorm.tierMult[st.company.tier] ?? 1;
export const dormRule = (level: number, R: Pick<Rules, 'dorm'>): DormLevelRule => R.dorm.levels[Math.max(0, Math.min(level, R.dorm.levels.length - 1))]!;
export const dormFee = (st: GameState, level: number, R: Pick<Rules, 'dorm'>): number => Math.round(dormRule(level, R).fee * tierMult(st, R));
/** 지금 단계의 매달 유지비(원). 단계 0 · 옛 저장은 0. */
export const dormUpkeep = (st: GameState, R: Pick<Rules, 'dorm'>): number => Math.round(dormRule(dormLevel(st), R).upkeep * tierMult(st, R));
/** 이 금액이 대표 결재(품의)를 거쳐야 하나(체급 배율 곱한 기준 이상). 미만은 매니저 재량. */
export const needsApprovalCost = (st: GameState, cost: number, R: Pick<Rules, 'dorm'>): boolean => cost >= R.dorm.approvalFrom * tierMult(st, R);

/** 밤마다 더하는 회복(체력 · 멘탈). 숙소를 안 올렸으면 0. */
export function dormRecovery(st: GameState, R: Pick<Rules, 'dorm'>): { stamina: number; mental: number } {
  const L = dormRule(dormLevel(st), R);
  return { stamina: L.stamina, mental: L.mental };
}
/** 지루함이 시작되는 날 수에 더하는 값(DEC-128 pressure.ts). */
export const dormBoredomBonus = (st: GameState, R: Pick<Rules, 'dorm'>): number => dormRule(dormLevel(st), R).boredomDays;

export function ensureDorm(st: GameState): NonNullable<GameState['dorm']> {
  return (st.dorm ??= { level: 0, since: st.day, judged: true, paid: 0, drops: 0, ups: 0, held: {}, notice: null, say: null });
}

/**
 * 월말 정산(company.ts runCompanyMonth가 부름): 숙소가 있으면 유지비를 냄.
 * 낼 돈이 모자라면(잔고 − 유지비 < minAfter) 이번 달 유지비는 안 내고 한 단계 내려감 + 신임 − + 밤에 대표 LINK(notice). 냈으면 전원 의욕 · 케미 조금.
 * 올린 뒤 처음 유지비를 낸 월말에 한 번 결과 판정(무너진 멤버가 없으면 신임 +). 돌려주는 글 = 월말 노트북 알림 줄.
 */
export function dormMonth(st: GameState, R: Rules): string[] {
  const d = st.dorm;
  if (!d || d.level <= 0) return [];
  const D = R.dorm, L = dormRule(d.level, R);
  const up = dormUpkeep(st, R);
  const id = `dorm:${st.day}`;
  const ev = (suffix: string, kind: string, deltas: Delta[]) => {
    if (deltas.length) applyEvent(st, { id: `${id}:${suffix}`, day: st.day, minute: st.minute, kind, deltas, contacts: [], memories: [] }, R);
  };
  if (st.company.balance - up >= D.minAfter) {
    const deltas: Delta[] = [{ kind: 'company', key: 'balance', by: -up, cat: '숙소 유지비' }];
    for (const m of st.members) {
      if (L.motivation) deltas.push({ kind: 'state', member: m.id, stat: 'motivation', by: L.motivation });
      if (L.chemi) deltas.push({ kind: 'mgr', member: m.id, axis: 'chemi', by: L.chemi });
    }
    ev('upkeep', 'dorm_upkeep', deltas);
    d.paid += 1;
    if (!d.judged) {
      d.judged = true;
      const brk = st.ops?.lastBreak;
      if (typeof brk !== 'number' || brk < d.since) {
        const by = D.result.trustGood[d.level] ?? 0;
        if (by) ev('good', 'dorm_result', [{ kind: 'company', key: 'trust', by }]);
        if (by) return [DORM_TEXT.dorm.result.good];
      }
    }
    return [];
  }
  const by = D.result.trustBad[d.level] ?? 0;
  if (by) ev('bad', 'dorm_result', [{ kind: 'company', key: 'trust', by }]);
  d.level -= 1;
  d.drops += 1;
  d.since = st.day;
  d.judged = true;
  d.notice = 'drop';
  return [DORM_TEXT.dorm.drop.note];
}
