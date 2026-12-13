// 수첩 업무 장부(DEC-153 N3, core/todo.ts): 장면이 적고 · 실제로 하면 체크 · 못 하면 다음 날로 · 벌칙 없음 · 약속이 쓸 열쇠.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import type { GameState } from '../src/core/model';
import { addTodo, finishTodo, syncTodos, todoDef, todoViews } from '../src/core/todo';
import { tutDone, tutFlags } from '../src/core/tutscene';
import { act, newStoryGame } from '../src/game';

function scripted(seed = 1): GameState {
  const st = newStoryGame(seed);
  act.tut.gender(st, 'f');
  act.tut.choose(st, 'd1.pro-b', 'nerve');
  act.tut.finishPrologue(st);
  return st;
}
const never = () => false;

describe('업무 장부: 적기', () => {
  it('데이터에 있는 키만 적고 같은 id는 한 번만', () => {
    const st = newStoryGame(1);
    expect(addTodo(st, '없는키')).toBe(false);
    expect(st.book).toBeUndefined();
    expect(addTodo(st, 'junhee.ask')).toBe(true);
    expect(addTodo(st, 'junhee.ask')).toBe(false);
    expect(st.book!.todos).toHaveLength(1);
  });
  it('약속처럼 글이 그때그때 다르면 id · label로 여러 줄', () => {
    const st = newStoryGame(1);
    expect(todoDef('promise')).toBeDefined();
    expect(addTodo(st, 'promise', { id: 'promise:fri', label: '금요일 같이 보기' })).toBe(true);
    expect(addTodo(st, 'promise', { id: 'promise:sat', label: '토요일 면담' })).toBe(true);
    expect(todoViews(st, never).map((t) => t.text)).toEqual(['금요일 같이 보기', '토요일 면담']);
  });
});

describe('업무 장부: 체크 · 넘어감 · 벌칙 없음', () => {
  it('조건식이 참이 되면 끝낸 날을 적고, 그날은 체크로 보임', () => {
    const st = newStoryGame(1);
    addTodo(st, 'junhee.ask');
    expect(todoViews(st, never)[0]).toMatchObject({ done: false, carried: false });
    expect(syncTodos(st, never)).toBe(0);
    expect(syncTodos(st, (e) => e === 'f:junhee.done')).toBe(1);
    expect(st.book!.todos[0]!.doneDay).toBe(st.day);
    expect(todoViews(st, never)[0]).toMatchObject({ done: true, carried: false });
    expect(syncTodos(st, () => true)).toBe(0); // 두 번 적지 않음
  });
  it('못 한 일은 다음 날에도 남고(넘어옴 표시), 끝낸 일은 하루 뒤 빠지고, 값은 안 바뀜', () => {
    const st = newStoryGame(1);
    addTodo(st, 'junhee.ask');
    addTodo(st, 'd5.official');
    const before = JSON.stringify({ rel: st.rel, co: st.company, gp: st.group });
    syncTodos(st, (e) => e === 'f:d5.photo');
    st.day += 1;
    const v = todoViews(st, never);
    expect(v.map((t) => [t.id, t.carried])).toEqual([['junhee.ask', true]]);
    st.day += 3;
    expect(todoViews(st, never)[0]!.carried).toBe(true);
    expect(JSON.stringify({ rel: st.rel, co: st.company, gp: st.group })).toBe(before);
  });
  it('조건식이 없는 일(약속)은 finishTodo로만 닫힘', () => {
    const st = newStoryGame(1);
    addTodo(st, 'promise', { id: 'p1', label: '약속' });
    expect(syncTodos(st, () => true)).toBe(0);
    expect(finishTodo(st, 'p1')).toBe(true);
    expect(finishTodo(st, 'p1')).toBe(false);
    expect(finishTodo(st, '없음')).toBe(false);
    expect(todoViews(st, never)[0]!.done).toBe(true);
  });
});

describe('업무 장부: 대본 장면에서', () => {
  it('d2.junhee가 끝나면 적히고, 준희 부탁 장면(d3.time-a)의 공개 칸이 서면 체크', () => {
    const st = scripted();
    expect(tutDone(st, R, 'd2.junhee')).toBe(true);
    expect(st.book!.todos.map((t) => t.key)).toEqual(['junhee.ask']);
    expect(st.book!.todos[0]!.doneDay).toBeNull();
    expect(tutDone(st, R, 'd3.time-a')).toBe(true);
    expect(tutFlags(st)['junhee.done']).toBe('1');
    expect(st.book!.todos[0]!.doneDay).toBe(st.day);
  });
  it('저장 왕복 뒤에도 장부가 남음', async () => {
    const { deserialize, serialize } = await import('../src/core/save');
    const st = scripted();
    tutDone(st, R, 'd2.junhee');
    expect(deserialize(serialize(st)).book!.todos).toHaveLength(1);
  });
});
