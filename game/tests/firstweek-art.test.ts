import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import fw from '../data/firstweek.json';
import { SCENE_ART } from '../src/ui/Npc';

describe('첫 주 장면 배경', () => {
  it('모든 장면에 배경 그림이 있고 파일도 있음(빠지면 빈 바탕)', () => {
    for (const s of fw.scenes) {
      const path = SCENE_ART[s.id];
      expect(path, s.id).toBeTruthy();
      expect(existsSync(resolve(__dirname, '../public', path)), path).toBe(true);
    }
  });
});
