// 새 판(고정 4인, DEC-114)에서 LINK 친구 탭이 처음부터 네 명을 모두 보이는지(만나기 전이어도 친구 목록에 있음).
import { describe, expect, it } from 'vitest';
import first from '../data/first-cast.json';
import { act, newStoryGame } from '../src/game';
import { linkLists } from '../src/ui/link-rooms';

describe('LINK 친구 탭 · 새 판', () => {
  it('프롤로그 직후 고정 4인이 모두 친구 목록에 있다', () => {
    const st = newStoryGame(20261213);
    act.nameCompany(st, '온결엔터');
    expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
    const ids = linkLists(st).friends.filter((r) => r.kind === 'member').map((r) => r.id);
    expect(ids).toEqual(first.assignment.members);
  });
});
