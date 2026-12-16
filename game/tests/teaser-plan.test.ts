import { describe, expect, it } from 'vitest';
import { addOptionalStep, checkTeaserPlan, conceptPhotoDay, defaultTeaserItems, dueTeasers, isPublished, markPublished, relinkComeback, removeOptionalStep, setTeaserDay, shiftTeasers, startTeaserPlan, teaserBuzz, type TeaserPlan } from '../src/core/teaser-plan';
import { proposeShift } from '../src/core/activity';
import { feedTeaser, ensureFeed, feedOpen } from '../src/core/feed';
import { RULES, TEST_FIXTURE } from '../src/core/config';
import { ensureHand } from '../src/core/hand';
import { planFor } from '../src/core/team';
import { quickGame } from './activity-sim';
import { startProduction } from '../src/core/album-producing';
import { deserialize, serialize } from '../src/core/save';
import { R, teamGame } from './helpers-a1216';

const days = (p: TeaserPlan) => p.items.map((i) => i.day);

describe('컴백 티저 일정(09)', () => {
  it('기본 일정은 규칙을 지킴(뮤비 없음)', () => {
    const s = teamGame(7, 60);
    const p = startTeaserPlan(s, 60, R)!;
    expect(p.items.map((i) => i.step)).toEqual(['concept_photo', 'tracklist', 'teaser']);
    expect(days(p)).toEqual([39, 46, 53]);
    expect(checkTeaserPlan(p, R)).toEqual([]);
    expect(startTeaserPlan(s, 60, R)).toBe(p);
  });
  it('오늘보다 이른 날은 당기고 하루씩 겹치지 않게, 자리가 없으면 null', () => {
    expect(days({ comeback: 60, items: defaultTeaserItems(60, 50, R)! })).toEqual([50, 51, 53]);
    expect(days({ comeback: 60, items: defaultTeaserItems(60, 58, R)! })).toEqual([58, 59, 60]);
    expect(defaultTeaserItems(60, 61, R)).toBeNull();
  });
  it('남은 날이 하루면 트랙리스트와 영상 티저를 같은 날 통합 공개', () => {
    // 콘셉트 포토는 이미 나감, 오늘 59, 컴백 60: 트랙리스트 59 · 영상 티저 60(별도 가능). 오늘 60이면 통합(60 · 60)
    const a = defaultTeaserItems(60, 59, R, 40)!;
    expect(a.map((i) => [i.step, i.day])).toEqual([['concept_photo', 40], ['tracklist', 59], ['teaser', 60]]);
    const b = defaultTeaserItems(60, 60, R, 40)!;
    expect(b.map((i) => i.day)).toEqual([40, 60, 60]);
    expect(checkTeaserPlan({ comeback: 60, items: b }, R)).toEqual([]);
    expect(defaultTeaserItems(60, 61, R, 40)).toBeNull();
    // 여유가 있는 날의 같은 날은 금지
    const c = structuredClone(startTeaserPlan(teamGame(7, 60), 60, R)!);
    c.items[2]!.day = c.items[1]!.day;
    expect(checkTeaserPlan(c, R)).toEqual(['sameDay']);
    // 콘셉트 포토와는 통합 불가
    expect(checkTeaserPlan({ comeback: 60, items: [{ step: 'concept_photo', day: 60, published: false }, { step: 'tracklist', day: 60, published: false }, { step: 'teaser', day: 60, published: false }] }, R)).toEqual(['sameDay']);
    // 통합 쌍은 due에서 combined 표시
    const s = teamGame(7, 60);
    s.day = 60;
    s.teasers = { '60': { comeback: 60, items: b } };
    expect(dueTeasers(s, 60).map((d) => [d.step, d.combined])).toEqual([['tracklist', true], ['teaser', true]]);
  });
  it('기존 feedTeaser의 공식 콘셉트 포토를 첫 공개로 인정(다시 안 올림)', () => {
    const s = teamGame(7, 60);
    s.day = 30;
    s.team!.plans[0]!.day = 30;
    s.minute = 600;
    expect(conceptPhotoDay(s, 60)).toBeNull();
    ensureFeed(s, R);
    if (!feedOpen(s, R)) ensureFeed(s, R).posts.push({ id: 'x', at: 30 * 1440 + 600, kind: 'official', author: 'official', photo: '콘셉트 티저 사진', text: '', likes: 0, comments: 0 } as never);
    else feedTeaser(s, R, '티저', [], 1, null);
    expect(conceptPhotoDay(s, 60)).toBe(30);
    s.day = 35;
    const p = startTeaserPlan(s, 60, R)!;
    expect(p.items[0]).toEqual({ step: 'concept_photo', day: 30, published: true, publishedDay: 30 });
    expect(days(p)).toEqual([30, 46, 53]);
    expect(isPublished(s, 60, 'concept_photo')).toBe(true);
    expect(markPublished(s, 60, 'concept_photo', 35)).toBe(false); // 다시 올리지 않음
    expect(dueTeasers(s, 60).map((d) => d.step)).toEqual(['tracklist', 'teaser']);
    // 다른 컴백의 글은 인정하지 않음
    s.team!.plans[0]!.day = 31;
    expect(conceptPhotoDay(s, 60)).toBeNull();
  });
  it('뮤비는 선택: 넣고 뺄 수 있고 없어도 규칙 통과', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    expect(addOptionalStep(s, 60, 'mv', 57, R)).toBeNull();
    expect(s.teasers!['60']!.items.map((i) => i.step)).toEqual(['concept_photo', 'tracklist', 'teaser', 'mv']);
    expect(addOptionalStep(s, 60, 'mv', 58, R)).toBe('steps'); // 이미 있음
    expect(addOptionalStep(s, 60, 'tracklist', 58, R)).toBe('steps'); // 필수 단계
    expect(removeOptionalStep(s, 60, 'teaser', R)).toBe('steps');
    expect(removeOptionalStep(s, 60, 'mv', R)).toBeNull();
    expect(checkTeaserPlan(s.teasers!['60']!, R)).toEqual([]);
    expect(checkTeaserPlan({ comeback: 60, items: s.teasers!['60']!.items.slice(1) }, R)).toEqual(['steps']); // 필수(포토)가 빠지면 거절
    expect(addOptionalStep(s, 60, 'mv', 70, R)).toBe('afterComeback');
    expect(addOptionalStep(s, 99, 'mv', 70, R)).toBe('none');
  });
  it('검사: 순서 · 같은 날 · 컴백 이후', () => {
    const s = teamGame(7, 60);
    const p = structuredClone(startTeaserPlan(s, 60, R)!);
    addOptionalStep({ ...s, teasers: { '60': p } } as never, 60, 'mv', 57, R);
    p.items[2]!.day = p.items[1]!.day - 1;
    expect(checkTeaserPlan(p, R)).toContain('order');
    p.items[2]!.day = 53; p.items[3]!.day = 61;
    expect(checkTeaserPlan(p, R)).toEqual(['afterComeback']);
    p.items[3]!.day = 60; // 컴백 날 당일은 가능
    expect(checkTeaserPlan(p, R)).toEqual([]);
  });
  it('날 바꾸기: 나간 단계 · 과거 · 규칙 위반은 거절', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    addOptionalStep(s, 60, 'mv', 57, R);
    expect(setTeaserDay(s, 60, 'teaser', 50, R)).toBeNull();
    expect(setTeaserDay(s, 60, 'teaser', 46, R)).toBe('sameDay'); // 트랙리스트와 같은 날(여유가 있으면 금지)
    expect(setTeaserDay(s, 60, 'mv', 61, R)).toBe('afterComeback');
    expect(setTeaserDay(s, 60, 'tracklist', 51, R)).toBe('order');
    expect(setTeaserDay(s, 60, 'mv', -1, R)).toBe('past');
    markPublished(s, 60, 'concept_photo', 39);
    expect(setTeaserDay(s, 60, 'concept_photo', 40, R)).toBe('published');
    expect(setTeaserDay(s, 99, 'mv', 5, R)).toBe('none');
    expect(setTeaserDay(s, 60, 'tracklist', 59, R)).toBe('order');
  });
  it('dueTeasers · markPublished(한 번만 · 순서대로)', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    expect(dueTeasers(s, 38)).toEqual([]);
    expect(dueTeasers(s, 46).map((d) => d.step)).toEqual(['concept_photo', 'tracklist']);
    expect(markPublished(s, 60, 'tracklist', 46)).toBe(false); // 포토가 안 나갔으면 못 냄
    expect(markPublished(s, 60, 'concept_photo', 39)).toBe(true);
    expect(markPublished(s, 60, 'concept_photo', 40)).toBe(false);
    expect(s.teasers!['60']!.items[0]!.publishedDay).toBe(39);
    expect(dueTeasers(s, 46).map((d) => d.step)).toEqual(['tracklist']);
    expect(markPublished(s, 60, 'mv', 46)).toBe(false); // 일정에 없는 단계
  });
  it('컴백이 밀리면 안 나간 단계만 같은 간격으로 이동, 나간 단계는 그대로', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    addOptionalStep(s, 60, 'mv', 57, R);
    markPublished(s, 60, 'concept_photo', 39);
    s.day = 47;
    markPublished(s, 60, 'tracklist', 46);
    const done = structuredClone(s.teasers!['60']!.items.slice(0, 2));
    expect(shiftTeasers(s, 60, 67, R)).toBeNull();
    const p = s.teasers!['67']!;
    expect(s.teasers!['60']).toBeUndefined();
    expect(p.comeback).toBe(67);
    expect(days(p)).toEqual([39, 46, 60, 64]);
    expect(p.items.slice(0, 2)).toEqual(done);
    expect(p.items.map((i) => i.published)).toEqual([true, true, false, false]);
  });
  it('컴백이 당겨지면 오늘 이전 · 나간 날 이전으로는 못 가고 간격을 줄여 맞춤', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    s.day = 45;
    markPublished(s, 60, 'concept_photo', 39);
    expect(shiftTeasers(s, 60, 53, R)).toBeNull();
    const p = s.teasers!['53']!;
    expect(days(p)).toEqual([39, 45, 46]);
    expect(checkTeaserPlan(p, R)).toEqual([]);
  });
  it('자리가 없으면 아무것도 바꾸지 않음', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    s.day = 55;
    const before = serialize(s);
    expect(shiftTeasers(s, 60, 55, R)).toBe('noRoom'); // 55 · 56 · 57 → 포토(39)는 이미 지났지만 안 나간 단계 2개가 오늘~55에 못 들어감
    expect(serialize(s)).toBe(before);
    expect(shiftTeasers(s, 77, 80, R)).toBeNull(); // 일정 없음
  });
  it('화제 보너스: 간격이 클수록 커지고 상한이 있음', () => {
    const mk = (d: number[]): TeaserPlan => ({ comeback: 60, items: R.teasers.order.map((step, i) => ({ step, day: d[i]!, published: false })) });
    expect(teaserBuzz(mk([50, 51, 52, 53]), R)).toBe(0);
    expect(teaserBuzz(mk([30, 40, 50, 59]), R)).toBeCloseTo(R.teasers.gapBuzzMax);
    expect(teaserBuzz(mk([50, 52, 54, 56]), R)).toBeGreaterThan(0);
    expect(teaserBuzz(mk([50, 52, 54, 56]), R)).toBeLessThan(R.teasers.gapBuzzMax);
  });
  it('저장 왕복', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    markPublished(s, 60, 'concept_photo', 39);
    expect(deserialize(serialize(s)).teasers).toEqual(s.teasers);
  });
});

