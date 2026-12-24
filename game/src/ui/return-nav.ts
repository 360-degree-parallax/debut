// 회사 통장의 「열기」(DEC-239): 정하는 화면으로 갔다가 뒤로 가면 통장으로 돌아옴. 한 번만.
let pending: { key: string; back: () => void } | null = null;
export const setReturn = (key: string, back: () => void) => { pending = { key, back }; };
export const clearReturn = () => { pending = null; };
/** 그 화면에서 뒤로 갈 때 부름. 통장으로 돌아갔으면 true */
export function takeReturn(key: string): boolean {
  if (pending?.key !== key) return false;
  const { back } = pending;
  pending = null;
  back();
  return true;
}
