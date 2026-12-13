// 일러스트 표정 이름표가 실제 파일을 가리키는지(virtual:art = 실제 public 폴더 목록으로), 정지 그림 · 대화 상반신 연결.
import { describe, expect, it } from 'vitest';
import alias from '../data/expression-alias.json';
import { ALIAS_CFG, cropStyle, faceCrop, illustFor } from '../src/ui/illust';
import { stillSibling } from '../src/ui/still-frame';
import { hasBust, vnBust } from '../src/ui/vn-art';
import { artList } from '../src/art';

const ART = new Set(artList());
const has = (p: string) => ART.has(p);

describe('표정 이름표 → 실제 파일', () => {
  for (const [id, map] of Object.entries(alias.people)) {
    it(`${id}: 모든 이름표가 움직이는 파일 · 정지 파일을 가리킴`, () => {
      for (const [common, file] of Object.entries(map)) {
        for (const folder of [alias.motion, alias.still]) {
          const p = `${alias.folder}${id}/${folder}/${file}.${alias.ext}`;
          expect(has(p), `${id}.${common} → ${folder}/${file}.${alias.ext}`).toBe(true);
        }
      }
      expect(map.neutral).toBeTruthy();
    });
    it(`${id}: 움직이는 폴더와 정지 폴더의 파일 이름이 같음`, () => {
      const names = (f: string) => artList().filter((p) => p.startsWith(`${alias.folder}${id}/${f}/`)).map((p) => p.split('/').pop()).sort();
      const a = names(alias.motion);
      const b = names(alias.still);
      expect(a.length).toBeGreaterThan(0);
      expect(b).toEqual(a);
    });
  }
  it('T20 ok는 confident(smile 파일 없음)', () => { expect(alias.people.T20.ok).toBe('confident'); });
});

describe('정지 그림 찾기(cutout-web)', () => {
  const m = 'roster/illustration/standing/T01/cutout-web/smile.webp';
  it('움직이는 폴더 → 정지 폴더 같은 이름이 먼저', () => {
    expect(stillSibling(m, has, ALIAS_CFG)).toBe('roster/illustration/standing/T01/cutout-web/smile.webp');
  });
  it('정지 폴더에 없으면 .still.webp, 그것도 없으면 null', () => {
    const only = new Set([m.replace('.webp', '.still.webp')]);
    expect(stillSibling(m, (p) => only.has(p), ALIAS_CFG)).toBe(m.replace('.webp', '.still.webp'));
    expect(stillSibling(m, () => false, ALIAS_CFG)).toBeNull();
  });
  it('실제 목록의 모든 일러스트에 정지 그림이 있음', () => {
    for (const [id, map] of Object.entries(alias.people)) {
      for (const f of new Set(Object.values(map))) {
        const p = illustFor(id, undefined, has) && `${alias.folder}${id}/${alias.motion}/${f}.webp`;
        expect(stillSibling(p as string, has, ALIAS_CFG), `${id}/${f}`).toBe(`${alias.folder}${id}/${alias.still}/${f}.webp`);
      }
    }
  });
});

describe('대화 상반신은 픽셀 먼저, 없으면 일러스트(사용자 2026-12-13)', () => {
  it('픽셀 상반신이 있으면 pixel:true', () => {
    expect(vnBust('T01', 'smile', has)?.pixel).toBe(true);
    expect(vnBust('ceo', 'smile', has)?.src).toBe('roster/pixel/npc-bust/ceo/smile.webp');
  });
  it('픽셀이 없을 때 일러스트 → pixel:false + 별칭 거침', () => {
    const ill = (p: string) => !p.includes('/pixel/') && ART.has(p);
    expect(vnBust('T01', 'down', ill)).toEqual({ src: 'roster/illustration/standing/T01/cutout-web/annoyed.webp', pixel: false });
    expect(vnBust('ceo', 'ok', ill)?.src).toBe('roster/illustration/standing/ceo/cutout-web/permission.webp');
    expect(vnBust('T20', 'grin', ill)?.src).toBe('roster/illustration/standing/T20/cutout-web/confident.webp'); // 도트 표정 이름 → smile
    expect(vnBust('T01', undefined, ill)?.src).toMatch(/cutout-web\/neutral\.webp$/);
    expect(hasBust('T03', ill)).toBe(true);
  });
  it('일러스트가 없어도 도트 상반신, 둘 다 없으면 null · 매니저 null', () => {
    const px = vnBust('T01', 'smile', (p) => !p.includes('/illustration/'));
    expect(px?.pixel).toBe(true);
    expect(vnBust('T05', 'smile', has)?.pixel ?? true).toBe(true);
    expect(vnBust('manager', 'smile', has)).toBeNull();
  });
});

describe('채팅 얼굴 자르기', () => {
  it('일러스트가 있는 모든 사람에게 얼굴 상자 + 정지 그림 파일', () => {
    for (const id of Object.keys(alias.people)) {
      const c = faceCrop(id, undefined, has);
      expect(c, id).not.toBeNull();
      expect(c!.src).toBe(`${alias.folder}${id}/${alias.still}/neutral.webp`);
    }
  });
  it('표정 · 없는 사람 · 파일 없음', () => {
    expect(faceCrop('T01', 'down', has)!.src).toMatch(/cutout-web\/annoyed\.webp$/);
    expect(faceCrop('T05', 'smile', has)).toBeNull();
    expect(faceCrop('T01', 'smile', () => false)).toBeNull();
  });
  it('자르기 값: 얼굴 가운데가 칸 가운데, 값이 상식 범위', () => {
    expect(cropStyle({ x: 50, y: 20, zoom: 2 })).toBe('width:200%;height:auto;left:-50%;top:0%');
    for (const b of Object.values(alias.face).filter((v): v is { x: number; y: number; zoom: number } => typeof v === 'object' && 'x' in v)) {
      expect(b.x).toBeGreaterThan(20); expect(b.x).toBeLessThan(80);
      expect(b.y).toBeGreaterThan(5); expect(b.y).toBeLessThan(50);
      expect(b.zoom).toBeGreaterThanOrEqual(1.5); expect(b.zoom).toBeLessThanOrEqual(3.5);
    }
  });
});
