// DEC-139 계정 지갑: 출석(달력) · 지출 순서 · 기록 상한. 날짜는 화면이 넘기므로 시계 없이 시험.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { attendState, buyPass, checkIn, chatTotal, claimPass, grant, hasUnlock, newWallet, parseWallet, passActive, passDaysLeft, passPrice, rewardOf, spendChat, spendStory, storyTotal, unlock } from '../src/core/wallet';
import { capDaily, declareAge, freeChatAllowed } from '../src/core/aichat';

const W = RULES.wallet;

describe('출석 체크(무상 대화권, DEC-145)', () => {
  it('하루에 한 번만 받는다', () => {
    const w = newWallet();
    const a = checkIn(w, '2026-12-03', W);
    expect(a).toEqual({ ok: true, reward: { chat: W.attendChat + W.streakChat[0]!, streak: W.streakChat[0] } });
    expect(checkIn(w, '2026-12-03', W)).toEqual({ ok: false, why: 'already' });
    expect(w.chatFree).toBe(W.attendChat + W.streakChat[0]!);
    expect([w.story, w.chat]).toEqual([0, 0]); // 스토리 재화 · 유상 대화권은 안 줌
    expect(attendState(w, '2026-12-03', W).todayDone).toBe(true);
  });
  it('빠진 날은 채워 주지 않는다', () => {
    const w = newWallet();
    checkIn(w, '2026-12-03', W);
    checkIn(w, '2026-12-06', W);
    const v = attendState(w, '2026-12-06', W);
    expect(v.cells.filter((c) => c.checked).map((c) => c.day)).toEqual([3, 6]);
    expect(v.cells[3]!.missed && v.cells[4]!.missed).toBe(true);
    expect(w.chatFree).toBe(W.attendChat * 2 + W.streakChat[0]! * 2);
    expect(checkIn(w, '2026-12-04', W)).toEqual({ ok: false, why: 'past' });
  });
  it('달이 바뀌면 그 달 체크가 비고 재화는 남는다', () => {
    const w = newWallet();
    checkIn(w, '2026-11-30', W);
    expect(attendState(w, '2026-12-01', W).checkedCount).toBe(0);
    checkIn(w, '2026-12-01', W);
    expect(w.attend.days).toEqual([1]);
    expect(w.attend.month).toBe('2026-12');
    expect(w.chatFree).toBe(W.attendChat * 2 + W.streakChat[0]! + W.streakChat[1]!);
  });
  it('마일스톤 날은 덤', () => {
    expect(rewardOf(6, 31, W).chat).toBe(W.attendChat);
    for (const d of W.milestoneDays) expect(rewardOf(d, 31, W).chat).toBe(W.attendChat + W.milestoneChat);
    expect(rewardOf(31, 31, W).chat).toBe(W.attendChat); // 마지막 날 보너스는 없어짐
    expect(W.milestoneDays).toEqual([7, 14, 21, 28]);
  });
  it('30일 개근 = 246장', () => {
    const w = newWallet();
    for (let d = 1; d <= 30; d++) checkIn(w, `2026-11-${String(d).padStart(2, '0')}`, W);
    expect(w.chatFree).toBe(246);
    expect(W.streakChat).toEqual([0, 1, 1, 2, 2]);
  });
  it('달력 모양: 날 수 · 첫 요일 · 연속 일수', () => {
    const w = newWallet();
    checkIn(w, '2026-12-01', W);
    checkIn(w, '2026-12-02', W);
    const v = attendState(w, '2026-12-03', W);
    expect(v.daysInMonth).toBe(31);
    expect(v.firstWeekday).toBe(2);
    expect(v.streak).toBe(2);
    expect(v.cells.find((c) => c.today)!.day).toBe(3);
    expect(attendState(w, '2026-12-05', W).streak).toBe(0);
    expect(attendState(newWallet(), '2027-02-10', W).daysInMonth).toBe(28);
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

describe('연속 출석 보너스(DEC-144)', () => {
  it('5일까지 오르고 그 뒤는 5일 값', async () => {
    const { newWallet, checkIn, streakBonus } = await import('../src/core/wallet');
    const { RULES } = await import('../src/core/config');
    const R = RULES.wallet;
    const t = R.streakChat;
    expect(streakBonus(0, R)).toBe(0);
    expect(streakBonus(5, R)).toBe(t[4]);
    expect(streakBonus(9, R)).toBe(t[4]);
    const w = newWallet();
    const got: number[] = [];
    for (let d = 1; d <= 7; d++) { const r = checkIn(w, `2026-12-${String(d).padStart(2, '0')}`, R); if (r.ok) got.push(r.reward.streak ?? 0); }
    expect(got).toEqual([t[0], t[1], t[2], t[3], t[4], t[4], t[4]]);
    const r = checkIn(w, '2026-12-09', R); // 하루 빠짐 → 다시 1일째
    expect(r.ok && r.reward.streak).toBe(t[0]);
  });
});
