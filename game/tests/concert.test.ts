// 13 콘서트 · 팬미팅: 계단 열림 · 판매율 경계 · 결산 손익 · 안 팔림 고르기 · 저장 왕복 · 흐름 불변.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import {
  applyConcert, baseSell, chooseRescue, ensureConcert, flopChoices, makePlan, missingFor, openTiers, ownedSongs, prepStartDay, sellThrough, setPlan,
  settleConcert, stageShares, stageSkew, type ConcertPlan,
} from '../src/core/concert';
import { ensureActivity } from '../src/core/activity';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { grantCostume, ownedCostumes, wearCount, type CostumeProduct } from '../src/core/costumes';
import type { GameState } from '../src/core/model';

const C = R.concert;
function game(): GameState {
  const s = newGame(5, F.memberIds, R, F);
  s.company.debutDay = 0; s.day = 400;
  s.group.fandom = 60; s.group.opinion = 50; s.group.popularity = 45;
  return s;
}
const PRODUCTS: CostumeProduct[] = [{ id: 'c1', member: game().members[0]!.id, approved: true, artMatched: true, price: 500000 }, { id: 'c2', member: 'T01', approved: true, artMatched: false }];
/** 이미 나온 컴백 하나(보유곡 title:100) */
const withSong = (s: GameState) => { s.team = { roles: {}, set: false, roleOpen: false, setDay: null, meeting: null, subTold: [], plans: [{ comeback: 100, day: 80, concept: 'x', title: 'a' as never, fit: 0, repeat: false, wanted: false, how: 'ceo' }] }; return s; };
const plan = (o: Partial<ConcertPlan> = {}): ConcertPlan => ({ tier: 1, kind: 'concert', day: 500, price: 'normal', setlist: [], ...o });

describe('계단 열림', () => {
  it('팬덤 55 · 문 중간이면 1단만 열림, 모자라면 까닭 id', () => {
    const s = game();
    expect(openTiers(s, R)).toEqual([1]);
    s.group.fandom = 54;
    expect(openTiers(s, R)).toEqual([]);
    expect(missingFor(s, R, 1)).toEqual(['fandom']);
    s.group.fandom = 60; s.group.popularity = 39;
    expect(missingFor(s, R, 1)).toEqual(['gate']);
  });
  it('2단은 1위 후보 1번, 3단은 첫 1위, 4단은 체급 중소 이상', () => {
    const s = game();
    s.group.fandom = 100; s.group.popularity = 90;
    expect(missingFor(s, R, 2)).toEqual(['nominee']);
    const a = ensureActivity(s, R, F)!;
    a.stats.nominees = 1;
    expect(openTiers(s, R)).toContain(2);
    expect(missingFor(s, R, 3)).toEqual(['win']);
    a.stats.wins = 1;
    expect(openTiers(s, R)).toContain(3);
    expect(missingFor(s, R, 4)).toEqual(['company']);
    s.company.tier = '중소';
    expect(openTiers(s, R)).toContain(4);
  });
  it('투어는 3단 이상 성공 + 해외 활동', () => {
    const s = game();
    s.group.fandom = 100; s.group.popularity = 90; s.company.tier = '중소';
    expect(missingFor(s, R, 5, { overseas: true })).toEqual(['success']);
    ensureConcert(s).history.push({ ...settleConcert(s, R, plan({ tier: 3 })), flop: false });
    expect(missingFor(s, R, 5)).toEqual(['overseas']);
    expect(missingFor(s, R, 5, { overseas: true })).toEqual([]);
  });
  it('데뷔 전에는 닫힘', () => {
    const s = game(); s.company.debutDay = null;
    expect(missingFor(s, R, 1)).toContain('debut');
  });
});

describe('판매율', () => {
  it('보통 값에 막 열렸을 때 0.6, 팬덤 · 여론 · 표값 · 라이벌 반영', () => {
    const s = game(); s.group.fandom = 55;
    expect(baseSell(s, R, plan())).toBeCloseTo(0.6);
    s.group.fandom = 65; expect(baseSell(s, R, plan())).toBeCloseTo(0.8);
    s.group.fandom = 55; s.group.opinion = 70;
    expect(baseSell(s, R, plan())).toBeCloseTo(0.7);
    s.group.opinion = 50;
    expect(baseSell(s, R, plan({ price: 'cheap' }))).toBeCloseTo(0.75);
    expect(baseSell(s, R, plan({ price: 'high' }))).toBeCloseTo(0.45);
    expect(baseSell(s, R, plan({ rival: true }))).toBeCloseTo(0.5);
  });
  it('0.2~1로 자름', () => {
    const s = game(); s.group.fandom = 100; s.group.opinion = 100;
    expect(baseSell(s, R, plan({ price: 'cheap' }))).toBe(1);
    s.group.fandom = 0; s.group.opinion = 0;
    expect(baseSell(s, R, plan({ price: 'high', rival: true }))).toBe(0.2);
  });
});

