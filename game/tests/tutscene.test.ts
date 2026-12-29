// 첫 7일 대본(Codex DAY 1~7, data/tutorial-scenes.json · core/tutscene.ts): 주요 가지를 엔진으로 끝까지 돌려 본다.
// 확인: 예외 없음 · 가지에 맞는 줄 · 「(자리글)」 없음 · 건너뛰기 · 옛 저장(새 칸 없음). 숨김 값 · 변수 이름은 text-sweep 시험이 따로 본다.
import { Rng } from '../src/core/rng';
import { forcedApproach, previewTask, resolveTask, taskChance } from '../src/core/tasks';
import { tutView, tutScene } from '../src/core/tutscene';
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { fixedIntroView, fixedOf, fixedRecord, LINK_THREAD } from '../src/core/fixed4';
import type { GameState } from '../src/core/model';
import { openWeekReport } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { tutPick, tutPending, TS, tutFlags, scenesOn, tutCardMark, tutPostThought, officialReaction, type TutSlot } from '../src/core/tutscene';
import { officialPreview, type TimeId, type ToneId } from '../src/core/feed';
import type { ChatThread } from '../src/core/chat-model';
import { act, newStoryGame } from '../src/game';
import tutorial from '../data/tutorial.json';

type Slot = Exclude<TutSlot, 'prologue' | 'intro'>;
interface Opts { set2?: 'nerve' | 'head'; greet?: 'A' | 'B'; skip?: boolean; link?: 'time' | 'front' | 'none'; solo?: '1' | '2'; first?: string; sj?: '1' | '2'; pick?: 'team' | 'history' | 'later'; rental?: '1' | '2'; last?: '1' | '2'; ch?: Record<string, string> }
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
    act.t4.done(st, false);
  }
  expect(act.t4.nameGroup(st, '온새미')).toBeNull();
  if (!o.skip) {
    expect(act.tut.done(st, 'd1.named')).toBe(true);
    expect(act.tut.choose(st, 'd1.greet', o.greet ?? 'B')).toBe(true);
  }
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
      const want: Record<string, string | undefined> = { junhee: o.link === 'none' ? undefined : o.link, solo: o.solo, sj: o.sj, pick: o.pick, rental: o.rental, last: o.last, ...o.ch };
      const opt = v.choice.options.find((x) => x.id === want[v.choice!.id]) ?? v.choice.options[0]!;
      expect(act.tut.choose(st, v.id, opt.id)).toBe(true);
      expect(act.tut.choose(st, v.id, opt.id)).toBe(false); // 장면마다 한 번
      seen[v.id] = texts(tutPick(st, R, slot));
      if (v.id === 'd2.junhee' && o.link === 'none') { delete tutFlags(st)['junhee.ans']; delete tutFlags(st)['junhee.ansday']; } // 옛 저장처럼 준희 부탁에 답이 없는 판(새 흐름은 18:12 대면에서 늘 답함)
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
  it('tutorial.json에는 「(자리글)」 · _todo가 없고, tutorial-scenes.json 버튼 이름에도 _todo: codex가 남지 않는다', () => {
    const a = JSON.stringify(tutorial);
    expect(a).not.toContain('(자리글)');
    expect(a).not.toContain('_todo');
    // 대본에 이름이 없던 버튼 5곳(d3.reshoot 둘 · d5.react-honest.keep · d6.doha.later · d7.call.ask)은 검수를 마쳐 표시를 지움
    const drafts = TS.scenes.flatMap((sc) => (sc.choice?.options ?? []).filter((o) => o._todo === 'codex').map((o) => `${sc.id}.${o.id}`));
    expect(drafts).toEqual([]);
    for (const sc of TS.scenes) for (const o of sc.choice?.options ?? []) { expect(o.label.length).toBeGreaterThan(0); expect(o.label).not.toContain('(자리글)'); expect(o.label).not.toMatch(/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성/); }
    const b = JSON.stringify(TS, (k, v) => (k === 'label' && typeof v === 'string' ? v.replace('(자리글)', '') : k === '_todo' ? undefined : v));
    expect(b).not.toContain('(자리글)');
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
  it('그룹명 입력 뒤 촬영 여부를 저장한다', () => {
    const a = script(4, { greet: 'A' }); const b = script(4, { greet: 'B' });
    expect(tutFlags(a)['d1.greet']).toBe('A'); expect(tutFlags(b)['d1.greet']).toBe('B');
  });
  it('촬영 분기에서만 운동화 장면을 보여 주고 실제 그룹 이름을 쓴다', () => {
    for (const greet of ['A', 'B'] as const) {
      const st = script(7, { greet });
      const v = tutView(st, R, tutScene('d1.greet')!);
      const after = v.after.map(l => l.text).join(' ');
      expect(after).toContain('안녕하세요, 온새미입니다!');
      expect(after.includes('운동화 여덟 짝')).toBe(greet === 'B');
    }
  });
  it('첫날 안내의 첫 합동만 보장하고 같은 날 재실행과 다음 날 및 건너뛰기는 일반 판정', () => {
    const st = script(3);
    const job = { task: 'train_team4', uid: 'first', members: st.members.map(m => m.id), approach: 'order' };
    const rng = new Rng(8);
    rng.int = () => 100;
    const grade = (s: GameState) => resolveTask(s, job, s.minute, rng, R).roll.grade;
    expect(taskChance(st, job, R)).toBe(100);
    expect(previewTask(st, job, R)?.check).toBe(false);
    expect(grade(st)).toBe('success');
    expect(grade(script(3, { skip: true }))).toBe('botch');
    runDay(st, {}, {});
    expect(grade(st)).toBe('botch');
    const day2 = script(3);
    day2.day = 1; // DAY 2 합동 연습도 한 번 보장(2026-12-13 Codex 확정 원고) — 방식은 order 고정
    expect(grade(day2)).toBe('success');
    expect(forcedApproach(day2, 'train_team4')).toBe('order');
    const later = script(3);
    later.day = 2;
    expect(grade(later)).toBe('botch');
    expect(forcedApproach(later, 'train_team4')).toBeNull();
    expect(previewTask(later, job, R)?.check).toBe(true);
  });
  it('첫날 톡은 선택한 답만 남기고 저장 후 다시 생기지 않는다', () => {
    for (const answer of ['heart', 'before']) {
      const st = script(8);
      runDay(st, { ch: { heart: answer } }, {});
      const back = deserialize(serialize(st));
      const thread = back.chat!.threads.find(t => t.id === 'intro:d1.dm')!;
      expect(thread.chosen).toEqual([answer]);
      const text = thread.lines.map(l => l.text).join(' ');
      expect(text.includes('형들도 붙여 주실 거예요')).toBe(answer === 'heart');
      expect(text.includes('원래는 뭐였는데')).toBe(answer === 'before');
      expect(text).not.toContain('방금 바꿨네');
      expect(text).toContain('젤리 얘기는');
      expect(back.chat!.threads.find(t => t.id === 'intro:d1.group')!.lines.some(l => l.text.includes('젤리'))).toBe(false);
      expect(act.tut.done(back, 'd1.dm')).toBe(false);
      expect(back.chat!.threads.filter(t => t.id === 'intro:d1.group')).toHaveLength(1);
    }
  });
  it('첫날 합동 기록이 없으면 결과를 숨기고 네 등급은 해당 지문만 한 번 보여 준다', () => {
    const st = script(8), f = fixedOf(st)!;
    for (const grade of [null, 'great', 'success', 'fail', 'botch'] as const) {
      f.first = grade && { day: 0, grade, approach: null, event: 'joint' };
      const v = tutView(st, R, tutScene('d1.night')!);
      expect(v.rec).toBe(!!grade);
      const good = grade === 'great' || grade === 'success';
      expect(v.lines.filter(l => l.text.startsWith('운동화 밑창'))).toHaveLength(good ? 1 : 0);
      expect(v.lines.filter(l => l.text.startsWith('후렴 첫 동작'))).toHaveLength(grade && !good ? 1 : 0);
    }
  });
  it('첫 근무 밤: 연습 결과에 맞는 기록 줄 · 나가는 장면, 오늘 기록 상자는 겹치지 않음', () => {
    for (const seed of SEEDS) {
      const st = script(seed);
      const seen: Record<string, string[]> = {};
      runDay(st, {}, seen);
      expect(seen['d1.night']?.length).toBeGreaterThan(0);
      expect(all(seen, 'd1.night')).toContain(fixedOf(st)!.first!.grade === 'great' || fixedOf(st)!.first!.grade === 'success' ? '발밑으로 테이프가 하나도 보이지 않았다.' : '그대로 다음 동작으로 넘어갔다.');
      expect(fixedRecord(st)).toBeNull();
      expect(seen['d1.leave']?.length).toBeGreaterThan(0);
      expect(fixedOf(st)!.first!.grade).toBe('success');
      expect(st.chat!.threads.filter(t => t.id.startsWith('intro:')).map(t => t.room)).toEqual(['T20', 'group']);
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
        expect(seen['d2.practice']?.length).toBeGreaterThan(0);
        expect(seen['d2.junhee']?.length).toBeGreaterThan(0);
        // 18:12 대면에서 준희 부탁에 답함 → 21:47 승재 LINK 한 번 → 답 · 통화(승재에게 답하는지와 상관없이 준희 약속은 그대로)
        expect(fixedOf(st)!.link).toBe('sent');
        expect(tutFlags(st)['junhee.ans']).toBe(o.link === 'none' ? undefined : o.link);
        expect(act.t4.openLink(st)).toBe('T01');
        if (o.link === 'time') { expect(act.chat.reply(st, LINK_THREAD, 'redial')).toBe(true); expect(act.chat.callChoose(st, 'end')).toBe(true); }
        if (o.link === 'front') { expect(act.chat.reply(st, LINK_THREAD, 'favor')).toBe(true); expect(act.chat.answer(st)).toBe(true); expect(act.chat.callChoose(st, 'end')).toBe(true); }
        if (o.link !== 'none') expect(tutFlags(st)['junhee.ans']).toBe(o.link);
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

// ── 미룬 분기 9가지(Codex DAY 2~7 대본) ─────────────────────────
/** 합동(네 명) 카드가 손패에 없으면 하나 넣는다(앞에서 둘째 날 카드가 없는 날 시험용). */
function ensureTeam(st: GameState): string {
  if (!st.hand!.cards.some((c) => c.task === 'train_team4')) st.hand!.cards.unshift({ uid: `zz-team4-${st.day}`, kind: 'grow', task: 'train_team4', approach: 'order', members: ['T01', 'T02', 'T03', 'T20'], reason: '', need: null, day: st.day, expires: st.day + 3 } as never);
  return st.hand!.cards.find((c) => c.task === 'train_team4')!.uid;
}
interface Plan { team?: string; solo?: string; grade?: string; post?: [string, ToneId, TimeId]; tired?: string[]; calm?: boolean }
/** 하루: 아침 장면 → (합동 · 혼자 연습 · 공식 글) → 하루 돌리기 → 밤 장면. grade = 그날 합동 연습 판정을 정해 둠(분기 시험용). */
function play(st: GameState, o: Opts, seen: Record<string, string[]>, p: Plan = {}) {
  drain(st, 'morning', o, seen);
  if (p.team) { const uid = ensureTeam(st); expect(act.hand.place(st, 'am', uid)).toBe(true); act.hand.approach(st, 'am', p.team); }
  if (p.solo) expect(act.hand.program(st, 'pm', 'solo', [p.solo])).toBe(true);
  for (const m of st.members) if (p.tired?.includes(m.id)) { m.state.stamina = 5; m.state.mental = 5; } else if (p.calm) { m.state.stamina = 95; m.state.mental = 95; }
  if (p.post) expect(act.feed.post(st, ...p.post)).toBeNull();
  expect(act.hand.start(st)).toBe(true);
  for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
  if (p.grade) for (const k of Object.keys(tutFlags(st))) if (k.startsWith(`tk.${st.day}.train_team4.`)) tutFlags(st)[k] = p.grade;
  drain(st, 'night', o, seen);
}
const group = (): ChatThread => ({ id: 'g:test', kind: 'group', room: 'group', tpl: 'x', members: [], at: 0, lines: [], turn: -1, status: 'read', read: true, chosen: [], vars: {} } as unknown as ChatThread);
/** DAY 3(내부 2)의 아침 앞까지(DAY 1 · 2는 정해진 대로, 2일째 저녁에 답). */
function toDay3(seed: number, o: Opts, seen: Record<string, string[]>, ans?: 'time' | 'front', d2: Plan = { team: 'free' }, group3?: string): GameState {
  const st = script(seed);
  play(st, o, seen, { team: 'order' }); next(st);
  play(st, { ...o, link: ans ?? 'none' }, seen, d2); // 18:12 대면에서 답(ans 없음 = 옛 저장처럼 답이 없는 판)
  next(st);
  if (group3) st.group.name = group3; // 방이 나는 날 여부(roomOkPercent)는 그룹 이름으로 고정되니 시험에서 바꿔 본다
  return st;
}

// DAY 2 새 흐름(합동 고정 · 15:10 도하 · 18:12 준희 대면 · 21:47 승재 LINK · 통화) 시험은 tests/day2.test.ts. 예전 「같이 퇴근」 장면(d2.home-t · d2.home-a)은 새 흐름에서 쓰지 않음.

describe('아침 합동 카드 표식 「준희가 먼저 세기로 한 부분」', () => {
  it('앞부분을 약속했고 아직 이행 전일 때, 첫 합동 카드에만 · DAY 3 · 4', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'front' };
    const st = toDay3(2, o, seen, 'front');
    drain(st, 'morning', o, seen);
    const uid = ensureTeam(st);
    expect(tutCardMark(st, R, 'train_team4', uid)).toBe('준희가 먼저 세기로 한 부분');
    st.hand!.cards.push({ ...st.hand!.cards.find((c) => c.uid === uid)!, uid: 'zz-second' });
    expect(tutCardMark(st, R, 'train_team4', 'zz-second')).toBeNull(); // 첫 카드만
    expect(tutCardMark(st, R, 'field_shoot', uid)).toBeNull(); // 합동 카드만
    // 오늘 이행하면 장면이 이행을 닫고, 다음 날부터 표식이 없다
    const first = fixedOf(st)!.recent;
    expect(first?.day).toBe(1);
    expect(act.hand.place(st, 'am', uid)).toBe(true); act.hand.approach(st, 'am', 'free');
    act.hand.start(st); for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
    drain(st, 'night', o, seen);
    expect(all(seen, 'd3.front')).toContain('저 머리 만진 건데요');
    expect(tutFlags(st)['junhee.done']).toBe('1');
    next(st); drain(st, 'morning', o, seen);
    expect(tutCardMark(st, R, 'train_team4', ensureTeam(st))).toBeNull();
  });
  it('이행하지 못한 채 DAY 4 아침에도 남고 DAY 5부터는 없다 · DAY 4에 이행하면 같은 장면이 이어 닫는다', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'front' };
    const st = toDay3(2, o, seen, 'front');
    play(st, o, seen, {}); next(st); // DAY 3엔 합동 없음
    drain(st, 'morning', o, seen);
    expect(tutCardMark(st, R, 'train_team4', ensureTeam(st))).toBe(TS.marks.front);
    play(st, o, seen, { team: 'order' }); // DAY 4에 이행 → 같은 날 밤 장면이 약속을 닫고 DAY 4 후속이 이어짐
    expect(all(seen, 'd3.front')).toContain('저 머리 만진 건데요');
    expect(all(seen, 'd4.junhee-c')).toContain('앞에 세는 건 제가 하는 게 훨씬 편해요');
    const st2 = toDay3(2, o, {}, 'front');
    play(st2, o, {}, {}); next(st2); play(st2, o, {}, {}); next(st2); drain(st2, 'morning', o, {});
    expect(st2.day).toBe(4);
    expect(tutCardMark(st2, R, 'train_team4', ensureTeam(st2))).toBeNull();
  });
  it('시간 확인을 답했거나 답이 없거나 옛 저장이면 표식이 없다', () => {
    for (const ans of ['time', undefined] as const) {
      const o: Opts = { link: ans ?? 'none' };
      const st = toDay3(3, o, {}, ans);
      drain(st, 'morning', o, {});
      expect(tutCardMark(st, R, 'train_team4', ensureTeam(st))).toBeNull();
    }
    const o: Opts = { link: 'front' };
    const st = toDay3(5, o, {}, 'front');
    drain(st, 'morning', o, {});
    const uid = ensureTeam(st);
    expect(tutCardMark(st, R, 'train_team4', uid)).not.toBeNull();
    fixedOf(st)!.script = undefined; // 옛 저장
    expect(tutCardMark(st, R, 'train_team4', uid)).toBeNull();
    expect(tutCardMark(deserialize(serialize(st)), R, 'train_team4', uid)).toBeNull();
  });
});

describe('DAY 3 §4 촬영 · 다시 찍기', () => {
  /** 오늘 합동(grade)을 하고 밤 촬영 장면까지. how = 준희 시간 확인 결과(avail = 방이 났음). */
  const night = (grade: string, how: string | null, ch: Record<string, string>, team = true) => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'none', ch };
    const st = toDay3(3, o, seen);
    if (how) tutFlags(st)['junhee.how'] = how;
    play(st, o, seen, team ? { team: 'order', grade } : {});
    return { st, seen, o };
  };
  it('합동 연습이나 촬영을 한 날에만 제안한다 · 안 찍으면 개인본만', () => {
    expect(night('success', null, {}, false).seen['d3.shoot']).toBeUndefined();
    const a = night('success', null, { shoot: 'skip' });
    expect(JSON.stringify(a.seen['d3.shoot'])).not.toContain('몇 초부터 자를까요?'); // 안 찍으면 뒤 줄이 없다
    expect(tutFlags(a.st)['d3.shoot']).toBe('skip');
    expect(a.seen['d3.reshoot']).toBeUndefined();
    expect(all(a.seen, 'd3.night')).toContain('앞에 팀 이름도요');
  });
  it('끝 동작까지 찍힘: 몇 초부터 자를까 · 준희가 센 날이면 「앞에 준희가 세는 건 놔두고」', () => {
    const a = night('great', null, { shoot: 'go' });
    expect(all(a.seen, 'd3.shoot')).toContain('몇 초부터 자를까요?');
    expect(all(a.seen, 'd3.shoot')).toContain('다음 팀 오셨어요.');
    expect(all(a.seen, 'd3.shoot')).toContain('뒤만 잘라. 처음부터 한번 보게.');
    expect(all(a.seen, 'd3.shoot')).not.toContain('놔두고');
    expect(a.seen['d3.reshoot']).toBeUndefined();
    // 준희가 먼저 세는 약속을 이행한 날(junhee.how = front)
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'front', ch: { shoot: 'go' } };
    const st = toDay3(2, o, seen, 'front');
    play(st, o, seen, { team: 'order', grade: 'success' });
    expect(tutFlags(st)['junhee.how']).toBe('front');
    expect(all(seen, 'd3.shoot')).toContain('뒤만 잘라. 앞에 준희가 세는 건 놔두고.');
  });
  it('도중에 끊겼고 추가 시간이 없으면 부분본 — 다시 찍기 없음', () => {
    const a = night('fail', null, { shoot: 'go' });
    expect(all(a.seen, 'd3.shoot')).toContain('형, 저분들 신발 다 벗었어요.');
    expect(all(a.seen, 'd3.shoot')).toContain('……가자.');
    expect(a.seen['d3.reshoot']).toBeUndefined();
    expect(tutFlags(a.st)['d3.reshoot']).toBeUndefined();
  });
  it('도중에 끊겼고 방이 났던 날이면 다시 찍기: 찍으면 d3.reshoot=1 · 이후 줄이 바뀐다 / 안 찍으면 0', () => {
    const yes = night('fail', 'avail', { shoot: 'go', again: 'yes' });
    expect(all(yes.seen, 'd3.shoot')).not.toContain('신발 다 벗었어요');
    expect(all(yes.seen, 'd3.reshoot')).toContain('몇 초부터 자를까요?');
    expect(tutFlags(yes.st)['d3.reshoot']).toBe('1');
    const no = night('fail', 'avail', { shoot: 'go', again: 'no' });
    expect(all(no.seen, 'd3.reshoot')).toContain('형, 저분들 신발 다 벗었어요.');
    expect(all(no.seen, 'd3.reshoot')).not.toContain('몇 초부터 자를까요?');
    expect(tutFlags(no.st)['d3.reshoot']).toBe('0');
    // 방 문제(full)였던 날은 다시 찍지 않는다
    expect(night('fail', 'full', { shoot: 'go' }).seen['d3.reshoot']).toBeUndefined();
  });
  it('DAY 6: 단체 영상이 있을 때만 모니터 표시 줄, 없으면 「보여 드릴 만한 게 없어요」', () => {
    for (const shot of [true, false]) {
      const { st, o, seen } = night('great', null, { shoot: shot ? 'go' : 'skip' });
      for (let d = 3; d < 5; d++) { next(st); play(st, o, seen, {}); }
      next(st); drain(st, 'morning', o, seen);
      expect(st.day).toBe(5);
      expect(all(seen, 'd6.visit').includes('문이 열리기 딱 한 칸 전')).toBe(shot);
      expect(all(seen, 'd6.visit').includes('같이 있는 건 지금 보여 드릴 만한 게 없어요')).toBe(!shot);
    }
  });
  it('옛 저장 · 대본이 없는 저장에는 촬영 장면이 안 뜬다', () => {
    const { st } = night('great', null, { shoot: 'go' });
    fixedOf(st)!.script = undefined;
    expect(tutPick(st, R, 'night')).toBeNull();
  });
});

