// 실시간 재화(DEC-147) 엔진 시험: 시간 지나 차기 · 최대치 · 튜토리얼 무료 · 쓰기/막힘 · 패스 최대치 · 광고 · 시계 거꾸로.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { adRefill, adsLeft, isTutorialDay, newVigor, parseVigor, settle, spendDay, vigorState } from '../src/core/vigor';

const R = { ...RULES.vigor, cap: 12, passCap: 18, energyRegenMinutes: 60 }; // 계산 시험은 고정 값으로(설정 값은 아래 시험에서 따로 확인)
const H = 3600000;
const T0 = 1_700_000_000_000;
const day = '2026-12-13';

describe('vigor 값', () => {
  it('가안 값이 DEC-147과 같다', () => {
    expect([R.cap, R.passCap, R.energyRegenMinutes, R.tutorialDays, R.adRefill, R.adPerDay]).toEqual([12, 18, 60, 7, 2, 3]);
  });
});

describe('차오름', () => {
  it('새 계정은 가득(12)으로 시작', () => {
    const v = newVigor(T0, R);
    expect(vigorState(v, T0, R)).toEqual({ value: 12, cap: 12, nextInMs: null, fullInMs: 0 });
    expect(vigorState(v, T0 + 100 * H, R).value).toBe(12);
  });
  it('1시간에 1씩, 59분이면 아직', () => {
    const v = newVigor(T0, R); v.value = 5;
    expect(vigorState(v, T0 + 59 * 60000, R).value).toBe(5);
    expect(vigorState(v, T0 + H, R).value).toBe(6);
    expect(vigorState(v, T0 + 3.5 * H, R)).toMatchObject({ value: 8, nextInMs: 0.5 * H });
  });
  it('다음 1 · 가득까지 남은 시간', () => {
    const v = newVigor(T0, R); v.value = 10;
    expect(vigorState(v, T0 + 0.25 * H, R)).toMatchObject({ nextInMs: 0.75 * H, fullInMs: 1.75 * H });
  });
  it('최대치를 넘어 차지 않는다', () => {
    const v = newVigor(T0, R); v.value = 11;
    expect(vigorState(v, T0 + 50 * H, R).value).toBe(12);
  });
  it('값을 쓴 뒤 남은 분은 이어 간다(settle)', () => {
    const v = newVigor(T0, R); v.value = 5;
    settle(v, T0 + 1.5 * H, R);
    expect(v.value).toBe(6);
    expect(vigorState(v, T0 + 2 * H, R).value).toBe(7);
  });
});

describe('하루 시작', () => {
  it('튜토리얼 날은 무료 · 값 그대로', () => {
    const v = newVigor(T0, R); v.value = 0;
    expect(spendDay(v, T0, R, false, true)).toEqual({ ok: true, free: true });
    expect(v.value).toBe(0);
  });
  it('튜토리얼 판정: 내부 날 0~6 무료, 7부터 비용', () => {
    expect(isTutorialDay(0, R)).toBe(true);
    expect(isTutorialDay(6, R)).toBe(true);
    expect(isTutorialDay(7, R)).toBe(false);
  });
  it('가득 12면 12일 쓰고 13번째에 막힌다', () => {
    const v = newVigor(T0, R);
    for (let i = 0; i < 12; i++) expect(spendDay(v, T0, R, false, false).ok).toBe(true);
    const r = spendDay(v, T0, R, false, false);
    expect(r).toMatchObject({ ok: false, nextInMs: H });
    expect(v.value).toBe(0);
  });
  it('1시간 뒤 다시 1 쓸 수 있다', () => {
    const v = newVigor(T0, R); v.value = 0; v.at = T0;
    expect(spendDay(v, T0 + 30 * 60000, R, false, false).ok).toBe(false);
    expect(spendDay(v, T0 + H, R, false, false).ok).toBe(true);
  });
  it('가득에서 쓰면 그때부터 1시간 센다', () => {
    const v = newVigor(T0, R);
    spendDay(v, T0 + 100 * H, R, false, false);
    expect(vigorState(v, T0 + 100.5 * H, R)).toMatchObject({ value: 11, nextInMs: 0.5 * H });
  });
});

