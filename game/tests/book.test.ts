import { describe, expect, it } from 'vitest';
import { BOOK, BOOK_UI, pageDef, pageLines, relInt, shownPages } from '../src/core/book';
import { scheduleRows } from '../src/core/book-schedule';

describe('수첩 장 데이터(DEC-153 N1)', () => {
  it('page 키는 별칭까지 같은 장을 가리킴', () => {
    expect(pageDef('bought')?.key).toBe('receipt');
    expect(pageDef('receipt')?.key).toBe('receipt');
    expect(pageDef('없는키')).toBeUndefined();
    expect(pageDef(undefined)).toBeUndefined();
  });
  it('장 키는 겹치지 않고 새 글은 자리글 표시를 따름', () => {
    const all = BOOK.pages.flatMap((p) => [p.key, ...(p.also ?? [])]);
    expect(new Set(all).size).toBe(all.length);
  });
  it('본 줄의 키만 장이 열림(정의 순서 · 한 번씩)', () => {
    expect(shownPages([]).length).toBe(0);
    expect(shownPages(['bought', 'receipt', 'schedule', undefined]).map((p) => p.key)).toEqual(['receipt', 'schedule']);
  });
  it('영수증 줄: 받기 전엔 안내 글, 영수증 줄이 나오면 빈 체크 칸', () => {
    const def = pageDef('receipt')!;
    expect(pageLines(def, ['bought'])).toEqual([{ text: '화장실 휴지 구입', box: 'done' }, { text: '태건이 아침에 사 왔다.' }]);
    expect(pageLines(def, ['bought', 'receipt'])).toEqual([{ text: '화장실 휴지 구입', box: 'done' }, { text: '태건에게 영수증 받기', box: 'empty' }]);
  });
  it('일정 줄: 손패가 없으면 미정', () => {
    const rows = scheduleRows(undefined);
    expect(rows.map((r) => r.name)).toEqual([BOOK_UI.schedule.none, BOOK_UI.schedule.none, BOOK_UI.schedule.none]); // 오전 · 오후 · 저녁
  });
  it('관계 값은 정수로', () => {
    expect(relInt(12.3)).toBe(12);
    expect(relInt(12.5)).toBe(13);
    expect(relInt(0)).toBe(0);
  });
  it('빈 수첩 안내 글은 데이터에 있음', () => {
    expect(BOOK_UI.empty).toBe('아직 기록된 내용이 없어요.');
  });
});
