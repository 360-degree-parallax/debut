import {schedule,additions,bonus,settle} from './schedule';
import {FREE,freeDef,freeResult} from './free-time';
// 업무 18개(data/tasks.json). 업무마다 접근 방식 2~4개, 일부는 기술 단계가 있어야 열림.
// 판정은 처리 전 스냅샷으로: 성공 가능성 → d100 → 4단계(DEC-073). 결과는 사건(GameEvent) 하나.
import tasksJson from '../../data/tasks.json';
import handJson from '../../data/hand.json';
import activityJson from '../../data/activity.json';
import { RULES, type Rules } from './config';
import { matched } from './life/aptitude';
import { buildEvent, growthAmount, mergeEffects, preDebutKey, type Effects } from './effects';
export { growthAmount };
import { shapeDuo } from './duo-practice';
import type { GameEvent } from './events';
import { chance, rollCheck, type CheckSpec } from './judge';
import { SKILL_NAME, meetsNeed, needText, skillLevel } from './manager';
import type { GameState, Grade, Roll, SkillId, TaskOrder } from './model';
import type { Rng } from './rng';
import { taskFamiliarity, type Familiar } from './raising';
import { paidKindCost, paidSuccess, type PaidKind } from './support-state';
import { RECOG_TEXT, gateOpen, noteClient, payEffects, type GateId } from './recognition-state';

export interface Approach {
  id: string;
  label: string;
  mod: number;
  need?: Record<string, number>;
  always?: Effects;
  scale?: number;
  minutes?: number;
  grow?: SkillId | 'weakest';
  xp?: number;
  stubbornGuard?: number;
  /** DEC-129 ③ 인지도 단계가 이 문 이상이어야 열림(rules recognition.gates id) */
  gate?: GateId;
}

export interface TaskDef {
  id: string;
  area: string;
  name: string;
  arity: 0 | 1 | 2 | 4;
  minutes: number;
  skill: string;
  apt: string;
  /** 첫 이틀 튜토리얼 전용 업무(손패 보장으로만 나옴) */
  tutorial?: boolean;
  success: Effects;
  fail: Effects;
  text: Record<Grade, string>;
  approaches: Approach[];
  /** DEC-129 돈으로 사는 업무(외부 레슨 · 병원 동행 · 짧은 휴가 · 회식): 종류 표시. 효과 · 돈은 rules.json support가 불러올 때 채움(아래). */
  paid?: PaidKind;
  /** 판정 없이 성공 효과만(고정 메뉴: 연습 맡기기 · 쉬게 하기, DEC-078). */
  nocheck?: boolean;
  /** 데뷔 뒤 확률로 붙는 덤 효과(다 같이 외출 → 목격담). 확률은 rules hand.outingRisk. */
  risk?: { after: 'debut'; effects: Effects; note: string };
  /** 활동기 일정 · 준비 카드(data/activity.json, 엔진은 activity.ts). */
  act?: Record<string, unknown>;
}

export const TASKS: TaskDef[] = (tasksJson as unknown as { tasks: TaskDef[] }).tasks;
// DEC-129: 돈으로 사는 업무는 숫자를 rules.json support에서 채움(값은 한 곳). 돈은 접근 방식 always에 붙여 판정 결과와 상관없이 나가게 함.
for (const t of TASKS) {
  if(schedule[t.id])t.name=schedule[t.id]!.name;
  if (!t.paid) continue;
  Object.assign(t.success, paidSuccess(t.paid, RULES));
  for (const a of t.approaches) a.always = mergeEffects(a.always, { 'co.balance': -paidKindCost(t.paid, RULES) });
}
export const AREAS: string[] = [...new Set(TASKS.map((t) => t.area))];
/** 하루 카드의 고정 메뉴(data/hand.json fixed). 업무 목록(TASKS · AREAS)에는 안 들어감. */
export const FIXED_TASKS: TaskDef[] = (handJson as unknown as { fixed: TaskDef[] }).fixed;
/** 활동기 일정 · 준비 카드(data/activity.json tasks). 업무 목록(TASKS · AREAS)에는 안 들어감. */
export const ACT_TASKS: TaskDef[] = (activityJson as unknown as { tasks: TaskDef[] }).tasks;

export function taskDef(id: string): TaskDef | undefined {
  if(id===FREE)return freeDef;
  return additions.find(t=>t.id===id) ?? TASKS.find((t) => t.id === id) ?? FIXED_TASKS.find((t) => t.id === id) ?? ACT_TASKS.find((t) => t.id === id);
}
export function approachOf(t: TaskDef, id: string): Approach | undefined {
  return t.approaches.find((a) => a.id === id);
}

