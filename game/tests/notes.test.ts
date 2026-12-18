// 수첩 관찰 노트(DEC-153 N4, core/notes.ts): 장면이 적고 · 기억 태그가 적고 · 숨김 값 낱말이 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { addMemory } from '../src/core/memory';
import { syncMemNotes, addNote, noteDef, noteViews, NOTES } from '../src/core/notes';
import { tutDone, TS } from '../src/core/tutscene';
import { act, newStoryGame } from '../src/game';

function scripted(seed = 1) {
  const st = newStoryGame(seed);
  act.tut.gender(st, 'f');
  act.tut.choose(st, 'd1.pro-b', 'nerve');
  act.tut.finishPrologue(st);
  return st;
}

describe('관찰 노트', () => {
  it('데이터에 있는 키만, 한 번만 적힘 · 멤버별로 모임', () => {
    const st = newStoryGame(1);
    expect(addNote(st, '없는키')).toBe(false);
    expect(addNote(st, 'junhee.chorus')).toBe(true);
    expect(addNote(st, 'junhee.chorus')).toBe(false);
    expect(noteViews(st, 'T20').map((n) => n.key)).toEqual(['junhee.chorus']);
    expect(noteViews(st, 'T02')).toEqual([]);
    expect(noteViews(st, 'T20')[0]!.text).toBe('어제 했던 후렴을 다시 맞춰 보고 싶어 함.');
  });
  it('장면이 끝나면 그 장면의 노트가 적힘(d2.office → 준희)', () => {
    const st = scripted();
    expect(tutDone(st, R, 'd2.office')).toBe(true);
    expect(noteViews(st, 'T20').map((n) => n.key)).toContain('junhee.chorus');
  });
  it('매니저에 대한 기억 태그가 생기면 그 멤버의 노트가 적힘(다른 멤버 · 다른 대상 · 만료는 아님)', () => {
    const st = newStoryGame(1);
    const spec = { owner: 'T02', targets: ['manager'], targetType: 'manager' as const, tag: noteDef('taegun.care')!.mem!, importance: 2 as const };
    addMemory(st, 'e1', st.day, { ...spec, owner: 'T03' });
    addMemory(st, 'e2', st.day, { ...spec, targets: ['T03'], targetType: 'pair' });
    expect(syncMemNotes(st)).toBe(0);
    addMemory(st, 'e3', st.day, spec);
    expect(syncMemNotes(st)).toBe(1);
    expect(noteViews(st, 'T02').map((n) => n.key)).toEqual(['taegun.care']);
    expect(syncMemNotes(st)).toBe(0);
  });
  it('기억이 쌓이는 사건(applyEvent)에서도 자동으로 적힘', async () => {
    const { applyEvent } = await import('../src/core/events');
    const st = newStoryGame(1);
    applyEvent(st, { id: 'x', day: st.day, minute: st.minute, kind: 'chat', deltas: [], contacts: [], memories: [{ owner: 'T02', targets: ['manager'], targetType: 'manager', tag: '고민_공감', importance: 2 }] }, R);
    expect(noteViews(st, 'T02')).toHaveLength(1);
  });
  it('글에 숨김 값 이름 · 내부 이름이 없고, 검수를 마쳐 _todo 표시가 없음', () => {
    const words = ['기질', '화법', '포텐', '콤비', '크랙', '충성', '성공 확률', '신임', '성향', '케미', '라포', '가드'];
    for (const n of NOTES.notes) for (const w of words) expect(n.text).not.toContain(w);
    expect(JSON.stringify(NOTES.ui)).not.toMatch(/케미|라포|가드/);
    expect((NOTES as unknown as { _todo?: string })._todo).toBeUndefined();
  });
  it('장면이 가리키는 노트 키는 모두 데이터에 있음', () => {
    for (const sc of TS.scenes) for (const k of sc.book?.note ?? []) expect(noteDef(k), `${sc.id}:${k}`).toBeDefined();
  });
});
