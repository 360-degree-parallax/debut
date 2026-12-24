// DEC-139 계정 지갑: 지출 순서 · 기록 상한 · 해금. 날짜는 화면이 넘기므로 시계 없이 시험.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { grant, hasUnlock, newWallet, parseWallet, spendStory, storyTotal, unlock } from '../src/core/wallet';

const W = RULES.wallet;

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
describe('스토리 재화', () => {
  it('무료분을 먼저 쓰고 그다음 유료분', () => {
    const w = newWallet();
    grant(w, 'story', 30, '출석', '2026-12-01', W);
    grant(w, 'storyPaid', 100, '구매', '2026-12-01', W);
    expect(spendStory(w, 20, 'a', '2026-12-01', W)).toBe(true);
    expect([w.story, w.storyPaid]).toEqual([10, 100]);
    expect(spendStory(w, 50, 'b', '2026-12-01', W)).toBe(true);
    expect([w.story, w.storyPaid]).toEqual([0, 60]);
    expect(storyTotal(w)).toBe(60);
  });
  it('모자라면 아무것도 바꾸지 않는다', () => {
    const w = newWallet();
    grant(w, 'story', 5, 'x', 'd', W);
    const before = JSON.stringify(w);
    expect(spendStory(w, 6, 'y', 'd', W)).toBe(false);
    expect(spendStory(w, 0, 'y', 'd', W)).toBe(false);
    expect(spendStory(w, 1.5, 'y', 'd', W)).toBe(false);
    expect(JSON.stringify(w)).toBe(before);
  });
  it('기록은 마지막 상한 개만 남는다', () => {
    const w = newWallet();
    for (let i = 0; i < W.logMax + 20; i++) grant(w, 'story', 1, `n${i}`, '2026-12-01', W);
    expect(w.log.length).toBe(W.logMax);
    expect(w.log[w.log.length - 1]!.why).toBe(`n${W.logMax + 19}`);
  });
  it('영구 해금은 한 번만, 저장 글로 되돌아온다', () => {
    const w = newWallet();
    expect(unlock(w, 'speed', '시험', 'd', W)).toBe(true);
    expect(unlock(w, 'speed', '시험', 'd', W)).toBe(false);
    const back = parseWallet(JSON.stringify(w));
    expect(hasUnlock(back, 'speed')).toBe(true);
    expect(parseWallet('깨진 글')).toEqual(newWallet());
    expect(parseWallet(null)).toEqual(newWallet());
    expect(parseWallet(JSON.stringify({ ...w, version: 1 }))).toEqual(newWallet());
  });
});

describe('옛 저장(DEC-241 · 243)', () => {
  it('지운 칸(패스 · 출석 · 대화권 · 나이)은 버리고, 산 정식판 · 해금 · 배속은 남는다', () => {
    const w = newWallet();
    unlock(w, 'full', '본편 구매 확인', 'd', W);
    w.speed = 3;
    const back = parseWallet(JSON.stringify({ ...w, pass: { until: '2027-01-01' }, attend: { count: 3, last: '2026-12-01' }, chat: 100, chatFree: 5, age: 20 }));
    expect(back).toEqual(w);
    for (const k of ['pass', 'attend', 'chat', 'chatFree', 'age']) expect(back).not.toHaveProperty(k);
  });
});
