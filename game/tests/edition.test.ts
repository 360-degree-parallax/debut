// 첫 출시 유료판(DEC-189 · 190): 무료 구간 경계 · 소유 · 배속 · 구매 화면 신호.
import {answerStories} from './answer-stories';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { canChooseSpeed, freeWeeks, FULL_EDITION, needsPurchase, owned, resumeWeek, salePrice } from '../src/core/edition';
import { ensureHand } from '../src/core/hand';
import { serialize, deserialize } from '../src/core/save';
import { draft } from '../src/core/studio';
import { confirmWeek } from '../src/core/week-plan';
import { runWeekdays } from '../src/core/week-auto';
import { newWallet, unlock } from '../src/core/wallet';

const rel = R.release;
const free = { ...rel, mode: 'free' as const };
const full = () => { const w = newWallet(); unlock(w, FULL_EDITION, '시험', '2026-12-22', R.wallet); return w; };

/** 확정한 평일 일정이 있는 판(월요일 day). */
function planned(day: number, seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획');
  act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true);
  act.t4.nameGroup(s, '테스트');
  act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.checkpoint.done = true;
  if (s.opening) s.opening.step = R.opening.checkpoints.length - 1;
  ensureHand(s, R);
  expect(confirmWeek(s, draft(s, R), R)).toBeTruthy();
  return s;
}

/** 화면 쪽 모듈을 새로 불러옴(계정 저장 캐시를 비움). */
async function ui(search = '') {
  vi.resetModules();
  vi.stubGlobal('location', { search, hash: '', hostname: 'localhost' });
  return {
    wallet: await import('../src/ui/wallet-store'),
    edition: await import('../src/ui/edition-store'),
  };
}
afterEach(() => vi.unstubAllGlobals());

describe('유료판 규칙', () => {
  it('값: 무료 구간 끝 = 둘째 월말 평가 날(DEC-359), 정가 12,800 · 출시 9,800', () => {
    expect(rel.mode).toBe('paid');
    expect(rel.freeThroughDay).toBe(R.opening.checkpoints[1]!.day);
    expect(rel.price).toBe(12800);
    expect(salePrice(rel)).toBe(9800);
    expect(salePrice({ ...rel, launchActive: false })).toBe(12800);
  });
  it('무료 8주 · 전체 108주(가안), 이어 할 주차는 저장에서', () => {
    expect(freeWeeks(rel)).toBe(8);
    expect(rel.totalWeeks).toBe(108);
    expect(resumeWeek({ day: 55, phase: 'night' })).toBe(9);
    expect(resumeWeek({ day: 56, phase: 'morning' })).toBe(9);
    expect(resumeWeek({ day: 9, phase: 'morning' })).toBe(2);
  });
  it('day 55는 무료, day 56부터 구매 필요, 산 계정은 통과', () => {
    const w = newWallet();
    expect(needsPurchase(55, w, rel)).toBe(false);
    expect(needsPurchase(56, w, rel)).toBe(true);
    expect(needsPurchase(100, w, rel)).toBe(true);
    expect(owned(full())).toBe(true);
    expect(needsPurchase(56, full(), rel)).toBe(false);
    expect(needsPurchase(56, w, free)).toBe(false);
  });
  it('배속: 유료판은 누구나, 무료판은 영구 해금만', () => {
    expect(canChooseSpeed(newWallet(), rel, R.wallet)).toBe(true);
    expect(canChooseSpeed(newWallet(), free, R.wallet)).toBe(false);
    const w = newWallet(); w.unlocks.push(R.wallet.speedUnlock.id);
    expect(canChooseSpeed(w, free, R.wallet)).toBe(true);
  });
  it('여러 날 이어 가기는 경계에서 멈추고 넘어가지 않음', () => {
    const s = planned(21);
    const r = runWeekdays(s, R, {
      start: (x) => act.start(x),
      finish: (x) => { act.finishAll(x); },
      endDay: (x) => { if (needsPurchase(x.day + 1, newWallet(), { ...rel, freeThroughDay: 22 })) return false; act.endDay(x); return true; },
    });
    expect(s.day).toBeLessThanOrEqual(22);
    if (s.day === 22 && s.phase === 'night') expect(r.stop).toBe('gate');
  });
});

