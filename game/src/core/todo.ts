// 매니저 수첩 업무 장부(DEC-153 N3). 장면이 할 일을 키로 적고, 실제로 하면(공개 칸) 체크, 못 한 일은 다음 날로 넘어간다. 벌칙 없음.
// 화면 · 브라우저 API 없음. 숨김 값은 읽지 않는다 — 끝났나는 `done` 조건(대본 조건식, 공개 칸만)이 판단하고, 이 모듈은 식을 풀지 않는다(풀이는 호출한 쪽이 `test`로 넣음).
// 다시 오게 하는 고리(DEC-152 ④ 약속)가 생기면 `addTodo(st, 'promise', { id, label })` 로 할 일을 넣고, 약속을 지켰을 때 `finishTodo(st, id)`로 닫는다.
import { BOOK } from './book';
import type { BookState, GameState } from './model';

export interface TodoDef { key: string; text: string; /** 끝났나를 가르는 조건식(없으면 finishTodo로만 닫힘) */ done?: string }
const DEFS = (BOOK as unknown as { todos?: TodoDef[] }).todos ?? [];
export const todoDef = (key: string): TodoDef | undefined => DEFS.find((d) => d.key === key);

export function ensureBook(st: GameState): BookState {
  const b = (st.book ??= { todos: [], notes: [], seen: [] });
  b.todos ??= [];
  b.notes ??= [];
  b.seen ??= [];
  return b;
}

/** 할 일 하나를 적음. 같은 id는 한 번만(기본 id = key). 모르는 key는 무시. 새로 적었으면 true */
export function addTodo(st: GameState, key: string, opt: { id?: string; label?: string } = {}): boolean {
  if (!todoDef(key)) return false;
  const b = ensureBook(st);
  const id = opt.id ?? key;
  if (b.todos.some((t) => t.id === id)) return false;
  b.todos.push({ id, key, day: st.day, ...(opt.label ? { label: opt.label } : {}), doneDay: null });
  return true;
}

/** 조건식이 참이 된 할 일에 끝낸 날을 적음(공개 칸이 바뀐 뒤 부름). 새로 끝난 개수 */
export function syncTodos(st: GameState, test: (expr: string) => boolean): number {
  let n = 0;
  for (const t of st.book?.todos ?? []) {
    if (t.doneDay != null) continue;
    const expr = todoDef(t.key)?.done;
    if (expr && test(expr)) { t.doneDay = st.day; n++; }
  }
  return n;
}

/** 조건식이 없는 할 일(약속 등)을 호출한 쪽이 직접 닫음 */
export function finishTodo(st: GameState, id: string): boolean {
  const t = st.book?.todos.find((x) => x.id === id);
  if (!t || t.doneDay != null) return false;
  t.doneDay = st.day;
  return true;
}

export interface TodoView { id: string; text: string; done: boolean; /** 지난 날에 적고 아직 안 끝남(넘어온 일) */ carried: boolean; day: number }
/** 보여 줄 줄: 안 끝난 일은 며칠이 지나도 계속(넘어온 일 표시) → 오늘 끝낸 일. 끝난 지 하루 지난 일은 빠짐 */
export function todoViews(st: GameState, test: (expr: string) => boolean): TodoView[] {
  const out: TodoView[] = [];
  for (const t of st.book?.todos ?? []) {
    const def = todoDef(t.key);
    const doneNow = t.doneDay != null || (!!def?.done && test(def.done));
    const doneDay = t.doneDay ?? (doneNow ? st.day : null);
    if (doneNow && doneDay !== st.day) continue;
    out.push({ id: t.id, text: t.label ?? def?.text ?? '', done: doneNow, carried: !doneNow && t.day < st.day, day: t.day });
  }
  return out.sort((a, b) => Number(a.done) - Number(b.done));
}

