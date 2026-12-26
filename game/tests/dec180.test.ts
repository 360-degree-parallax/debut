// DEC-180(E4) 제안 없이도 데뷔할 길: ① 자체 활동(팬 소통 방송 · 공개 연습)은 데뷔 전에만 인기를 줌(pre.<키>) ② 데뷔 평가 인기 기준은 연장마다 내려가 0까지.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { buildEvent, preDebutKey } from '../src/core/effects';
import { stageNeed } from '../src/core/opening';
import { previewEffects, taskDef } from '../src/core/tasks';
import { act, newStoryGame } from '../src/game';
import type { GameState } from '../src/core/model';

const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const popOf = (st: GameState, task: string) => {
  const def = taskDef(task)!;
  const ev = buildEvent(st, { id: 't', day: st.day, minute: 0, kind: task }, def.success, { members: st.members.slice(0, def.arity || 1).map((m) => m.id), scale: 1 }, R);
  return ev.deltas.filter((d) => d.kind === 'group' && d.key === 'popularity').reduce((a, d) => a + (d as { by: number }).by, 0);
};

describe('① 데뷔 전에만 듣는 효과(pre.<키>)', () => {
  it('데뷔 전엔 pre.를 뗀 키, 데뷔한 날부터는 없음. 다른 키는 그대로', () => {
    const st = newSave();
    expect(preDebutKey(st, 'pre.group.popularity')).toBe('group.popularity');
    expect(preDebutKey(st, 'group.fandom')).toBe('group.fandom');
    st.company.debutDay = st.day;
    expect(preDebutKey(st, 'pre.group.popularity')).toBeNull();
    expect(preDebutKey(st, 'group.fandom')).toBe('group.fandom');
  });
  it('팬 소통 방송 · 공개 연습: 데뷔 전엔 인기가 오르고 데뷔 뒤엔 그대로(팬덤은 둘 다)', () => {
    const st = newSave();
    for (const task of ['pr_fan', 'train_open']) {
      expect(taskDef(task)!.success['pre.group.popularity'], task).toBeGreaterThan(0);
      expect(popOf(st, task), task).toBeGreaterThan(0);
    }
    st.company.debutDay = st.day;
    for (const task of ['pr_fan', 'train_open']) expect(popOf(st, task), task).toBe(0);
  });
  it('미리 보기도 같은 규칙: 데뷔 전엔 인기 줄이 있고 데뷔 뒤엔 없음', () => {
    const st = newSave();
    const def = taskDef('pr_fan')!;
    const has = () => previewEffects(st, def, def.approaches[0]!, R).effects.some((e) => e.key === 'popularity');
    expect(has()).toBe(true);
    st.company.debutDay = st.day;
    expect(has()).toBe(false);
  });
});

describe('② 연장마다 인기 기준이 0까지 내려감', () => {
  it('20 → 13 → 6 → 0, 그 뒤로는 0(DEC-416)', () => {
    const st = newSave();
    expect([0, 1, 2, 3, 5].map((n) => stageNeed(st, R, n)!.target)).toEqual([20, 13, 6, 0, 0]);
  });
  it('기준이 0이면 인기가 0이어도 인기 기준은 통과', () => {
    const st = newSave();
    st.group.popularity = 0;
    expect(stageNeed(st, R, 3)).toMatchObject({ target: 0, pass: true });
  });
});