describe('결산', () => {
  it('1단 보통 값 0.6: 매출 420만 − 준비 400만 = +20만, 멤버 정산은 DEC-057 비율', () => {
    const s = game(); s.group.fandom = 55;
    const r = settleConcert(s, R, plan());
    expect(r.revenue).toBe(4200000);
    expect(r.cost.total).toBe(4000000);
    expect(r.cost.rent + r.cost.production + r.cost.labor).toBe(4000000);
    expect(r.profit).toBe(200000);
    expect(r.memberPool).toBe(Math.round(200000 * R.notebook.split.member));
    expect(r.companyNet).toBe(r.profit - r.memberPool);
    expect(Object.values(r.memberShares).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(r.flop).toBe(false);
    expect(r.fandom).toBe(1); expect(r.opinion).toBe(0); expect(r.stamina).toBe(-15);
  });
  it('손해면 멤버 정산 0', () => {
    const s = game(); s.group.fandom = 55;
    const r = settleConcert(s, R, plan({ price: 'high' }));
    expect(r.profit).toBeLessThan(0);
    expect(r.memberPool).toBe(0);
  });
  it('결과 표: 80% 이상 / 50~80% / 50% 미만 경계', () => {
    const s = game(); s.group.fandom = 65; // 0.8
    let r = settleConcert(s, R, plan());
    expect(r.goalLine).toBe(true); expect(r.opinion).toBe(2); expect(r.fandom).toBe(3);
    s.group.fandom = 64.9;
    r = settleConcert(s, R, plan());
    expect(r.goalLine).toBe(false); expect(r.opinion).toBe(0); expect(r.fandom).toBe(1);
    s.group.fandom = 50; // 0.5
    r = settleConcert(s, R, plan());
    expect(r.flop).toBe(false);
    s.group.fandom = 49.9;
    r = settleConcert(s, R, plan());
    expect(r.flop).toBe(true); expect(r.opinion).toBe(-2); expect(r.fandom).toBe(0);
    expect(r.delayUntil).toBe(500 + 3 * R.idol.monthDays);
  });
  it('팬미팅: 준비비 · 매출 ×0.4, 팬덤 ×1.5, 체력 −8, 5단은 불가', () => {
    const s = game(); s.group.fandom = 55;
    const r = settleConcert(s, R, plan({ kind: 'fanmeet' }));
    expect(r.cost.total).toBe(1600000);
    expect(r.revenue).toBe(Math.round(7000000 * 0.4 * 0.6));
    expect(r.fandom).toBe(1.5); expect(r.stamina).toBe(-8);
    s.group.fandom = 100; s.group.popularity = 90; s.company.tier = '중소';
    expect(makePlan(s, R, { tier: 5, kind: 'fanmeet', day: 600, price: 'normal' }, { overseas: true })).toEqual({ error: expect.any(String) });
  });
  it('투어는 도시 수만큼 준비비 · 매출', () => {
    const s = game();
    const r = settleConcert(s, R, plan({ tier: 5, cities: 3 }));
    expect(r.cost.total).toBe(3 * 30000000);
    expect(r.cities).toBe(3);
  });
});

describe('표가 안 팔림 고르기', () => {
  const flopGame = () => { const s = game(); s.group.fandom = 50; return s; };
  it('안 팔림일 때만 고를 수 있음', () => {
    expect(flopChoices(game(), R, plan())).toEqual([]);
    const s = flopGame();
    expect(flopChoices(s, R, plan({ day: 500 }))).toHaveLength(0);
    expect(flopChoices(s, R, plan({ price: 'high' })).map((c) => c.choice)).toEqual(['discount', 'invite', 'cancel']);
  });
  it('할인 +0.15 · 매출 ×0.85, 초대권 +0.1 · 여론 −1, 취소는 준비비 절반 손해 · 여론 −3', () => {
    const s = flopGame(); const base = plan({ price: 'high' });
    const b = baseSell(s, R, base); // 0.5 − 0.15 − 0.12... 
    expect(b).toBeLessThan(0.5);
    expect(sellThrough(s, R, { ...base, rescue: 'discount' })).toBeCloseTo(b + 0.15);
    const d = settleConcert(s, R, { ...base, rescue: 'discount' });
    expect(d.revenue).toBe(Math.round(7000000 * (b + 0.15) * 1.2 * 0.85));
    const iv = settleConcert(s, R, { ...base, rescue: 'invite' });
    expect(iv.sell).toBeCloseTo(b + 0.1);
    const x = settleConcert(s, R, { ...base, rescue: 'cancel' });
    expect(x.cancelled).toBe(true); expect(x.revenue).toBe(0); expect(x.profit).toBe(-2000000);
    expect(x.opinion).toBe(-3); expect(x.fandom).toBe(0); expect(x.delayUntil).not.toBeNull();
  });
  it('안 팔림이 아니면 고르기가 안 받아짐, 고른 것은 계획에 남음', () => {
    const s = game(); setPlan(s, plan());
    expect(chooseRescue(s, R, 'discount')).toBe(false);
    s.group.fandom = 50; s.concert!.plan = plan({ price: 'high' });
    expect(chooseRescue(s, R, 'invite')).toBe(true);
    expect(s.concert!.plan!.rescue).toBe('invite');
  });
  it('안 팔린 뒤 다음 계단은 3달 늦게 열림', () => {
    const s = game(); s.group.fandom = 100; s.group.popularity = 90;
    ensureActivity(s, R, F)!.stats.nominees = 1;
    const r = settleConcert(s, R, plan({ day: 400, price: 'high', rival: true, tier: 1 }));
    s.group.fandom = 50;
    const bad = { ...r, flop: true, delayUntil: s.day + 84 };
    ensureConcert(s).history.push(bad);
    s.group.fandom = 100;
    expect(missingFor(s, R, 2)).toContain('delay');
    s.day += 84;
    expect(missingFor(s, R, 2)).not.toContain('delay');
  });
});

describe('계획 · 세트리스트', () => {
  it('준비 주를 채운 날만, 닫힌 계단 · 없는 멤버 · 없는 의상은 거절', () => {
    const s = withSong(game());
    const one = [{ song: 'title:100', members: [s.members[0]!.id] }];
    expect(makePlan(s, R, { tier: 1, kind: 'concert', day: s.day + 13, price: 'normal', setlist: one })).toEqual({ error: 'day' });
    const ok = makePlan(s, R, { tier: 1, kind: 'concert', day: s.day + 14, price: 'normal', setlist: one });
    expect('plan' in ok && prepStartDay(R, ok.plan)).toBe(s.day);
    expect(makePlan(s, R, { tier: 2, kind: 'concert', day: s.day + 30, price: 'normal', setlist: one })).toEqual({ error: 'closed' });
    const base = { tier: 1, kind: 'concert' as const, day: s.day + 14, price: 'normal' as const };
    const ids = s.members.map((m) => m.id);
    const set = [{ song: 'title:100', members: ids }];
    expect(makePlan(s, R, base)).toEqual({ error: 'no_songs' });
    expect(makePlan(s, R, { ...base, setlist: [{ song: 'title:100', members: ['없음'] }] })).toEqual({ error: 'setlist' });
    expect(makePlan(s, R, { ...base, setlist: [{ song: '없는곡', members: ids }] })).toEqual({ error: 'setlist' }); // 보유곡만
    expect(makePlan(s, R, { ...base, setlist: set, costume: 'nope' }, { products: PRODUCTS })).toEqual({ error: 'costume' });
    expect(makePlan(s, R, { ...base, setlist: set, costume: 'c1' }, { products: PRODUCTS })).toEqual({ error: 'costume' }); // 안 가짐
    grantCostume(s, PRODUCTS, 'c1', 1); grantCostume(s, [{ ...PRODUCTS[1]!, artMatched: true }], 'c2', 1);
    expect(makePlan(s, R, { ...base, setlist: set, costume: 'c2' }, { products: PRODUCTS })).toEqual({ error: 'costume' }); // 승인 조건 미달
    expect('plan' in makePlan(s, R, { ...base, setlist: set, costume: 'c1' }, { products: PRODUCTS })).toBe(true);
    expect(makePlan(s, R, { ...base, setlist: set, costume: 'c1' })).toEqual({ error: 'costume' }); // 상품 데이터 없이는 의상 없음
  });
  it('보유곡: 나오지 않은 컴백 · 아무것도 없으면 빈 목록', () => {
    const s = game();
    expect(ownedSongs(s)).toEqual([]);
    withSong(s);
    expect(ownedSongs(s).map((x) => x.id)).toEqual(['title:100']);
    s.team!.plans[0]!.comeback = s.day + 5;
    expect(ownedSongs(s)).toEqual([]);
  });
  it('무대 몫 합 1 · 쏠림', () => {
    const s = game(); const ids = s.members.map((m) => m.id);
    const even = plan({ setlist: ids.map((id) => ({ song: 's', members: [id] })) });
    expect(Object.values(stageShares(s, even)).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(stageSkew(s, even)).toBeCloseTo(0);
    expect(stageSkew(s, plan({ setlist: [{ song: 's', members: [ids[0]!] }] }))).toBeCloseTo(1);
  });
});

describe('장부 반영 · 저장', () => {
  it('applyConcert는 한 번만, 잔고 · 팬덤 · 여론 · 체력 반영, 기록 남김', () => {
    const s = withSong(game()); s.group.fandom = 65;
    grantCostume(s, PRODUCTS, 'c1', 1);
    const ids = s.members.map((m) => m.id);
    const p = plan({ costume: 'c1', setlist: [{ song: 'title:100', members: ids.slice(0, 3) }] }); setPlan(s, p);
    const bal = s.company.balance, sta = s.members.map((m) => m.state.stamina);
    expect(applyConcert(s, R, p, { products: PRODUCTS })).toBe(true);
    expect(applyConcert(s, R, p, { products: PRODUCTS })).toBe(false);
    const h = s.concert!.history; expect(h).toHaveLength(1);
    expect(s.company.balance).toBe(bal + h[0]!.companyNet);
    expect(s.group.fandom).toBe(68); expect(s.group.opinion).toBe(52);
    s.members.forEach((m, i) => expect(m.state.stamina).toBe(Math.max(0, sta[i]! - 15)));
    expect(s.concert!.plan).toBeUndefined();
    expect(s.costumes!.worn.map(w => w.member)).toEqual([ids[0]]); // 전용 의상의 실제 출연자만
    expect(wearCount(s, ids[3]!, 'c1')).toBe(0);
  });
  it('저장 왕복', () => {
    const s = game(); s.group.fandom = 65; const p = plan(); setPlan(s, p); applyConcert(s, R, p);
    setPlan(s, plan({ tier: 2, day: 700 }));
    expect(deserialize(serialize(s)).concert).toEqual(s.concert);
  });
  it('계산 함수는 상태를 바꾸지 않음', () => {
    const s = game(); const before = JSON.stringify(s);
    openTiers(s, R); sellThrough(s, R, plan()); settleConcert(s, R, plan()); flopChoices(s, R, plan()); stageSkew(s, plan());
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('13 실제 좌석 · 의상값 · 적자 · 졸업 공연과 분리', () => {
  it('수입은 실제 팔린 좌석(정수) 기준', () => {
    const s = game(); s.group.fandom = 65;
    const r = settleConcert(s, R, plan());
    const t = C.tiers[0]!;
    expect(Number.isInteger(r.seatsSold)).toBe(true);
    expect(r.seats).toBe(t.seats);
    expect(r.seatsSold).toBe(Math.round(t.seats * r.sell));
    const mul = C.price.normal.revenue;
    expect(r.revenue).toBe(Math.round(r.seatsSold * (t.revenue / t.seats) * mul));
    const tour = settleConcert(s, R, plan({ tier: 5, cities: 3 }));
    expect(tour.seats).toBe(C.tiers[4]!.seats * 3);
  });
  it('의상값: 이미 낸 의상은 0, 못 낸 의상은 첫 결산에서 한 번만', () => {
    const s = withSong(game()); s.group.fandom = 65;
    const members = [{ song: 'title:100', members: [s.members[0]!.id] }];
    grantCostume(s, PRODUCTS, 'c1', 1); // billed
    const paid = settleConcert(s, R, plan({ costume: 'c1', setlist: members }));
    expect(paid.cost.costume).toBe(0);
    expect(paid.cost.total).toBe(settleConcert(s, R, plan({ setlist: members })).cost.total);
    s.costumes!.owned[0]!.billed = false;
    const due = settleConcert(s, R, plan({ costume: 'c1', setlist: members }));
    expect(due.cost.costume).toBe(500000);
    expect(due.cost.total).toBe(paid.cost.total + 500000);
    expect(due.profit).toBe(paid.profit - 500000);
    const bal = s.company.balance;
    applyConcert(s, R, plan({ costume: 'c1', setlist: members }), { products: PRODUCTS });
    expect(s.company.balance).toBe(bal + due.companyNet);
    expect(settleConcert(s, R, plan({ day: 900, costume: 'c1', setlist: members })).cost.costume).toBe(0); // 두 번째 공연엔 없음
  });
  it('적자를 그대로 장부에 반영(바닥 없음)', () => {
    const s = game(); s.group.fandom = 40; s.group.opinion = 30;
    const p = plan({ day: 777 });
    const r = settleConcert(s, R, p);
    expect(r.profit).toBeLessThan(0);
    expect(r.companyNet).toBe(r.profit);
    const bal = s.company.balance;
    applyConcert(s, R, p);
    expect(s.company.balance).toBe(bal + r.profit);
    expect(ownedCostumes(s)).toEqual([]);
  });
  it('졸업 공연 상태와 섞이지 않음', () => {
    const s = game(); s.group.fandom = 65;
    const gl = JSON.stringify(s.groupLevel ?? null);
    applyConcert(s, R, plan());
    expect(JSON.stringify(s.groupLevel ?? null)).toBe(gl);
    expect(Object.keys(s.concert!).sort()).toEqual(['history']);
  });
});