describe('DAY 4 준희 후속: 가능만 전달 / 혼자 연습까지 확인 / 불가', () => {
  const d4 = (group3: string | undefined, solo: string | undefined, force?: (st: GameState) => void) => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'time' };
    const st = toDay3(2, o, seen, 'time', { team: 'free' }, group3);
    force?.(st);
    play(st, o, seen, solo ? { solo } : {}); next(st);
    play(st, o, seen, {});
    return { st, seen };
  };
  const how = (g: string) => { // 이 그룹 이름이 방이 난 날인지 먼저 찾는다
    for (let i = 0; i < 60; i++) { const name = `${g}${i}`; const { st } = { st: toDay3(2, { link: 'time' }, {}, 'time', { team: 'free' }, name) }; drain(st, 'morning', { link: 'time' }, {}); if (tutFlags(st)['junhee.how'] === (g === '가능' ? 'avail' : 'full')) return name; }
    throw new Error('no name');
  };
  it('가능 전달 + 혼자 연습까지 확인(그날 준희 개인 연습을 함)', () => {
    const { seen } = d4(how('가능'), 'T20');
    expect(all(seen, 'd4.junhee')).toContain('저 혼자 하니까 두 번째부터 맞아요');
    expect(seen['d4.junhee-a']).toBeUndefined(); expect(seen['d4.junhee-a2']).toBeUndefined();
  });
  it('가능만 전달: 실제 입실이면 「문 열어 주신 분」, 입실 기록이 없으면 「당일에 물어보면」', () => {
    const { seen } = d4(how('가능'), undefined);
    expect(all(seen, 'd4.junhee-a')).toContain('그때 문 열어 주신 분한테 감사하다고 좀 전해 주세요');
    expect(seen['d4.junhee']).toBeUndefined();
    const b = d4(how('가능'), undefined, (st) => { delete tutFlags(st)['junhee.in']; });
    // 입실 기록은 DAY 3 아침 장면이 남김 — 그 뒤에 지우는 경우를 흉내
    expect(b.seen['d4.junhee-a'] ?? b.seen['d4.junhee-a2']).toBeDefined();
    const c = d4(how('가능'), undefined);
    delete tutFlags(c.st)['junhee.in'];
    expect(tutFlags(c.st)['junhee.how']).toBe('avail');
  });
  it('입실 칸이 없는 가능 전달은 「다음에도 당일에 물어보면 되는 거죠?」', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'time' };
    const st = toDay3(2, o, seen, 'time', { team: 'free' }, how('가능'));
    play(st, o, seen, {});
    delete tutFlags(st)['junhee.in'];
    next(st);
    play(st, o, seen, {});
    expect(all(seen, 'd4.junhee-a2')).toContain('다음에도 당일에 물어보면 되는 거죠?');
    expect(seen['d4.junhee-a']).toBeUndefined();
  });
  it('불가 전달은 그대로 「맨 마지막에 남아서」', () => {
    const { seen } = d4(how('불가'), 'T20');
    expect(all(seen, 'd4.junhee-b')).toContain('맨 마지막에 남아서 해도 돼요?');
    expect(seen['d4.junhee']).toBeUndefined();
  });
});