describe('패스 최대치(18) · 넘친 몫', () => {
  it('패스 중에는 18까지 찬다', () => {
    const v = newVigor(T0, R);
    expect(vigorState(v, T0 + 20 * H, R, true)).toMatchObject({ value: 18, cap: 18, nextInMs: null });
    expect(vigorState(v, T0, R, true)).toMatchObject({ value: 12, cap: 18, nextInMs: H });
    v.value = 12; v.at = T0;
    expect(vigorState(v, T0 + 100 * H, R, true).value).toBe(18);
  });
  it('패스가 끝나도 넘친 몫은 남고, 12 아래로 내려올 때까지 차지 않는다', () => {
    const v = newVigor(T0, R); v.value = 17; v.at = T0;
    const s = vigorState(v, T0 + 50 * H, R, false);
    expect(s).toMatchObject({ value: 17, cap: 12, nextInMs: null });
    for (let i = 0; i < 5; i++) spendDay(v, T0 + 50 * H, R, false, false); // 17 → 12
    expect(vigorState(v, T0 + 80 * H, R, false).value).toBe(12);
    spendDay(v, T0 + 80 * H, R, false, false); // 11, 이때부터 다시 참
    expect(vigorState(v, T0 + 80.5 * H, R, false)).toMatchObject({ value: 11, nextInMs: 0.5 * H });
    expect(vigorState(v, T0 + 81 * H, R, false).value).toBe(12);
  });
});

describe('광고', () => {
  it('한 번 +2, 하루 3번까지, 다음 날 다시', () => {
    const v = newVigor(T0, R); v.value = 0; v.at = T0;
    for (let i = 0; i < 3; i++) expect(adRefill(v, T0, day, R)).toEqual({ ok: true, added: 2 });
    expect(v.value).toBe(6);
    expect(adsLeft(v, day, R)).toBe(0);
    expect(adRefill(v, T0, day, R)).toEqual({ ok: false, reason: 'limit' });
    expect(adsLeft(v, '2026-12-14', R)).toBe(3);
    expect(adRefill(v, T0, '2026-12-14', R)).toEqual({ ok: true, added: 2 });
    expect(v.adCount).toBe(1);
  });
  it('가득이면 거절하고 횟수를 쓰지 않는다 · 최대치를 넘겨 채우지 않는다', () => {
    const v = newVigor(T0, R);
    expect(adRefill(v, T0, day, R)).toEqual({ ok: false, reason: 'full' });
    expect(adsLeft(v, day, R)).toBe(3);
    v.value = 11; v.at = T0;
    expect(adRefill(v, T0, day, R)).toEqual({ ok: true, added: 1 });
    expect(v.value).toBe(12);
  });
});

describe('시계 거꾸로', () => {
  it('거꾸로 가면 차지 않고 음수도 없다', () => {
    const v = newVigor(T0, R); v.value = 5; v.at = T0;
    expect(vigorState(v, T0 - 10 * H, R)).toMatchObject({ value: 5, nextInMs: H });
  });
  it('settle이 기준 시각을 지금으로 당겨 오래 멈추지 않는다', () => {
    const v = newVigor(T0, R); v.value = 5; v.at = T0 + 10 * H; // 미래에 찍힌 값
    settle(v, T0, R);
    expect(v.at).toBe(T0);
    expect(vigorState(v, T0 + H, R).value).toBe(6);
  });
});

describe('저장 글', () => {
  it('없거나 깨졌으면 새 계정처럼', () => {
    expect(parseVigor(null, T0, R).value).toBe(12);
    expect(parseVigor('{x', T0, R).value).toBe(12);
    expect(parseVigor(JSON.stringify(newVigor(T0, R)), T0 + 1, R).at).toBe(T0);
  });
});

describe('설정 값(DEC-149)', () => {
  it('최대치 7 · 패스 10', () => {
    expect(RULES.vigor.cap).toBe(7);
    expect(RULES.vigor.passCap).toBe(14);
    expect(RULES.vigor.energyRegenMinutes).toBe(30);
  });
});
