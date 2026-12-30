import {together} from './life/bond'
import {fit} from './life/aptitude'
import {gameYearDays} from './calendar';
// 효과 사전(업무 · 사건 데이터의 effects)을 사건(GameEvent)으로 바꾼다.
// 키: m.<값>(대상 멤버) · all.<값>(전원) · others.<값>(대상이 아닌 멤버) · opair.<축>(대상 ↔ 다른 멤버 각각) · pair.<콤비|배틀|크랙> · team.<콤비|배틀|크랙>(대상끼리 모든 쌍) · group.<인기|팬덤|여론> · co.<balance|trust> · me.<conscience>
//     mem:태그:중요도[:u](대상 → 매니저) · pmem:…(쌍 서로) · cmem:…(→ 회사) · resolve:태그 · rival(1 한쪽 · 2 서로) · m.grow(연습 칸)
//     pre.<키>: 데뷔 전에만 듣는 효과(데뷔한 날부터는 없음, preDebutKey). 예: pre.group.popularity
// 기질(DEC-061): 근성이 높을수록 의욕이 덜 깎이고, 기복이 클수록 멘탈이 크게 흔들림.
import type { Rules } from './config';
import type { Contact, Delta, GameEvent } from './events';
import type { MemorySpec } from './memory';
import { SKILLS, type GameState, type SkillId } from './model';
import { prepSeason } from './first-week08';

export type Effects = Record<string, number>;

/** pre.<키>(데뷔 전에만 듣는 효과)를 읽음: 데뷔 전이면 앞의 pre.를 뗀 키, 데뷔한 날부터는 null(효과 없음). 다른 키는 그대로. */
export function preDebutKey(st: GameState, k: string): string | null {
  if (!k.startsWith('pre.')) return k;
  const debuted = typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
  return debuted ? null : k.slice(4);
}

export interface EffectCtx {
  members: string[]; // 대상 멤버(0~4)
  scale: number; // 숫자 효과 배율
  grow?: SkillId | 'weakest';
  duo?: boolean; // 둘이 연습(개인 연습 업무를 쓰지만 혼자가 아님)
  field?: boolean; // 현장 · 대외 · 활동 업무의 성장(연습이 아님): 매혹 등은 growth.fieldFactor를 씀
}

const STATE = new Set(['stamina', 'mental', 'motivation']);
const MGR = new Set(['rapport', 'chemi', 'guard']);

export function mergeEffects(...list: (Effects | undefined)[]): Effects {
  const out: Effects = {};
  for (const e of list) for (const [k, v] of Object.entries(e ?? {})) out[k] = (out[k] ?? 0) + v;
  return out;
}

function weakest(st: GameState, id: string): SkillId {
  const m = st.members.find((x) => x.id === id)!;
  const ks: SkillId[] = SKILLS;
  const target=st.opening && st.opening.flow!=='fixed4' ? m.practiceTargets ?? m.potential.ceiling : m.potential.ceiling;
  return ks.reduce((a, k) => (target[k] - m.skills[k] > target[a] - m.skills[a] ? k : a), ks[0]!);
}

