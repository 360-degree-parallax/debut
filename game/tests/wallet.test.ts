// DEC-139 계정 지갑: 출석(달력) · 지출 순서 · 기록 상한. 날짜는 화면이 넘기므로 시계 없이 시험.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { attendState, checkIn, grant, hasUnlock, newWallet, parseWallet, rewardOf, spendStory, storyTotal, unlock } from '../src/core/wallet';

const W = RULES.wallet;

describe('출석 체크', () => {
  it('하루에 한 번만 받는다', () => {
    const w = newWallet();
    const a = checkIn(w, '2026-12-03', W);
    expect(a).toEqual({ ok: true, reward: { story: W.dailyStory, chat: 0 } });
    expect(checkIn(w, '2026-12-03', W)).toEqual({ ok: false, why: 'already' });
    expect(w.story).toBe(W.dailyStory);
    expect(attendState(w, '2026-12-03', W).todayDone).toBe(true);
  });
  it('빠진 날은 채워 주지 않는다', () => {
    const w = newWallet();
    checkIn(w, '2026-12-03', W);
    checkIn(w, '2026-12-06', W);
    const v = attendState(w, '2026-12-06', W);
    expect(v.cells.filter((c) => c.checked).map((c) => c.day)).toEqual([3, 6]);
    expect(v.cells[3]!.missed && v.cells[4]!.missed).toBe(true); // 4 · 5일은 빠짐으로 남음
    expect(w.story).toBe(W.dailyStory * 2);
    // 지난 날짜로는 못 받음(시계를 되돌려도)
    expect(checkIn(w, '2026-12-04', W)).toEqual({ ok: false, why: 'past' });
  });
  it('달이 바뀌면 그 달 체크가 비고 재화는 남는다', () => {
    const w = newWallet();
    checkIn(w, '2026-11-30', W);
    expect(attendState(w, '2026-12-01', W).checkedCount).toBe(0);
    checkIn(w, '2026-12-01', W);
    expect(w.attend.days).toEqual([1]);
    expect(w.attend.month).toBe('2026-12');
    expect(w.story).toBe(W.dailyStory * 2 + W.lastDayStory); // 11월 30일은 마지막 날 보너스
  });
  it('마일스톤 · 마지막 날 보상', () => {
    expect(rewardOf(6, 31, W).story).toBe(W.dailyStory);
    for (const d of W.milestoneDays) expect(rewardOf(d, 31, W).story).toBe(W.dailyStory + W.milestoneStory);
    expect(rewardOf(31, 31, W).story).toBe(W.dailyStory + W.lastDayStory);
    expect(rewardOf(28, 28, W).story).toBe(W.dailyStory + W.milestoneStory + W.lastDayStory); // 2월은 겹침
    expect(rewardOf(28, 31, W).chat).toBe(W.milestoneChat);
    expect(rewardOf(27, 31, W).chat).toBe(0);
    const w = newWallet();
    checkIn(w, '2026-12-28', W);
    expect(w.chat).toBe(W.milestoneChat);
  });
  it('달력 모양: 날 수 · 첫 요일 · 연속 일수', () => {
    const w = newWallet();
    checkIn(w, '2026-12-01', W);
    checkIn(w, '2026-12-02', W);
    const v = attendState(w, '2026-12-03', W);
    expect(v.daysInMonth).toBe(31);
    expect(v.firstWeekday).toBe(2); // 2026-12-01은 화요일
    expect(v.streak).toBe(2); // 어제까지 이어짐
    expect(v.cells.find((c) => c.today)!.day).toBe(3);
    expect(attendState(w, '2026-12-05', W).streak).toBe(0); // 이틀 이상 건너뛰면 끊김
    expect(attendState(newWallet(), '2027-02-10', W).daysInMonth).toBe(28);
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
    expect(back.story).toBe(w.story);
    expect(parseWallet('깨진 글')).toEqual(newWallet());
    expect(parseWallet(null)).toEqual(newWallet());
  });
});

describe('상품 값', () => {
  it('대화권 묶음은 V5 표와 같다(총 장수)', () => {
    expect(W.chatPacks.map((p) => [p.price, p.amount + p.bonus])).toEqual([[3000, 40], [10000, 140], [30000, 440], [50000, 770]]);
  });
});
