// DEC-132 인지도 문 늦추기: 인기가 오르는 양이 인기가 높을수록 줄어듦(rules.recognition.postDebutGain). 데뷔 평가 기준(26)까지는 그대로.
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import { RULES as R } from '../src/core/config';
import { applyEvent, type GameEvent } from '../src/core/events';
import type { GameState } from '../src/core/model';
import { popGainMult } from '../src/core/recognition-state';
import { act, newStoryGame } from '../src/game';

const newSave = (): GameState => {
  const st = newStoryGame(7);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
let seq = 0;
const gain = (st: GameState, from: number, by: number): number => {
  st.group.popularity = from;
  const ev = { id: `t${seq++}`, day: st.day, minute: 0, kind: 'test', deltas: [{ kind: 'group', key: 'popularity', by }], contacts: [], memories: [] } as unknown as GameEvent;
  applyEvent(st, ev, R);
  return st.group.popularity - from;
};

describe('DEC-132 인기 오름 체감', () => {
  const P = R.recognition.postDebutGain;
  it('값이 rules에 있고 가안 · 출처 DEC-132', () => {
    expect(P.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < P.length; i++) expect(P[i]!.at).toBeGreaterThan(P[i - 1]!.at); // at 오름차순
    const raw = (rulesJson as unknown as { recognition: { postDebutGain: { status: string; source: string } } }).recognition.postDebutGain;
    expect(raw.status).toBe('가안');
    expect(raw.source).toContain('DEC-132');
    for (const p of P) { expect(p.mult).toBeGreaterThan(0); expect(p.mult).toBeLessThanOrEqual(1); }
  });
  it('데뷔 평가 인기 기준(26)까지는 배수 1 — 그 앞 속도 불변', () => {
    const goal = R.opening.debutStage.popularity;
    for (const x of [0, 10, goal]) expect(popGainMult(R, x)).toBe(1);
  });
  it('인기가 높을수록 배수가 줄어듦(단조 감소 · 문 값에서도)', () => {
    let prev = 2;
    for (let x = 0; x <= 100; x += 2) { const m = popGainMult(R, x); expect(m).toBeLessThanOrEqual(prev + 1e-9); prev = m; }
    const at = (id: string) => R.recognition.gates.find((g) => g.id === id)!.at;
    expect(popGainMult(R, at('mid'))).toBeLessThan(1);
    expect(popGainMult(R, at('high'))).toBeLessThan(popGainMult(R, at('mid')));
    expect(popGainMult(R, 100)).toBeLessThan(0.5);
  });
  it('점 사이는 직선으로 이음', () => {
    const a = P[2]!, b = P[3]!;
    expect(popGainMult(R, (a.at + b.at) / 2)).toBeCloseTo((a.mult + b.mult) / 2, 6);
  });
  it('사건으로 오르는 양이 지금 인기에 따라 줄어듦', () => {
    const st = newSave();
    const low = gain(st, 10, 3), mid = gain(st, 45, 3), high = gain(st, 70, 3);
    expect(low).toBeCloseTo(3, 6);
    expect(mid).toBeLessThan(low);
    expect(high).toBeLessThan(mid);
    expect(high).toBeGreaterThan(0);
  });
  it('데뷔 평가 기준 아래에서는 데뷔 전 · 후 모두 그대로, 내리는 변화는 안 줄임', () => {
    const st = newSave();
    expect(gain(st, 20, 2)).toBeCloseTo(2, 6); // 데뷔 전
    st.company.debutDay = 0;
    expect(gain(st, 20, 2)).toBeCloseTo(2, 6); // 데뷔 뒤
    expect(gain(st, 70, -4)).toBeCloseTo(-4, 6); // 내림은 그대로
  });
});
