// 이벤트 툴의 공통 집계(tools/event-tool/app/stats.mjs). 게임의 LINK 기다림과 견준다.
import { describe, expect, it } from 'vitest';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as S from '../tools/event-tool/app/stats.mjs';
import { lineDelay } from '../src/ui/first-night';

const say = (who: string, text: string, more: object = {}) => ({ c: 'say', who, text, ...more });
const ask = (...opts: [string, any[]][]) => ({ c: 'ask', opts: opts.map(([label, list], i) => ({ id: String(i), label, list })) });
let n = 0;
const ev = (list: any[], more: object = {}) => ({ id: 'x' + ++n, area: '본편', kind: '장면', who: [], pages: [{ id: 'main', list }], ...more });
const item = (v: any, t: object = {}, more: object = {}) => ({ v, t: { how: 'main', day: 0, until: 0, ...t }, ch: '본편', ...more });

describe('분량', () => {
  it('기다림은 게임의 lineDelay에서 앞말 읽는 시간을 뺀 것', () => {
    for (const [who, text] of [['', '문이 열려요.'], ['manager', '네'], ['T01', '네'], ['T01', '연락처 · 태건이형'], ['T02', '오늘 연습 끝나고 잠깐 볼 수 있어요?'.repeat(3)]] as const) {
      expect(S.waitMs(who === 'manager' ? '나' : who, text)).toBe(lineDelay(undefined, { who, text }));
    }
  });
  it('답마다 다른 말은 더하지 않고 최소~최대', () => {
    const v = ev([say('표승재', '가'.repeat(10)), ask(['네', [say('표승재', '나'.repeat(5))]], ['아니요', [say('진태건', '다'.repeat(20))]]), say('', '라'.repeat(3))]);
    const { min, max } = S.measure(v);
    expect([min.c, max.c]).toEqual([10 + 4 + 5 + 3, 10 + 4 + 20 + 3]);
    expect([min.a, max.a]).toEqual([2, 2]);
    expect([min.l, max.l]).toEqual([2, 2]); // 지문은 대사가 아니다
    expect([min['l:T01'], max['l:T01'], min['l:T02'], max['l:T02']]).toEqual([1, 2, 0, 1]);
    expect(min.w).toBeUndefined(); // 장면은 눌러서 넘긴다
    expect(S.measure(ev([say('T01', '안녕')], { kind: 'LINK' })).max.w).toBe(656);
  });
  it('조건이 붙은 줄과 멤버별 글은 한 갈래만', () => {
    const v = ev([say('', '가', { only: '좋음' }), say('', '나나나', { only: '나쁨' }), say('T01', '다', { by: { T02: '라라라라' } })]);
    const { min, max } = S.measure(v);
    expect([min.c, max.c]).toEqual([2, 7]);
  });
  it('같은 답에 갈린 대목 · 멤버마다의 대목은 하나만 지난다', () => {
    const v = ev([], { pages: [
      { id: 'main', list: [say('', '가나')] },
      { id: 'yes', cond: { from: { ev: 'q', ans: 'y' } }, list: [say('', '가'.repeat(30))] },
      { id: 'no', cond: { from: { ev: 'q', ans: 'n' } }, list: [say('', '가'.repeat(50))] },
      { id: 'extra', cond: { t: '비가 옴' }, list: [say('', '가'.repeat(7))] },
    ] });
    expect([S.measure(v).min.c, S.measure(v).max.c]).toEqual([2, 2 + 50 + 7]);
    const each = ev([], { pages: ['T01', 'T02'].map((id, i) => ({ id, cond: { t: id + '일 때' }, list: [say(id, '가'.repeat(i + 3))] })) });
    expect([S.measure(each).min.c, S.measure(each).max.c]).toEqual([3, 4]);
  });
  it('뽑아 온 꼴(beats)도 센다', () => {
    const v = { id: 'b', area: '본편', kind: '장면', beats: [{ id: 'main', lines: [['나', '네']], ask: [{ id: 'a', label: '가요', lines: [['안준희', '응']] }], after: [['', '끝']] }] };
    expect(S.measure(v).max).toMatchObject({ c: 5, a: 1, l: 2, 'l:T20': 1 });
  });
  it('여러 이벤트: 다른 답에 붙은 둘은 한쪽만, 조건 있는 것은 최소에서 뺀다', () => {
    const a = item(ev([say('', '가'.repeat(100))]));
    const b = item(ev([say('', '가'.repeat(300))], { cond: { from: { ev: 'q', ans: 'y' } } }));
    const c = item(ev([say('', '가'.repeat(500))], { cond: { from: { ev: 'q', ans: 'n' } } }));
    expect(S.reading([a, b, c], 600)).toEqual({ min: 10, max: 60 });
    expect(S.timeText({ min: 0, max: 30 })).toBe('1분 안');
    expect(S.timeText({ min: 180, max: 300 })).toBe('3~5분');
    expect(S.timeText({ min: 3600, max: 3600 })).toBe('1시간');
  });
});

