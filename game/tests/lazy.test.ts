// 늦게 받는 화면(src/ui/lazy.tsx): 그린 뒤 효과가 돌기 전에 미리 받기가 끝나도 기다림 화면에 멈추지 않는지.
import { expect, test, vi } from 'vitest';

const h = vi.hoisted(() => ({ effects: [] as (() => void)[], redraws: 0 }));
vi.mock('preact/hooks', () => ({
  useState: (v: unknown) => [v, () => { h.redraws++; }],
  useEffect: (f: () => void) => { h.effects.push(f); },
}));
vi.mock('../src/ui/desk/Status', () => ({ Crash: () => null, Waiting: () => null }));

const settle = () => new Promise((r) => setTimeout(r, 0));

test('화면을 그린 직후 미리 받기가 끝나도 받은 화면으로 다시 그림', async () => {
  const { lazyComp, preloadNow } = await import('../src/ui/lazy');
  const Real = () => null;
  const Lazy = lazyComp(async () => Real, 1) as unknown as (p: object) => { type: unknown };
  expect(Lazy({}).type).not.toBe(Real); // 아직 못 받음 → 기다림 화면
  preloadNow(1);
  await settle(); // 효과보다 먼저 다 받음
  h.effects.splice(0).forEach((f) => f());
  await settle();
  expect(h.redraws).toBe(1);
  expect(Lazy({}).type).toBe(Real);
  h.effects.splice(0).forEach((f) => f());
  await settle();
  expect(h.redraws).toBe(1); // 받은 뒤에는 더 그리지 않음
});