export function taskMinutes(o: Pick<TaskOrder, 'task' | 'approach'> & { minutes?: number }): number {
  if (o.minutes !== undefined) return o.minutes; // 하루 카드 칸: 칸 시간 그대로
  const t = taskDef(o.task);
  if (!t) return 0;
  return Math.max(30, t.minutes + (approachOf(t, o.approach)?.minutes ?? 0));
}

export function approachOpen(st: GameState, a: Approach, R: Rules): boolean {
  return meetsNeed(st, a.need, R) && gateOpen(st, R, a.gate);
}
/** 잠긴 방식 줄에 보일 이유: 인지도 문이 모자라면 문 글, 아니면 기술 단계 글(숫자 없음). */
export function approachLock(st: GameState, a: Approach, R: Rules): string {
  return !gateOpen(st, R, a.gate) ? RECOG_TEXT.locked : needText(a.need);
}

export function checkSpec(t: TaskDef, a: Approach, members: string[],duo?:TaskOrder['duoSync']): CheckSpec {
  return { ...(t.id==='train_solo'&&duo&&!duo.video?{partner:duo.with}:{}),task:t.id, ...(t.id==='pr_fan'?{broadcast:a.id}:{}), skill: t.skill, apt: t.apt, mod: a.mod, members };
}

// 첫날(DAY 1)과 둘째 날(DAY 2, 2026-12-13 Codex 확정 원고)에 안내를 따라간 네 명의 합동만 보장. 일반 카드와 같은 성공 효과·비용을 적용한다(시간 · 체력 · 성장 · 기록은 정상 성공 한 번).
// 이후 날의 합동 연습은 방식도 판정도 자유(보장 없음).
export function firstRehearsal(st: GameState, task: string): boolean {
  const f = st.opening?.t4;
  if (task !== 'train_team4' || !f?.script || f.skipped || f.coachOff || st.opening?.skipTips) return false;
  return (st.day === 0 && !f.first) || (st.day === 1 && !f.second);
}
/** DAY 2의 이 일정은 방식이 정해져 있다(트레이너가 순서를 짚음 = order). 해당 없으면 null. */
export function forcedApproach(st: GameState, task: string): string | null {
  return st.day === 1 && firstRehearsal(st, task) ? 'order' : null;
}

/** 화면이 보여 줄 성공 가능성(%). 판정과 같은 식. */
export function taskChance(st: GameState, o: Pick<TaskOrder, 'task' | 'approach' | 'members' | 'duoSync'>, R: Rules): number {
  const t = taskDef(o.task), a = t && approachOf(t, o.approach);
  if(o.task==='slot_out')return 80;
  if (a && (t?.nocheck||firstRehearsal(st, o.task))) return 100;
  return t && a ? chance(st, checkSpec(t, {...a,mod:a.mod+bonus(st,o)}, o.members,o.duoSync), R) : 0;
}

export interface TaskResult {
  discovery?:import('./discovery').Discovery;
  meeting?:string;
  order: TaskOrder;
  def: TaskDef;
  approach: Approach;
  roll: Roll;
  event: GameEvent;
  /** 덤 효과가 붙었을 때 결과 글 끝에 붙일 한 줄 */
  note?: string;
  /** DEC-120 ⑤ 붙은 조합 보너스(raising.ts, day.ts가 채움) */
  combo?: { id: string; labelKey: string };
}

