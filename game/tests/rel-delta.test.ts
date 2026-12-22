import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { withRelDelta } from '../src/core/rel-delta';
import { relFxPlan } from '../src/ui/rel-fx';
import { act, newStoryGame } from '../src/game';

const game = () => { const s = newStoryGame(3); act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); return s; };
const card = (id: string) => ({ id, day: 3, minute: 0, title: '', approach: null, text: '', roll: null, changes: [], relationNotes: [] });

describe('결과 창 관계 변화(DEC-195)', () => {
  it('새 결과 카드에 공개 값 차이만 적는다', () => {
    const s = game(), id = s.members[0]!.id;
    withRelDelta(s, R, () => { s.rel.mgr[id]!.guard += 3; s.results.push(card('a')); });
    const rel = s.results.at(-1)!.rel!;
    expect(rel.map((r) => [r.id, r.c, r.r, r.g])).toEqual([[id, 0, 0, 3]]);
    expect(relFxPlan(rel.map((r) => ({ ...r, name: 'x' })))?.dir).toBe('down');
  });
  it('바뀐 값이 없으면 적지 않는다', () => {
    const s = game();
    withRelDelta(s, R, () => { s.results.push(card('b')); });
    expect(s.results.at(-1)!.rel).toBeUndefined();
  });
});
