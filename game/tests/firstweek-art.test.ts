import { describe, expect, it } from 'vitest';
import fw from '../data/firstweek.json';
import { sceneArtOf } from '../src/ui/Npc';

describe('첫 주 장면 배경', () => {
  it('모든 장면에 배경 그림이 있음(빠지면 빈 바탕)', () => {
    for (const s of fw.scenes) expect(sceneArtOf(s.id), s.id).toBeTruthy(); // 그림 목록(virtual:art)에 없으면 null
  });
});