describe('DAY 5 공식 글: 예약 · 말투 미리보기 · 실제 반응 장면', () => {
  /** DAY 5(내부 4) 아침까지 간다(연락은 안 함). */
  const toDay5 = (seed: number, o: Opts, seen: Record<string, string[]>) => {
    const st = toDay3(seed, o, seen);
    for (let d = 2; d < 4; d++) { play(st, o, seen, {}); next(st); }
    expect(st.day).toBe(4);
    return st;
  };
  const day5 = (post: [string, ToneId, TimeId], tired: string[] | undefined, ch: Record<string, string> = {}, o2: Partial<Opts> = {}) => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'none', ch, ...o2 };
    const st = toDay5(2, o, seen);
    play(st, o, seen, { post, tired, calm: !tired });
    return { st, seen, o };
  };
  it('걱정 반응: 지친 멤버가 밝은 글에 나오고 댓글이 실제로 보일 때만 · 「내일 직접 본다」', () => {
    const { st, seen } = day5(['group', 'bright', 'morning'], ['T20'], { ask: 'next' });
    expect(officialReaction(st, R)).toBe('tired');
    expect(all(seen, 'd5.react-tired')).toContain('사진 밑에 걱정하는 글이 달리고 나서였다');
    expect(tutFlags(st)['d5.tired']).toBe('next');
    expect(tutFlags(st)['d5.tired.who']).toBeTruthy();
  });
  it('걱정 반응에서 「지금 물어본다」는 연락할 수 있을 때만 · 고르면 그 멤버에게 실제 먼저 연락', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'none', ch: { ask: 'now' } };
    const st = toDay5(2, o, seen);
    play(st, o, seen, { post: ['group', 'bright', 'morning'], tired: ['T20'] });
    expect(tutFlags(st)['d5.tired']).toBe('now');
    const who = tutFlags(st)['d5.tired.who']!;
    expect(st.chat!.threads.some((t) => t.room === who && t.tpl === 'first-hi')).toBe(true);
    // 먼저 연락할 횟수가 없으면 보기에서 빠지고 고를 수도 없다
    const seen2: Record<string, string[]> = {};
    const o2: Opts = { link: 'none', ch: { ask: 'next' } };
    const st2 = toDay5(2, o2, seen2);
    drain(st2, 'morning', o2, seen2);
    for (const m of st2.members) m.state.stamina = 5;
    expect(act.feed.post(st2, 'group', 'bright', 'morning')).toBeNull();
    act.hand.start(st2); for (let i = 0; i < 20 && st2.phase === 'running'; i++) { act.finishAll(st2); clearUrgent(st2); }
    st2.chat!.firstLeft = 0;
    const v = tutPick(st2, R, 'night')!;
    expect(v.id).toBe('d5.react-tired');
    expect(v.choice!.options.map((x) => x.id)).toEqual(['next']);
    expect(act.tut.choose(st2, 'd5.react-tired', 'now')).toBe(false);
  });
  it('응원 반응(솔직한 근황) · 그 밖 정상 게시(사진 속 본인이 확인)', () => {
    const honest = day5(['group', 'update', 'morning'], ['T03'], { share: 'share' });
    expect(officialReaction(honest.st, R)).toBe('honest');
    expect(all(honest.seen, 'd5.react-honest')).toContain('저희끼리 잘 받았습니다');
    expect(tutFlags(honest.st)['d5.shared']).toBe('1');
    const skip = day5(['group', 'update', 'morning'], ['T03'], { share: 'keep' });
    expect(tutFlags(skip.st)['d5.shared']).toBe('0');
    const g = day5(['group', 'plain', 'morning'], undefined);
    expect(officialReaction(g.st, R)).toBe('good');
    expect(all(g.seen, 'd5.react-good')).toContain('원본보다 화질 떨어졌죠');
    const lines: Record<string, string> = { T02: '엄마가 회사에서 올린 걸로 달래서요', T03: '제 이름으로 찾아도 나오네요', T20: '다음에도 저한테 먼저 보여 주세요' };
    for (const id of ['T02', 'T03', 'T20']) {
      const p = day5([`m:${id}`, 'plain', 'morning'], undefined);
      expect(all(p.seen, 'd5.react-good')).toContain(lines[id]!);
      expect(all(p.seen, 'd5.react-good')).not.toContain('원본보다 화질');
    }
  });
  it('반응을 지어내지 않음: 올리지 않음 · 게시 시각 전 · 댓글이 아직 안 보임 · 대본 없는 저장', () => {
    const held = day5(['group', 'plain', 'morning'], undefined);
    delete tutFlags(held.st)['d5.photo'];
    expect(officialReaction(held.st, R)).toBeNull();
    const later = day5(['group', 'bright', 'night'], ['T20']); // 밤 11시 예약 — 아직 게시 전
    expect(officialReaction(later.st, R)).toBeNull();
    for (const k of ['d5.react-tired', 'd5.react-honest', 'd5.react-good']) expect(later.seen[k]).toBeUndefined();
    expect(all(later.seen, 'd5.posted')).toContain('예약해 놨어.');
    expect(all(later.seen, 'd5.posted')).not.toContain('일 분 빠른 시계');
    // 내일 밤에는 게시 시각이 지나 반응이 보이면 그때 연다(오늘 늦은 예약이면 내일 확인)
    const o: Opts = { link: 'none', ch: { ask: 'next' } };
    next(later.st);
    const seen: Record<string, string[]> = {};
    play(later.st, o, seen, {});
    expect(officialReaction(later.st, R)).toBe('tired');
    expect(all(seen, 'd5.react-tired')).toContain('걱정하는 글');
    const quiet = day5(['group', 'plain', 'morning'], undefined);
    quiet.st.feed!.posts.find((p) => p.kind === 'official')!.comments = 0;
    expect(officialReaction(quiet.st, R)).toBeNull();
    const old = day5(['group', 'bright', 'morning'], ['T20']);
    fixedOf(old.st)!.script = undefined;
    expect(officialReaction(old.st, R)).toBeNull();
    expect(tutPick(old.st, R, 'night')).toBeNull();
  });
  it('예약 대화: 예약일 때만, 마지막 두 문장은 게시 시각이 됐을 때만 · 즉시 게시면 없음', () => {
    const sched = day5(['group', 'plain', 'evening'], undefined);
    expect(tutFlags(sched.st)['d5.sched']).toBe('1');
    expect(all(sched.seen, 'd5.posted')).toContain('그게 몇 시예요?');
    expect(all(sched.seen, 'd5.posted')).toContain('휴대폰을 뒤집어 놨다');
    const due = day5(['group', 'plain', 'evening'], undefined);
    delete tutFlags(due.st)['s:d5.posted'];
    due.st.minute = 1200; // 저녁 7시 이후
    const v = tutPick(due.st, R, 'night')!;
    expect(v.id).toBe('d5.posted');
    expect(v.lines.map((l) => l.text).join('\n')).toContain('일 분 빠른 시계');
    const now = day5(['group', 'plain', 'morning'], undefined);
    expect(now.seen['d5.posted']).toBeUndefined(); // 즉시 게시 — 예약 대화 생략
  });
  it('글 고르기: 사진 속말은 첫 공식 글에서만 · 말투 미리보기는 올린 글과 같은 문구 · 대본 없는 저장엔 없음', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'none' };
    const st = toDay5(6, o, seen);
    drain(st, 'morning', o, seen);
    expect(tutPostThought(st, 'group')).toBe('‘나도 모르게 대표부터 찾게 되네.’');
    expect(tutPostThought(st, 'task')).toBe('‘오늘 뭘 했는지는 이게 제일 잘 보이는데.’');
    expect(tutPostThought(st, 'member')).toBe('‘저 소파, 사진으론 꽤 괜찮네.’');
    const preview = officialPreview(st, R, 'group', 'plain');
    expect(preview).toBeTruthy();
    expect(act.feed.post(st, 'group', 'plain', 'morning')).toBeNull();
    expect(st.feed!.posts.find((p) => p.kind === 'official')!.text).toBe(preview);
    expect(tutPostThought(st, 'group')).toBeNull(); // 이미 올린 글이 있음
    // 미리보기 = 올린 글: 피드가 아직 없는 첫 글도 시드와 상관없이 같은 문구(예전엔 시드마다 달랐음)
    for (const sd of [1, 2, 3, 4, 5, 7, 8]) {
      const s2 = toDay5(sd, o, {}); drain(s2, 'morning', o, {});
      const pv = officialPreview(s2, R, 'group', 'plain');
      expect(act.feed.post(s2, 'group', 'plain', 'morning')).toBeNull();
      expect(s2.feed!.posts.find((p) => p.kind === 'official')!.text).toBe(pv);
    }
    const old = toDay5(2, o, {});
    fixedOf(old)!.script = undefined;
    expect(tutPostThought(old, 'group')).toBeNull();
  });
});

