// DEC-164 경계심을 내리는 길 G1(믿음이 쌓이면 풀림) · G2(약속 지킴) · G5(마음 여는 장면). balance-plan.md §7.
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import { RULES as R } from '../src/core/config';
import { applyEvent } from '../src/core/events';
import { thawGuardWeekly } from '../src/core/relations';
import { LINK, lkDraw, lkReply, lkSync, openUpEvents, setOpenUp, test as lkTest, type OpenUpData } from '../src/core/link-events';
import { ensureChat } from '../src/core/chat';
import type { GameState } from '../src/core/model';
import { act, newStoryGame } from '../src/game';
import openUpJson from '../data/open-up.json';

const started = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  act.t4.next(st);
  act.t4.done(st, false);
  act.t4.nameGroup(st, '온새미');
  act.t4.done(st, false);
  return st;
};
const raw = rulesJson as unknown as { relations: Record<string, { value: Record<string, number>; status: string; source: string }> };

describe('값 · 출처', () => {
  it('G1 · G5는 가안 · DEC-164', () => {
    expect(raw.relations.guardThaw!.value).toEqual({ days: 21, step: 1, floor: 20 });
    expect(raw.relations.openUp!.value).toEqual({ rapport: 60, guardMin: 45, quietDays: 14, good: -12 });
    for (const k of ['guardThaw', 'openUp']) {
      expect(raw.relations[k]!.status).toBe('가안');
      expect(raw.relations[k]!.source).toContain('DEC-164');
    }
  });
  it('G2: 약속 지킴 경계 −2 (DEC-164)', () => {
    const p = (rulesJson as any).notebook.personalSettlement.value.casting.response.promise;
    expect(p.keep.guard).toBe(-2);
    expect(JSON.stringify((rulesJson as any).notebook.personalSettlement.source)).toContain('DEC-164');
  });
});

describe('G1 믿음이 쌓이면 풀림', () => {
  // 규칙 동작만 보려고 값을 고정(7일 · −2 · 바닥 20). 실제 값은 rules.json(위 「값 · 출처」 시험).
  const RT = { ...R, guardThaw: { days: 7, step: 2, floor: 20 } } as typeof R;
  const setup = () => {
    const st = started();
    const rel = st.rel.mgr['T01']!;
    rel.rapport = 70; rel.guard = 50; rel.high = { rapport: true, chemi: false };
    st.day = 14;
    return { st, rel };
  };
  it('신뢰 높음 + 최근 경계 상승 없음 → 주마다 −2', () => {
    const { st, rel } = setup();
    thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(48);
    st.day = 21; thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(46);
  });
  it('주가 바뀌는 날(7의 배수)이 아니면 안 내려감', () => {
    const { st, rel } = setup();
    st.day = 15; thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(50);
  });
  it('신뢰가 높음이 아니면 안 내려감', () => {
    const { st, rel } = setup();
    rel.high = { rapport: false, chemi: true };
    thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(50);
  });
  it('최근 7일 안에 경계가 오르면 안 내려가고, 7일이 지나면 다시 내려감', () => {
    const { st, rel } = setup();
    applyEvent(st, { id: 'x:up', day: 10, minute: 0, kind: 'cover', deltas: [{ kind: 'mgr', member: 'T01', axis: 'guard', by: 5 }], contacts: [], memories: [] }, R);
    expect(rel.guardUpDay).toBe(10);
    expect(rel.guard).toBe(55);
    thawGuardWeekly(st, RT); // 14 - 10 = 4일
    expect(rel.guard).toBe(55);
    st.day = 21; thawGuardWeekly(st, RT); // 11일
    expect(rel.guard).toBe(53);
  });
  it('경계가 내려간 일은 상승으로 안 침', () => {
    const { st, rel } = setup();
    applyEvent(st, { id: 'x:down', day: 13, minute: 0, kind: 'rest', deltas: [{ kind: 'mgr', member: 'T01', axis: 'guard', by: -1 }], contacts: [], memories: [] }, R);
    expect(rel.guardUpDay).toBeUndefined();
    thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(47);
  });
  it('floor 20 아래로는 안 내려감', () => {
    const { st, rel } = setup();
    rel.guard = 21; thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(20);
    st.day = 21; thawGuardWeekly(st, RT);
    expect(rel.guard).toBe(20);
  });
});

