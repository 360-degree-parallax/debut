// 26 의상 컬렉션: 목록 · 가진 의상 · 세트 완성 · 착용 기록 접기 · 훅은 기록만.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import {
  CATALOG, TRAINING, completedSets, ownedCostumes, recordComebackWear, recordWear, setComplete, stageCostumeId, wearCount,
} from '../src/core/costumes';
import { visuals } from '../src/core/album-board';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { shownCostumes } from '../src/ui/costume-guard';

const game = () => newGame(7, F.memberIds, R, F);
const V = stageCostumeId(visuals[0]!.visual);

describe('목록', () => {
  it('연습복 1 + 앨범 보드 visual 수, id는 중복 없음 · 새 상품 목록은 그대로 비어 있음', () => {
    expect(CATALOG).toHaveLength(1 + visuals.length);
    expect(new Set(CATALOG.map((c) => c.id)).size).toBe(CATALOG.length);
    expect(CATALOG[0]!.id).toBe(TRAINING);
    expect(shownCostumes()).toEqual([]);
  });
  it('가진 의상: 연습복 + 팀 앨범에 나온 컴백 의상', () => {
    const s = game();
    expect(ownedCostumes(s)).toEqual([TRAINING]);
    s.team = { roles: {}, set: false, roleOpen: false, setDay: null, meeting: null, subTold: [], plans: [{ comeback: 30, day: 1, concept: 'x', title: 'a' as never, fit: 0, repeat: false, wanted: false, how: 'ceo', album: { name: 'n', theme: 't', visual: visuals[0]!.visual, sound: 's' } }] };
    expect(ownedCostumes(s)).toEqual([TRAINING, V]);
  });
});

describe('착용 기록', () => {
  it('같은 기록은 한 번만, 없는 의상 · 멤버는 거절', () => {
    const s = game(); const m = s.members[0]!.id;
    const e = { day: 3, member: m, costume: V, stage: 'show' as const };
    expect(recordWear(s, R, e)).toBe(true);
    expect(recordWear(s, R, e)).toBe(false);
    expect(wearCount(s, m, V)).toBe(1);
    expect(recordWear(s, R, { ...e, costume: 'nope' })).toBe(false);
    expect(recordWear(s, R, { ...e, member: '없음' })).toBe(false);
  });
  it('세트 완성: 네 멤버 모두 입어야', () => {
    const s = game();
    expect(setComplete(s, R, V)).toBe(false);
    s.members.slice(0, -1).forEach((m) => recordWear(s, R, { day: 1, member: m.id, costume: V, stage: 'show' }));
    expect(setComplete(s, R, V)).toBe(false);
    recordWear(s, R, { day: 1, member: s.members.at(-1)!.id, costume: V, stage: 'concert' });
    expect(setComplete(s, R, V)).toBe(true);
    expect(completedSets(s, R)).toEqual([V]);
  });
  it('상한을 넘으면 오래된 것부터 접어 횟수만 남기고, 총 횟수는 그대로', () => {
    const s = game(); const m = s.members[0]!.id; const cap = R.costumes.logCap;
    for (let d = 1; d <= cap + 1; d++) recordWear(s, R, { day: d, member: m, costume: V, stage: 'show' });
    const c = s.costumes!;
    expect(c.worn.length).toBe(R.costumes.foldKeep);
    expect(c.tally[`${m}|${V}`]).toBe(cap + 1 - R.costumes.foldKeep);
    expect(wearCount(s, m, V)).toBe(cap + 1);
    expect(recordWear(s, R, { day: 1, member: m, costume: V, stage: 'show' })).toBe(false); // 접은 날은 다시 안 받음
    expect(wearCount(s, m, V)).toBe(cap + 1);
  });
  it('저장 왕복', () => {
    const s = game(); recordWear(s, R, { day: 2, member: s.members[0]!.id, costume: TRAINING, stage: 'shoot' });
    expect(deserialize(serialize(s)).costumes).toEqual(s.costumes);
  });
});

describe('컴백 무대 훅', () => {
  it('이번 컴백 의상을 전원이 입은 것으로 기록하고, 두 번 불러도 같고, 다른 값은 그대로', () => {
    const s = game(); ensureActivity(s, R, F);
    s.team = { roles: {}, set: false, roleOpen: false, setDay: null, meeting: null, subTold: [], plans: [{ comeback: 30, day: 1, concept: 'x', title: 'a' as never, fit: 0, repeat: false, wanted: false, how: 'ceo', album: { name: 'n', theme: 't', visual: visuals[1]!.visual, sound: 's' } }] };
    const { costumes: _c, ...before } = JSON.parse(JSON.stringify(s));
    recordComebackWear(s, R, 30); recordComebackWear(s, R, 30);
    expect(s.costumes!.worn).toHaveLength(s.members.length);
    expect(s.costumes!.worn.every((w) => w.stage === 'show' && w.costume === stageCostumeId(visuals[1]!.visual))).toBe(true);
    const { costumes: _d, ...after } = JSON.parse(JSON.stringify(s));
    expect(after).toEqual(before);
    recordComebackWear(s, R, 99); recordComebackWear(s, R, null);
    expect(s.costumes!.worn).toHaveLength(s.members.length);
  });
});
