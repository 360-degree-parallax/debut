import {touch} from './manager-desk'
import { captureTakes } from './first-takes';
// 사건 처리 파이프라인: 중복 검사 → 값 1회 반영(0~100) → 접점 기록 → 기억 생성/해결 → 재분류 → 꼬리표.
// 변화량은 사건을 만든 쪽(업무 판정)이 처리 전 스냅샷으로 정해서 넣는다. 여기서는 다시 판정하지 않는다.
import { syncMemNotes } from './notes';
import type { Rules } from './config';
import { noteActivity, noteGrowth, noteTraining } from './idol';
import { noteMoney, ensureLedger, closeMonths } from './ledger';
import { addMemory, resolveMemories, type MemorySpec } from './memory';
import { clamp, pairKey, type GameState, type MgrAxis, type PairAxis, type Roll, type SkillId } from './model';
import { adjustFandom, adjustPopularity, adjustRapport } from './recognition-state';
import { reclassify } from './relations';
import { evaluateTags } from './tags';

export type Delta =
  | { kind: 'mgr'; member: string; axis: MgrAxis; by: number }
  | { kind: 'pair'; a: string; b: string; axis: PairAxis; by: number }
  | { kind: 'loyal'; member: string; by: number }
  | { kind: 'skill'; member: string; skill: SkillId; by: number }
  | { kind: 'state'; member: string; stat: 'stamina' | 'mental' | 'motivation'; by: number }
  | { kind: 'group'; key: 'popularity' | 'fandom' | 'opinion'; by: number }
  | { kind: 'company'; key: 'balance' | 'trust'; by: number; cat?: string } // cat = 장부 분류(없으면 사건 종류로)
  | { kind: 'manager'; key: 'conscience'; by: number }
  | { kind: 'xp'; skill: string; by: number };

/** 접점: 그 축에 의미 있는 경험이 있었음(자연 변동 시계를 되돌림). */
export type Contact =
  | { kind: 'mgr'; member: string; axis: 'rapport' | 'chemi' }
  | { kind: 'pair'; a: string; b: string; axis: 'combi' | 'battle' };

export interface GameEvent {
  id: string; // 결정적: 날짜 + 종류 + 당사자 + 원인
  day: number;
  minute: number;
  kind: string;
  deltas: Delta[];
  contacts: Contact[];
  memories: MemorySpec[];
  resolve?: { owner?: string; tags: string[]; targets?: string[] }[];
  rivalry?: { from: string; to: string }[];
  log?: string;
  /** 업무 판정 · 맡은 멤버(있으면). 아이돌 성장 유형의 활동 기록에 씀 */
  roll?: Roll;
  actors?: string[];
}

export interface ApplyResult { applied: boolean; changed: number }

