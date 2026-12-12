import { afterEach, expect, it, vi } from 'vitest';
import { chooseCut, cuts, visibleCuts, type Cut, type Shelf } from '../src/core/pulsePhotos';
import { createStore } from '../src/ui/pulse/store';
import { ensureFeed, feedNight, reviewDraft, pulseView, tasksView } from '../src/core/feed';
import { newTestGame, R } from '../src/game';
import { serialize, deserialize } from '../src/core/save';
const sample = (n: number): Cut => ({
  id: 'id' + n,
  member: 'T01',
  name: '표승재',
  caption: '오늘 사진이에요',
  fixed: '오늘 찍은 한 장이에요',
  title: '인증',
  alt: '사진',
  preview: 'preview',
  paid: n % 2 === 1,
  ...(n % 2 === 1 ? { product: 'sku' + n } : { original: 'original' }),
});
const pool = Array.from({ length: 10 }, (_, n) => sample(n));
afterEach(() => vi.unstubAllGlobals());
it('멤버 원글 100개 → 무료 5, 유료 5. 재발행하지 않는다', () => {
  const shelf: Shelf = { count: 0, history: [] };
  for (; shelf.count < 110; shelf.count++) {
    const c = chooseCut(shelf, 'T01', pool, R.feed.photoInterval);
    if (c) {
      expect(shelf.count % 10).toBe(9);
      shelf.history.push(c.id);
    }
  }
  expect(shelf.history).toEqual(pool.map((c) => c.id));
});
it('멤버 불일치, 미제작, 상품 누락, 공개된 유료 원본은 제외한다', () => {
  const s = { count: 9, history: [] };
  expect(chooseCut(s, 'T02', pool, 10)).toBeUndefined();
  expect(chooseCut(s, 'T01', [{ ...sample(0), original: '' }], 10)).toBeUndefined();
  expect(
    chooseCut(
      { ...s, history: ['id0'] },
      'T01',
      [
        { ...sample(1), original: 'public' },
        { ...sample(3), product: '' },
      ],
      10,
    ),
  ).toBeUndefined();
});
it('다른 회차에서도 소장한 무료·유료 사진만 복원', () => {
  expect(visibleCuts(pool, [], ['sku1'], ['id0', 'id3']).map((c) => c.id)).toEqual(['id0', 'id1']);
});
it('기존 저장 → 검수 → 수정 발행 → 저장 복원, 차단 시 미소비', () => {
  const st = newTestGame(8);
  const fs = ensureFeed(st, R);
  expect(fs.photoShelf).toBeUndefined();
  fs.photoShelf = { count: 9, history: [] };
  const start = cuts.length;
  try {
    for (const m of st.members) cuts.push({ ...sample(0), id: 'test' + m.id, member: m.id, name: m.name });
    feedNight(st, R);
    const t = tasksView(st).find((x) => x.kind === 'draft')!;
    expect(t.text).toBe(sample(0).caption);
    const blocked = deserialize(serialize(st));
    reviewDraft(blocked, R, t.uid, 'block');
    expect(blocked.feed!.photoShelf).toEqual({ count: 9, history: [] });
    reviewDraft(st, R, t.uid, 'fix');
    const saved = deserialize(serialize(st));
    expect(saved.feed!.photoShelf).toEqual({ count: 10, history: [t.cutId] });
    expect(pulseView(saved, R).find((p) => p.cutId === t.cutId)?.text).toBe(sample(0).fixed);
  } finally {
    cuts.splice(start);
  }
});
it('서버 견적은 한 번만 사용하며 로컬에서 결제를 승인하지 않는다', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ product: 'sku', id: 'one', priceLabel: '시험' }))
    .mockResolvedValueOnce(Response.json({ status: 'pending' }));
  vi.stubGlobal('fetch', request);
  const store = createStore('/api/pulse');
  expect(await store.quote('sku')).toBe('시험');
  expect(await store.buy('sku')).toBe('pending');
  await expect(store.buy('sku')).rejects.toThrow();
  expect(request).toHaveBeenCalledTimes(2);
});
