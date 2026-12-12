// 첫 7일 대본(Codex DAY 1~7, data/tutorial-scenes.json · core/tutscene.ts): 주요 가지를 엔진으로 끝까지 돌려 본다.
// 확인: 예외 없음 · 가지에 맞는 줄 · 「(자리글)」 없음 · 건너뛰기 · 옛 저장(새 칸 없음). 숨김 값 · 변수 이름은 text-sweep 시험이 따로 본다.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { fixedIntroView, fixedOf, fixedRecord, LINK_THREAD } from '../src/core/fixed4';
import type { GameState } from '../src/core/model';
import { openWeekReport } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { tutPick, tutPending, TS, tutFlags, scenesOn, type TutSlot } from '../src/core/tutscene';
import { act, newStoryGame } from '../src/game';
import tutorial from '../data/tutorial.json';

type Slot = Exclude<TutSlot, 'prologue' | 'intro'>;
interface Opts { set2?: 'nerve' | 'head'; greet?: 'A' | 'B'; skip?: boolean; link?: 'time' | 'front' | 'none'; solo?: '1' | '2'; first?: string; sj?: '1' | '2'; pick?: 'team' | 'history' | 'later'; rental?: '1' | '2'; last?: '1' | '2' }
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };

/** 새 저장을 대본 프롤로그 · 소개까지 끝낸 판. */
function script(seed: number, o: Opts = {}): GameState {
  const st = newStoryGame(seed);
  act.tut.gender(st, 'f');
  expect(act.tut.choose(st, 'd1.pro-b', o.set2 ?? 'nerve')).toBe(true);
  expect(act.tut.finishPrologue(st)).toBe(true);
  expect(st.company.name).toBe('일신기획'); // 새 저장 회사 이름은 고정(입력 · 간판 줄 없음)
  expect(fixedOf(st)!.script).toBe(true);
  expect(fixedIntroView(st)!.step).toBe('door');
  if (o.skip) {
    expect(act.tut.nameManager(st, '한결')).toBeNull();
    expect(act.t4.done(st, true)).toBe(true);
  } else {
    act.t4.next(st);
    expect(act.tut.nameManager(st, '한결')).toBeNull();
    expect(act.tut.choose(st, 'd1.greet', o.greet ?? 'B')).toBe(true);
    act.t4.done(st, false);
  }
  expect(act.t4.nameGroup(st, '온새미')).toBeNull();
  act.t4.done(st, false);
  expect(fixedIntroView(st)).toBeNull();
  return st;
}
const texts = (v: ReturnType<typeof tutPick>): string[] => (v ? [...v.lines, ...(v.choice?.options.flatMap((x) => x.lines) ?? []), ...v.after].map((l) => l.text) : []);
/** 이 시간대 장면을 하나씩 끝까지(고르기는 정책대로). 본 장면 id와 글을 돌려줌. */
function drain(st: GameState, slot: Slot, o: Opts, seen: Record<string, string[]>) {
  for (let i = 0; i < 20; i++) {
    const v = tutPick(st, R, slot);
    if (!v) return;
    if (v.choice && !v.choice.picked) {
      const want: Record<string, string | undefined> = { solo: o.solo, sj: o.sj, pick: o.pick, rental: o.rental, last: o.last };
      const opt = v.choice.options.find((x) => x.id === want[v.choice!.id]) ?? v.choice.options[0]!;
      expect(act.tut.choose(st, v.id, opt.id)).toBe(true);
      expect(act.tut.choose(st, v.id, opt.id)).toBe(false); // 장면마다 한 번
      seen[v.id] = texts(tutPick(st, R, slot));
    } else seen[v.id] = texts(v);
    expect(act.tut.done(st, v.id)).toBe(true);
    expect(act.tut.done(st, v.id)).toBe(false);
  }
  throw new Error('장면이 끝나지 않음: ' + slot);
}
const all = (seen: Record<string, string[]>, id: string): string => (seen[id] ?? []).join('\n');
const joint = (st: GameState, approach?: string) => {
  const uid = st.hand!.cards.find((c) => c.task === 'train_team4')?.uid;
  if (!uid) return false;
  expect(act.hand.place(st, 'am', uid)).toBe(true);
  if (approach) act.hand.approach(st, 'am', approach);
  return true;
};
function runDay(st: GameState, o: Opts, seen: Record<string, string[]>, approach?: string) {
  drain(st, 'morning', o, seen);
  joint(st, approach);
  expect(act.hand.start(st)).toBe(true);
  for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
  expect(st.phase).toBe('night');
  drain(st, 'night', o, seen);
}
const next = (st: GameState) => { clearUrgent(st); act.endDay(st); };
const SEEDS = [1, 2, 3, 5, 8, 13];