const FAKE: OpenUpData = Object.fromEntries(['T01', 'T02', 'T03', 'T20'].map((id) => [id, {
  title: id, lines: [[id, '시험 글']], good: { label: '들어 준다', lines: [[id, '고마워요']] }, bad: { label: '넘긴다', lines: [[id, '아니에요']] },
}]));

describe('G5 마음 여는 장면', () => {
  it('data/open-up.json은 4명 칸 · 자리글 · _todo codex → 장면이 하나도 안 만들어짐', () => {
    const d = openUpJson as unknown as Record<string, unknown>;
    expect(d['_todo']).toBe('codex');
    for (const id of ['T01', 'T02', 'T03', 'T20']) expect(d[id]).toBeTruthy();
    expect(openUpEvents(d as OpenUpData)).toHaveLength(0);
    expect(LINK.events.some((e) => e.id.startsWith('openup_'))).toBe(false);
  });
  it('글이 한 줄이라도 자리글이면 그 멤버는 안 만들어짐', () => {
    const half = structuredClone(FAKE) as any;
    half['T02'].bad.lines = [['T02', '(자리글)']];
    expect(openUpEvents(half).map((e) => e.id).sort()).toEqual(['openup_T01', 'openup_T03', 'openup_T20']);
  });

  const ready = () => {
    const st = started();
    st.day = 30;
    const rel = st.rel.mgr['T01']!;
    rel.rapport = 62; rel.guard = 50;
    return { st, rel };
  };
  it('조건: 신뢰 60 · 경계 45 · 최근 14일 경계 상승 없음', () => {
    setOpenUp(FAKE);
    try {
      const { st, rel } = ready();
      expect(lkTest(st, R, 'openup:T01')).toBe(true);
      rel.rapport = 59; expect(lkTest(st, R, 'openup:T01')).toBe(false);
      rel.rapport = 60; rel.guard = 44; expect(lkTest(st, R, 'openup:T01')).toBe(false);
      rel.guard = 45; expect(lkTest(st, R, 'openup:T01')).toBe(true);
      rel.guardUpDay = 20; expect(lkTest(st, R, 'openup:T01')).toBe(false); // 10일 전
      rel.guardUpDay = 16; expect(lkTest(st, R, 'openup:T01')).toBe(true); // 14일 전
    } finally { setOpenUp(openUpJson as unknown as OpenUpData); }
  });
  const open = (st: GameState) => {
    for (let k = 0; k < 40; k++) {
      st.day += 1; st.minute = 9 * 60; st.phase = 'morning';
      lkDraw(st, R, 'morning');
      const t = ensureChat(st).threads.find((x) => x.tpl === 'lk:openup_T01:talk');
      if (t) return t;
    }
    return undefined;
  };
  it('열린 뒤 「받아 줌」 = 경계 −12, 한 번만 열림', () => {
    setOpenUp(FAKE);
    try {
      const { st, rel } = ready();
      const t = open(st);
      expect(t, '장면이 열려야 함').toBeTruthy();
      expect(lkReply(st, t!, 'good', R)).toBe(true);
      expect(rel.guard).toBe(38);
      expect(rel.guardUpDay).toBeUndefined();
      lkSync(st, R);
      expect(st.link!.ev['openup_T01']!.done).toBe(true);
      st.rel.mgr['T01']!.guard = 50;
      expect(open(st)).toBe(t); // 이미 본 장면 — 새 대화가 또 생기지 않음
      expect(ensureChat(st).threads.filter((x) => x.tpl === 'lk:openup_T01:talk')).toHaveLength(1);
    } finally { setOpenUp(openUpJson as unknown as OpenUpData); }
  });
  it('「그렇지 못함」 = 변화 없음', () => {
    setOpenUp(FAKE);
    try {
      const { st, rel } = ready();
      const t = open(st)!;
      const before = rel.guard;
      expect(lkReply(st, t, 'bad', R)).toBe(true);
      expect(rel.guard).toBe(before);
    } finally { setOpenUp(openUpJson as unknown as OpenUpData); }
  });
  it('자리글이면 조건이 맞아도 안 열림', () => {
    const { st } = ready();
    expect(open(st)).toBeUndefined();
  });
});
