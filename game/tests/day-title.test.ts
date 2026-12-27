import { describe, expect, it } from 'vitest';
import { dayStrip, titleArt, weekStrip } from '../src/ui/chapter';
import { nightArt } from '../src/ui/night-turn';
import { F, R } from '../src/game';
import { calOf, weekday } from '../src/core/calendar';
import { monday } from './week1';

const cp = R.opening.checkpoints;
const files = Object.keys(import.meta.glob(['../public/art/story/*.webp', '../public/art/day/*.webp']));
const row = (cells: { label: string; state: string }[]) => cells.map((c) => c.label + ':' + c.state);

describe('하루 제목 화면의 줄과 그림', () => {
  it('지난 평가 다음 주부터 다음 평가 주까지', () => {
    expect(row(weekStrip(7, cp))).toEqual(['1주:done', '2주:now', '3주:next', '월말 평가:next']);
    expect(row(weekStrip(28, cp))).toEqual(['5주:now', '6주:next', '7주:next', '월말 평가:next']);
    expect(row(weekStrip(42, cp))).toEqual(['5주:done', '6주:done', '7주:now', '월말 평가:next']);
  });
  it('데뷔 평가 주는 데뷔 평가, 평가가 남지 않으면 줄 없음', () => {
    expect(weekStrip(56, cp).at(-1)!.label).toBe('데뷔 평가');
    expect(weekStrip(cp.at(-1)!.day + 1, cp)).toEqual([]);
  });
  it('하루 단위 판은 그 주의 월~일', () => {
    expect(row(dayStrip(1, { comebacks: [], day0Weekday: 0 }))).toEqual(['월:done', '화:now', '수:next', '목:next', '금:next', '토:next', '일:next']);
  });
  it('02~07은 저장소에 있는 그림, 처음 네 명 팀이 아니면 없음', () => {
    for (let n = 2; n <= 7; n++) {
      expect(files).toContain('../public/' + titleArt(n, true)!.src);
      expect(titleArt(n, false)).toBeUndefined();
    }
  });
});

describe('평일 하루 넘김 그림', () => {
  const s = monday(), days = [...Array(7)].map((_, i) => 14 + i);
  const wd = (d: number) => weekday(d, calOf(s, F));
  it('화 · 수 · 목 · 금 아침에 네 명이 한 번씩, 저장소에 있는 그림', () => {
    const shown = days.filter((d) => nightArt(s, d));
    expect(shown.map(wd).sort()).toEqual([1, 2, 3, 4]);
    expect(new Set(shown.map((d) => nightArt(s, d)!.id)).size).toBe(4);
    for (const d of shown) expect(files).toContain('../public/' + nightArt(s, d)!.src);
    expect(nightArt(s, days.find((d) => wd(d) === 2)! - 14)).toBeUndefined();
  });
  it('팀에 없는 멤버의 그림은 나오지 않는다', () => {
    const day = days.find((d) => wd(d) === 2)!, two = { ...s, members: s.members.filter((m) => m.id !== 'T02') };
    expect(nightArt(s, day)!.id).toBe('T02');
    expect(two.members.map((m) => m.id)).toContain(nightArt(two, day)!.id);
    expect(nightArt({ ...s, members: [] }, day)).toBeUndefined();
  });
});
