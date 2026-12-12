// 튜토리얼 강조(코치 마크) 단계: 새 저장 첫 이틀만, 상태에서 계산(저장 칸 없음), 안내 건너뛰기 · 옛 저장 · 소개 중에는 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { coachParts, coachStep, coachText, type CoachStep } from '../src/core/coach';
import { fixedOf } from '../src/core/fixed4';
import { forceIncident } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { act, newStoryGame } from '../src/game';

const started = (seed: number): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const intro = (st: GameState) => {
  act.t4.next(st);
  act.t4.done(st, false);
  expect(act.t4.nameGroup(st, '온새미')).toBeNull();
  act.t4.done(st, false);
};
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const uid = (st: GameState) => st.hand!.cards.find((c) => c.task === 'train_team4')!.uid;
const run = (st: GameState) => {
  expect(act.hand.start(st)).toBe(true);
  for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
  expect(st.phase).toBe('night');
};
const next = (st: GameState) => { clearUrgent(st); act.endDay(st); };
const ids = (c: CoachStep | null) => c && `${c.id}:${c.day}:${c.cands.map((x) => x.id).join(',')}`;
const reload = (st: GameState) => deserialize(serialize(st));

describe('coachStep: 첫 이틀 순서', () => {
  for (const seed of [1, 2, 3, 5, 8]) {
    it(`시드 ${seed}: DAY 1 칸 놓기 → 시작 → 마치기 → DAY 2 → LINK`, () => {
      const st = started(seed);
      expect(coachStep(st, R)).toBeNull(); // 소개 전
      act.t4.next(st);
      expect(coachStep(st, R)).toBeNull(); // 단체 인사
      act.t4.done(st, false);
      expect(coachStep(st, R)).toBeNull(); // 이름 짓기
      act.t4.nameGroup(st, '온새미');
      act.t4.done(st, false);
      // DAY 1: 칸이 비었음 → 카드 놓기(타일 · 카드 · 넣기 후보)
      let c = coachStep(st, R)!;
      expect(ids(c)).toBe('place:0:tile,card,confirm');
      expect(st.hand!.cards.some((x) => x.task === 'train_team4')).toBe(true);
      expect(c.cands[1]!.target).toBe('.wcards .wcard[data-task="train_team4"]');
      expect(c.cands.every((x) => ['trainer', 'senior', 'ceo'].includes(x.guide))).toBe(true);
      // 칸을 채우면 시작(DAY 1은 방식 목록이 없어도 후보로 둠)
      expect(act.hand.place(st, 'am', uid(st))).toBe(true);
      c = coachStep(st, R)!;
      expect(ids(c)).toBe('start:0:approach,start');
      run(st);
      expect(ids(coachStep(st, R))).toBe('end:0:end');
      next(st);
      // DAY 2
      expect(st.day).toBe(1);
      expect(ids(coachStep(st, R))).toBe('place:1:tile,card,confirm');
      act.hand.place(st, 'am', uid(st));
      act.hand.approach(st, 'am', 'free');
      expect(ids(coachStep(st, R))).toBe('start:1:approach,start');
      run(st);
      // 저녁: 첫 LINK 열기 → 열면 마치기
      expect(ids(coachStep(st, R))).toBe('link:1:link');
      act.t4.openLink(st);
      expect(ids(coachStep(st, R))).toBe('end:1:end');
      next(st);
      expect(coachStep(st, R)).toBeNull(); // DAY 3부터 없음
    });
  }

  it('[나중에]를 눌러도 마치기로 넘어간다', () => {
    const st = started(4);
    intro(st);
    act.hand.place(st, 'am', uid(st)); run(st); next(st);
    act.hand.place(st, 'am', uid(st)); run(st);
    expect(coachStep(st, R)!.id).toBe('link');
    expect(act.t4.later(st)).toBe(true);
    expect(coachStep(st, R)!.id).toBe('end');
  });

  it('급한 사건 · 전화가 있으면 막지 않는다', () => {
    const st = started(6);
    intro(st);
    expect(coachStep(st, R)).not.toBeNull();
    const inc = forceIncident(st, 'sick', ['T03']);
    if (inc?.blocking) expect(coachStep(st, R)).toBeNull();
  });
});

describe('coachStep: 끄는 경우', () => {
  it('옛 저장(셀렉 흐름)에는 없다', () => {
    const st = newStoryGame(7, 'select');
    expect(coachStep(st, R)).toBeNull();
    act.nameCompany(st, '온결엔터');
    act.prologue(st, '한결', 'f', 'nerve');
    for (let d = 0; d < 3; d++) { expect(coachStep(st, R)).toBeNull(); st.day = d; }
  });
  it('안내 건너뛰기 · 소개 건너뛰기 뒤에는 없다', () => {
    const a = started(8); intro(a);
    expect(coachStep(a, R)).not.toBeNull();
    act.skipTips(a);
    expect(coachStep(a, R)).toBeNull();
    const b = started(9);
    act.t4.done(b, true); // 소개 건너뛰기(이름은 지음)
    act.t4.nameGroup(b, '온새미'); act.t4.done(b, false);
    expect(fixedOf(b)!.skipped).toBe(true);
    expect(coachStep(b, R)).toBeNull();
  });
  it('불러와도 같은 단계(저장 칸 없음)', () => {
    const st = started(10); intro(st);
    expect(ids(coachStep(reload(st), R))).toBe(ids(coachStep(st, R)));
    act.hand.place(st, 'am', uid(st));
    expect(ids(coachStep(reload(st), R))).toBe('start:0:approach,start');
    run(st);
    expect(ids(coachStep(reload(st), R))).toBe('end:0:end');
    next(st);
    expect(ids(coachStep(reload(st), R))).toBe('place:1:tile,card,confirm');
    const raw = JSON.parse(serialize(st));
    expect(Object.keys(raw.opening)).not.toContain('coach'); expect(Object.keys(raw)).not.toContain('coach');
  });
});

describe('말풍선 글', () => {
  it('[[낱말]]은 강조 조각', () => {
    expect(coachParts('[[블록]]을 눌러요')).toEqual([{ t: '블록', em: true }, { t: '을 눌러요', em: false }]);
    expect(coachParts('앞 [[a]] 중간 [[b]] 끝')).toEqual([{ t: '앞 ', em: false }, { t: 'a', em: true }, { t: ' 중간 ', em: false }, { t: 'b', em: true }, { t: ' 끝', em: false }]);
    expect(coachParts('짝 없는 [[표시')).toEqual([{ t: '짝 없는 [[표시', em: false }]);
    expect(coachParts('')).toEqual([]);
  });
  it('후보마다 글 칸이 있다', () => {
    for (const k of ['tile', 'card', 'confirm', 'approach', 'start', 'end', 'link'] as const) expect(coachText(k).length).toBeGreaterThan(0);
  });
});
