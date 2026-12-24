import art from '../data/dialogue-art.json';
import { expect, it } from 'vitest';
import { vnBust } from '../src/ui/vn-art';
it('VN 5인은 대사 감정과 관계없이 승인 기본컷만 표시한다', () => {
  expect(Object.keys(art.standing).sort()).toEqual(['T01','T02','T03','T20','ceo']);
  for (const [who, cast] of Object.entries(art.standing)) {
    const src = `roster/pixel/vn-1221/${who}.png`;
    expect(cast.expressions).toEqual({neutral: src});
    for (const mood of [undefined, 'smile', 'surprised', 'wink', 'stern', 'focus', 'angry']) {
      expect(vnBust(who, mood)).toEqual({src, pixel:true});
    }
  }
});
