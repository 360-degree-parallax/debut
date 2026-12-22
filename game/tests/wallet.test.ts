// DEC-139 계정 지갑: 출석(도장, DEC-187) · 지출 순서 · 기록 상한. 날짜는 화면이 넘기므로 시계 없이 시험.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { attendState, buyPass, checkIn, chatTotal, claimPass, grant, hasUnlock, newWallet, parseWallet, passActive, passDaysLeft, passPrice, stampReward, spendChat, spendStory, storyTotal, unlock } from '../src/core/wallet';
import { capDaily, declareAge, freeChatAllowed } from '../src/core/aichat';

const W = RULES.wallet;

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
describe('출석 도장(활력만, DEC-187)', () => {
  it('값: 1~6번째 활력 1, 7번째 합계 3', () => {
    expect(W.stampVigor).toEqual([1, 1, 1, 1, 1, 1, 3]);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 14, 15].map((n) => stampReward(n, W))).toEqual([1, 1, 1, 1, 1, 1, 3, 1, 3, 1]);
  });
  it('하루에 한 번만 받고 대화권 · 스토리 재화는 건드리지 않는다', () => {
    const w = newWallet();
    expect(checkIn(w, day(3), W)).toEqual({ ok: true, reward: { stamp: 1, vigor: 1 } });
    expect(checkIn(w, day(3), W)).toEqual({ ok: false, why: 'already' });
    expect([w.story, w.storyPaid, w.chat, w.chatFree]).toEqual([0, 0, 0, 0]);
    expect(attendState(w, day(3), W).todayDone).toBe(true);
    expect(w.attend).toEqual({ count: 1, last: day(3) });
  });
  it('빠진 날이 있어도 도장은 이어진다(진행을 지우지 않음)', () => {
    const w = newWallet();
    const got = [day(1), day(2), day(9), day(20), day(21)].map((d) => { const r = checkIn(w, d, W); return r.ok ? r.reward.stamp : 0; });
    expect(got).toEqual([1, 2, 3, 4, 5]);
    expect(w.attend.count).toBe(5);
    const v = attendState(w, day(25), W);
    expect(v.stamps).toBe(5);
    expect(v.todayDone).toBe(false);
    expect(v.today).toBe(6);
    expect(v.cells.map((c) => c.state)).toEqual(['done', 'done', 'done', 'done', 'done', 'today', 'next']);
  });
  it('월이 바뀌어도 도장은 이어진다', () => {
    const w = newWallet();
    checkIn(w, '2026-11-30', W);
    checkIn(w, '2026-12-01', W);
    expect(w.attend.count).toBe(2);
  });
  it('7번째는 활력 3(1 + 3이 아님), 그다음 날은 처음으로', () => {
    const w = newWallet();
    const vigor: number[] = [];
    for (let n = 1; n <= 8; n++) { const r = checkIn(w, day(n), W); if (r.ok) vigor.push(r.reward.vigor); }
    expect(vigor).toEqual([1, 1, 1, 1, 1, 1, 3, 1]);
    expect(vigor.slice(0, 7).reduce((a, b) => a + b)).toBe(9);
    const full = newWallet();
    for (let n = 1; n <= 7; n++) checkIn(full, day(n), W);
    const seventh = attendState(full, day(7), W);
    expect(seventh.stamps).toBe(7); // 7번째를 받은 날 판에는 일곱 칸이 다 찍힘
    expect(seventh.cells.every((c) => c.state === 'done')).toBe(true);
    const next = attendState(full, day(8), W);
    expect(next.stamps).toBe(0); // 다음 날은 새 판
    expect(next.cells.map((c) => c.state)).toEqual(['today', 'next', 'next', 'next', 'next', 'next', 'next']);
    expect(next.vigor).toBe(1);
  });
  it('시계가 거꾸로 가면 받을 수 없다', () => {
    const w = newWallet();
    checkIn(w, day(6), W);
    expect(checkIn(w, day(4), W)).toEqual({ ok: false, why: 'past' });
    expect(w.attend.count).toBe(1);
  });
  it('저장 글을 다시 읽어도 같고, 출석 칸이 없거나 깨져도 지갑은 남는다', () => {
    const w = newWallet();
    checkIn(w, day(1), W);
    w.chat = 7;
    expect(parseWallet(JSON.stringify(w)).attend).toEqual({ count: 1, last: day(1) });
    const old = JSON.parse(JSON.stringify(w));
    delete old.attend;
    expect(parseWallet(JSON.stringify(old)).chat).toBe(7);
    expect(parseWallet(JSON.stringify(old)).attend).toEqual({ count: 0, last: null });
    old.attend = { month: '2026-12', days: [1, 2], last: day(2), streak: 2 };
    expect(parseWallet(JSON.stringify(old)).attend).toEqual({ count: 0, last: null });
    old.attend = { count: -3, last: 5 };
    expect(parseWallet(JSON.stringify(old)).attend).toEqual({ count: 0, last: null });
  });
});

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

