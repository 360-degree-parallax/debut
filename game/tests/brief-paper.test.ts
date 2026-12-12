import { describe, expect, it } from 'vitest';
import { pickPaperNews } from '../src/ui/BriefPaper';
import type { Message } from '../src/core/model';

const m = (id: string, day: number, minute = 0, channel: Message['channel'] = 'news'): Message =>
  ({ id, day, minute, channel, from: 'system', to: 'manager', text: id, read: false });

describe('pickPaperNews', () => {
  it('뉴스 채널만 · 오늘과 어제만 · 최신순 · 최대 2개', () => {
    const inbox = [m('old', 3), m('y', 9, 600), m('t1', 10, 100), m('dm', 10, 900, 'dm'), m('t2', 10, 500)];
    expect(pickPaperNews({ inbox, day: 10 }).map((x) => x.id)).toEqual(['t2', 't1']);
    expect(pickPaperNews({ inbox, day: 10 }, 3).map((x) => x.id)).toEqual(['t2', 't1', 'y']);
  });
  it('없으면 빈 목록', () => {
    expect(pickPaperNews({ inbox: [m('old', 1)], day: 10 })).toEqual([]);
  });
  it('원본 inbox 순서를 바꾸지 않음', () => {
    const inbox = [m('a', 10, 1), m('b', 10, 9)];
    pickPaperNews({ inbox, day: 10 });
    expect(inbox.map((x) => x.id)).toEqual(['a', 'b']);
  });
});