/** force = 주간 일정 예상(week-preview.ts): 판정 없이 이 결과로. 난수를 쓰지 않는다. */
export function resolveTask(st: GameState, order: TaskOrder, minute: number, rng: Rng, R: Rules, force?: Grade): TaskResult {
  const original = taskDef(order.task);
  const source = original&&order.concurrent&&order.task==='train_team4'&&order.members.length===3
    ? {...original,name:'합동 연습(세 명)',text:{...original.text,success:'세 명이 후렴을 끝까지 맞췄다.',great:'세 명이 후렴을 끝까지 맞췄다.'}}
    : original;
  const c = st.studio?.checkIn;
  const special = c?.special && c.day === st.day && c.answer === "yes" && c.uid === order.uid && c.job.task === order.task;
  const guaranteed = firstRehearsal(st, order.task);
  const def = (special || guaranteed) && source ? { ...source, nocheck: true } : source;
  const appr = def && approachOf(def, order.approach);
  if (!def || !appr) throw new Error(`없는 업무: ${order.task}/${order.approach}`);
  // 뒤 사건의 난수 순서는 유지하되 이 판정만 성공으로 고정.
  if (!force && guaranteed && !special && !source?.nocheck) rng.int(1, 100);
  // 고정 메뉴는 판정 없이 성공(난수를 쓰지 않음 — 결과 카드에 주사위도 없음)
  const roll: Roll = def.nocheck || force ? { target: 100, roll: 0, grade: force ?? 'success', skill: null } : rollCheck(st, checkSpec(def, {...appr,mod:appr.mod+bonus(st,order)}, order.members,order.duoSync), rng, R);
  if(order.task==='slot_out'&&!force){roll.target=80;roll.roll=rng.int(1,100);roll.grade=roll.roll<=80?'success':'fail'}
  if(roll.review){
    const safer=def.approaches.filter(a=>approachOpen(st,a,R)).map(a=>({
      label:a.label, target:chance(st,checkSpec(def,a,order.members,order.duoSync),R)
    })).sort((a,b)=>b.target-a.target)[0];
    if(def.id==='pr_fan'){
      roll.review.push('멤버 소통 수치와 체력은 직접 판정하지 않아요.');
      if(!def.fail['group.fandom'] && !appr.always?.['group.fandom'])
        roll.review.push('실패·대실패는 팬덤 대신 여론에 영향을 줘요.');
    }
    roll.review.push(safer && safer.target>roll.target ?
      '같은 조건에서 '+safer.label+' 선택 시 '+safer.target+'%' :
      '매니저 '+(SKILL_NAME[def.skill]??def.skill)+' 등급을 높이면 판정에 유리해요.');
  }
  const good = roll.grade === 'great' || roll.grade === 'success';
  const scale = order.task.startsWith("slot_")?1:R.gradeScale[roll.grade] * (appr.scale ?? 1);
  const id = `d${st.day}:${order.task}.${order.approach}:${order.members.join('+')}:${order.uid}`;
  const base = { id, day: st.day, minute, kind: order.task };
  const ev = buildEvent(st, base, payEffects(st, R, def.id, good ? def.success : def.fail), { members: order.members, scale, grow: appr.grow, field: def.area !== '실력', duo: !!order.duoSync }, R);
  if (good) noteClient(st, R, def.id); // DEC-129 ③ 단골 등급(돈 버는 일을 성공으로 마친 횟수, 이번 보수는 올리기 전 등급)
  // 접근 방식의 고정 효과는 결과와 상관없이 그대로
  const result=settle(st,order,good,def);
  const fixed: Effects = mergeEffects(appr.always,result.extra);
  if (appr.stubbornGuard) {
    for (const mid of order.members) {
      const m = st.members.find((x) => x.id === mid);
      if (m && m.temper.stubborn >= R.bandEdges.high) fixed['m.guard'] = (fixed['m.guard'] ?? 0) + appr.stubbornGuard;
    }
  }
  const ev2 = buildEvent(st, base, fixed, { members: order.members, scale: 1, grow: appr.grow }, R);
  ev.deltas.push(...ev2.deltas);
  ev.contacts.push(...ev2.contacts);
  ev.memories.push(...ev2.memories);
  // DEC-196 숏폼 촬영(주간 블록) 성공: 데뷔 전 인기 조금. 한 명 · 한 칸당(pre. = 데뷔 뒤엔 없음)
  if (order.shortform && good) ev.deltas.push(...buildEvent(st, base, { 'pre.group.popularity': R.weekBlocks.shortformPopularity }, { members: order.members, scale: order.members.length }, R).deltas);
  // 매니저 경험: 대성공 2 · 그 밖 1 (+ 접근 방식 보너스). 대실패에서도 배운다(가안)
  if (!def.nocheck) Object.assign(ev, { roll, actors: order.members }); // 아이돌 성장 유형: 활동 판정 기록
  if (!def.nocheck) ev.deltas.push({ kind: 'xp', skill: def.skill, by: (roll.grade === 'great' ? XP_GREAT : XP_BASE) + (appr.xp ?? 0) });
  // 맞는 훈련은 덜 지친다(#439). 성장은 buildEvent의 fit이 같은 판단으로
  for (const d of ev.deltas) if (d.kind === 'state' && d.stat === 'stamina' && d.by < 0 && matched(st, d.member, order.task, def.area !== '실력', !!order.duoSync)) d.by *= R.worldFit.stamina;
  shapeDuo(st, R, order, ev, roll.grade); // DEC-210 둘이 연습 · 듀엣 영상
  let note: string | undefined=result.note;
  if (!force && def.risk && typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay && rng.next() < R.hand.outingRisk) {
    const ev3 = buildEvent(st, base, def.risk.effects, { members: order.members, scale: 1 }, R);
    ev.deltas.push(...ev3.deltas);
    note = def.risk.note;
  }
  if(order.task===FREE){
    const result=freeResult(st,order.individual??{members:{}},R,growthAmount);
    ev.deltas.push(...result.deltas);
    return {order,def,approach:appr,roll,event:ev,note:result.lines.join('\n'),meeting:result.meeting,discovery:result.discovery};
  }
  return { order, def, approach: appr, roll, event: ev, note };
}