describe('칸의 수', () => {
  it('채널 · 본편 · 멤버', () => {
    const list = [item(ev([say('표승재', '가'.repeat(100)), say('', '가'.repeat(400))])), item(ev([say('진태건', '가'.repeat(500))]), {}, { ch: 'LINK' })];
    expect(S.summary(list, 500)).toMatchObject({ count: 2, channels: { 본편: 1, LINK: 1 }, main: { min: 60, max: 60 }, time: { max: 120 }, lines: { max: 2 } });
    expect(S.summary(list, 500, 'T01')).toMatchObject({ time: { max: 12 }, lines: { max: 1 } });
  });
});

describe('개수와 주', () => {
  const list = [
    item(ev([])), item(ev([]), { how: 'period', day: 5, until: 8 }), item(ev([]), { how: 'cond', day: null, until: null }),
    item(ev([]), { how: 'cond', day: 0, until: 755 }), item(ev([], { old: true }), { how: 'none', day: 0 }),
    item(ev([]), { how: 'none', day: null }), item(ev([]), { how: 'chain', day: null }), item(ev([]), { how: 'chain', day: 14, until: 14 }, { place: { type: 'chain' } }),
  ];
  it('고유 id로, 옛 저장은 따로', () => {
    expect(S.counts([...list, list[0]], list.slice(0, 2))).toEqual({ total: 8, old: 1, live: 7, dated: 3, open: 2, unplaced: 1, later: 1, chain: 2, shown: 2 });
  });
  it('이레 넘는 기간은 주를 정하지 않고, 걸친 기간은 두 주에', () => {
    expect(list.map(S.weeksOf)).toEqual([[1], [1, 2], [], [], [], [], [], [3]]);
    expect([S.byWeek(list)[1].length, S.byWeek(list)[2].length, S.byWeek(list)[3].length]).toEqual([2, 1, 0]); // 종속형은 따로
    expect(S.chainByWeek(list)[3]).toHaveLength(1);
  });
});

describe('멤버', () => {
  it('이름만 있는 것과 대사가 있는 것, 개인 · 단체, 공백', () => {
    const a = item(ev([say('표승재', '가'.repeat(500))], { who: ['T01'] }));
    const b = item(ev([say('진태건', '네')], { who: ['T01', 'T02'] }), { day: 7 * 9, until: 7 * 9 });
    const [s, t, d] = S.memberStats([a, b], ['T01', 'T02', 'T03'], 500);
    expect(s).toMatchObject({ events: 2, spoke: 1, silent: 1, solo: 1, group: 1, lines: 1, chars: 500, seconds: 60, last: 10, gap: 98, gapFrom: 11 });
    expect(t).toMatchObject({ events: 1, group: 1, last: 10, gap: 98 });
    expect(d).toMatchObject({ events: 0, last: 0, gap: 108, gapFrom: 1 });
  });
});
