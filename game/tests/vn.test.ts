import { describe, expect, it } from 'vitest';
import { cgName, vnBust, vnImage } from '../src/ui/vn-art';
import colorsJson from '../data/member-colors.json';
import { ILLUST_FRAME_MIN, activeSpeaker, bubbleSide, contrast, mergeNarration, narrLines, narrMax, vnBoxH, narrPerLine, inkFor, isStagePlace, memberColor, pairSlots, vnLayout, chunkMax, chunkText, spriteScale, stripSpeaker, splitSentences, tapStep, toneOf, typeNext, typeSplit } from '../src/ui/vn-logic';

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
    expect(chunkMax(100)).toBeGreaterThanOrEqual(24);
    expect(chunkMax(1363)).toBe(66); // 큰 글씨 · 상자 3줄 분량까지(2026-12-13)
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

describe('멤버 컬러 · 글자색 대비(DEC-121)', () => {
  it('data/member-colors.json: 가안 · 출처 DEC-121 · 모든 값이 #rrggbb', () => {
    const j = colorsJson as unknown as { status: string; source: string; colors: Record<string, string>; neutral: string; fallback: string[] };
    expect(j.status).toBe('가안');
    expect(j.source).toBe('DEC-121');
    const all = [...Object.values(j.colors), j.neutral, ...j.fallback];
    for (const c of all) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    for (const id of ['T01', 'T02', 'T03', 'T20', 'ceo']) expect(j.colors[id]).toBeTruthy();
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

describe('두 사람 배치 · 틀 크기 · 말풍선 쪽', () => {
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
  it('말풍선: 왼쪽 사람 → 오른쪽 위, 오른쪽 사람 → 왼쪽 위', () => {
    expect(bubbleSide('L')).toBe('right');
    expect(bubbleSide('R')).toBe('left');
    expect(bubbleSide(null)).toBe('right');
  });
  it('vnLayout: 390×844 = 상반신 ×2 · 틀 폭 366 · 높이 ≈ 58% · 아래로 35%', () => {
    const r = vnLayout({ vw: 390, vh: 844, reserved: 22 + 16 + 60, bust: true });
    expect(r.wide).toBe(false);
    expect(r.frameW).toBe(366);
    expect(r.k).toBe(2);
    expect(r.out).toBe(Math.round(512 * 0.35));
    expect(r.frameH).toBeLessThanOrEqual(Math.round(0.58 * 844));
  });
  it('vnLayout: 320×568 = ×1, 틀은 남는 세로 안, 몸이 틀 폭을 넘지 않음', () => {
    const r = vnLayout({ vw: 320, vh: 568, reserved: 98, bust: true });
    expect(r.k).toBe(1);
    expect(r.frameH).toBeGreaterThanOrEqual(170);
    expect(r.frameH + r.out + 98).toBeLessThanOrEqual(568 + 1);
  });
  it('vnLayout: 넓은 화면은 틀 최대 860 · 상반신 없으면 k=0 · out=0', () => {
    const w = vnLayout({ vw: 1363, vh: 800, reserved: 38, bust: true });
    expect(w.wide).toBe(true);
    expect(w.frameW).toBe(860);
    expect(w.k).toBeGreaterThanOrEqual(1);
    const n = vnLayout({ vw: 390, vh: 844, reserved: 98, bust: false });
    expect(n.k).toBe(0);
    expect(n.out).toBe(0);
  });
  it('조명 · 반짝임은 연습실 · 무대 · 대기실만', () => {
    expect(isStagePlace('practice-room')).toBe(true);
    expect(isStagePlace('backstage')).toBe(true);
    expect(isStagePlace('ceo-office')).toBe(false);
    expect(isStagePlace(null)).toBe(false);
  });
});

describe('mergeNarration (DEC-127)', () => {
  const N = (text: string) => ({ who: '', text });
  const S = (who: string, text: string) => ({ who, name: who, text });
  it('빈 입력은 빈 배열', () => {
    expect(mergeNarration([], 40)).toEqual([]);
  });
  it('이어지는 해설만 한 문단으로 이어 합침 · parts에 원래 줄이 남음', () => {
    const r = mergeNarration([N('하나'), N('둘'), N('셋')], 40);
    expect(r).toHaveLength(1);
    expect(r[0]!.text).toBe('하나 둘 셋');
    expect(r[0]!.parts.map((x) => x.text)).toEqual(['하나', '둘', '셋']);
  });
  it('말하는 사람 줄은 절대 안 합침 · 해설은 사람 줄 앞뒤로 따로', () => {
    const r = mergeNarration([N('가'), N('나'), S('ceo', '말1'), S('ceo', '말2'), N('다'), N('라')], 40);
    expect(r.map((x) => x.text)).toEqual(['가 나', '말1', '말2', '다 라']);
    expect(r.map((x) => x.who)).toEqual(['', 'ceo', 'ceo', '']);
    expect(mergeNarration([S('a', 'x'), S('a', 'y')], 99)).toHaveLength(2);
  });
  it('매니저 줄도 해설이 아님(합치지 않음)', () => {
    expect(mergeNarration([N('가'), S('manager', '나'), N('다')], 40)).toHaveLength(3);
  });
  it('글자 수 한도(줄바꿈 포함)를 넘으면 새 상자', () => {
    const r = mergeNarration([N('aaaaa'), N('bbbbb'), N('ccccc')], 11);
    expect(r.map((x) => x.text)).toEqual(['aaaaa bbbbb', 'ccccc']);
    expect(mergeNarration([N('aaaaa'), N('bbbbb')], 10).map((x) => x.text)).toEqual(['aaaaa', 'bbbbb']); // 5+1+5=11 > 10
  });
  it('한 줄만으로 한도를 넘어도 쪼개지 않고 혼자 한 상자', () => {
    const r = mergeNarration([N('x'.repeat(50)), N('y')], 20);
    expect(r.map((x) => x.text)).toEqual(['x'.repeat(50), 'y']);
  });
  it('줄 수 한도: 줄당 글자 수(perLine)로 어림한 줄이 maxLines를 넘으면 나눔', () => {
    const r = mergeNarration([N('가나다라마'), N('가나다라마'), N('가나다라마')], 999, 6, 2); // 이어 쓰기: 11자 = 2줄, 17자 = 3줄
    expect(r.map((x) => x.text)).toEqual(['가나다라마 가나다라마', '가나다라마']);
  });
  it('입력을 바꾸지 않음', () => {
    const src = [N('a'), N('b')];
    mergeNarration(src, 40);
    expect(src).toEqual([N('a'), N('b')]);
  });
  it('한도 함수: 작은 화면에서도 상자 4줄 안(320 · 390)', () => {
    expect(narrPerLine(320)).toBeGreaterThanOrEqual(10);
    expect(narrMax(320)).toBe(Math.floor(narrPerLine(320) * 3.4));
    expect(narrMax(390)).toBeGreaterThan(narrMax(320));
    expect(narrMax(1363)).toBe(narrMax(2000)); // 상자 폭은 틀 최대 860에서 멈춤
    expect(narrMax(390, 5)).toBe(Math.floor(narrPerLine(390) * 4.4));
  });
  it('글 상자 높이는 화면의 26%(150~240) · 해설 줄 수 4~6', () => {
    expect(vnBoxH(568)).toBe(150);
    expect(vnBoxH(844)).toBe(219);
    expect(vnBoxH(2000)).toBe(240);
    expect(narrLines(568, 320)).toBe(3); // 글씨를 키워(16~19px) 줄 수는 3~5
    expect(narrLines(844, 390)).toBe(5);
    expect(narrLines(300)).toBe(3);
  });
});

describe('vnLayout: 큰 일러스트만(pixel=false, DEC-127)', () => {
  it('틀 밖으로 안 나옴(out=0) · 틀은 남는 세로를 거의 다(화면 − 예약, 글 상자는 틀 안 아래)', () => {
    const r = vnLayout({ vw: 390, vh: 844, reserved: 98, bust: true, pixel: false });
    expect(r.out).toBe(0);
    expect(r.compact).toBe(false);
    expect(r.frameH).toBe(844 - 98);
  });
  it('320×568: 선택지가 없으면 일러스트가 들어갈 만큼(≥ ILLUST_FRAME_MIN)', () => {
    const r = vnLayout({ vw: 320, vh: 568, reserved: 98, bust: true, pixel: false });
    expect(r.compact).toBe(false);
    expect(r.frameH).toBeGreaterThanOrEqual(ILLUST_FRAME_MIN);
  });
  it('긴 선택지로 틀이 모자라면 compact(그림 숨김) · 틀은 글 상자가 들어갈 최소 높이 이상', () => {
    const r = vnLayout({ vw: 320, vh: 568, reserved: 22 + 16 + 60 + 230, bust: true, pixel: false });
    expect(r.compact).toBe(true);
    expect(r.frameH).toBeGreaterThanOrEqual(210);
    expect(r.out).toBe(0);
  });
  it('도트가 섞이면(pixel 기본값) 예전처럼 틀 밖 자리를 잡음', () => {
    expect(vnLayout({ vw: 390, vh: 844, reserved: 98, bust: true }).out).toBeGreaterThan(0);
    expect(vnLayout({ vw: 390, vh: 844, reserved: 98, bust: false, pixel: false }).k).toBe(0);
  });
});