export function applyEvent(st: GameState, ev: GameEvent, R: Rules): ApplyResult {
  if (st.processed.includes(ev.id)) return { applied: false, changed: 0 };
  const saveTakes = captureTakes(st, ev, R);
  let changed = 0;
  for (const d of ev.deltas) {
    if (d.kind === 'mgr') {
      const rel = st.rel.mgr[d.member];
      if (!rel) continue;
      const nv = clamp(rel[d.axis] + (d.axis === 'rapport' ? adjustRapport(R, rel.rapport, d.by) : d.by)); // DEC-159
      if (nv !== rel[d.axis]) {
        changed++;
        // 수첩 「최근 행동」(DEC-138): 톡 밖에서 관계가 바뀐 행동은 종류만 남김(톡은 talk.ts가 고른 답 글로 덮어씀)
        if (ev.kind !== 'chat') (st.talk ??= { expDay: -1, expN: 0, paid: [], recent: {} }).recent[d.member] = { key: `ev:${ev.id}`, kind: ev.kind, day: ev.day };
      }
      if (d.axis === 'guard' && nv > rel.guard) rel.guardUpDay = ev.day; // DEC-164: 마지막 경계 상승 날
      rel[d.axis] = nv;
    } else if (d.kind === 'pair') {
      const rel = st.rel.pairs[pairKey(d.a, d.b)];
      if (!rel) continue;
      const nv = clamp(rel[d.axis] + d.by);
      if (nv !== rel[d.axis]) changed++;
      rel[d.axis] = nv;
    } else if (d.kind === 'loyal') {
      const cur = st.rel.loyal[d.member];
      if (cur === undefined) continue;
      st.rel.loyal[d.member] = clamp(cur + d.by);
      changed++;
    } else if (d.kind === 'skill') {
      const m = st.members.find((x) => x.id === d.member);
      if (!m) continue;
      // 포텐(천장)을 넘지 않음(트임 사건 제외 — 아직 없음)
      const was = m.skills[d.skill];
      m.skills[d.skill] = Math.min(m.potential.ceiling[d.skill], clamp(m.skills[d.skill] + d.by));
      if (d.by > 0 && m.skills[d.skill] > was) noteGrowth(st, d.member, ev.day, R); // 아이돌 유형: 실력이 오른 날
      changed++;
    } else if (d.kind === 'state') {
      const m = st.members.find((x) => x.id === d.member);
      if (!m) continue;
      m.state[d.stat] = clamp(m.state[d.stat] + d.by);
      changed++;
    } else if (d.kind === 'group') {
      st.group[d.key] = clamp(st.group[d.key] + (d.key === 'popularity' ? adjustPopularity(st, R, d.by) : d.key === 'fandom' ? adjustFandom(st, R, d.by) : d.by)); // DEC-132 · DEC-159
      changed++;
    } else if (d.kind === 'company') {
      // 잔고는 원 단위, 음수 가능(빚). 신임은 0~100
      if (d.key === 'balance') {
        ensureLedger(st);
        closeMonths(st); // 지난 달을 안 닫았으면 잔고가 바뀌기 전에
        const was = st.company.balance;
        // 업무 · 사건 · 공백기 행동이 버는 돈(분류 없는 +)은 company.workIncome 배율(가안, 회사 돈 균형)
        const by = d.by > 0 && !d.cat ? d.by * (R.company.workIncome ?? 1) : d.by;
        st.company.balance = Math.round(was + by);
        noteMoney(st, st.company.balance - was, d.cat, ev.kind); // 회사 장부(월말 노트북)
      } else st.company.trust = clamp(st.company.trust + d.by);
      changed++;
    } else if (d.kind === 'manager') {
      st.manager[d.key] = clamp(st.manager[d.key] + d.by);
      changed++;
    } else if (d.kind === 'xp') {
      st.manager.xp[d.skill] = (st.manager.xp[d.skill] ?? 0) + d.by;
      changed++;
    }
  }
  // 아이돌 유형: 연습 업무(area '실력')를 한 날. 대상 = 이 사건에서 값이 바뀐 멤버
  saveTakes?.();
  noteTraining(st, ev.kind, ev.deltas.flatMap((d) => ('member' in d ? [d.member] : [])), ev.day, R);
  if (ev.roll && ev.actors?.length) noteActivity(st, ev.kind, ev.actors, ev.roll, ev.day, R);
  for (const c of ev.contacts) {
    if (c.kind === 'mgr') {
      const rel = st.rel.mgr[c.member];
      if(rel&&st.opening?.flow==='fixed4'&&ev.contacts.some(v=>v.kind==='mgr'&&v.member===c.member)&&ev.deltas.some(v=>v.kind==='mgr'&&v.member===c.member&&v.by!==0))touch(rel,ev.day);
      if (rel) rel.lastContact[c.axis] = Math.max(rel.lastContact[c.axis], ev.day);
    } else {
      const rel = st.rel.pairs[pairKey(c.a, c.b)];
      if (rel) rel.lastContact[c.axis] = Math.max(rel.lastContact[c.axis], ev.day);
    }
  }
  for (const m of ev.memories) addMemory(st, ev.id, ev.day, m);
  if (ev.memories.length) syncMemNotes(st); // 수첩 관찰 노트(DEC-153 N4): 매니저에 대한 기억이 생긴 멤버의 노트
  for (const { owner, tags, targets } of ev.resolve ?? []) {
    resolveMemories(st, ev.day, (m) =>
      tags.includes(m.tag) && (!owner || m.owner === owner) && (!targets || targets.every((t) => m.targets.includes(t))),
    );
  }
  for (const r of ev.rivalry ?? []) st.rivalry.push({ from: r.from, to: r.to, day: ev.day, eventId: ev.id });
  reclassify(st, R);
  evaluateTags(st, ev.day, R);
  if (ev.log) st.log.push({ day: ev.day, minute: ev.minute, eventId: ev.id, text: ev.log });
  st.processed.push(ev.id);
  return { applied: true, changed };
}