describe('유료판 화면 저장', () => {
  it('무료 구간은 막지 않고, 뒤 다음 날만 막음. 시험판 이어 하기 뒤에는 통과', async () => {
    const { edition, wallet } = await ui();
    for (const day of [7, 21, 28, 55]) expect(edition.tryStartDay(day)).toBe(true);
    expect(edition.isBlocked()).toBe(false);
    expect(edition.tryStartDay(56)).toBe(false);
    expect(edition.isBlocked()).toBe(true);
    edition.closeBlocked();
    expect(edition.isBlocked()).toBe(false);
    expect(edition.tryStartDay(56)).toBe(false); // 나중에 → 다시 시작하면 다시 막힘
    edition.grantTrial();
    expect(wallet.getWallet().unlocks).toContain(FULL_EDITION);
    expect(edition.tryStartDay(56)).toBe(true);
    expect(edition.tryStartDay(200)).toBe(true);
  });
  it('무료 마지막 날의 월말 평가를 닫은 직후 안 산 계정에는 구매 화면을 먼저 보여 줌', async () => {
    const { edition } = await ui();
    edition.offerPurchase();
    expect(edition.isBlocked()).toBe(true);
  });
  it('이미 경계를 넘은 저장: 그날 업무는 진행되고 다음 날에서 멈춤. 저장은 그대로', async () => {
    const { edition } = await ui();
    const pending = planned(56);
    expect(act.week.run(pending, (d) => edition.tryStartDay(d)).stop).toBe('choice');
    expect(edition.isBlocked()).toBe(false);
    const s = planned(56, 2); // Use an uninterrupted day so the run reaches the purchase check.
    act.week.run(s, (d) => edition.tryStartDay(d));
    answerStories(s); // 이야기 LINK에 답한 뒤 구매 확인에 닿는다
    act.week.run(s, (d) => edition.tryStartDay(d));
    expect(s.day).toBe(56);
    expect(edition.isBlocked()).toBe(true);
    expect(deserialize(serialize(s)).day).toBe(56);
  });
  it('무료판(free)은 구매 경계가 없음', async () => {
    const { edition } = await ui('?edition=free');
    expect(edition.paidMode()).toBe(false);
    expect(edition.tryStartDay(56)).toBe(true);
    expect(edition.isBlocked()).toBe(false);
  });
  it('자동 검사 브라우저는 안 막고, ?editiongate를 붙이면 막음', async () => {
    vi.stubGlobal('navigator', { webdriver: true });
    expect((await ui()).edition.purchaseNeeded(56)).toBe(false);
    expect((await ui('?editiongate')).edition.purchaseNeeded(56)).toBe(true);
  });
  it('공개 주소의 배포 빌드에서는 개발용 주소 값을 무시', async () => {
    vi.resetModules();
    vi.stubEnv('DEV', false);
    vi.stubGlobal('location', { search: '?edition=free', hash: '', hostname: 'example.github.io' });
    expect((await import('../src/ui/edition-store')).paidMode()).toBe(true);
    vi.unstubAllEnvs();
  });
});

describe('무료 8주의 끝(평가 결과까지)', () => {
  it('평가 날 저장을 다시 열어도 결과가 남고, 다음 주만 구매가 필요하다', () => {
    const s = planned(49), w = newWallet();
    s.day = rel.freeThroughDay; s.checkpoint.done = true;
    const back = deserialize(serialize(s));
    expect(back.day).toBe(55);
    expect(back.checkpoint).toEqual(s.checkpoint);
    expect(needsPurchase(back.day, w, rel)).toBe(false);
    expect(needsPurchase(back.day + 1, w, rel)).toBe(true);
    expect(needsPurchase(back.day + 1, full(), rel)).toBe(false);
  });
});
