import {fitsSpan} from '../core/hand';
import {allowed,blocked} from '../core/schedule';
// HOME에서 일정 고르기(DEC-425): 오늘 들어온 카드와 직접 잡는 일을 한 줄로. 사람 · 방식을 바꿔도 저장은 넣을 때만 바뀐다. 화면 · DOM 없음.
import { HAND_DATA, SUPPORT_TEXT, SLOTS, cardTitle, defaultApproach, leaveConflict, previewOrder, programsFor, type ProgramView } from '../core/hand';
import type { Rules } from '../core/config';
import type { GameState, HandCard, SlotId } from '../core/model';
import { featureOpen } from '../core/opening';
import { approachOpen, forcedApproach, taskDef, type TaskPreview } from '../core/tasks';
import { act } from '../game';
import DAY from '../../data/home-day.json';

const T = DAY.planPick as { more: string; reroll: string; skills: string; off: Record<string, string> };
export const PLAN_TEXT = T;
/** 화면에서 바꾼 것(카드 · 일 하나마다): 방식과 함께할 사람 */
export interface PlanEdit { way?: string; who?: string[] }
export interface PlanRow {
  uid: string; title: string; task: string; way: string; members: string[];
  /** 화면에 켜 둘 얼굴(모두 함께하는 일이면 전원) */
  faces: string[];
  /** 사람을 몇 명 고르는 일인가. 0 = 바꿀 수 없음 */
  pick: number;
  ways: { id: string; label: string }[];
  pv: TaskPreview | null; cost: number;
  /** 지금 못 고르는 까닭 */
  off?: string;
}

const REST = HAND_DATA.rest as { id: string; task: string; label: string }[];
const CARE = /^(care|rest|rel)_/;
/** 처음에 골라 둘 사람: 챙기는 일은 상태가 가장 처진 사람, 연습은 체력이 가장 남은 사람. 화면에 보이는 값만 본다. */
export function suggest(s: GameState, R: Rules, slot: SlotId, task: string, n: number): string[] {
  const low = (m: GameState['members'][number]) => (task === 'care_talk' || task.startsWith('rel') ? m.state.motivation + m.state.mental : m.state.stamina);
  const free = s.members.filter((m) => !leaveConflict(s, R, slot, task, [m.id]));
  const got = [...free].sort((a, b) => (CARE.test(task) ? low(a) - low(b) : b.state.stamina - a.state.stamina)).slice(0, n).map((m) => m.id);
  return s.members.map((m) => m.id).filter((id) => got.includes(id));
}
/** 얼굴을 누름: 있던 사람이면 그대로, 새 사람이면 먼저 고른 사람과 바꾼다. */
export const swapWho = (now: string[], id: string, n: number): string[] => (now.includes(id) ? now : [...now, id].slice(-n));

const team = (s: GameState, task: string): boolean => task.startsWith('practice') || task === 'rest_dorm' || task === 'rest_out' || taskDef(task)?.arity === 0 || taskDef(task)?.arity === 4;

export function planRows(s: GameState, R: Rules, slot: SlotId, edit: Record<string, PlanEdit>): PlanRow[] {
  const h = s.hand;
  if (!h) return [];
  const used = new Set(SLOTS.flatMap((x) => { const p = h.slots[x]; return p?.type === 'card' ? [p.card] : []; }));
  const canWay = featureOpen(s, 'approach', R);
  const make = (uid: string, title: string, task: string, prefer: string | null, fixed: string[] | null, arity: number, cost: number, why?: ProgramView['why']): PlanRow => {
    const e = edit[uid] ?? {};
    const rest = uid === 'prog:rest';
    const open = rest ? REST.map((r) => ({ id: r.id, label: r.label }))
      : canWay && !forcedApproach(s, task) ? (taskDef(task)?.approaches ?? []).filter((a) => approachOpen(s, a, R)).map((a) => ({ id: a.id, label: a.label })) : [];
    const base = rest ? 'dorm' : defaultApproach(s, task, prefer, R) ?? prefer ?? '';
    const way = open.some((a) => a.id === e.way) ? e.way! : base;
    const job = rest ? REST.find((r) => r.id === way)!.task : task;
    const pick = fixed ? 0 : rest ? (way === 'one' ? 1 : 0) : arity === 1 || arity === 2 ? arity : 0;
    const legal = e.who?.length === pick && e.who.every((id) => s.members.some((m) => m.id === id) && !leaveConflict(s, R, slot, job, [id]));
    const members = fixed ?? (pick ? (legal ? e.who! : suggest(s, R, slot, job, pick)) : []);
    const off = !allowed(job,slot)?'다른 시간에 배치해 주세요.':!fitsSpan(s,slot,job,R)?'연속으로 빈 시간이 필요해요.':(job.startsWith('slot_')&&blocked(s,{task:job,members,approach:way},SLOTS.filter(x=>x!==slot).flatMap(x=>{const p=h.slots[x];return p?.type==='program'?[{task:p.task,approach:p.approach??'',members:p.members}]:[]}))) || (why ? T.off[why] : pick && members.length < pick ? SUPPORT_TEXT.ui.onLeave : undefined);
    return { uid, title, task: job, way, members, pick, cost, ways: open.length > 1 ? open : [], off,
      faces: members.length ? members : team(s, job) ? s.members.map((m) => m.id) : [],
      pv: off ? null : previewOrder(s, { task: job, approach: way, members }, R, slot) };
  };
  const cards = h.cards.filter((c: HandCard) => c.kind !== 'urgent' && !used.has(c.uid)) // 급한 일은 칸에 넣지 않고 들어주기(DEC-235)
    .map((c) => make(c.uid, taskDef(c.task) ? cardTitle(c) : c.task, c.task, c.approach, c.members, 0, 0));
  const progs = programsFor(s, R, slot).map((d) => make('prog:' + d.id, d.name, d.task, d.approach, null, d.arity, d.cost, d.why));
  const rows=[...cards,...progs];
  return [...rows.filter(x=>!x.off),...rows.filter(x=>x.off)];
}

/** 고른 줄을 칸에 넣는다(엔진의 넣기 · 방식 고르기를 그대로 부름). */
export function putPlan(s: GameState, slot: SlotId, r: PlanRow): boolean {
  if (r.off) return false;
  const ok = r.uid.startsWith('prog:') ? act.hand.program(s, slot, r.uid.slice(5), r.uid === 'prog:rest' ? [] : r.members) : act.hand.place(s, slot, r.uid);
  if (ok && r.ways.length) act.hand.approach(s, slot, r.way, r.task === 'rest_one' ? r.members[0] : undefined);
  return !!ok;
}

/** 세 장씩. 마지막 묶음 다음은 처음으로 */
export const planPage = <T,>(rows: T[], page: number): { rows: T[]; rest: number } => {
  const n = Math.max(1, Math.ceil(rows.length / 3)), at = (page % n) * 3;
  return { rows: rows.slice(at, at + 3), rest: Math.max(0, rows.length - 3) };
};

/** 고른 일을 마친 뒤의 체력: 숫자가 정해진 일만(폭이 있으면 지금 값 그대로 = 미리 말하지 않음) */
export function staminaAfter(s: GameState, r: PlanRow | undefined, id: string): number {
  const now = s.members.find((m) => m.id === id)!.state.stamina;
  if (!r?.pv) return now;
  const by = r.pv.effects.filter((e) => e.key === 'stamina' && e.lo === e.hi && (e.who === 'all' || (e.who === 'member' ? r.members.includes(id) : e.who === 'others' && !r.members.includes(id)))).reduce((n, e) => n + e.lo, 0);
  return Math.max(0, Math.min(100, now + by));
}
