// 늦게 불러오는 화면 도우미(Preact 기본만 씀). 처음 화면에 필요 없는 큰 화면을 따로 받아 첫 로딩을 줄인다.
// 받는 동안은 빈칸(0.3초 넘으면 기다림 화면)을 그리고, 다 받으면 바로 다시 그린다. 못 받으면 「다시 열기」 화면. 한 번 받은 뒤에는 동기 화면과 같다.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Crash, Waiting } from './desk/Status';

/** 0 = 미리 받지 않음(개발 도구), 1 = 탭 · 자주 열리는 화면(먼저 미리 받음), 2 = 가끔 열리는 창 · 장면(나중에). */
type Tier = 0 | 1 | 2;
const loaders: { tier: Tier; go: () => Promise<unknown> }[] = [];

export function lazyComp<P>(load: () => Promise<ComponentType<P>>, tier: Tier = 2): ComponentType<P> {
  let C: ComponentType<P> | null = null;
  let p: Promise<unknown> | null = null;
  const go = () => (p ??= load().then((c) => { C = c; }, (e) => { p = null; throw e; }));
  loaders.push({ tier, go });
  return function Lazy(props: P) {
    const [, set] = useState(0);
    const [failed, fail] = useState(false);
    // 그린 뒤 효과가 돌기 전에 미리 받기가 끝날 수 있으므로, 지금 값이 아니라 그릴 때 있었는지로 정함(아니면 기다림 화면에 멈춤)
    const drawn = !!C;
    useEffect(() => {
      if (!drawn) go().then(() => set((n) => n + 1), () => fail(true));
    }, []);
    return C ? <C {...(props as P & object)} /> : tier === 0 ? null : failed ? <Crash /> : <Waiting />;
  } as ComponentType<P>;
}

/** 데이터 절약 모드면 미리 받기를 모두 건너뜀(화면은 열릴 때 받음). */
const saveData = () => { try { return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; } catch { return false; } };

/** 지금 해야 하는 화면을 미리 받음(예: 프롤로그가 첫 화면이면 바로). */
export const preloadNow = (tier?: Tier) => { if (saveData()) return; for (const l of loaders) if (l.tier > 0 && (!tier || l.tier === tier)) void l.go().catch(() => undefined); };

/** 첫 화면을 그린 뒤 쉴 때 나머지를 하나씩 미리 받음 → 탭을 옮겨도 바로 열림. */
export function preloadIdle() {
  if (saveData()) return;
  const idle = (f: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
  const order = loaders.filter((l) => l.tier > 0).sort((a, b) => a.tier - b.tier);
  let i = 0;
  const next = () => {
    const l = order[i++];
    if (!l) return;
    l.go().catch(() => undefined).finally(() => idle(next));
  };
  idle(next);
}
