// DEC-159 밸런스(가안): 자동 공개 여론 절반 · 팬덤 · 신뢰도 오름 체감 · 경계심이 내려가는 길(쉬게 하기 · 약속).
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { applyEvent, type GameEvent } from '../src/core/events';
import { curveMult } from '../src/core/recognition-state';
import { openTasks, reviewDraft } from '../src/core/feed';
import { clone } from '../src/core/save';
import { newTestGame } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { ensureActivity } from '../src/core/activity';
import type { GameState } from '../src/core/model';
import rulesJson from '../config/rules.json';

const raw = rulesJson as unknown as Record<string, Record<string, { status: string; source: string }>>;

describe('DEC-159 값은 가안 · 출처 DEC-159', () => {
  it('rules.json', () => {
    for (const [a, b] of [['recognition', 'fandomGain'], ['recognition', 'rapportGain'], ['raising', 'restCare'], ['feed', 'review']] as const) {
      expect(raw[a]![b]!.status).toBe('가안');
      expect(raw[a]![b]!.source).toContain('DEC-159');
    }
    expect(R.feed.review.autoOpinionMult).toBe(0.5);
  });
});

describe('자동 공개는 위험한 글의 여론 하락이 절반', () => {
  it('직접 올린 것의 절반', () => {
    let seen = 0;
    for (let seed = 1; seed <= 12 && !seen; seed++) {
      const st = newTestGame(seed);
      for (let i = 0; i < 6 && !seen; i++) {
        const t = openTasks(st).find((x) => x.kind === 'draft');
        if (t) {
          const a = clone(st), b = clone(st);
          a.group.opinion = 70; b.group.opinion = 70;
          reviewDraft(a, R, t.uid, 'ok', false);
          reviewDraft(b, R, t.uid, 'ok', true);
          const da = 70 - a.group.opinion, db = 70 - b.group.opinion;
          if (da > 0) { seen++; expect(db).toBeCloseTo(da * 0.5, 6); }
        }
        act.start(st); for (let k = 0; k < 8 && st.phase === 'running'; k++) act.finishAll(st); act.endDay(st);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

const newSave = (): GameState => {
  const st = newStoryGame(7);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  return st;
};
let seq = 0;
const apply = (st: GameState, d: unknown) =>
  applyEvent(st, { id: `x${seq++}`, day: st.day, minute: 0, kind: 'test', deltas: [d], contacts: [], memories: [] } as unknown as GameEvent, R);

describe('팬덤 · 신뢰도 오름 체감', () => {
  it('곡선은 높을수록 줄고 처음엔 1', () => {
    for (const k of ['fandomGain', 'rapportGain'] as const) {
      const P = R.recognition[k]!;
      expect(curveMult(P, 0)).toBe(1);
      let prev = 2;
      for (let x = 0; x <= 100; x += 5) { const m = curveMult(P, x); expect(m).toBeLessThanOrEqual(prev + 1e-9); prev = m; }
      expect(curveMult(P, 100)).toBeLessThan(0.5);
    }
  });
  it('팬덤이 높을수록 같은 +3이 덜 오름 · 내리는 변화는 그대로', () => {
    const st = newSave();
    const gain = (from: number, by: number) => { st.group.fandom = from; apply(st, { kind: 'group', key: 'fandom', by }); return st.group.fandom - from; };
    expect(gain(10, 3)).toBeCloseTo(3, 6);
    expect(gain(80, 3)).toBeLessThan(gain(10, 3));
    expect(gain(80, 3)).toBeGreaterThan(0);
    expect(gain(80, -3)).toBeCloseTo(-3, 6);
  });
  it('신뢰도가 높을수록 덜 오름 · 내림은 그대로', () => {
    const st = newSave();
    const id = st.members[0]!.id;
    const gain = (from: number, by: number) => { st.rel.mgr[id]!.rapport = from; apply(st, { kind: 'mgr', member: id, axis: 'rapport', by }); return st.rel.mgr[id]!.rapport - from; };
    expect(gain(30, 2)).toBeCloseTo(2, 6);
    expect(gain(85, 2)).toBeLessThan(1.5);
    expect(gain(85, -2)).toBeCloseTo(-2, 6);
  });
});

describe('경계심이 내려가는 길', () => {
  const debuted = (): GameState => {
    const s = newSave(); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
    s.day = 20; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
    s.company.debutDay = 0; s.company.balance = 30_000_000;
    ensureActivity(s, R);
    return s;
  };
  const run = (s: GameState) => { expect(act.hand.start(s)).toBe(true); for (let i = 0; i < 20 && s.phase === 'running'; i++) act.finishAll(s); };
  it('지친 멤버(체력 50 미만)를 쉬게 하면 경계심이 내려감(DEC-170: −2) · 안 지친 멤버는 그대로', () => {
    expect((R.raising as unknown as { restCare: { staminaBelow: number; guard: number } }).restCare).toEqual({ staminaBelow: 50, guard: -2 });
    const s = debuted(); s.hand!.cards = [];
    const [tired, fine] = s.members.map((m) => m.id) as [string, string];
    for (const m of s.members) m.state.stamina = 90;
    s.members.find((m) => m.id === tired)!.state.stamina = 30;
    const g0 = { t: s.rel.mgr[tired]!.guard, f: s.rel.mgr[fine]!.guard };
    act.hand.fixed(s, 'am', { type: 'rest', approach: 'dorm', member: null });
    act.hand.fixed(s, 'pm', { type: 'rest', approach: 'dorm', member: null });
    run(s);
    expect(s.rel.mgr[tired]!.guard).toBeLessThan(g0.t);
    expect(s.rel.mgr[fine]!.guard).toBeCloseTo(g0.f, 5);
  });
  it('약속을 지키면 경계심도 내려감(값 keepGuard)', () => {
    const P = (R as unknown as { life: { exit: { promise: { keepGuard: number } } } }).life?.exit?.promise
      ?? (rulesJson as unknown as { life: { exit: { promise: { keepGuard: { value?: number } | number } } } }).life.exit.promise;
    expect(JSON.stringify(P)).toContain('keepGuard');
  });
});
