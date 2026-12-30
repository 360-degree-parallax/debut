// 시험 파일이 나눠 쓰는 자료를 처음 상태로 되돌린다(setup-bond.ts).
type Obj = Record<string, unknown>;
const first = ((globalThis as { __firstData?: Map<string, string> }).__firstData ??= new Map());
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);

/** 이 일꾼에서 처음 부르면 (ready로 손질한) 지금 상태를 기억하고, 그 뒤로는 달라졌을 때만 그 상태로 되돌린다. 자료를 들고 있는 모듈이 있어 묶음 객체는 그대로 두고 속만 바꾼다. */
export function restore(name: string, data: object, ready?: () => void): void {
  const was = first.get(name);
  if (was === undefined) { ready?.(); first.set(name, JSON.stringify(data)); return; }
  if (JSON.stringify(data) === was) return; // 차례가 바뀐 것도 다른 것으로 본다
  fill(data as Obj, JSON.parse(was) as Obj, 1);
}
function fill(to: Obj, from: Obj, depth: number): void {
  const old = { ...to };
  for (const k of Object.keys(to)) delete to[k];
  for (const [k, v] of Object.entries(from)) {
    const box = old[k];
    if (depth && isObj(box) && isObj(v)) { fill(box, v, depth - 1); to[k] = box; } else to[k] = v;
  }
}
