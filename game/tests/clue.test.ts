// 수첩 단서 모으기(DEC-153 N7, core/notes.ts): 단서 노트가 다 모이면 「혹시…」 선택지가 열림(장면 조건 clue:<id>).
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { addNote, clueNotes, clueProgress, clueReady, memberClues } from '../src/core/notes';
import { tutCond, tutScene, tutView } from '../src/core/tutscene';
import { act, newStoryGame } from '../src/game';

function scripted(seed = 1) {
  const st = newStoryGame(seed);
  act.tut.gender(st, 'f');
  act.tut.choose(st, 'd1.pro-b', 'nerve');
  act.tut.finishPrologue(st);
  return st;
}

describe('단서 모으기', () => {
  it('단서 묶음은 데이터의 노트로 정해지고, 다 모여야 준비됨', () => {
    const st = newStoryGame(1);
    const need = clueNotes('junhee.worry');
    expect(need.length).toBeGreaterThanOrEqual(2);
    expect(clueReady(st, 'junhee.worry')).toBe(false);
    expect(clueProgress(st, 'junhee.worry')).toEqual({ have: 0, need: need.length });
    for (const [i, n] of need.entries()) {
      expect(clueReady(st, 'junhee.worry')).toBe(false);
      addNote(st, n.key);
      expect(clueProgress(st, 'junhee.worry').have).toBe(i + 1);
    }
    expect(clueReady(st, 'junhee.worry')).toBe(true);
    expect(memberClues(st, 'T20')[0]).toMatchObject({ id: 'junhee.worry', ready: true });
    expect(memberClues(st, 'T02')).toEqual([]);
  });
  it('없는 묶음은 늘 닫힘', () => {
    expect(clueReady(newStoryGame(1), '없는묶음')).toBe(false);
  });
  it('장면 조건 clue:<id>로 쓰이고, 견본 선택지는 단서가 다 모였을 때만 보임(d7.call)', () => {
    const st = scripted();
    const sc = tutScene('d7.call')!;
    const ids = () => tutView(st, R, sc).choice!.options.map((o) => o.id);
    expect(tutCond(st, R, 'clue:junhee.worry')).toBe(false);
    expect(ids()).toEqual(['1', '2']);
    for (const n of clueNotes('junhee.worry')) addNote(st, n.key);
    expect(tutCond(st, R, 'clue:junhee.worry')).toBe(true);
    expect(ids()).toEqual(['1', '2', 'ask']);
    const ask = sc.choice!.options.find((o) => o.id === 'ask')!;
    expect(ask._todo).toBeUndefined();
    expect(ask.label).toContain('혹시');
  });
});