describe('proposeShift 뒤 컴백 연결(09)', () => {
  it('콘셉트 계획 · 앨범 정보 · 프로듀싱 · 티저가 새 컴백 날로 따라가고 유실되지 않음', () => {
    let done = false;
    for (let seed = 1; seed <= 12 && !done; seed++) {
      const st = quickGame(seed);
      ensureHand(st, RULES);
      st.company.ceoStyle = '인정';
      const c0 = st.activity!.comeback!;
      const t = (st.team ??= { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: null, plans: [], subTold: [] });
      t.plans.push({ album: { name: '데뷔 앨범', theme: 'a', visual: 'v', sound: 's' }, comeback: c0, day: 0, concept: 'x', title: 'fan', fit: 0.5, repeat: false, wanted: false, how: 'ceo' });
      startProduction(st, c0, RULES);
      startTeaserPlan(st, c0, RULES);
      const r = proposeShift(st, 'push', RULES, TEST_FIXTURE);
      if (!r.accepted) { expect(planFor(st, c0)?.album?.name).toBe('데뷔 앨범'); expect(st.teasers![String(c0)]).toBeDefined(); continue; }
      done = true;
      const nc = st.activity!.comeback!;
      expect(nc).toBeGreaterThan(c0);
      expect(planFor(st, nc)?.comeback).toBe(nc);
      expect(planFor(st, nc)?.album?.name).toBe('데뷔 앨범');
      expect(planFor(st, c0)).toBeUndefined();
      expect(st.producing![String(nc)]!.comeback).toBe(nc);
      expect(st.producing![String(c0)]).toBeUndefined();
      expect(st.teasers![String(nc)]!.comeback).toBe(nc);
      expect(st.teasers![String(c0)]).toBeUndefined();
      expect(checkTeaserPlan(st.teasers![String(nc)]!, RULES)).toEqual([]);
    }
    expect(done).toBe(true);
  });
  it('relinkComeback: 열린 회의도 따라가고 같은 날이면 아무것도 안 함', () => {
    const s = teamGame(7, 60);
    const mt = { comeback: 60 } as { comeback: number };
    s.team!.meeting = mt as never;
    startTeaserPlan(s, 60, R);
    const before = serialize(s);
    expect(relinkComeback(s, 60, 60, R)).toBeNull();
    expect(serialize(s)).toBe(before);
    expect(relinkComeback(s, 60, 67, R)).toBeNull();
    expect(mt.comeback).toBe(67);
    expect(planFor(s, 67)).toBeDefined();
  });
});

