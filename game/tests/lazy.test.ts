// 늦게 받는 화면(src/ui/lazy.tsx · lazy-load.ts): 그린 뒤 효과가 돌기 전에 미리 받기가 끝나도 기다림 화면에 멈추지 않는지.
import { expect, test } from 'vitest';
import { onceLoaded } from '../src/ui/lazy-load';

const never = () => { throw new Error('부르면 안 됨'); };
const settle = () => new Promise((r) => setTimeout(r, 0));

test('그린 직후 미리 받기가 먼저 끝나도 한 번 다시 그림', async () => {
  const box = onceLoaded(async () => 'POST');
  const drawn = box.get();
  expect(drawn).toBeNull(); // 기다림 화면을 그림
  await box.go(); // 효과보다 먼저 다 받음
  let redraws = 0;
  box.after(drawn, () => { redraws++; }, never);
  await settle();
  expect(redraws).toBe(1);
  expect(box.get()).toBe('POST');
});

test('받은 뒤에 연 화면은 다시 그리지 않고, 못 받으면 다음에 다시 받음', async () => {
  const ready = onceLoaded(async () => 'POST');
  await ready.go();
  ready.after(ready.get(), never, never);
  await settle();
  let tries = 0, failed = 0;
  const box = onceLoaded(async () => { if (!tries++) throw new Error('끊김'); return 'POST'; });
  box.after(box.get(), never, () => { failed++; });
  await settle();
  expect([failed, box.get()]).toEqual([1, null]);
  await box.go();
  expect(box.get()).toBe('POST');
});