describe('매니저 패스(DEC-145)', () => {
  it('구매: 즉시 100장(무상) · 30일 · 산 날부터 하루 10장 한 번', () => {
    const w = newWallet();
    expect(passActive(w, '2026-12-13')).toBe(false);
    expect(claimPass(w, '2026-12-13', W)).toBe(0);
    expect(buyPass(w, '2026-12-13', W)).toEqual({ price: W.passPrice, launch: false });
    expect([w.chatFree, w.chat]).toEqual([W.passBuyChat, 0]);
    expect(claimPass(w, '2026-12-13', W)).toBe(W.passDailyChat);
    expect(claimPass(w, '2026-12-13', W)).toBe(0);
    expect(passDaysLeft(w, '2026-12-13')).toBe(W.passDays);
    expect(claimPass(w, '2026-12-14', W)).toBe(W.passDailyChat);
    expect(claimPass(w, '2026-12-14', W)).toBe(0);
    expect(w.chatFree).toBe(W.passBuyChat + 2 * W.passDailyChat);
    expect(passActive(w, '2027-01-11')).toBe(true); // 12-13 + 29일
    expect(passActive(w, '2027-01-12')).toBe(false);
    expect(claimPass(w, '2027-01-12', W)).toBe(0);
  });
  it('이용 중 또 사면 뒤로 이어 붙는다', () => {
    const w = newWallet();
    buyPass(w, '2026-12-13', W);
    buyPass(w, '2026-12-20', W);
    expect(w.pass.until).toBe('2027-02-10');
  });
  it('출시가: 출시일이 정해졌고 첫 달 안이고 계정당 한 번', () => {
    const w = newWallet();
    const R = { ...W, passLaunchDate: '2027-01-01' };
    expect(passPrice(w, '2026-12-31', R)).toBe(W.passPrice); // 출시 전
    expect(passPrice(w, '2027-01-15', W)).toBe(W.passPrice); // 출시일 null = 할인 없음
    expect(passPrice(w, '2027-01-15', R)).toBe(W.passLaunchPrice);
    expect(passPrice(w, '2027-01-30', R)).toBe(W.passLaunchPrice);
    expect(passPrice(w, '2027-01-31', R)).toBe(W.passPrice); // 30일 끝
    expect(buyPass(w, '2027-01-15', R)).toEqual({ price: W.passLaunchPrice, launch: true });
    expect(passPrice(w, '2027-01-20', R)).toBe(W.passPrice); // 이미 썼음
  });
  it('패스 대화권은 무상으로 셈(유상 칸은 그대로)', () => {
    const w = newWallet();
    buyPass(w, '2026-12-13', W);
    claimPass(w, '2026-12-14', W);
    expect(w.chat).toBe(0);
  });
  it('기본 값: 정가 9,800 · 출시가 6,800 · 출시일 꺼짐', () => {
    expect([W.passPrice, W.passLaunchPrice, W.passLaunchDate, W.passBuyChat, W.passDailyChat]).toEqual([9800, 6800, null, 100, 10]);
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
  it('저장 글: 패스 · 나이가 되돌아온다', () => {
    const w = newWallet();
    buyPass(w, '2026-12-13', W);
    const back = parseWallet(JSON.stringify(w));
    expect(back.pass).toEqual(w.pass);
    expect(back.chatFree).toBe(W.passBuyChat);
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
    checkIn(w, '2026-12-01', W);
    const back = parseWallet(JSON.stringify(w));
    expect(hasUnlock(back, 'speed')).toBe(true);
    expect(back.chatFree).toBe(w.chatFree);
    expect(parseWallet('깨진 글')).toEqual(newWallet());
    expect(parseWallet(null)).toEqual(newWallet());
  });
});

describe('상품 값', () => {
  it('대화권 묶음은 V5 표와 같다(총 장수)', () => {
    expect(W.chatPacks.map((p) => [p.price, p.amount + p.bonus])).toEqual([[3000, 40], [10000, 140], [30000, 440], [50000, 770]]);
  });
});
