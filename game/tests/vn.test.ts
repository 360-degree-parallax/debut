import { describe, expect, it } from 'vitest';
import { cgName, vnBust, vnImage } from '../src/ui/vn-art';
import colorsJson from '../data/member-colors.json';
import { contrast, inkFor, memberColor, pairSlots, stripSpeaker } from '../src/ui/vn-logic';

describe('이름 · 따옴표 떼기', () => {
  it('이름표가 있으면 「이름:」과 바깥 「」를 뗌', () => {
    expect(stripSpeaker('신동혁: 「매니저님… 고음이 갈라졌어요.」', '신동혁')).toBe('매니저님… 고음이 갈라졌어요.');
    expect(stripSpeaker('「안녕」', '대표')).toBe('안녕');
    expect(stripSpeaker('「안녕」 그가 말했다.', '대표')).toBe('「안녕」 그가 말했다.');
    expect(stripSpeaker('「가」 「나」', '대표')).toBe('「가」 「나」');
    expect(stripSpeaker('「안녕」', '')).toBe('「안녕」');
    expect(stripSpeaker('그냥 글', '대표')).toBe('그냥 글');
  });
});

describe('vn-art: dialogue-art 인덱스 + 통그림', () => {
  const art = {
    backgrounds: { office: { asset: 'scene/portrait/office.webp' } },
    standing: {
      ceo: { default: 'neutral', expressions: { neutral: 'n/ceo/neutral.png', stern: 'n/ceo/stern.png', pensive: 'n/ceo/pensive.png' } },
      T01: { default: 'neutral', expressions: { neutral: 'm/T01/neutral.png', focus: 'm/T01/focus.png' } },
    },
  };
  const cfg = { folder: 'vn/', ext: ['webp', 'png'], moodAlias: { base: 'neutral', serious: 'stern', upset: 'pensive' }, scenes: { 'scene/a': { bg: 'office' }, 'scene/b': { cg: 'big' }, 'scene/c': { bg: 'nowhere' } }, art };
  const none = () => false;
  const only = (...ps: string[]) => (p: string) => ps.includes(p);
  it('통그림 이름: 맵 → 없으면 / 를 - 로', () => {
    expect(cgName('scene/b', cfg)).toBe('big');
    expect(cgName('scene/x', cfg)).toBe('scene-x');
  });
  it('통그림이 있으면 그것만', () => {
    expect(vnImage('scene/b', 'ceo', undefined, only('vn/cg/big.png', 'scene/portrait/office.webp'), cfg)).toEqual({ kind: 'cg', cg: 'vn/cg/big.png' });
  });
  it('배경 + 상반신: 기분 → 별칭 → 그 사람 default, 매니저는 없음', () => {
    const has = only('scene/portrait/office.webp', 'n/ceo/neutral.png', 'n/ceo/stern.png', 'm/T01/neutral.png', 'm/T01/focus.png');
    expect(vnImage('scene/a', 'ceo', undefined, has, cfg)).toEqual({ kind: 'layer', bg: 'scene/portrait/office.webp', bust: { src: 'n/ceo/neutral.png', pixel: true } });
    expect(vnBust('ceo', 'stern', has, cfg)?.src).toBe('n/ceo/stern.png');
    expect(vnBust('ceo', 'serious', has, cfg)?.src).toBe('n/ceo/stern.png'); // 별칭
    expect(vnBust('ceo', 'pensive', has, cfg)?.src).toBe('n/ceo/neutral.png'); // 파일 없음 → default
    expect(vnBust('T01', 'focus', has, cfg)?.src).toBe('m/T01/focus.png');
    expect(vnBust('T01', 'angry', has, cfg)?.src).toBe('m/T01/neutral.png'); // 모르는 기분 → default
    expect(vnBust('manager', undefined, has, cfg)).toBeNull();
    expect(vnBust('T99', undefined, has, cfg)).toBeNull(); // 인덱스에 없는 사람
  });
  it('배경만 · 상반신만 · 둘 다 없음', () => {
    expect(vnImage('scene/a', 'ceo', undefined, only('scene/portrait/office.webp'), cfg)).toEqual({ kind: 'layer', bg: 'scene/portrait/office.webp', bust: null });
    expect(vnImage('scene/c', 'ceo', undefined, only('n/ceo/neutral.png'), cfg)).toEqual({ kind: 'layer', bg: null, bust: { src: 'n/ceo/neutral.png', pixel: true } });
    expect(vnImage('scene/a', 'ceo', undefined, none, cfg)).toBeNull();
    expect(vnImage(undefined, null, undefined, none, cfg)).toBeNull();
  });
});