describe('DAY 6 피로 확인 · 동의 확인 · 자료 조건', () => {
  /** DAY 6(내부 5) 아침 앞까지. */
  const toDay6 = (o: Opts, seen: Record<string, string[]>, d5?: Plan) => {
    const st = toDay3(2, o, seen);
    for (let d = 2; d < 4; d++) { play(st, o, seen, {}); next(st); }
    play(st, o, seen, d5 ?? {}); next(st);
    expect(st.day).toBe(5);
    return st;
  };
  it('「내일 직접 본다」를 남겼으면 당사자에게 직접 묻고, 실제 컨디션에 맞는 한 줄만', () => {
    for (const tired of [true, false]) {
      const seen: Record<string, string[]> = {};
      const o: Opts = { link: 'none', ch: { ask: 'next' } };
      const st = toDay6(o, seen, { post: ['group', 'bright', 'morning'], tired: ['T20'], calm: false });
      const who = tutFlags(st)['d5.tired.who']!;
      const m = st.members.find((x) => x.id === who)!;
      m.state.stamina = tired ? 5 : 95; m.state.mental = tired ? 5 : 95;
      drain(st, 'morning', o, seen);
      const t = all(seen, 'd6.fatigue');
      expect(t).toContain('어제 집에 가서 좀 잤어?');
      expect(t).toContain('오늘 어디까지 할 수 있나 같이 보자.');
      const lines: Record<string, [string, string]> = {
        T01: ['자긴 잤는데 오늘 저 모니터', '저 지금도 그렇게 나와요?'], T02: ['오늘 좀 졸려요', '푹 잤어요'],
        T03: ['조금만 더 잘 수 있을까요', '어제 사진 보고 물어보시는 거죠?'], T20: ['잘 못 잤어요', '저 열 시간 잤는데요'],
      };
      const [yes, no] = lines[who]!;
      expect(t.includes(yes)).toBe(tired);
      expect(t.includes(no)).toBe(!tired);
      // 답변만으로 휴식이나 상태가 바뀌지 않는다
      const before = JSON.stringify(st.members.map((x) => x.state));
      expect(tutFlags(st)['d6.fat']).toBe('look');
      expect(JSON.stringify(st.members.map((x) => x.state))).toBe(before);
    }
  });
  it('이미 답을 들었거나(지금 물어봄) 걱정글이 없으면 이 장면은 없다', () => {
    const a: Record<string, string[]> = {}; const oa: Opts = { link: 'none', ch: { ask: 'now' } };
    const sa = toDay6(oa, a, { post: ['group', 'bright', 'morning'], tired: ['T20'] });
    drain(sa, 'morning', oa, a);
    expect(a['d6.fatigue']).toBeUndefined();
    const b: Record<string, string[]> = {}; const ob: Opts = { link: 'none' };
    const sb = toDay6(ob, b, { post: ['group', 'plain', 'morning'], calm: true });
    drain(sb, 'morning', ob, b);
    expect(b['d6.fatigue']).toBeUndefined();
    const c: Record<string, string[]> = {}; const oc: Opts = { link: 'none' };
    const sc = toDay6(oc, c);
    drain(sc, 'morning', oc, c);
    expect(c['d6.fatigue']).toBeUndefined();
  });
  it('도하 동의: 4일차 동의가 있으면 묻지 않고 · 없으면 「도하에게 먼저 묻기」 · 미루면 이력 없는 소개만', () => {
    const base = (ch: Record<string, string>, pre?: (st: GameState) => void) => {
      const seen: Record<string, string[]> = {};
      const o: Opts = { link: 'none', ch };
      const st = toDay6(o, seen);
      pre?.(st);
      drain(st, 'morning', o, seen);
      return { st, seen, o };
    };
    const given = base({ pick: 'history' }, (st) => { tutFlags(st)['d4.consent'] = '1'; });
    expect(given.seen['d6.doha']).toBeUndefined();
    expect(given.seen['d6.pick']?.length).toBeGreaterThan(0);
    const asked = base({ doha: 'ask' });
    expect(all(asked.seen, 'd6.doha')).toContain('담당자한테 네 드라마 얘기 해도 돼?');
    expect(tutFlags(asked.st)['d4.consent']).toBe('1');
    const later = base({ doha: 'later' });
    expect(tutFlags(later.st)['d4.consent']).toBeUndefined();
    expect(tutFlags(later.st)['d6.ask']).toBe('later');
  });
  it('보낼 자료가 있을 때만 팀 · 이력 길이 열린다 (이력은 도하 동의까지)', () => {
    const opts = (pre: (st: GameState) => void) => {
      const seen: Record<string, string[]> = {};
      const o: Opts = { link: 'none', ch: { doha: 'later' } };
      const st = toDay6(o, seen);
      pre(st);
      for (let i = 0; i < 6; i++) {
        const v = tutPick(st, R, 'morning');
        if (!v) break;
        if (v.id === 'd6.pick') return v.choice!.options.map((x) => x.id);
        if (v.choice && !v.choice.picked) act.tut.choose(st, v.id, v.id === 'd6.doha' ? 'later' : v.choice.options[0]!.id);
        act.tut.done(st, v.id);
      }
      return null;
    };
    expect(opts((st) => { tutFlags(st)['d4.consent'] = '1'; })).toEqual(['team', 'history', 'later']);
    expect(opts(() => undefined)).toEqual(['team', 'later']); // 동의 없음
    expect(opts((st) => { tutFlags(st)['d4.consent'] = '1'; delete tutFlags(st)['s:d3.night']; })).toEqual(['later']); // 자료 없음
  });
  it('승재 편집 구간: 4일차에 승재에게 먼저 연락한 판에서만 · 고른 구간에 맞는 줄', () => {
    const run = (first: string | null, opt: string | null, shot: boolean) => {
      const seen: Record<string, string[]> = {};
      const o: Opts = { link: 'none', ch: { doha: 'later' } };
      const st = toDay6(o, seen);
      if (first) tutFlags(st)['d4.first'] = first;
      if (opt) tutFlags(st)['d4.first.opt'] = opt;
      if (shot) tutFlags(st)['d3.shoot'] = 'go';
      drain(st, 'morning', o, seen);
      return all(seen, 'd6.visit');
    };
    expect(run('T01', '1', false)).toContain('여기서 끊지 마시고요');
    expect(run('T01', '2', false)).toContain('웃는 데부터요');
    expect(run('T01', null, false)).toContain('저도 한 번만 보고 고를게요.');
    const none = run('T03', null, true);
    expect(none).not.toContain('제 건 어디 있어요?');
    expect(none).toContain('문이 열리기 딱 한 칸 전');
  });
});