describe('대본 글: 자리글이 남지 않음', () => {
  it('tutorial.json · tutorial-scenes.json 어디에도 「(자리글)」 · _todo가 없다', () => {
    const a = JSON.stringify(tutorial);
    const b = JSON.stringify(TS);
    expect(a).not.toContain('(자리글)');
    expect(b).not.toContain('(자리글)');
    expect(a).not.toContain('_todo');
    expect(b).not.toContain('_todo');
  });
  it('모든 장면 줄에 who · text가 있고 새 변수는 이름 · 그룹뿐이다', () => {
    const vars = new Set<string>();
    for (const sc of TS.scenes) {
      const ls = [...sc.lines, ...(sc.after ?? []), ...(sc.choice?.options.flatMap((o) => o.lines ?? []) ?? [])];
      expect(ls.length).toBeGreaterThan(0);
      for (const l of ls) { expect(typeof l.text).toBe('string'); for (const m of l.text.matchAll(/\{([^}]+)\}/g)) vars.add(m[1]!); }
    }
    expect([...vars].every((v) => v === '이름' || v === '그룹')).toBe(true);
  });
});

describe('DAY 1: 프롤로그 · 소개 · 첫 근무', () => {
  it('프롤로그 SET 2 첫 선택이 옛 nerve · head 효과를 한 번만 준다', () => {
    const a = script(3, { set2: 'nerve' });
    const b = script(3, { set2: 'head' });
    expect(tutFlags(a)['d1.set2']).toBe('nerve');
    expect(tutFlags(b)['d1.set2']).toBe('head');
    expect(a.manager.name).toBe('한결');
    expect(JSON.stringify(a.manager) === JSON.stringify(b.manager)).toBe(false); // 효과가 다름
    expect(act.tut.finishPrologue(a)).toBe(false); // 두 번 적용 안 됨
  });
  it('소개 인사 질문 A · B가 카드 첫인사를 바꾼다(승재만)', () => {
    const a = script(4, { greet: 'A' }); const b = script(4, { greet: 'B' });
    expect(tutFlags(a)['d1.greet']).toBe('A'); expect(tutFlags(b)['d1.greet']).toBe('B');
  });
  it('첫 근무 밤: 연습 결과에 맞는 기록 줄 · 나가는 장면, 오늘 기록 상자는 겹치지 않음', () => {
    for (const seed of SEEDS) {
      const st = script(seed);
      const seen: Record<string, string[]> = {};
      runDay(st, {}, seen);
      expect(seen['d1.night']?.length).toBeGreaterThan(0);
      expect(all(seen, 'd1.night')).toContain(fixedOf(st)!.first!.grade === 'great' || fixedOf(st)!.first!.grade === 'success' ? tutorial.record.day0.ok : tutorial.record.day0.bad);
      expect(fixedRecord(st)).toBeNull();
      expect(seen['d1.leave']?.length).toBeGreaterThan(0);
    }
  });
});