describe('멤버 컬러 · 글자색 대비(DEC-121)', () => {
  it('data/member-colors.json: 확정 · 출처 DEC-184 · DEC-260 · 모든 값이 #rrggbb', () => {
    const j = colorsJson as unknown as { status: string; source: string; colors: Record<string, string>; neutral: string; fallback: string[] };
    expect(j.status).toBe('확정');
    expect(j.source).toBe('DEC-184 · DEC-260');
    const all = [...Object.values(j.colors), j.neutral, ...j.fallback];
    for (const c of all) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    for (const id of ['T01', 'T02', 'T03', 'T20', 'ceo']) expect(j.colors[id]).toBeTruthy();
  });
  it('승재 퍼플 · 태건 녹색 · 도하 블루 · 준희 앰버(DEC-184 · DEC-260)', () => {
    expect(['T01', 'T02', 'T03', 'T20'].map((id) => memberColor(id)?.bg)).toEqual(['#9B7BF0', '#3FAE63', '#4C8DF0', '#F5A524']);
  });
  it('inkFor: 어떤 바탕이든 글자 대비 4.5:1 이상(색 표 전체 + 극단값)', () => {
    const j = colorsJson as unknown as { colors: Record<string, string>; fallback: string[] };
    for (const bg of [...Object.values(j.colors), ...j.fallback, '#000000', '#ffffff', '#808080', '#777777', '#767676', '#ff0000', '#00ff00', '#0000ff', '#ffff00']) {
      expect(contrast(bg, inkFor(bg))).toBeGreaterThanOrEqual(4.5);
    }
    expect(inkFor('#000000')).toBe('#ffffff');
    expect(inkFor('#ffff00')).toBe('#000000');
  });
  it('memberColor: 표 값 · 없는 id는 같은 id면 같은 fallback · 매니저 · 해설은 null', () => {
    const cfg = { colors: { A: '#112233' }, neutral: '#888888', fallback: ['#111111', '#eeeeee', '#336699'] };
    expect(memberColor('A', cfg)).toEqual({ bg: '#112233', ink: '#ffffff' });
    expect(memberColor('Z9', cfg)).toEqual(memberColor('Z9', cfg));
    expect(cfg.fallback).toContain(memberColor('Z9', cfg)!.bg);
    expect(memberColor('manager', cfg)).toBeNull();
    expect(memberColor('', cfg)).toBeNull();
  });
});

describe('두 사람 배치', () => {
  const ln = (...w: string[]) => w.map((who) => ({ who, text: 'x' }));
  it('말한 순서대로 왼쪽 → 오른쪽, 앞뒤만 바뀌고 자리는 고정', () => {
    const lines = ln('A', 'B', 'A', 'B');
    expect(pairSlots(lines, 0)).toEqual({ L: 'A', R: null, front: 'A' });
    expect(pairSlots(lines, 1)).toEqual({ L: 'A', R: 'B', front: 'B' });
    expect(pairSlots(lines, 2)).toEqual({ L: 'A', R: 'B', front: 'A' });
    expect(pairSlots(lines, 3)).toEqual({ L: 'A', R: 'B', front: 'B' });
  });
  it('매니저 · 해설 줄은 배치를 안 바꿈, 그림 없는 사람은 건너뜀', () => {
    const lines = ln('A', 'manager', '', 'X', 'B');
    expect(pairSlots(lines, 3, (w) => w !== 'X')).toEqual({ L: 'A', R: null, front: 'A' });
    expect(pairSlots(lines, 4, (w) => w !== 'X')).toEqual({ L: 'A', R: 'B', front: 'B' });
  });
  it('셋째 사람은 직전에 말한 사람 자리는 두고 다른 쪽 자리를 이어받음', () => {
    expect(pairSlots(ln('A', 'B', 'C'), 2)).toEqual({ L: 'C', R: 'B', front: 'C' });
    expect(pairSlots(ln('B', 'A', 'C'), 2)).toEqual({ L: 'C', R: 'A', front: 'C' });
  });
});
