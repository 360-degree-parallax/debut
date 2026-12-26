import { afterEach, expect, test } from 'vitest';
import data from '../data/scene-stand.json';
import art from '../data/member-art.json';
import vn from '../data/vn-art.json';
import dialogue from '../data/dialogue-art.json';
import bond from '../data/bond-scenes.json';
import { hasArt } from '../src/art';
import { sceneShot } from '../src/ui/scene-stand';
import { forceMemberArt } from '../src/ui/member-art';

afterEach(() => forceMemberArt(null));

test('옛 얼굴이 든 장면은 새 멤버로, 사람 없는 장면은 그림 그대로', () => {
  expect(sceneShot('art/story/w13.webp', () => false)).toMatchObject({ kind: 'stand', who: ['T01', 'T02', 'T03', 'T20'] });
  expect(sceneShot('art/bond/B01.webp', () => false)).toMatchObject({ kind: 'stand' });
  expect(sceneShot('art/story/w54.webp', () => false)).toEqual({ kind: 'art', src: 'art/story/w54.webp' });
});
test('새 그림이 들어온 장면만 저절로 켜짐', () => {
  const has = (p: string) => p === 'art/new/story/w13.webp';
  expect(sceneShot('art/story/w13.webp', has)).toEqual({ kind: 'art', src: 'art/new/story/w13.webp' });
  expect(sceneShot('art/story/w108.webp', has).kind).toBe('stand');
});
test('같은 이름으로 새 그림을 넣은 1인 장면은 그 그림을 보임(DEC-292)', () => {
  expect(sceneShot('art/bond/B01.webp')).toEqual({ kind: 'art', src: 'art/bond/B01.webp' });
  expect(sceneShot('art/story/w17.webp')).toEqual({ kind: 'art', src: 'art/story/w17.webp' });
  expect(sceneShot('art/story/w13.webp').kind).toBe('stand');
});
test('새 멤버 그림을 끄거나 전부 바꾸면 원래 경로', () => {
  for (const v of [false, true]) {
    forceMemberArt(v);
    expect(sceneShot('art/story/w13.webp', () => false)).toEqual({ kind: 'art', src: 'art/story/w13.webp' });
  }
});
test('표의 장면은 옛 그림 목록에 있고 배경 파일이 있음', () => {
  const old = new Set(art.scenes.map((x) => x.file));
  for (const [k, v] of Object.entries(data.cuts) as [string, { bg?: string }][]) {
    expect(old.has(k), k).toBe(true);
    if (v.bg) expect(hasArt(v.bg), v.bg).toBe(true);
  }
});
test('관계 이야기마다 장소가 있음', () => {
  const scenes = vn.scenes as Record<string, { bg?: string }>;
  const places = dialogue.backgrounds as Record<string, { asset: string }>;
  const ids = [...bond.scenes.map((x) => x.id), bond.drink.id, bond.order.id, ...['T01', 'T02', 'T03', 'T20'].flatMap((m) => ['B17-' + m, 'B18-' + m])];
  for (const id of ids) {
    const bg = scenes['bond/' + id]?.bg;
    expect(bg, id).toBeTruthy();
    expect(hasArt(places[bg!]!.asset), id).toBe(true);
  }
});
test('뺀 그림은 새 그림이 올 때까지 인물 화면으로 보임(DEC-386)', () => {
  for (const [k, who] of Object.entries(data.retired)) {
    expect(hasArt(k), k).toBe(true);
    expect(sceneShot(k, () => true).kind, k).toBe(k.startsWith('art/') ? 'art' : 'stand'); // art/new에 새 그림이 있으면 그 그림
    expect(sceneShot(k), k).toEqual({ kind: 'stand', who });
  }
});
