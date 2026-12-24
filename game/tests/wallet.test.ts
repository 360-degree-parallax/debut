// DEC-139 계정 지갑: 지출 순서 · 기록 상한 · 해금. 날짜는 화면이 넘기므로 시계 없이 시험.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { chatTotal, grant, hasUnlock, newWallet, parseWallet, spendChat, spendStory, storyTotal, unlock } from '../src/core/wallet';
import { capDaily, declareAge, freeChatAllowed } from '../src/core/aichat';

const W = RULES.wallet;

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
describe('대화권 무상 · 유상(DEC-145)', () => {
  it('무상분을 먼저 쓰고 그다음 유상분', () => {
    const w = newWallet();
    grant(w, 'chatFree', 30, '출석', '2026-12-01', W);
    grant(w, 'chat', 100, '구매', '2026-12-01', W);
    expect(chatTotal(w)).toBe(130);
    expect(spendChat(w, 20, 'a', '2026-12-01', W)).toBe(true);
    expect([w.chatFree, w.chat]).toEqual([10, 100]);
    expect(spendChat(w, 50, 'b', '2026-12-01', W)).toBe(true);
    expect([w.chatFree, w.chat]).toEqual([0, 60]);
  });
  it('모자라면 아무것도 바꾸지 않는다', () => {
    const w = newWallet();
    grant(w, 'chatFree', 5, 'x', 'd', W);
    const before = JSON.stringify(w);
    expect(spendChat(w, 6, 'y', 'd', W)).toBe(false);
    expect(spendChat(w, 0, 'y', 'd', W)).toBe(false);
    expect(JSON.stringify(w)).toBe(before);
  });
});

describe('나이 문 · 관계 상한(DEC-146)', () => {
  const A = RULES.aiChat;
  it('나이를 밝히고 기준 이상일 때만 무료 대화', () => {
    const w = newWallet();
    expect(A.minAgeFreeChat).toBe(18);
    expect(freeChatAllowed(w, A)).toBe(false);
    expect(declareAge(w, 17)).toBe(true);
    expect(freeChatAllowed(w, A)).toBe(false);
    declareAge(w, 18);
    expect(freeChatAllowed(w, A)).toBe(true);
    expect(declareAge(w, -1) || declareAge(w, 1.5) || declareAge(w, 200) || declareAge(w, NaN)).toBe(false);
    expect(w.age).toBe(18);
    expect(parseWallet(JSON.stringify(w)).age).toBe(18);
  });
  it('capDaily: 남은 칸까지만', () => {
    expect(capDaily(0, 2, 3)).toBe(2);
    expect(capDaily(2, 2, 3)).toBe(1);
    expect(capDaily(3, 2, 3)).toBe(0);
    expect(capDaily(5, 2, 3)).toBe(0);
    expect(capDaily(0, -1, 3)).toBe(0);
    expect(capDaily(0, 2, 0)).toBe(0);
    expect(A.relationDailyCap).toBeGreaterThan(0);
  });
  it('저장 글: 나이가 되돌아온다', () => {
    const w = newWallet();
    declareAge(w, 20);
    expect(parseWallet(JSON.stringify(w)).age).toBe(20);
    expect(parseWallet(JSON.stringify({ ...w, version: 1 }))).toEqual(newWallet());
  });
});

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
    expect(back.chatFree).toBe(w.chatFree);
    expect(parseWallet('깨진 글')).toEqual(newWallet());
    expect(parseWallet(null)).toEqual(newWallet());
  });
});

describe('옛 저장(DEC-241)', () => {
  it('지운 칸(패스 · 출석)은 버리고, 산 정식판 · 해금 · 배속은 남는다', () => {
    const w = newWallet();
    unlock(w, 'full', '본편 구매 확인', 'd', W);
    w.speed = 3;
    const back = parseWallet(JSON.stringify({ ...w, pass: { until: '2027-01-01' }, attend: { count: 3, last: '2026-12-01' } }));
    expect(back).toEqual(w);
    expect(back).not.toHaveProperty('pass');
    expect(back).not.toHaveProperty('attend');
  });
});

describe('상품 값', () => {
  it('대화권 묶음은 V5 표와 같다(총 장수)', () => {
    expect(W.chatPacks.map((p) => [p.price, p.amount + p.bonus])).toEqual([[3000, 40], [10000, 140], [30000, 440], [50000, 770]]);
  });
});
