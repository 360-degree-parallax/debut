import { describe, expect, it } from 'vitest';
import { cgName, vnBust, vnImage } from '../src/ui/vn-art';
import { activeSpeaker, chunkText, frameSize, spriteScale, splitSentences, tapStep, toneOf, typeNext, typeSplit } from '../src/ui/vn-logic';

describe('splitSentences', () => {
  it('문장 끝에서 끊는다', () => {
    expect(splitSentences('하나다. 둘이다! 셋이야?')).toEqual(['하나다.', '둘이다!', '셋이야?']);
  });
  it('3줄을 넘으면 이웃 문장을 묶어 3줄로', () => {
    const r = splitSentences('가. 나. 다. 라. 마.', 3);
    expect(r.length).toBe(3);
    expect(r.join(' ')).toBe('가. 나. 다. 라. 마.');
  });
  it('끝 문장부호가 없거나 숫자 소수점은 안 끊음', () => {
    expect(splitSentences('3.5배 늘었어요')).toEqual(['3.5배 늘었어요']);
    expect(splitSentences('')).toEqual([]);
  });
  it('따옴표 · 줄바꿈', () => {
    expect(splitSentences('"왔어요." 그가 말했다.\n다음 줄')).toEqual(['"왔어요."', '그가 말했다.', '다음 줄']);
  });
});

describe('타자 효과', () => {
  it('한 글자씩, 전체를 넘지 않음', () => {
    expect(typeNext(0, 3)).toBe(1);
    expect(typeNext(3, 3)).toBe(3);
  });
  it('보인 글 · 안 보이는 나머지로 쪼갬', () => {
    expect(typeSplit(['가', '나', '다'], 2)).toEqual(['가나', '다']);
    expect(typeSplit(['가'], 9)).toEqual(['가', '']);
    expect(typeSplit(['가'], -1)).toEqual(['', '가']);
  });
  it('탭: 타자 중이면 그 줄 끝까지, 아니면 다음 줄, 마지막이면 그대로', () => {
    expect(tapStep(0, 2, true)).toEqual({ idx: 0, done: true });
    expect(tapStep(0, 2, false)).toEqual({ idx: 1, done: false });
    expect(tapStep(2, 2, false)).toEqual({ idx: 2, done: true });
  });
});

describe('말하는 사람 · 빛깔 · 배율', () => {
  const lines = [
    { who: 'ceo', text: 'a' }, { who: 'manager', text: 'b' }, { who: '', text: 'c' }, { who: 'trainer', text: 'd' },
  ];
  it('매니저 · 해설 줄은 강조를 바꾸지 않음', () => {
    expect(activeSpeaker(lines, 0, ['ceo', 'trainer'])).toBe('ceo');
    expect(activeSpeaker(lines, 1, ['ceo', 'trainer'])).toBe('ceo');
    expect(activeSpeaker(lines, 2, ['ceo', 'trainer'])).toBe('ceo');
    expect(activeSpeaker(lines, 3, ['ceo', 'trainer'])).toBe('trainer');
  });
  it('무대에 없는 사람이 말하면 강조 없음', () => {
    expect(activeSpeaker(lines, 0, ['trainer'])).toBeNull();
    expect(activeSpeaker([{ who: 'manager', text: 'x' }], 0, ['ceo'])).toBeNull();
  });
  it('이름표 빛깔: 나 · 해설은 중립, 무대 순서대로', () => {
    expect(toneOf('manager', ['a'])).toBeNull();
    expect(toneOf('', ['a'])).toBeNull();
    expect(toneOf('b', ['a', 'b'])).toBe(1);
    expect(toneOf('zz', [])).toBeGreaterThanOrEqual(0);
  });
  it('그림 배율은 1~3 정수, 낮은 화면은 2', () => {
    expect(spriteScale(390, 844, 2)).toBe(3);
    expect(spriteScale(320, 568, 1)).toBe(2);
    expect(spriteScale(390, 844, 4)).toBe(2);
    expect(spriteScale(320, 568, 4)).toBe(1);
    expect(spriteScale(1363, 800, 4)).toBe(3);
  });
});