export function buildEvent(
  st: GameState, base: Pick<GameEvent, 'id' | 'day' | 'minute' | 'kind'>, eff: Effects, ctx: EffectCtx, R: Rules,
): GameEvent {
  const deltas: Delta[] = [];
  const contacts: Contact[] = [];
  const memories: MemorySpec[] = [];
  const resolve: NonNullable<GameEvent['resolve']> = [];
  const rivalry: { from: string; to: string }[] = [];
  const all = st.members.map((m) => m.id);
  const [a, b] = ctx.members;
  const pairScale = together(st, ctx.members, base.kind, !!ctx.field, R); // 함께 뛰는 사람 중 가장 약한 사이(#448)

  const memberDelta = (id: string, key: string, v: number) => {
    const m = st.members.find((x) => x.id === id);
    if (!m) return;
    if (STATE.has(key)) {
      let by = v;
      if (key === 'motivation' && by < 0) by *= 1.5 - m.temper.grit / 100;
      if (key === 'mental') by *= 0.5 + m.temper.swing / 100;
      deltas.push({ kind: 'state', member: id, stat: key as 'stamina', by });
    } else if (MGR.has(key)) {
      deltas.push({ kind: 'mgr', member: id, axis: key as 'rapport', by: v });
      if (key !== 'guard') contacts.push({ kind: 'mgr', member: id, axis: key as 'rapport' });
    } else if (key === 'loyal') deltas.push({ kind: 'loyal', member: id, by: v });
    else if (key.startsWith('grow@')) {
      const skill = key.slice(5) as SkillId; // 정해진 축으로 성장: m.grow@stage
      deltas.push({ kind: 'skill', member: id, skill, by: growthAmount(st, id, skill, v, R, ctx.field)*fit(st,id,base.kind,ctx.field,ctx.duo)*pairScale });
    } else if (key === 'grow') {
      const skill = ctx.grow === 'weakest' || !ctx.grow ? weakest(st, id) : ctx.grow;
      deltas.push({ kind: 'skill', member: id, skill, by: growthAmount(st, id, skill, v, R, ctx.field)*fit(st,id,base.kind,ctx.field,ctx.duo)*pairScale });
    }
  };

  for (const [k0, raw] of Object.entries(eff)) {
    const k = preDebutKey(st, k0);
    if (k === null) continue;
    const v = raw * ctx.scale;
    const [head, ...rest] = k.split(':');
    if (head === 'mem' || head === 'pmem' || head === 'cmem') {
      const [tag, imp, u] = rest as [string, string, string | undefined];
      const importance = Number(imp) as 1 | 2 | 3 | 4;
      const unresolved = u === 'u';
      if (head === 'mem') for (const id of ctx.members) memories.push({ owner: id, targets: ['manager'], targetType: 'manager', tag, importance, unresolved });
      if (head === 'pmem' && a && b) for (const [o, t] of [[a, b], [b, a]] as const) memories.push({ owner: o, targets: [t], targetType: 'pair', tag, importance, unresolved });
      if (head === 'cmem') for (const id of ctx.members.length ? ctx.members : all) memories.push({ owner: id, targets: ['company'], targetType: 'company', tag, importance, unresolved });
      continue;
    }
    if (head === 'resolve') {
      const tag = rest[0]!;
      if (a && b) resolve.push({ owner: a, tags: [tag], targets: [b] }, { owner: b, tags: [tag], targets: [a] });
      else for (const id of ctx.members) resolve.push({ owner: id, tags: [tag] });
      continue;
    }
    if (k === 'rival' && a && b) {
      if (raw >= 2) rivalry.push({ from: a, to: b }, { from: b, to: a });
      else {
        const sum = (id: string) => Object.values(st.members.find((m) => m.id === id)!.skills).reduce((x, y) => x + y, 0);
        const [lo, hi] = sum(a) <= sum(b) ? [a, b] : [b, a];
        rivalry.push({ from: lo, to: hi });
      }
      continue;
    }
    if (k === 'forecast') continue; // 감지 예보: 후속
    const [scope, key] = k.split('.') as [string, string];
    if (scope === 'm') for (const id of ctx.members) memberDelta(id, key, v);
    else if (scope === 'all') for (const id of all) memberDelta(id, key, v);
    else if (scope === 'others') for (const id of all) { if (!ctx.members.includes(id)) memberDelta(id, key, v); }
    else if (scope === 'opair' && a) {
      for (const id of all) if (!ctx.members.includes(id)) deltas.push({ kind: 'pair', a, b: id, axis: key as 'crack', by: v });
    }
    else if (scope === 'team') {
      // 셋 이상이 함께하는 업무(합동 연습 4인): 대상끼리 모든 쌍에 같은 값. 둘이면 pair와 같음
      for (let i = 0; i < ctx.members.length; i++) for (let j = i + 1; j < ctx.members.length; j++) {
        const x = ctx.members[i]!, y = ctx.members[j]!;
        deltas.push({ kind: 'pair', a: x, b: y, axis: key as 'combi', by: v });
        if (key !== 'crack') contacts.push({ kind: 'pair', a: x, b: y, axis: key as 'combi' });
      }
    }
    else if (scope === 'pair' && a && b) {
      deltas.push({ kind: 'pair', a, b, axis: key as 'combi', by: v });
      if (key !== 'crack') contacts.push({ kind: 'pair', a, b, axis: key as 'combi' });
    } else if (scope === 'group') deltas.push({ kind: 'group', key: key as 'popularity', by: v });
    else if (scope === 'co') deltas.push({ kind: 'company', key: key as 'balance', by: v });
    else if (scope === 'me') deltas.push({ kind: 'manager', key: key as 'conscience', by: v });
  }
  return { ...base, deltas, contacts, memories, resolve, rivalry };
}

