import { describe, expect, it } from 'vitest';
import { cgName, vnBust, vnImage } from '../src/ui/vn-art';
import { activeSpeaker, chunkMax, chunkText, spriteScale, stripSpeaker, splitSentences, tapStep, toneOf, typeNext, typeSplit } from '../src/ui/vn-logic';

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
  it('도트 배율: 정수, ×3 이하, 여러 명은 가로 폭에 맞춤', () => {
    expect(spriteScale(390, 844, 1)).toBe(3);
    expect(spriteScale(320, 568, 1)).toBe(3);
    expect(spriteScale(390, 844, 4)).toBe(2);
    expect(spriteScale(1363, 800, 4)).toBe(3);
    expect(spriteScale(200, 300, 4)).toBe(1);
  });
  it('이름표가 있으면 「이름:」과 바깥 「」를 뗌', () => {
    expect(stripSpeaker('신동혁: 「매니저님… 고음이 갈라졌어요.」', '신동혁')).toBe('매니저님… 고음이 갈라졌어요.');
    expect(stripSpeaker('「안녕」', '대표')).toBe('안녕');
    expect(stripSpeaker('「안녕」 그가 말했다.', '대표')).toBe('「안녕」 그가 말했다.');
    expect(stripSpeaker('「가」 「나」', '대표')).toBe('「가」 「나」');
    expect(stripSpeaker('「안녕」', '')).toBe('「안녕」');
    expect(stripSpeaker('그냥 글', '대표')).toBe('그냥 글');
  });
  it('한 번 탭 분량: 좁은 폭일수록 짧게, 24~44자', () => {
    expect(chunkMax(320)).toBeLessThan(chunkMax(390));
    expect(chunkMax(100)).toBe(24);
    expect(chunkMax(1363)).toBe(44);
  });
});

describe('chunkText', () => {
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