/** 매니저 기술 경험: 대성공 2 · 그 밖 1(+ 방식 보너스). 판정이 있는 업무만(resolveTask와 미리 보기가 같은 값을 씀). */
export const XP_GREAT = 2;
export const XP_BASE = 1;
export function xpRange(def: Pick<TaskDef, 'nocheck' | 'skill'>, appr: Pick<Approach, 'xp'>): { skill: string; lo: number; hi: number } | null {
  if (def.nocheck || !def.skill) return null;
  return { skill: def.skill, lo: XP_BASE + (appr.xp ?? 0), hi: XP_GREAT + (appr.xp ?? 0) };
}

// ── 선택 전 미리 보기(DEC-100 P0-2) ─────────────────────
// 순수 함수: 난수를 쓰지 않고 상태를 바꾸지 않는다. 화면에 내보내도 되는 칸(allowlist)만 돌려줌.
// 성공 가능성은 resolveTask와 같은 checkSpec · 방식으로 계산 → 같은 상태면 실행 때 기준(roll.target)과 같다.
// 숨김: 관계 숫자 · 기질 · 포텐 · 센스 · 자질 · 양심은 넣지 않음. 관계에 닿는지는 bond(참/거짓)로만.

/** 미리 보기에 보일 수 있는 값(보이는 지표만). */
export type PreviewKey = 'stamina' | 'mental' | 'motivation' | 'balance' | 'trust' | 'popularity' | 'fandom' | 'opinion';
export type PreviewWho = 'member' | 'all' | 'others' | 'me' | 'group' | 'company';
/** 효과 폭: 대성공 ~ 대실패 네 결과에서 나올 수 있는 가장 작은 값 ~ 큰 값. exact=false면 기질이 크기를 바꿈 → 방향만 보여 줌. */
export interface PreviewFx { key: PreviewKey; who: PreviewWho; lo: number; hi: number; exact: boolean }
export interface TaskPreview {
  task: string;
  approach: string;
  name: string;
  approachLabel: string;
  /** 방식이 열려 있나(기술 단계) · 아니면 필요한 단계 */
  open: boolean;
  need: Record<string, number> | null;
  /** 판정이 있나(고정 메뉴는 없음) */
  check: boolean;
  /** 성공 가능성 %(판정 없으면 null) */
  chance: number | null;
  /** 공개 역량 기여: 매니저 세부 기술 단계 × 단계당 값(자질 · 관계 몫은 숨김이라 뺌) */
  skill: { id: string; level: number; bonus: number } | null;
  /** 업무 시간(분, 칸에 걸면 칸 시간으로 고정) */
  minutes: number;
  /** 자랄 수 있는 멤버 실력 축(얼마인지는 숨김 값이라 방향만) */
  grows: SkillId[];
  effects: PreviewFx[];
  /** 관계(숨김)에 닿는 업무 · 방식인가 */
  bond: boolean;
  /** 데뷔 뒤 덤 효과(목격담 등)가 붙을 수 있나 */
  risk: boolean;
  /** DEC-120 ④ 익숙함(성장 배율 단계 · 배율). 성장이 없는 업무는 null */
  familiar: Familiar | null;
}
/** 미리 보기 칸 이름(시험에서 allowlist 확인용). */
export const PREVIEW_FIELDS: (keyof TaskPreview)[] = ['task', 'approach', 'name', 'approachLabel', 'open', 'need', 'check', 'chance', 'skill', 'minutes', 'grows', 'effects', 'bond', 'risk', 'familiar'];

const FX_MAP: Record<string, [PreviewKey, PreviewWho]> = {
  'm.stamina': ['stamina', 'member'], 'm.mental': ['mental', 'member'], 'm.motivation': ['motivation', 'member'],
  'all.stamina': ['stamina', 'all'], 'all.mental': ['mental', 'all'], 'all.motivation': ['motivation', 'all'],
  'others.stamina': ['stamina', 'others'], 'others.mental': ['mental', 'others'], 'others.motivation': ['motivation', 'others'],
  'co.balance': ['balance', 'company'], 'co.trust': ['trust', 'company'],
  'group.popularity': ['popularity', 'group'], 'group.fandom': ['fandom', 'group'], 'group.opinion': ['opinion', 'group'],
};
const BOND = /^(m|all|others)\.(rapport|chemi|guard|loyal)$|^(pair|opair|team)\.|^(mem|pmem|cmem|resolve):|^rival$/;
const GRADES: Grade[] = ['great', 'success', 'fail', 'botch'];