describe('DAY 2 ~ 7 가지', () => {
  for (const [name, o] of [
    ['시간 확인 · 나중에 혼자 연습', { link: 'time', solo: '1', sj: '1', pick: 'team', rental: '1', last: '1' }],
    ['앞부분 같이 · 기록 보기', { link: 'front', solo: '2', sj: '2', pick: 'history', rental: '2', last: '2' }],
    ['연락 안 함 · 나중에', { link: 'none', pick: 'later' }],
  ] as [string, Opts][]) {
    for (const seed of [2, 13]) {
      it(`${name} · 시드 ${seed}`, () => {
        const st = script(seed, { greet: seed % 2 ? 'A' : 'B' });
        const seen: Record<string, string[]> = {};
        runDay(st, o, seen); // DAY 1
        next(st); expect(st.day).toBe(1);
        runDay(st, o, seen, seed % 2 ? 'free' : 'order'); // DAY 2
        expect(seen['d2.morning']?.length).toBeGreaterThan(0);
        expect(!!seen['d2.after'] !== !!seen['d2.idle']).toBe(true);
        // 저녁 LINK 한 번 → 답
        if (o.link !== 'none') {
          expect(fixedOf(st)!.link).toBe('sent');
          expect(act.t4.openLink(st)).toBe('T20');
          expect(act.chat.reply(st, LINK_THREAD, o.link!)).toBe(true);
          expect(tutFlags(st)['junhee.ans'] ?? st.chat!.threads.find((t) => t.id === LINK_THREAD)!.chosen[0]).toBe(o.link);
        }
        next(st); expect(st.day).toBe(2);
        // DAY 3 ~ 6
        for (let d = 2; d < 6; d++) {
          drain(st, 'morning', o, seen);
          if (d === 3 && o.link !== 'none') act.chat.first(st, 'T01', 'hi');
          act.hand.start(st);
          for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
          drain(st, 'night', o, seen);
          next(st);
        }
        expect(st.day).toBe(6);
        // DAY 7: 보고 앞 장면 → 보고서
        act.hand.start(st);
        for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
        const rep = openWeekReport(st);
        expect(rep).not.toBeNull();
        drain(st, 'report', o, seen);
        drain(st, 'night', o, seen);
        // 가지별로 맞는 장면
        if (o.link === 'time') { expect(!!seen['d3.time-a'] !== !!seen['d3.time-b']).toBe(true); expect(seen['d3.none']).toBeUndefined(); }
        if (o.link === 'front') { expect(seen['d3.time-a']).toBeUndefined(); }
        if (o.link === 'none') { expect(seen['d3.none']?.length).toBeGreaterThan(0); expect(seen['d3.front']).toBeUndefined(); }
        expect(seen['d3.files']?.length).toBeGreaterThan(0);
        expect(seen['d4.morning']?.length).toBeGreaterThan(0);
        expect(seen['d5.office']?.length).toBeGreaterThan(0);
        expect(!!seen['d5.posted'] || !!seen['d5.held']).toBe(true);
        expect(seen['d6.visit']?.length).toBeGreaterThan(0);
        expect(seen['d6.pick']?.length).toBeGreaterThan(0);
        expect(seen['d7.report']?.length).toBeGreaterThan(0);
        // 약속하지 않은 일을 말하지 않음: 준희 부탁에 답하지 않았으면 d7 보고 · 전화가 '시간을 잡았다'고 하지 않는다
        if (o.link === 'none') expect(JSON.stringify(seen)).not.toContain('알려 주셔서');
        // 어느 줄에도 자리글 · 빈 변수 없음
        for (const [id, ls] of Object.entries(seen)) for (const t of ls) { expect(t, id).not.toContain('(자리글)'); expect(t, id).not.toMatch(/\{[^}]*\}/); expect(t.trim().length, id).toBeGreaterThan(0); }
      });
    }
  }
});

describe('건너뛰기 · 옛 저장', () => {
  it('안내 건너뛰기: 대본 장면이 없고 이름만 짓는다', () => {
    const st = script(7, { skip: true });
    expect(fixedOf(st)!.skipped).toBe(true);
    expect(scenesOn(st)).toBe(false);
    const seen: Record<string, string[]> = {};
    runDay(st, {}, seen);
    expect(Object.keys(seen)).toEqual([]);
    expect(tutPending(st, R)).toBe(false);
  });
  it('첫 주 안내 건너뛰기(skipTips)도 장면이 없다', () => {
    const st = script(8);
    st.opening!.skipTips = true;
    expect(scenesOn(st)).toBe(false);
    expect(tutPick(st, R, 'morning')).toBeNull();
  });
  it('새 칸(script · flags)이 없는 옛 저장은 그대로 열리고 장면이 안 뜬다', () => {
    const st = newStoryGame(5);
    act.nameCompany(st, '온결엔터');
    expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
    const f = fixedOf(st)!;
    expect(f.script).toBeUndefined();
    delete f.flags; // 이 기능 전 저장에는 칸 자체가 없음
    const old = deserialize(serialize(st));
    expect(fixedOf(old)!.script).toBeUndefined();
    expect(scenesOn(old)).toBe(false);
    expect(fixedIntroView(old)!.script).toBe(false);
    act.t4.next(old); act.t4.done(old, false); act.t4.nameGroup(old, '온새미'); act.t4.done(old, false);
    for (const slot of ['morning', 'night', 'report'] as const) expect(tutPick(old, R, slot)).toBeNull();
    expect(old.company.name).toBe('온결엔터'); // 이름은 그대로
    // 끝까지 돌려도 예외 없음
    const seen: Record<string, string[]> = {};
    runDay(old, {}, seen);
    expect(Object.keys(seen)).toEqual([]);
  });
  it('대본 저장은 직렬화 왕복 후에도 같은 장면 · 고른 답을 가진다', () => {
    const st = script(9, { greet: 'A' });
    const back = deserialize(serialize(st));
    expect(tutFlags(back)['d1.greet']).toBe('A');
    expect(fixedOf(back)!.script).toBe(true);
    const seen: Record<string, string[]> = {};
    runDay(back, {}, seen);
    expect(seen['d1.night']?.length).toBeGreaterThan(0);
  });
});