describe('chunkText · frameSize', () => {
  it('짧은 글은 한 덩어리, 짧은 이웃 문장은 40자 안에서 묶음', () => {
    expect(chunkText('안녕하세요.')).toEqual(['안녕하세요.']);
    expect(chunkText('가나다. 라마바.')).toEqual(['가나다. 라마바.']);
  });
  it('모든 덩어리는 40자 이하, 글자는 안 잃음', () => {
    const long = '오늘은 연습이 길어져서 다들 지쳤어요, 그래도 끝까지 해 보자고 이야기했고 모두가 고개를 끄덕였습니다. 내일은 쉬어요!';
    const r = chunkText(long);
    expect(r.every((c) => c.length <= 40)).toBe(true);
    expect(r.join('').replace(/\s/g, '')).toBe(long.replace(/\s/g, ''));
    expect(r.length).toBeGreaterThan(1);
  });
  it('공백이 없는 긴 글도 길이로 끊음', () => {
    expect(chunkText('가'.repeat(100)).every((c) => c.length <= 40)).toBe(true);
  });
  it('그림 칸은 4:3, 폭 960 이하', () => {
    const f = frameSize(1363, 800);
    expect(f.w).toBeLessThanOrEqual(960);
    expect(Math.round(f.h * 4)).toBe(Math.round(f.w * 3));
    expect(frameSize(390, 844).w).toBe(390);
  });
});

describe('vn-art 통그림 · 배경+상반신', () => {
  const cfg = { folder: 'vn/', ext: ['webp', 'png'], moods: ['base', 'smile'], defaultMood: 'base', scenes: { 'scene/a': { bg: 'office' }, 'scene/b': { cg: 'big' } } };
  const none = () => false;
  it('통그림 이름: 맵 → 없으면 / 를 - 로', () => {
    expect(cgName('scene/b', cfg)).toBe('big');
    expect(cgName('scene/x', cfg)).toBe('scene-x');
  });
  it('통그림이 있으면 그것만', () => {
    expect(vnImage('scene/b', 'ceo', undefined, (p) => p === 'vn/cg/big.png' || p === 'vn/bg/office.webp', cfg)).toEqual({ kind: 'cg', cg: 'vn/cg/big.png' });
  });
  it('배경 + 말하는 사람 상반신, 기분 없으면 base, 없는 기분은 base로', () => {
    const has = (p: string) => ['vn/bg/office.webp', 'vn/bust/ceo-base.webp', 'vn/bust/ceo-smile.png'].includes(p);
    expect(vnImage('scene/a', 'ceo', undefined, has, cfg)).toEqual({ kind: 'layer', bg: 'vn/bg/office.webp', bust: 'vn/bust/ceo-base.webp' });
    expect(vnImage('scene/a', 'ceo', 'smile', has, cfg)).toEqual({ kind: 'layer', bg: 'vn/bg/office.webp', bust: 'vn/bust/ceo-smile.png' });
    expect(vnImage('scene/a', 'ceo', 'upset', has, cfg)).toEqual({ kind: 'layer', bg: 'vn/bg/office.webp', bust: 'vn/bust/ceo-base.webp' });
    expect(vnBust('manager', undefined, has, cfg)).toBeNull();
  });
  it('배경만 있고 상반신이 없으면 bust=null, 아무것도 없으면 null(대체 그림)', () => {
    expect(vnImage('scene/a', 'ceo', undefined, (p) => p === 'vn/bg/office.webp', cfg)).toEqual({ kind: 'layer', bg: 'vn/bg/office.webp', bust: null });
    expect(vnImage('scene/a', 'ceo', undefined, none, cfg)).toBeNull();
    expect(vnImage(undefined, null, undefined, none, cfg)).toBeNull();
  });
});