/** 효과 폭 · 자라는 축 · 관계에 닿는지. scaleByApproach=false면 방식 배율을 안 씀(활동 무대 판정, activity.ts). */
export function previewEffects(st: GameState, def: TaskDef, appr: Approach, R: Rules, scaleByApproach = true): Pick<TaskPreview, 'effects' | 'grows' | 'bond'> {
  const grades: Grade[] = def.nocheck ? ['success'] : GRADES;
  const sums = grades.map(() => new Map<string, number>());
  const grows = new Set<SkillId>();
  let bond = false;
  const growOf = (k: string): SkillId[] | null => {
    const [, key] = k.split('.');
    if (!key) return null;
    if (key.startsWith('grow@')) return [key.slice(5) as SkillId];
    if (key !== 'grow') return null;
    if (appr.grow && appr.grow !== 'weakest') return [appr.grow];
    return []; // 가장 약한 축(포텐 기준이라 숨김) → 축 이름 없이
  };
  const add = (i: number, eff: Effects, f: number) => {
    for (const [k0, raw] of Object.entries(eff)) {
      const k = preDebutKey(st, k0); // pre.<키>: 데뷔 전에만
      if (k === null) continue;
      const g = growOf(k);
      if (g) { g.forEach((x) => grows.add(x)); continue; }
      if (BOND.test(k)) { bond = true; continue; }
      const m = FX_MAP[k];
      if (!m) continue; // me.conscience · forecast 등 숨김
      let v = raw * f;
      if (k === 'co.balance' && v > 0) v *= R.company?.workIncome ?? 1; // events.ts와 같은 배율
      const id = m.join(':');
      sums[i]!.set(id, (sums[i]!.get(id) ?? 0) + v);
    }
  };
  const fixed = mergeEffects(appr.always);
  grades.forEach((g, i) => {
    const good = g === 'great' || g === 'success';
    add(i, payEffects(st, R, def.id, good ? def.success : def.fail), R.gradeScale[g] * (scaleByApproach ? appr.scale ?? 1 : 1));
    add(i, fixed, 1);
  });
  if (appr.stubbornGuard) bond = true;
  const keys = new Set(sums.flatMap((m) => [...m.keys()]));
  const effects: PreviewFx[] = [...keys].map((id) => {
    const [key, who] = id.split(':') as [PreviewKey, PreviewWho];
    const vals = sums.map((m) => m.get(id) ?? 0);
    const r1 = (x: number) => (Math.abs(x) >= 1000 ? Math.round(x) : Math.round(x * 10) / 10);
    return { key, who, lo: r1(Math.min(...vals)), hi: r1(Math.max(...vals)), exact: key !== 'mental' && key !== 'motivation' };
  }).filter((e) => e.key !== 'trust' && (e.lo !== 0 || e.hi !== 0)); // 대표 신임은 숨김 값
  return { effects, grows: [...grows], bond };
}

/** 선택 전 미리 보기. 순수 함수(난수 · 상태 변경 없음). 같은 상태 · 같은 주문이면 chance = resolveTask의 roll.target. */
export function previewTask(st: GameState, order: Pick<TaskOrder, 'task' | 'approach' | 'members' | 'duoSync'>, R: Rules): TaskPreview | null {
  const source = taskDef(order.task);
  const def = source && firstRehearsal(st, order.task) ? { ...source, nocheck: true } : source;
  const appr = def && approachOf(def, order.approach);
  if (!def || !appr) return null;
  const check = !def.nocheck;
  const spec = checkSpec(def, appr, order.members,order.duoSync);
  const level = check && def.skill ? skillLevel(st, def.skill, R) : 0;
  return {
    task: def.id, approach: appr.id, name: def.name, approachLabel: appr.label,
    open: approachOpen(st, appr, R), need: appr.need ? { ...appr.need } : null,
    check, chance: check ? chance(st, spec, R) : null,
    skill: check && def.skill ? { id: def.skill, level, bonus: level * R.judge.perLevel } : null,
    minutes: taskMinutes({ task: def.id, approach: appr.id }),
    ...previewEffects(st, def, appr, R),
    risk: !!def.risk && typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay,
    familiar: taskFamiliarity(st, def.id, order.members, R, appr.id),
  };
}
