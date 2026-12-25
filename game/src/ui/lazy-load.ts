// 한 번만 받는 화면 묶음(lazy.tsx가 씀). 화면 없이 시험할 수 있게 따로 둔다.
export function onceLoaded<T>(load: () => Promise<T>) {
  let value: T | null = null;
  let p: Promise<unknown> | null = null;
  const go = () => (p ??= load().then((v) => { value = v; }, (e) => { p = null; throw e; }));
  return {
    get: () => value,
    go,
    /** 그린 뒤에 부름. drawn = 그릴 때 있던 값. 그 사이 미리 받기가 끝났어도 다시 그려야 하므로, 지금 값이 아니라 그릴 때 값으로 정한다(아니면 기다림 화면에 멈춤). */
    after(drawn: T | null, redraw: () => void, fail: () => void) { if (!drawn) void go().then(redraw, fail); },
  };
}
