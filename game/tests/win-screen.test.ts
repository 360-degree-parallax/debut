// 음악방송 1위 화면(07-ideation/first-win): 그림 고르기 · 켜지는 차례 · 표의 그림 파일.
import { describe, expect, it } from 'vitest';
import ART from '../data/win-art.json';
import { winArt, winBeats } from '../src/ui/win-screen';

const IDS = ['T01', 'T02', 'T03', 'T20'];
const all = () => true;
const noFour = (p: string) => p !== ART.four.src;

describe('1위 화면의 그림', () => {
  it('네 명: 표의 차례로 네 칸', () => {
    const a = winArt([...IDS].reverse(), noFour);
    expect(a).toMatchObject({ full: true, four: null });
    expect(a.panels.map((p) => p.id)).toEqual(IDS);
    expect(a.panels.map((p) => p.art?.src)).toEqual(['activity-cards/C13.webp', 'art/story/settle-T02.webp', 'activity-cards/C05.webp', 'activity-cards/C02.webp']);
  });

  it('세 명: 있는 사람만, 4인 그림은 쓰지 않음', () => {
    const a = winArt(['T02', 'T03', 'T20'], all);
    expect(a).toMatchObject({ full: false, four: null });
    expect(a.panels.map((p) => p.id)).toEqual(['T02', 'T03', 'T20']);
  });

  it('표에 없는 멤버 · 없는 파일은 그림 없이 뒤에 둠(화면이 반신으로 대신)', () => {
    const a = winArt(['T99', 'T02', 'T01'], (p) => !p.includes('C13'));
    expect(a.panels).toMatchObject([{ id: 'T01', art: null }, { id: 'T02', art: { src: 'art/story/settle-T02.webp' } }, { id: 'T99', art: null }]);
    expect(winArt(['T01', 'T02', 'T03', 'T99'], all).four).toBeNull();
  });

  it('4인 그림 파일이 있으면 그 한 장', () => {
    expect(winArt(IDS, all).four).toBe('art/story/first-win.webp');
  });

  it('표의 그림이 실제로 있고 크기가 표와 같음', async () => {
    const fs = 'node:fs', plugin = '../tools/art-plugin.mjs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { existsSync } = await import(/* @vite-ignore */ fs);
    const { webpWidth } = await import(/* @vite-ignore */ plugin);
    expect(existsSync(`public/${ART.encore}`), ART.encore).toBe(true);
    for (const a of Object.values(ART.members)) {
      expect(existsSync(`public/${a.src}`), a.src).toBe(true);
      expect(webpWidth(`public/${a.src}`), a.src).toBe(a.w);
    }
  });
});

describe('켜지는 차례', () => {
  const lit = (first: boolean, n: number) => winBeats(first, n).map((b) => b.lit);
  it('첫 1위는 한 명씩, 다음부터는 한꺼번에', () => {
    expect(lit(true, 4)).toEqual([0, 1, 2, 3, 4, 4, 4]);
    expect(lit(false, 4)).toEqual([0, 4, 4, 4]);
    expect(lit(true, 3)).toEqual([0, 1, 2, 3, 3, 3]);
  });

  it('어둠 → 얼굴 → 글자 → 나머지', () => {
    for (const first of [true, false]) {
      const beats = winBeats(first, 4);
      expect(beats[0]).toMatchObject({ dark: true, word: false, ms: 400 });
      expect(beats.findIndex((b) => b.word)).toBe(beats.length - 2);
      expect(beats.filter((b) => b.done)).toEqual([beats.at(-1)]);
      expect(beats.find((b) => b.word)!.lit).toBe(4);
    }
  });
});
