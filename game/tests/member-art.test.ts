// DEC-253 멤버 새 그림 교체 맵: 꺼짐 = 지금 경로 그대로 · 켜짐 = 어디에서도 옛 그림이 안 나옴.
import { afterEach, describe, expect, it } from 'vitest';
import data from '../data/member-art.json';
import { newStoryGame } from '../src/game';
import { portraitUrl } from '../src/ui/Face';
import { byeArt } from '../src/ui/FridayBye';
import { CUTS, cutBox, faceFile, forceMemberArt, geomOf, halfFile, memberArtOn, memberBg, memberImg, memberPath, memberSwap, parseMember, pickMember, standing, type ArtScreen, type CutName } from '../src/ui/member-art';
import { bustArt, faceArt, standArt } from '../src/ui/new-art';
import { bigArt, bigLayers, bigLook, cardArt } from '../src/ui/team-view';
import { lineBust } from '../src/ui/vn-expression';
import { dress, outfitArt, wearFrom } from '../src/ui/wear';
import { asMember } from '../src/ui/member-art';

const IDS = ['T01', 'T02', 'T03', 'T20'];
const OUTFITS = ['base', 'practice', 'home'] as const;
const SLOTS = Object.keys(data.slots);
const CUT_NAMES = Object.keys(CUTS).filter((k) => !k.startsWith('_')) as CutName[];
const OLD = /roster\/pixel\/(vn-v21\/|vn-1221\/T|vn-wear\/|portrait\/(T01|T02|T03|T20)\b)/;

/** 화면이 만드는 경로 전부. 처음 옷의 표정 칸은 새 폴더 이름(옛 표정 그림은 지움) */
const logical = (): string[] => IDS.flatMap((id) => [
  `roster/pixel/vn-1221/${id}.png`, `roster/pixel/portrait/${id}.webp`,
  ...SLOTS.map((s) => halfFile(id, 'base', s)),
  ...['practice', 'home'].flatMap((o) => SLOTS.map((s) => `roster/pixel/vn-wear/${id}-${o}-${s}.webp`)),
]);
afterEach(() => { forceMemberArt(null); wearFrom(null); });

describe('꺼짐: 지금 그대로', () => {
  it('처음 옷의 표정 칸은 꺼져 있어도 있는 새 그림', () => {
    forceMemberArt(false);
    for (const id of IDS) for (const s of SLOTS) {
      const p = halfFile(id, 'base', s), a0 = halfFile(id, 'base', 'A0');
      expect(memberPath(p)).toBe(a0);
      expect(portraitUrl(p)).toBe(`${import.meta.env.BASE_URL}${a0}`);
      for (const cut of CUT_NAMES.filter((c) => c !== 'face')) expect(String(memberImg(p, cut).style?.backgroundImage)).toContain(a0);
    }
  });
  it('경로 · 그림 속성 · 배경 값이 바뀌지 않음(멤버 × 표정 × 옷 전부)', () => {
    forceMemberArt(false);
    for (const p of logical().filter((x) => !x.includes('/member/'))) {
      const url = `${import.meta.env.BASE_URL}${p}`;
      expect(portraitUrl(p)).toBe(url);
      expect(memberPath(p)).toBe(p);
      for (const cut of CUT_NAMES) {
        expect(memberImg(url, cut)).toEqual({ src: url });
        expect(memberBg(p, cut)).toEqual({});
      }
    }
    for (const id of IDS) {
      expect(asMember(bigArt(id))).toBe(`art/link-live/${id}.webp`);
      expect(bigLook(id)).toEqual({});
      expect(outfitArt(id, 'home', 'A1')).toBe(`roster/pixel/vn-wear/${id}-home-A1.webp`);
      for (const o of ['practice', 'base'] as const) expect(outfitArt(id, o, 'A1')).toBe(halfFile(id, 'base', 'A0')); // 옛 연습복 그림은 지움
    }
  });
});