describe('컴백 변경 전 검사', () => {
  it('공개할 날이 없으면 회의·앨범·티저 모두 원래 날짜에 남긴다', () => {
    const s = teamGame(7, 60);
    startProduction(s, 60, R);
    startTeaserPlan(s, 60, R);
    s.day = 55;
    const before = serialize(s);
    expect(relinkComeback(s, 60, 55, R)).toBe('noRoom');
    expect(serialize(s)).toBe(before);
  });
  it('사진 공개 후 단 하루만 남으면 트랙리스트와 영상만 묶는다', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    markPublished(s, 60, 'concept_photo', 39);
    s.day = 55;
    expect(relinkComeback(s, 60, 55, R)).toBeNull();
    expect(days(s.teasers!['55']!)).toEqual([39,55,55]);
    expect(isPublished(s, 55, 'concept_photo')).toBe(true);
  });
  it('이미 티저 일정이 있는 날로 제안해도 신임과 횟수를 쓰지 않는다', () => {
    const s = quickGame(1);
    ensureHand(s, RULES);
    const c = s.activity!.comeback!;
    startTeaserPlan(s, c, RULES);
    const other = c + RULES.activity.shift.days;
    startTeaserPlan(s, other, RULES);
    const before = serialize(s);
    const result = proposeShift(s, 'push', RULES, TEST_FIXTURE);
    expect(result.ok).toBe(false);
    expect(result.line).toContain('티저');
    expect(serialize(s)).toBe(before);
  });
});
