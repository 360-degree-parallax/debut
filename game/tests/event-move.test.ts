// 툴에서 날을 옮긴 있던 이벤트(marks의 at): 옮긴 날 전에는 안 뽑히고, 그날부터는 원래대로 뽑힌다.
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { DB } from '../src/core/stat';
// @ts-ignore 툴 모듈에는 타입이 없다
import { check } from '../tools/event-tool/check-db.mjs';
// @ts-ignore 툴 모듈에는 타입이 없다
import { RANGE } from '../tools/event-tool/move/range.mjs';
// @ts-ignore 툴 모듈에는 타입이 없다
import { rangeWhy, check as moveWhy } from '../tools/event-tool/app/time.mjs';
// @ts-ignore 툴 모듈에는 타입이 없다
import { KINDS, MOVE } from '../tools/event-tool/move/index.mjs';
import link from './move/link';
import na from './move/na';
import pulse from './move/pulse';
import scene from './move/scene';
import type { Case } from './move/harness';

const CASES: Record<string, Case[]> = { ...na, ...link, ...pulse, ...scene };
const kinds = Object.keys(KINDS);
const move = (ids: string[], at: { day: number; until?: number } | null) => { for (const id of ids) if (at) DB.marks[id + '#main'] = { at }; else delete DB.marks[id + '#main']; };
// 시험 파일들이 이벤트 자료를 나눠 쓰므로(isolate: false) 끝나면 원래 옮김 표시를 돌려놓음. 안 그러면 뒤에 도는 자동 진행 시험의 결과가 달라짐
const was = structuredClone(DB.marks);
afterAll(() => { for (const k of Object.keys(DB.marks)) delete DB.marks[k]; Object.assign(DB.marks, was); });
afterEach(() => move(MOVE, null));

describe('옮길 수 있는 것의 목록', () => {
  it('겹치지 않고, 종류마다 시험이 있다', () => {
    expect(new Set(MOVE).size).toBe(MOVE.length);
    expect(Object.keys(CASES).sort()).toEqual([...kinds].sort());
  });
  it('저장 검사: 목록에 있는 것의 날만 받는다', () => {
    const bad = (marks: object) => check({ marks }, {}, undefined, MOVE).map((x: { where: string }) => x.where);
    expect(bad({ [MOVE[0] + '#main']: { at: { day: 3, until: 9 } } })).toEqual([]);
    for (const marks of [{ 'INC/birthday#main': { at: { day: 3 } } }, { [MOVE[0] + '#main']: { at: { day: 756 } } }, { [MOVE[0] + '#main']: { at: { day: 9, until: 8 } } }, { [MOVE[0] + '#x']: { at: { day: 3 } } }]) expect(bad(marks)).not.toEqual([]);
  });
});

describe('옮길 수 있는 범위(정해진 기간에만 나오는 것)', () => {
  it('데뷔 뒤에만 오는 연락은 83일부터, 월말 평가 앞 사건은 그 날이 낀 기간만', () => {
    const of = (id: string) => (RANGE as Record<string, object>)[id];
    for (const id of ['CONTACT/hallway', 'CONTACT/junior', 'OFFER/ext_fee', 'INC/after_stage']) {
      expect(rangeWhy(of(id), 82), id).toContain('설정된 기간');
      expect(rangeWhy(of(id), 83), id).toBe('');
    }
    for (const [day, until, ok] of [[10, 23, false], [10, 24, true], [52, undefined, true], [56, 79, false]] as const) {
      expect(!rangeWhy(of('INC/eval_eve'), day, until), `${day}~${until}`).toBe(ok);
      const saved = check({ marks: { 'INC/eval_eve#main': { at: { day, ...(until ? { until } : {}) } } } }, {}, undefined, MOVE, RANGE);
      expect(!saved.length, `${day}~${until}`).toBe(ok);
    }
  });
  const ranges = Object.entries(RANGE as Record<string, { from: number; to: number; why: string }>);
  it('목록에 있는 것만 범위를 갖고, 툴 · 저장 검사가 같은 날을 막는다', () => {
    expect(ranges.filter(([id]) => !MOVE.includes(id))).toEqual([]);
    // 범위가 같은 것은 하나만 본다
    for (const [r, id] of new Map(ranges.map(([id, r]) => [r, id]))) {
      for (const day of [0, r.from - 1, r.from, r.from + 1, r.from + 2, r.from + 4, r.from + 5, r.to - 1, r.to, r.to + 1]) for (const until of [undefined, day, day + 2, day + 6, r.to, r.to + 1]) {
        if (day < 0 || day > 755 || until !== undefined && (until < day || until > 755)) continue;
        const saved = check({ marks: { [id + '#main']: { at: { day, ...(until === undefined ? {} : { until }) } } } }, {}, undefined, MOVE, RANGE);
        expect([id, day, until, saved.length === 0]).toEqual([id, day, until, rangeWhy(r, day, until) === '']);
      }
    }
  });
  it('밖에 놓으면 까닭을 말한다', () => {
    const seen = (RANGE as Record<string, object>)['SEEN/T01-start'];
    expect(rangeWhy(seen, 14)).toBe('');
    expect(rangeWhy(seen, 28)).toContain('설정된 기간 안에서만 옮길 수 있어요.');
    expect(rangeWhy(seen, 12)).toContain('평일'); // 토요일
    expect(rangeWhy((RANGE as Record<string, object>)['WEEK/shoot'], 8, 12)).toContain('월요일');
    const long = { from: 0, to: 755, why: '까닭', min: 4, minWhy: '나흘은 두어야 해요.' };
    expect([rangeWhy(long, 7), rangeWhy(long, 7, 10), rangeWhy(long, 7, 9)]).toEqual(['', '', long.minWhy]);
    expect([9, 10].map((until) => check({ marks: { [MOVE[0] + '#main']: { at: { day: 7, until } } } }, {}, undefined, MOVE, { [MOVE[0]]: long }).length)).toEqual([1, 0]);
    expect(moveWhy({}, { day: 28 }, { type: 'free', range: seen })).toContain('설정된 기간 안에서만');
  });
});

describe.each(kinds)('%s', (kind) => {
  it.each((CASES[kind] ?? []).map((c, i) => [i, c] as const))('%i: 옮긴 날 전 · 당일 · 기한 뒤', (_, make) => {
    const { day, draw, out } = make(), own = new Set((KINDS as Record<string, string[]>)[kind]);
    const mine = () => draw().filter((id) => own.has(id)).sort();
    const was = mine();
    expect(was, '옮기기 전에 이 저장에서 뽑혀야 시험이 된다').not.toEqual([]);
    expect(was.map((id) => rangeWhy((RANGE as Record<string, object>)[id], day)).filter(Boolean), '게임이 뽑는 날은 범위 안이어야 한다').toEqual([]);
    move(was, { day: day + 1 });
    expect(mine().filter((id) => was.includes(id))).toEqual([]);
    move(was, { day });
    expect(mine()).toEqual(was);
    move(was, { day: 0, until: day - 1 });
    if (day) expect(mine().filter((id) => was.includes(id))).toEqual([]);
    if (!out) return;
    const outside = () => out.draw().filter((id) => was.includes(id)).sort();
    move(was, null);
    expect(outside(), '원래 날 밖의 저장이어야 한다').toEqual([]);
    move(was, { day: out.day });
    expect(outside()).toEqual(was);
  }, 60000);
});