describe('DAY 7 대관 인계 · 인계 전 직통 문자 · 전화를 못 하는 경로', () => {
  /** DAY 7(내부 6) 밤 직전까지(report 장면까지 본 뒤). hook은 하루 돌리기 전에 호출. */
  const toDay7 = (o: Opts, seen: Record<string, string[]>, ans: 'time' | 'front' | undefined, hook?: (st: GameState) => void, seed = 2) => {
    const st = toDay3(seed, o, seen, ans);
    for (let d = 2; d < 6; d++) { play(st, o, seen, {}); next(st); }
    expect(st.day).toBe(6);
    act.hand.start(st);
    for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
    drain(st, 'report', o, seen);
    hook?.(st);
    return st;
  };
  it('인계 끝(시간 확인으로 대관에 직접 전화함): 직통 문자와 두 가지 답 · 수요일 안내를 받은 경로', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'time', rental: '1' };
    const st = toDay7(o, seen, 'time');
    const v = tutPick(st, R, 'night')!;
    expect(v.id).toBe('d7.rental');
    expect(v.lines.map((l) => l.text)).toContain('수요일은 한 시간 일찍 비워 주시는 거 들으셨을까요?');
    expect(v.choice!.options.map((x) => x.id)).toEqual(['1', '2']);
    drain(st, 'night', o, seen);
    expect(seen['d7.rental-pre']).toBeUndefined();
    expect(seen['d7.exit']?.length).toBeGreaterThan(0); // 첫날 A4 용지를 본 경우 현관 장면
  });
  it('수요일 안내를 받지 않은 경로: 둘째 줄이 바뀌고 「확인했습니다」 답은 없다', () => {
    const o: Opts = { link: 'time' };
    const st = toDay7(o, {}, 'time', (x) => { delete tutFlags(x)['s:d1.call']; });
    const v = tutPick(st, R, 'night')!;
    expect(v.id).toBe('d7.rental');
    const t = v.lines.map((l) => l.text);
    expect(t).toContain('수요일만 끝나는 시간이 달라서 안내문도 같이 보내요.');
    expect(t).not.toContain('수요일은 한 시간 일찍 비워 주시는 거 들으셨을까요?');
    expect(v.choice!.options.map((x) => x.id)).toEqual(['2']);
  });
  it('인계 전(시간 확인을 안 한 판): 직통 문자와 안내문 회상 없이 태건이 번호를 바꿔도 되는지 묻는다', () => {
    for (const ans of [undefined, 'front'] as const) {
      const seen: Record<string, string[]> = {};
      const o: Opts = { link: ans ?? 'none', ch: { rental: '2' } };
      const st = toDay7(o, seen, ans);
      drain(st, 'night', o, seen);
      expect(seen['d7.rental']).toBeUndefined();
      expect(all(seen, 'd7.rental-pre')).toContain('여기 계속 제 번호가 적혀 있어서요. 매니저님 번호로 바꿔도 돼요?');
      expect(JSON.stringify(seen['d7.rental-pre'])).not.toContain('다음 주도 같은 시간');
      expect(tutFlags(st)['d7.rental']).toBe('2');
      expect(tutFlags(st)['c:d7.rental-pre.rental']).toBe('2');
    }
  });
  it('인계 전 직통 문자가 DAY 4 태건 연락과 같은 기준: 인계 끝이면 「번호 드렸는데」, 아니면 「드려도 돼요?」', () => {
    for (const ans of ['time', undefined] as const) {
      const seen: Record<string, string[]> = {};
      const o: Opts = { link: ans ?? 'none' };
      const st = toDay3(2, o, seen, ans);
      for (let d = 2; d < 3; d++) { play(st, o, seen, {}); next(st); }
      drain(st, 'morning', o, seen);
      tutFlags(st)['d4.first'] = 'T02';
      play(st, o, seen, {});
      const t = all(seen, 'd4.first-T02');
      expect(t.includes('다음 대관은 매니저님 번호 드렸는데 괜찮죠?')).toBe(ans === 'time');
      expect(t.includes('다음 대관 연락은 매니저님 번호 드려도 돼요?')).toBe(ans !== 'time');
    }
  });
  const miss = (st: GameState) => {
    const at = st.day * 1440 + 1300;
    st.chat!.call = { id: `call${st.day}:T20`, member: 'T20', script: 'x', at, status: 'ring', urgent: false, thread: null } as never;
    st.chat!.callDay = st.day;
    expect(act.chat.decline(st)).toBe(true);
  };
  it('준희 전화를 실제로 놓쳤으면: 그날 전화 · LINK 장면은 없고 부재중 기록 한 건 → 다음 날 한 번만 이어 감', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'time' };
    const st = toDay7(o, seen, 'time', miss);
    expect(st.chat!.threads.some((t) => /:missed$/.test(t.id) && t.room === 'T20')).toBe(true);
    expect(tutPick(st, R, 'night')?.id).not.toBe('d7.call');
    drain(st, 'night', o, seen);
    expect(seen['d7.call']).toBeUndefined();
    expect(seen['d7.link']).toBeUndefined();
    next(st); // DAY 8 아침
    clearUrgent(st); // 그 아침에 우연히 온 급한 일은 이 검사와 무관
    expect(st.day).toBe(7);
    const v = tutPick(st, R, 'morning')!;
    expect(v.id).toBe('d7.miss');
    expect(v.lines.map((l) => l.text)).toEqual(['어제 전화드린 거요. 이번 주에도 제가 매니저님한테 여쭤보면 돼요?']);
    expect(act.tut.done(st, 'd7.miss')).toBe(true);
    expect(tutPick(st, R, 'morning')?.id).not.toBe('d7.miss');
  });
  it('놓친 뒤 이미 답했으면 다음 날 줄은 생략 · 놓친 적이 없으면 부재중 줄은 없다', () => {
    const o: Opts = { link: 'time' };
    const st = toDay7(o, {}, 'time', miss);
    drain(st, 'night', o, {});
    const t = st.chat!.threads.find((x) => /:missed$/.test(x.id))!;
    st.chat!.threads.push({ ...group(), id: 'ans', room: 'T20', kind: 'member', lines: [{ at: t.at + 30, from: 'manager', text: '응. 나한테 물어봐도 돼.' }] } as unknown as ChatThread);
    next(st);
    expect(tutPick(st, R, 'morning')?.id).not.toBe('d7.miss');
    const seen: Record<string, string[]> = {};
    const st2 = toDay7({ link: 'time' }, seen, 'time');
    drain(st2, 'night', { link: 'time' }, seen);
    next(st2);
    expect(tutPick(st2, R, 'morning')).toBeNull();
  });
  it('방이 닫혔거나 연락할 수 없는 날: 전화도 LINK도 없고 다음에 만났을 때 「오늘도 오셨네요?」 — 약속 미이행으로 세지 않음', () => {
    const seen: Record<string, string[]> = {};
    const o: Opts = { link: 'time' };
    const st = toDay7(o, seen, 'time', (x) => { x.chat!.closed['T20'] = 1; }, 5);
    drain(st, 'night', o, seen);
    expect(seen['d7.call']).toBeUndefined();
    expect(seen['d7.link']).toBeUndefined();
    next(st);
    const v = tutPick(st, R, 'morning')!;
    expect(v.id).toBe('d7.face');
    expect(v.lines.map((l) => l.text)).toEqual(['오늘도 오셨네요?', '왜, 안 올까 봐?', '아뇨. 그럼 잠깐 저 좀 봐 주세요.']);
    // 정상으로 통화를 마친 판에는 이 장면이 없다
    const seen2: Record<string, string[]> = {};
    const st2 = toDay7(o, seen2, 'time', undefined, 9); // 시드 9: 이 시드에서 통화가 열림(시드 민감, 2026-12-14 시드 8 → 2026-12-17 블록 제안 수명 변경으로 9)
    drain(st2, 'night', o, seen2);
    expect(seen2['d7.call']?.length).toBeGreaterThan(0);
    next(st2);
    expect(tutPick(st2, R, 'morning')).toBeNull();
  });
  it('옛 저장 · 건너뛰기에서는 이 장면들이 안 뜬다', () => {
    const o: Opts = { link: 'time' };
    const st = toDay7(o, {}, 'time');
    fixedOf(st)!.script = undefined;
    for (const slot of ['morning', 'night', 'report'] as const) expect(tutPick(st, R, slot)).toBeNull();
  });
});

describe('첫 화면 이름 · 성별(사용자 2026-12-13)', () => {
  it('프롤로그 전에 지은 이름 · 성별이 프롤로그 끝에도 그대로', () => {
    const st = newStoryGame(7);
    act.tut.gender(st, 'm');
    expect(act.tut.nameManager(st, '  한결 ')).toBeNull();
    expect(act.tut.choose(st, 'd1.pro-b', 'nerve')).toBe(true);
    expect(act.tut.finishPrologue(st)).toBe(true);
    expect(st.manager.name).toBe('한결');
    expect(st.manager.gender).toBe('m');
    expect(tutFlags(st)['named']).toBe('1');
  });
});
