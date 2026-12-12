// DEC-122 작은 화면 결정 묶음: ① 지난주 요청 결과 한 줄(아침 창) ③ 대화 화면 저장 · 메모 버튼 없음 ④ 코치 건너뛰기 = 안내만 끔
import { describe, expect, it } from 'vitest';
import { morningAskLine } from '../src/core/morning';
import { askResults, markAskResultsSeen } from '../src/core/raising';
import { RULES as R } from '../src/core/config';
import { coachStep } from '../src/core/coach';
import { fixedOf } from '../src/core/fixed4';
import { featureOpen, tipsLeft } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { vnClock } from '../src/ui/vn-logic';
import { act, newStoryGame } from '../src/game';
import vnSrc from '../src/ui/VnStage.tsx?raw';
import fw from '../data/firstweek.json';

describe('① 아침 창 한 줄(지난주 요청 결과)', () => {
  const withResults = (oks: boolean[]) => {
    const st = newStoryGame(7);
    st.raising = { fam: {}, restDay: -1, am: null, asks: { start: 0, end: 7, void: false, seen: false, list: [], last: oks.map((ok, i) => ({ id: `a${i}`, who: 'ceo', kind: 'rest', labelKey: 'ask.ceo.rest', ok, outcomeKey: ok ? 'ask.reward.ceo' : 'ask.miss.ceo' })) } };
    return st;
  };
  it('결과가 없거나 이미 봤으면 줄 없음', () => {
    const st = newStoryGame(7);
    expect(morningAskLine(st)).toBeNull();
    const w = withResults([true]);
    markAskResultsSeen(w);
    expect(morningAskLine(w)).toBeNull();
  });
  it('안 본 결과가 있으면 한 줄 · 건수만, 한 번 보면 카드 판 띠 쪽도 같이 접힘', () => {
    const st = withResults([true, false, false]);
    const line = morningAskLine(st)!;
    expect(line).toContain('1');
    expect(line).toContain('2');
    expect(line.includes('\n')).toBe(false);
    expect(askResults(st).length).toBe(3);
    act.raising.seen(st);
    expect(askResults(st)).toEqual([]);
    expect(morningAskLine(st)).toBeNull();
  });
  it('모두 해냈거나 모두 못 한 경우 다른 글', () => {
    expect(morningAskLine(withResults([true, true]))).not.toBe(morningAskLine(withResults([false, false])));
  });
});

describe('② 대화 화면 시계 = 「DAY n · 시:분」', () => {
  it('게임 날짜 · 시각을 두 자리로', () => {
    expect(vnClock({ day: 0, minute: 9 * 60 + 5 })).toBe('DAY 1 · 09:05');
    expect(vnClock({ day: 6, minute: 14 * 60 })).toBe('DAY 7 · 14:00');
  });
});

describe('③ 대화 화면 저장 · 메모 버튼 없음', () => {
  it('VnStage에 onSave · onMemo가 없고 글 칸에도 save · memo 키가 없음', () => {
    expect(vnSrc).not.toMatch(/onSave|onMemo|L\.save|L\.memo/);
    expect(Object.keys(fw.ui.vn)).not.toContain('save');
    expect(Object.keys(fw.ui.vn)).not.toContain('memo');
  });
});

describe('④ 코치 「건너뛰기」 = 안내만 끔', () => {
  const started = (seed: number) => {
    const st = newStoryGame(seed);
    act.nameCompany(st, '온결엔터');
    expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
    act.t4.next(st); act.t4.done(st, false);
    expect(act.t4.nameGroup(st, '온새미')).toBeNull(); act.t4.done(st, false);
    return st;
  };
  it('코치만 꺼지고 기능 열림 · 안내 건너뛰기 버튼(tipsLeft)은 그대로, 저장해도 유지', () => {
    const st = started(4);
    expect(coachStep(st, R)).not.toBeNull();
    const before = (['social', 'queue', 'link'] as const).map((f) => featureOpen(st, f, R));
    const left = tipsLeft(st, R);
    act.coachOff(st);
    expect(coachStep(st, R)).toBeNull();
    expect(st.opening!.skipTips).toBe(false);
    expect(fixedOf(st)!.coachOff).toBe(true);
    expect((['social', 'queue', 'link'] as const).map((f) => featureOpen(st, f, R))).toEqual(before);
    expect(tipsLeft(st, R)).toBe(left);
    expect(coachStep(deserialize(serialize(st)), R)).toBeNull();
  });
  it('기능은 원래 일정대로 열림(건너뛰기 전후가 같음) · 모두 열기는 따로(skipTips)', () => {
    const a = started(5), b = started(5);
    act.coachOff(b);
    for (const day of [0, 1, 2, 3, 4, 5, 6]) {
      a.day = day; b.day = day;
      for (const f of Object.keys(R.opening.unlocksFixed4)) {
        expect(featureOpen(b, f as never, R)).toBe(featureOpen(a, f as never, R));
      }
    }
    const c = started(5);
    act.skipTips(c);
    expect(c.opening!.skipTips).toBe(true);
  });
  it('옛 저장(coachOff 칸 없음)은 코치가 그대로 켜짐', () => {
    const st = started(6);
    expect('coachOff' in fixedOf(st)!).toBe(false);
    expect(coachStep(st, R)).not.toBeNull();
  });
});

describe('3b 작은 화면 + 선택지: 틀 최소 높이 · 상반신 숨김', () => {
  it('선택지가 커서 틀이 줄어들면 compact · 틀 높이 210 이상, 넉넉하면 compact 아님', async () => {
    const { vnLayout, COMPACT_FRAME_MIN } = await import('../src/ui/vn-logic');
    const tight = vnLayout({ vw: 320, vh: 568, reserved: 22 + 16 + 60 + 230, bust: true });
    expect(tight.compact).toBe(true);
    expect(tight.frameH).toBeGreaterThanOrEqual(COMPACT_FRAME_MIN);
    const roomy = vnLayout({ vw: 390, vh: 844, reserved: 98, bust: true });
    expect(roomy.compact).toBe(false);
    const small = vnLayout({ vw: 320, vh: 568, reserved: 98, bust: true });
    expect(small.compact).toBe(false);
  });
});
