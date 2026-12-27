// @ts-ignore 툴과 공유하는 저장 검사
import { check as validate } from "../tools/event-tool/check-db.mjs";
import { expect, it } from 'vitest';
import { check, open } from '../src/core/story-mark';
import { DB, type Cond } from '../src/core/stat';
import { on } from './move/harness';

it('기간과 멤버를 묶은 두 갈래가 양 끝 날을 포함하고 원래 일정과 함께 적용된다', () => {
  const s = on(14);
  const id = s.members[0]!.id;
  const cond: Cond = { any: [
    { all: [{ during: { day: 14, until: 20 } }, { in: id }] },
    { all: [{ during: { day: 23, until: 23 } }, { in: id }] }
  ] };
  const key = 'TALK/cough#main', saved = DB.marks[key];
  try {
    DB.marks[key] = { if: cond, at: { day: 15, until: 23 } };
    for (const d of [13, 14, 15, 20, 21, 22, 23, 24]) {
      s.day = d;
      expect(check(s, cond)).toBe([14, 15, 20, 23].includes(d));
      expect(open(s, 'TALK/cough')).toBe([15, 20, 23].includes(d));
    }
    s.day = 15;
    s.members = [];
    expect(open(s, 'TALK/cough')).toBe(false);
  } finally {
    if (saved) DB.marks[key] = saved;
    else delete DB.marks[key];
  }
});

it('기간의 경계와 교집합을 검사하되 대안이 있으면 통과한다', () => {
  const period = (day: number, until: number) => ({ during: { day, until } });
  const problems = (c: Cond) => validate({ marks: { 'TALK/cough#main': { if: c, at: { day: 8, until: 10 } } } }, {});
  for (const bad of [period(-1, 9), period(9, 756), period(8.5, 9), period(10, 8), period(11, 20), { all: [period(8, 9), period(10, 10)] }])
    expect(problems(bad).length).toBeGreaterThan(0);
  expect(problems({ any: [period(11, 20), period(10, 10)] })).toEqual([]);
  expect(problems(period(0, 755))).toEqual([]);
});