describe('켜짐: 옛 그림이 섞이지 않음', () => {
  const sets: [string, (p: string) => boolean][] = [
    ['아무 것도 없음', () => false],
    ['처음 옷 A0만', (p) => /-base-A0\.webp$/.test(p)],
    ['전부', () => true],
  ];
  it.each(sets)('새 파일 %s 일 때 어떤 표정 · 옷도 새 폴더', (_name, has) => {
    forceMemberArt(true);
    for (const p of logical()) {
      for (const face of [false, true]) expect(memberPath(p, face, has)).toMatch(/^roster\/pixel\/member\/T\d\d-(base|practice|home)-[A-C]\d(\.face)?\.webp$/);
    }
  });
  it('대신 고르는 차례: 같은 옷 → 같은 옷 A0 → 처음 옷 같은 표정 → 처음 옷 A0', () => {
    const ref = { id: 'T01', outfit: 'home' as const, slot: 'B2', portrait: false, match: '' };
    const only = (...names: string[]) => (p: string) => names.some((n) => p === halfFile('T01', n.split('-')[0]!, n.split('-')[1]!));
    expect(pickMember(ref, only('home-B1', 'home-A0', 'base-B2'))).toEqual({ outfit: 'home', slot: 'B1' });
    expect(pickMember(ref, only('home-A0', 'base-B2'))).toEqual({ outfit: 'home', slot: 'A0' });
    expect(pickMember(ref, only('base-B2', 'base-A0'))).toEqual({ outfit: 'base', slot: 'B2' });
    expect(pickMember(ref, only('base-A0'))).toEqual({ outfit: 'base', slot: 'A0' });
    expect(faceFile('T01', 'base', 'A0')).toBe('roster/pixel/member/T01-base-A0.face.webp');
  });
  it('화면 고르기 함수(대화 · TEAM · 의상 · 퇴근길)를 거친 결과에 옛 경로가 없음', () => {
    forceMemberArt(true);
    const s = newStoryGame(123);
    const moods = ['neutral', 'smile', 'grin', 'shy', 'surprise', 'focus', 'angry', 'down', 'moved', 'upset', 'tired', 'concern', 'relief', 'polite', 'flat', 'excited', 'playful', 'smug', 'forced'];
    for (const worn of OUTFITS) {
      wearFrom({ ...s, wardrobe: Object.fromEntries(IDS.map((id) => [id, worn])) } as never);
      const paths = IDS.flatMap((id) => [bustArt(id), standArt(id), faceArt(id), cardArt(id), dress(`roster/pixel/vn-1221/${id}.png`), byeArt(id, 'A1'),
        asMember(bigArt(id)), asMember(bigLayers(id)[0]!), outfitArt(id, worn, 'A3'), ...moods.map((m) => lineBust(id, m)!.src)]);
      for (const p of paths) {
        const url = portraitUrl(p);
        expect(url, p).not.toMatch(OLD);
        // 화면은 portraitUrl을 거친 주소를 넘김: 그래도 자르는 모양이 붙어야 함
        for (const cut of CUT_NAMES.filter((c) => c !== 'face')) expect(String(memberImg(url, cut).style?.backgroundImage), p).toContain('roster/pixel/member/');
        expect(memberImg(url, 'face').src, p).toMatch(/member\/.*\.face\.webp$/);
        for (const cut of CUT_NAMES) {
          const img = memberImg(url, cut);
          expect(img.src + JSON.stringify(img.style ?? {}), p).not.toMatch(OLD);
          expect(JSON.stringify(memberBg(p, cut)), p).not.toMatch(OLD);
          expect(memberBg(p, cut).backgroundImage, p).toContain('roster/pixel/member/');
        }
      }
      for (const id of IDS) expect(JSON.stringify(bigLook(id))).not.toMatch(OLD);
    }
  });
  it('대표 · 첫 팀 밖 사람 · 장면 그림은 그대로', () => {
    forceMemberArt(true);
    for (const p of ['roster/pixel/npc/ceo-half.webp', 'roster/pixel/vn-1221/ceo.png', 'roster/pixel/portrait/T04.webp', 'art/link-live/T01.webp', 'art/story/bday-T01.webp']) expect(memberPath(p)).toBe(p);
  });
  it('자르는 값은 모든 멤버 · 모양에서 숫자', () => {
    for (const id of IDS) for (const cut of CUT_NAMES) for (const aspect of [undefined, 1, 1.3]) {
      const b = cutBox(geomOf(id, 'base', 'A0'), cut, aspect);
      for (const v of [b.size, b.x, b.y]) expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe('화면별 먼저 켜기 (DEC-266)', () => {
  const SCREENS: ArtScreen[] = ['home', 'team', 'week'];
  const ALL: ArtScreen[] = [...SCREENS, 'story', 'link'];
  it('데이터: on은 꺼진 채 네 화면만', () => {
    expect(data.on).toBe(false);
    expect(data.screens).toEqual(ALL);
    for (const s of ALL) expect(memberArtOn(s)).toBe(true);
    expect(memberArtOn()).toBe(false);
  });
  it('네 명의 반신 · 작은 얼굴 파일이 있음', () => {
    const have = Object.keys(import.meta.glob('../public/roster/pixel/member/*.webp')).map((f) => f.split('/').at(-1));
    for (const id of IDS) for (const f of [halfFile(id, 'base', 'A0'), faceFile(id, 'base', 'A0')]) expect(have).toContain(f.split('/').at(-1));
  });
  it('처음 옷은 화면을 안 넘겨도 새 그림(옛 표정 그림은 지움)', () => {
    for (const id of IDS) for (const p of [`roster/pixel/vn-1221/${id}.png`, halfFile(id, 'base', 'B1')]) {
      expect(memberPath(p)).toBe(halfFile(id, 'base', 'A0'));
      expect(memberSwap(p)).toBe(halfFile(id, 'base', 'A0'));
      expect(String(memberImg(p, 'chest').style?.backgroundImage)).toContain(halfFile(id, 'base', 'A0'));
      expect(String(memberBg(p, 'chest').backgroundImage)).toContain(halfFile(id, 'base', 'A0'));
      expect(String(memberBg(p, 'face').backgroundImage)).toContain(faceFile(id, 'base', 'A0'));
      for (const screen of SCREENS) {
        expect(memberPath(p, false, undefined, screen)).toBe(halfFile(id, 'base', 'A0'));
        expect(memberPath(p, true, undefined, screen)).toBe(faceFile(id, 'base', 'A0'));
        expect(String(memberBg(p, 'face', { screen }).backgroundImage)).toContain(faceFile(id, 'base', 'A0'));
      }
    }
  });
  it('작은 얼굴 칸은 화면과 상관없이 새 얼굴 (DEC-311)', () => {
    for (const id of IDS) {
      const p = `roster/pixel/portrait/${id}.webp`, face = faceFile(id, 'base', 'A0');
      expect(memberSwap(p)).toBe(face);
      expect(memberImg(p, 'face').src).toBe(face);
      for (const screen of [undefined, ...SCREENS]) expect(memberPath(p, true, undefined, screen)).toBe(face);
    }
    expect(memberSwap('roster/pixel/portrait/T04.webp')).toBe('roster/pixel/portrait/T04.webp');
    forceMemberArt(false);
    expect(memberSwap('roster/pixel/portrait/T01.webp')).toBe('roster/pixel/portrait/T01.webp');
    forceMemberArt(null);
  });
  it('새 그림이 없는 옷은 지금 그 옷 그림', () => {
    for (const id of IDS) for (const o of ['home']) {
      const p = `roster/pixel/vn-wear/${id}-${o}-A0.webp`;
      for (const screen of SCREENS) {
        expect(memberPath(p, false, undefined, screen)).toBe(p);
        expect(memberBg(p, 'face', { screen })).toEqual({});
        expect(standing(p, screen)).toMatchObject({ src: p, fresh: false });
      }
    }
  });
  it('이야기 화면은 새 파일이 없는 표정 · 옷을 새 A0로(DEC-289): 한 장면에 옛 얼굴이 섞이지 않음', () => {
    for (const id of IDS) for (const p of [`roster/pixel/vn-1221/${id}.png`, halfFile(id, 'base', 'A1'), `roster/pixel/vn-wear/${id}-home-A0.webp`, `roster/pixel/vn-wear/${id}-practice-B1.webp`]) {
      expect(memberPath(p, false, undefined, 'story')).toBe(halfFile(id, 'base', 'A0'));
      expect(memberPath(p, true, undefined, 'story')).toBe(faceFile(id, 'base', 'A0'));
    }
    expect(memberPath('roster/pixel/npc/ceo-half.webp', false, undefined, 'story')).toBe('roster/pixel/npc/ceo-half.webp');
  });
  it('이야기 화면: 그 표정 새 파일이 들어오면 그 표정만 켜짐', () => {
    const has = (p: string) => p === halfFile('T01', 'base', 'A0') || p === halfFile('T01', 'base', 'A1');
    expect(memberPath(halfFile('T01', 'base', 'A1'), false, has, 'story')).toBe(halfFile('T01', 'base', 'A1'));
    expect(memberPath(halfFile('T01', 'base', 'B1'), false, has, 'story')).toBe(halfFile('T01', 'base', 'A0'));
  });
  it('TEAM의 사진 자리는 화면을 넘길 때만 새 기본 그림', () => {
    expect(asMember('art/link-live/T01.webp')).toBe('art/link-live/T01.webp');
    expect(asMember('art/link-live/T01.webp', 'team')).toBe('roster/pixel/vn-1221/T01.png');
  });
  it('세워 그릴 때의 얼굴 자리, 첫 팀 밖 · 작은 얼굴은 없음', () => {
    for (const id of IDS) expect(standing(`roster/pixel/vn-1221/${id}.png`, 'home')).toMatchObject({ fresh: true, src: halfFile(id, 'base', 'A0'), g: geomOf(id, 'base', 'A0') });
    expect(standing('roster/pixel/vn-1221/ceo.png', 'home')).toBeNull();
    expect(standing('roster/pixel/portrait/T01.webp', 'home')).toBeNull();
  });
  it('시험 스위치를 끄면 화면 목록도 꺼짐', () => {
    forceMemberArt(false);
    for (const s of ALL) expect(memberArtOn(s)).toBe(false);
  });
});

describe('맵', () => {
  const src = import.meta.glob(['../src/**/*.{ts,tsx}', '../data/**/*.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const files = Object.entries(src).map(([f, text]) => [f.slice(3), text] as const).filter(([f]) => !/(member-art\.(ts|json))$/.test(f));
  const listed = new Set(data.places.map((p) => p.code));
  it('places의 코드 파일이 실제로 있음', () => {
    for (const p of data.places) expect(Object.keys(src), p.code).toContain('../' + p.code);
  });
  it('멤버 그림 옛 경로를 쓰는 파일은 모두 places에 있음', () => {
    // art/link-live는 사진(장면)으로도 써서 장면 목록이 맡음
    const hit = files.filter(([, text]) => /vn-1221|vn-wear|pixel\/portrait\//.test(text)).map(([f]) => f);
    expect(hit.filter((f) => !listed.has(f))).toEqual([]);
  });
  it('상반신을 그리는 화면은 member-art를 거침', () => {
    // meet/bust · vn-art · vn-expression · new-art · big/art · day-arc-art는 경로만 고르고 그리지 않음
    const hit = files.filter(([f, text]) => f.endsWith('.tsx') && /\b(bustArt|standArt|byeArt|cardArt|vnBust|lineBust|bigLayers|outfitArt)\(/.test(text) && !/member-art'|from '\.\/act\/kit'|from '\.\.\/act\/kit'|bigLook/.test(text)).map(([f]) => f);
    expect(hit.filter((f) => !['src/ui/Call.tsx', 'src/ui/road/Track.tsx'].includes(f)) /* Call의 cardArt는 업무 카드 그림, Track은 big()만 내보냄 */).toEqual([]);
  });
  it('켜져 있으면 순서 1 그림이 모두 있음', () => {
    if (!memberArtOn()) return;
    const have = new Set(Object.keys(import.meta.glob('../public/roster/pixel/member/*.webp')).map((f) => f.split('/').at(-1)!.replace(/\.webp$/, '')));
    const need = IDS.flatMap((id) => OUTFITS.flatMap((o) => Object.entries(data.slots).filter(([, v]) => (v as { order: number }).order === 1).map(([s]) => `${id}-${o}-${s}`)));
    expect(need.filter((n) => !have.has(n) || !have.has(n + '.face'))).toEqual([]);
  });
});