/** 연습 성장: 기본 × 센스 × 포텐까지 남은 거리 × 의욕(manager-company §8-1). 매혹은 타고남 쪽(DEC-063 · 074) 계수. */
import {practiceMult} from './company-growth';
export function growthAmount(st: GameState, memberId: string, skill: SkillId, slots: number, R: Rules, field = false): number {
  const m = st.members.find((x) => x.id === memberId);
  if (!m) return 0;
  const G = R.growth;
  const remaining = Math.max(0, m.potential.ceiling[skill] - m.skills[skill]);
  // 같은 누적 성장에 같은 보상. 천장에 가까워지면 보정 폭을 줄여 도달 가능한 상한은 보존한다.
  const start = st.opening?.flow==='fixed4' ? st.opening.baseline?.skills[memberId]?.[skill] : undefined;
  // 저장의 시작 줄이 어느 값(지금 · PR #411 전)인지 보고 그 값의 보정을 붙임. 천장에 깎인 칸이 있을 수 있어 절반 넘게 같으면 그 값, 둘 다 아니면 보정 없음.
  const row = st.opening?.baseline?.skills[memberId];
  const same = (of?: Record<string, number>) => SKILLS.filter((k) => row?.[k] === of?.[k]).length > SKILLS.length / 2;
  const now = R.opening.fixed4Start[memberId];
  const prev = R.opening.fixed4Prev;
  const [from, to] = same(now) ? [now, R.opening.fixed4GrowthStart?.[memberId]]
    : same(prev?.start[memberId]) ? [prev!.start[memberId], prev!.growthStart[memberId]] : [undefined, undefined];
  const ref = to?.[skill];
  const offset = start!=null&&ref!=null&&start===from?.[skill] ? Math.max(0,ref-start) : 0;
  // 성장 상한을 열어도 중후반에 모든 종목이 동시에 급성장하지 않도록
  // 데뷔 후에는 특기 95, 일반 75부터 완만하게. 남은 거리의 20%는 항상 인정한다.
  const pace = m.potential.lean.includes(skill) ? 95 : 75;
  const distance = st.company.debutDay == null ? remaining :
    Math.min(remaining,Math.max(remaining*0.2,pace-m.skills[skill]));
  // 구 공개 모집 판은 종목별 과거 속도를 이어가되 과거 한계점에서도 성장이 멈추지 않는다.
  const oldTarget = st.opening && st.opening.flow!=='fixed4' ? m.practiceTargets?.[skill] : undefined;
  const gap = oldTarget == null ? distance - Math.min(offset, distance * 0.2)
    : Math.max(remaining * 0.05,oldTarget-m.skills[skill]);
  const f = (field ? G.fieldFactor?.[skill] : undefined) ?? G.innateFactor[skill] ?? 1; // 현장 성장은 fieldFactor가 있으면 그것(매혹은 활동으로 큼)
  const mf = G.motivationFactor;
  const mot = mf ? mf.at0 + ((mf.at100 - mf.at0) * m.state.motivation) / 100 : 1;
  const top = G.top && m.skills[skill] >= G.top.from ? G.top.factor : 1; // SS 근처부터 성장 둔화(SSS는 멀리)
  const prep = G.prepWeekday && prepSeason(st) ? G.prepWeekday : 1; // 데뷔 준비 주간: 주말 휴무만큼 평일 성장 보전
  const career = st.company.debutDay != null && st.day >= st.company.debutDay && st.day - st.company.debutDay < gameYearDays(R) &&
    (skill === 'vocal' || skill === 'dance' || skill === 'rap') ? G.firstCareerYear ?? 1 : 1;
  return (field ? 1 : practiceMult(st)) * career * G.basePerSlot * (m.sense / G.senseRef) * (gap / 100) * slots * f * mot * top * prep;
}
