// 26 의상 컬렉션: 실제 의상 id(승인 상품) + 무대 당일 착용 정보가 있을 때만 · 앨범 보드 outfit 글로는 보유 · 착용 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import {
  completedSets, eligibleProducts, ensureCostumes, grantCostume, isCostume, ownedCostumes, recordWear, setComplete, unbilledCost, wearCount,
  type CostumeProduct,
} from '../src/core/costumes';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { shownCostumes } from '../src/ui/costume-guard';
import { visuals } from '../src/core/album-board';

const game = () => newGame(7, F.memberIds, R, F);
const P = (id: string, o: Partial<CostumeProduct> = {}): CostumeProduct => ({ id, member: game().members[0]!.id, approved: true, artMatched: true, ...o });
const PRODUCTS = [P('c1'), P('c2', { price: 300000 }), P('x1', { approved: false }), P('x2', { artMatched: false })];

describe('실제 의상 id', () => {
  it('지금은 승인 상품이 없어 보유는 빈 목록, 앨범 보드 visual이 있어도 의상이 되지 않음', () => {
    const s = game();
    expect(shownCostumes()).toEqual([]);
    expect(ownedCostumes(s)).toEqual([]);
    s.team = { roles: {}, set: false, roleOpen: false, setDay: null, meeting: null, subTold: [], plans: [{ comeback: 30, day: 1, concept: 'x', title: 'a' as never, fit: 0, repeat: false, wanted: false, how: 'ceo', album: { name: 'n', theme: 't', visual: visuals[0]!.visual, sound: 's' } }] };
    expect(ownedCostumes(s)).toEqual([]);
    expect(isCostume(`stage:${visuals[0]!.visual}`, shownCostumes())).toBe(false);
  });
  it('costume-guard와 같은 조건(approved && artMatched)만 인정', () => {
    expect(eligibleProducts(PRODUCTS).map((p) => p.id)).toEqual(['c1', 'c2']);
    expect(eligibleProducts(PRODUCTS)).toEqual(shownCostumes(PRODUCTS));
    const s = game();
    expect(grantCostume(s, PRODUCTS, 'x1', 1)).toBe(false);
    expect(grantCostume(s, PRODUCTS, 'x2', 1)).toBe(false);
    expect(grantCostume(s, PRODUCTS, 'nope', 1)).toBe(false);
    expect(grantCostume(s, PRODUCTS, 'c1', 1)).toBe(true);
    expect(grantCostume(s, PRODUCTS, 'c1', 2)).toBe(false);
    expect(ownedCostumes(s)).toEqual(['c1']);
  });
});

describe('착용 기록', () => {
  const ready = () => { const s = game(); s.day = 50; grantCostume(s, PRODUCTS, 'c1', 1); return s; };
  it('같은 기록은 한 번만, 없는 의상 · 안 가진 의상 · 없는 멤버 · 미래 날 · 이상한 무대는 거절', () => {
    const s = ready(); const m = s.members[0]!.id;
    const e = { day: 3, member: m, costume: 'c1', stage: 'show' as const };
    expect(recordWear(s, R, e, PRODUCTS)).toBe(true);
    expect(recordWear(s, R, e, PRODUCTS)).toBe(false);
    expect(wearCount(s, m, 'c1')).toBe(1);
    expect(recordWear(s, R, { ...e, costume: 'nope' }, PRODUCTS)).toBe(false);
    expect(recordWear(s, R, { ...e, costume: 'c2' }, PRODUCTS)).toBe(false); // 승인 상품이지만 안 가짐
    expect(recordWear(s, R, { ...e, member: '없음' }, PRODUCTS)).toBe(false);
    expect(recordWear(s, R, { ...e, day: 51 }, PRODUCTS)).toBe(false);
    expect(recordWear(s, R, { ...e, day: 4.5 }, PRODUCTS)).toBe(false);
    expect(recordWear(s, R, { ...e, stage: 'x' as never }, PRODUCTS)).toBe(false);
    expect(recordWear(s, R, e, [])).toBe(false); // 상품 데이터 없이는 기록 없음
  });
  it('각자 전용 상품을 입어야 한 세트로 인정하며 타인 착용과 승인 취소를 제외한다', () => {
    const s = game();
    const catalog = s.members.map(m => P('look-' + m.id, { member: m.id, setId: 'tour' }));
    for (const item of catalog) {
      expect(setComplete(s, R, 'tour', catalog)).toBe(false);
      grantCostume(s, catalog, item.id, 0);
      const e = { day: 0, member: item.member, costume: item.id, stage: 'concert' as const };
      expect(recordWear(s, R, {...e, member: s.members.find(m => m.id !== item.member)!.id}, catalog)).toBe(false);
      expect(recordWear(s, R, e, catalog)).toBe(true);
    }
    expect(completedSets(deserialize(serialize(s)), R, catalog)).toEqual(['tour']);
    catalog[0]!.artMatched = false;
    expect(completedSets(s, R, catalog)).toEqual([]);
    catalog[0]!.artMatched = true;
    catalog[0]!.setId = 'other';
    expect(completedSets(s, R, catalog)).toEqual([]);
  });
  it('상한을 넘으면 오래된 것부터 접어 횟수만 남기고, 총 횟수는 그대로', () => {
    const s = ready(); s.day = 1000; const m = s.members[0]!.id; const cap = R.costumes.logCap;
    for (let d = 1; d <= cap + 1; d++) recordWear(s, R, { day: d, member: m, costume: 'c1', stage: 'show' }, PRODUCTS);
    const c = s.costumes!;
    expect(c.worn.length).toBe(R.costumes.foldKeep);
    expect(c.tally[`${m}|c1`]).toBe(cap + 1 - R.costumes.foldKeep);
    expect(wearCount(s, m, 'c1')).toBe(cap + 1);
    expect(recordWear(s, R, { day: 1, member: m, costume: 'c1', stage: 'show' }, PRODUCTS)).toBe(false);
    expect(wearCount(s, m, 'c1')).toBe(cap + 1);
  });
  it('저장 왕복 · 옛 저장(owned 없음)도 열림', () => {
    const s = ready(); recordWear(s, R, { day: 2, member: s.members[0]!.id, costume: 'c1', stage: 'shoot' }, PRODUCTS);
    expect(deserialize(serialize(s)).costumes).toEqual(s.costumes);
    const old = game(); old.costumes = { worn: [], tally: {} } as never;
    expect(ownedCostumes(old)).toEqual([]);
    expect(ensureCostumes(old).owned).toEqual([]);
  });
});

describe('값', () => {
  it('값을 안 낸 의상만 unbilledCost에 잡힘', () => {
    const s = game();
    grantCostume(s, PRODUCTS, 'c1', 1);
    grantCostume(s, PRODUCTS, 'c2', 1, { billed: false });
    expect(unbilledCost(s, 'c1')).toBe(0);
    expect(unbilledCost(s, 'c2')).toBe(300000);
  });
});

describe('활동 흐름은 의상을 기록하지 않음', () => {
  it('활동 상태를 만들어도 의상 칸이 생기지 않음', () => {
    const s = game(); ensureActivity(s, R, F);
    expect(s.costumes).toBeUndefined();
  });
});
