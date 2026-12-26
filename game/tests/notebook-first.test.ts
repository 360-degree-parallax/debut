// DEC-352 첫날 수첩: 메뉴는 내용이 생기면 나타나고 다시 숨지 않음 · 1주차 같은 날 같은 제목은 한 줄로 차례대로.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { MENUS, menuContent, menuShown, menuStates } from '../src/ui/desk/menus';
import { foldIntoFirstWeek, noteRows } from '../src/ui/desk/rows';

const fresh = () => newGame(5, ['T01', 'T02', 'T03', 'T20'], R, F);
const shown = (s: ReturnType<typeof fresh>, picked = 'task') => MENUS.filter((t) => menuShown(t, menuContent(s), s.book?.menus, picked));

describe('수첩 메뉴', () => {
  it('내용이 없으면 없고, 생기면 점과 함께 나타나고, 내용이 사라져도 남음', () => {
    const s = fresh();
    expect(shown(s)).toEqual([]);
    expect(menuShown('task', menuContent(s), undefined, 'member')).toBe(true);

    s.annual = { ...s.annual, read: true } as typeof s.annual; // 기록에 보일 것
    expect(menuContent(s).rec).toBe(true);
    menuStates(s, menuContent(s), 'task', true);
    expect(s.book?.menus).toEqual({ rec: 'new' });

    s.annual = undefined;
    expect(menuContent(s).rec).toBe(false);
    expect(shown(s)).toEqual(['rec']);
    menuStates(s, menuContent(s), 'rec', true); // 눌러 보면 점이 없어지고 계속 남음
    expect(s.book?.menus?.rec).toBe('seen');
    expect(menuStates(s, menuContent(s), 'task', true)).toBe(false);
    expect(shown(s)).toEqual(['rec']);
  });
});

describe('본 이야기 1주차 목록', () => {
  const days: Record<string, number> = { a: 0, b: 0, c: 0, d: 1, e: 2 };
  const titles: Record<string, string> = { a: '가', b: '가', c: '나', d: '다', e: '다' };
  const rows = (group: boolean) => noteRows(['a', 'c', 'b', 'd', 'e'], (id) => days[id]!, (id) => titles[id]!, (day) => `${day}일`, group);

  it('같은 날 같은 제목은 한 줄(본 차례대로 이어 읽음), 다른 날의 같은 제목은 때를 붙임', () => {
    expect(rows(true).map((r) => [r.ids, r.label, r.when])).toEqual([
      [['a', 'b'], '가', undefined], [['c'], '나', undefined], [['d'], '다', '1일'], [['e'], '다', '2일'],
    ]);
  });

  it('2주차부터는 묶지 않음', () => {
    expect(rows(false).map((r) => r.ids)).toEqual([['a'], ['c'], ['b'], ['d'], ['e']]);
  });
});

it('뒷 주에 다시 적힌 첫 주 장면은 첫 주 줄에 묶임: 같은 제목이 두 주에 나오지 않음', () => {
  const titles: Record<string, string> = { a: '첫날', b: '첫날', c: '둘째 주' };
  const got = foldIntoFirstWeek([{ id: 'a', day: 0 }, { id: 'b', day: 7 }, { id: 'c', day: 7 }], (id) => titles[id]!);
  expect(got).toEqual([{ id: 'a', day: 0 }, { id: 'b', day: 0 }, { id: 'c', day: 7 }]);
});
