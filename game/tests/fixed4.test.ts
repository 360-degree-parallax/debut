// 첫 이틀 튜토리얼(고정 4인, DEC-114 · 07-ideation/first-two-days-tutorial-flow.md (지움 — git 기록) 인수 기준) + 데뷔조 4명(DEC-116).
// 새 저장만 새 흐름, 옛 저장(select · 첫 주 진행 중)은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { absNow, ensureChat, replyChat, threadOptions } from '../src/core/chat';
import { fandomNameDue, fixedIntroView, fixedMorning, fixedOf, fixedRecord, linkPrompt, LINK_THREAD } from '../src/core/fixed4';
import { groupVoteDue } from '../src/core/naming';
import { fwPick } from '../src/core/firstweek';
import { forceIncident } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { castRoute, featureOpen, openWeekReport, routeBlock, teamSize, weekReportText } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { F, act, newStoryGame } from '../src/game';
import first from '../data/first-cast.json';
import { taskDef } from '../src/core/tasks';
import { buildEvent } from '../src/core/effects';

const TEAM = first.assignment.members;
const started = (seed: number): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
/** 소개를 끝까지(첫 출근 → 단체 인사 → 그룹 이름 → 오늘 일정, DEC-117). skip = 「안내 건너뛰기」로 감 — 그래도 이름은 지음 */
const intro = (st: GameState, skip = false, name = '온새미') => {
  if (!skip) act.t4.next(st);
  expect(act.t4.done(st, skip)).toBe(true);
  expect(fixedIntroView(st)!.step).toBe('name');
  expect(act.t4.nameGroup(st, name)).toBeNull();
  expect(act.t4.done(st, false)).toBe(true);
};
const reload = (st: GameState): GameState => deserialize(serialize(st));
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const jointUid = (st: GameState) => st.hand!.cards.find((c) => c.task === 'train_team4')?.uid;
/** 오늘 칸에 합동 연습 카드를 놓고 시작해 끝까지(오후 칸은 비워 둘 수 있음). */
function playDay(st: GameState, opts: { approach?: string; both?: boolean } = {}) {
  const uid = jointUid(st)!;
  expect(act.hand.place(st, 'am', uid)).toBe(true);
  if (opts.approach) expect(act.hand.approach(st, 'am', opts.approach)).toBe(true);
  expect(act.hand.start(st)).toBe(true);
  for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
  expect(st.phase).toBe('night');
}
const nextDay = (st: GameState) => { clearUrgent(st); act.endDay(st); };
const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34];

describe('새 저장: 고정 4인 배정', () => {
  it('프롤로그 직후 네 ID · 순서가 모든 시드에서 같고 셀렉 · 질문권이 없다', () => {
    for (const seed of SEEDS) {
      const st = started(seed);
      expect(st.opening!.flow).toBe('fixed4');
      expect(st.opening!.stage).toBe('play');
      expect(st.opening!.select ?? null).toBeNull();
      expect(st.members.map((m) => m.id)).toEqual(TEAM);
      expect(Object.values(st.opening!.pools).flat().some((id) => TEAM.includes(id))).toBe(false);
      expect(teamSize(st, R)).toBe(4);
      expect(st.hand?.day).toBe(0);
    }
  });

  it('첫 출근 → 단체 인사 → 오늘 일정, 소개 버튼은 기록만 바꾼다', () => {
    const st = started(3);
    expect(fixedIntroView(st)!.step).toBe('door');
    expect(fixedIntroView(st)!.lines.length).toBeGreaterThan(0);
    const before = JSON.stringify({ ...st, opening: { ...st.opening, t4: null } });
    expect(act.t4.next(st)).toBe(true);
    expect(act.t4.next(st)).toBe(false);
    const g = fixedIntroView(st)!;
    expect(g.step).toBe('greet');
    expect(g.open).toBe('그룹 이름 정하기');
    expect(g.members.map((m) => m.id)).toEqual(TEAM);
    expect(g.members.every((m) => m.greet.length > 0)).toBe(true);
    expect(act.t4.done(st, false)).toBe(true);
    expect(fixedIntroView(st)!.step).toBe('name'); // DEC-117: 단체 인사 다음은 그룹 이름
    expect(act.t4.nameGroup(st, '온새미')).toBeNull();
    expect(fixedIntroView(st)!.step).toBe('named');
    expect(fixedIntroView(st)!.open).toBe('오늘 일정 열기');
    expect(act.t4.done(st, false)).toBe(true);
    expect(fixedIntroView(st)).toBeNull();
    // 기록 · 이름 칸 · 이름 카드 외에는 안 바뀜(자원 · 일정 · 관계)
    const after = JSON.parse(JSON.stringify({ ...st, opening: { ...st.opening, t4: null }, group: { ...st.group, name: '' }, naming: null, results: [], briefing: [], log: [] }));
    const base = JSON.parse(before);
    expect({ ...after, group: base.group, naming: base.naming, results: base.results, briefing: base.briefing, log: base.log }).toEqual(base);
  });

  it('안내 건너뛰기: 네 명 그대로, 일정 · 재화 · 해금이 안 바뀐다', () => {
    const st = started(4);
    const snap = JSON.stringify({ m: st.members, b: st.company.balance, e: st.manager.energy, d: st.day, hand: st.hand, skip: st.opening!.skipTips });
    expect(act.t4.done(st, true)).toBe(true);
    expect(fixedIntroView(st)!.step).toBe('name'); // 건너뛰어도 이름은 지음
    expect(JSON.stringify({ m: st.members, b: st.company.balance, e: st.manager.energy, d: st.day, hand: st.hand, skip: st.opening!.skipTips })).toBe(snap);
    expect(fixedOf(st)!.skipped).toBe(true);
    expect(featureOpen(st, 'approach', R)).toBe(false); // 모든 기능을 여는 skipTips가 아님
    expect(act.t4.nameGroup(st, '온새미')).toBeNull();
    act.t4.done(st, false);
    expect(fixedMorning(st, R)!.lines).toEqual([]);
  });
});

describe('새 저장 해금표', () => {
  it('일정 DAY 1 · 방식 · 첫 LINK DAY 2, 나머지는 옛 날짜 그대로', () => {
    const U = R.opening.unlocksFixed4, O = R.opening.unlocks;
    expect([U.queue, U.approach, U.link]).toEqual([0, 1, 1]);
    for (const k of ['reroll', 'incident', 'social', 'street', 'audition', 'released'] as const) expect(U[k]).toBe(O[k]);
    const st = started(2);
    expect(featureOpen(st, 'queue', R)).toBe(true);
    expect(featureOpen(st, 'approach', R)).toBe(false);
    expect(featureOpen(st, 'incident', R)).toBe(false);
    st.day = 1;
    expect(featureOpen(st, 'approach', R) && featureOpen(st, 'link', R)).toBe(true);
    expect(featureOpen(st, 'reroll', R)).toBe(false);
  });
});

describe('정상 경로: 첫 이틀 → DAY 7 보고', () => {
  for (const seed of SEEDS) {
    it(`시드 ${seed}`, () => {
      const st = started(seed);
      intro(st);
      // DAY 1: 합동 연습 카드가 한 장 보장 · 한 칸만 채워도 시작
      expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
      expect(fixedMorning(st, R)!.hint).toBeTruthy();
      playDay(st);
      const f = fixedOf(st)!;
      expect(f.first).not.toBeNull();
      expect(f.first!.day).toBe(0);
      expect(fixedRecord(st)!.lines).toHaveLength(1);
      expect(f.link).toBe('none'); // 첫날엔 연락 없음
      nextDay(st);
      // DAY 2: 방식 고르기 + 실제 판정 결과
      expect(st.day).toBe(1);
      expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
      playDay(st, { approach: seed % 2 ? 'free' : 'order' });
      expect(f.second!.approach).toBe(seed % 2 ? 'free' : 'order');
      expect(f.first!.event).not.toBe(f.second!.event);
      // 저녁: 안준희 방에 한 번
      expect(f.link).toBe('sent');
      const ts = st.chat!.threads.filter((t) => t.id === LINK_THREAD);
      expect(ts).toHaveLength(1);
      expect(ts[0]!.room).toBe('T20');
      // 둘째 날 저녁 글은 Codex DAY 2 대본(tutorial-scenes.json links.d2) — 첫 줄은 늘 같고 뒤는 조건 줄
      expect(ts[0]!.lines[0]!.text).toBe('매니저님 저 준희인데요');
      expect(ts[0]!.lines.some((l) => l.text.includes('내일 저만 일찍 오면 안 돼요?'))).toBe(true);
      expect(linkPrompt(st)).not.toBeNull();
      act.t4.sync(st); act.t4.sync(st);
      expect(st.chat!.threads.filter((t) => t.id === LINK_THREAD)).toHaveLength(1);
      expect(act.t4.openLink(st)).toBe('T20');
      expect(linkPrompt(st)).toBeNull();
      const opts = threadOptions(st, ts[0]!);
      expect(opts.find(o => o.id === 'line')?.label).toBe('내일은 다 같이 시작하자.');
      expect(opts.map((o) => o.label)).toContain('일찍 쓸 수 있는지 내가 물어볼게.');
      expect(act.chat.reply(st, LINK_THREAD, 'time')).toBe(true);
      expect(act.chat.reply(st, LINK_THREAD, 'time')).toBe(false); // 답장은 한 번만
      expect(ts[0]!.lines.some((l) => /확정|예약/.test(l.text))).toBe(false);
      nextDay(st);
      expect(st.day).toBe(2);
      expect(linkPrompt(st)).toBeNull(); // 다음 날 다시 튀어나오지 않음
      // DAY 3 ~ 7: 필수 창 없이 7일째 보고
      while (st.day < R.opening.weekReport.day) { act.hand.start(st); for (let i = 0; i < 10 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); } nextDay(st); }
      const rep = openWeekReport(st)!;
      expect(rep).not.toBeNull();
      expect(rep.compare!.first!.event).toBe(f.first!.event);
      expect(fwPick(st, R)?.modal ?? false).toBe(false);
      const t = weekReportText(st, rep, R);
      expect(t.compare!.first).not.toBe('기록 부족');
      expect(t.growth).not.toBeNull();
    });
  }
});

describe('건너뛰기 경로: 소개 · LINK 모두 무시', () => {
  it('DAY 3 정상 진입 · DAY 7 보고가 열린다(연락 미응답 · 칸 비움)', () => {
    const st = started(9);
    intro(st, true);
    act.hand.start(st); act.finishAll(st); // 두 칸 모두 비움 → 합동 연습 기록 없이 지나감
    expect(fixedOf(st)!.first).toBeNull();
    nextDay(st);
    act.hand.start(st); act.finishAll(st);
    expect(fixedOf(st)!.link).toBe('sent'); // 날짜 넘기기는 안 막힘
    nextDay(st);
    expect(st.day).toBe(2);
    expect(st.chat!.threads.find((t) => t.id === LINK_THREAD)!.status).toBe('wait'); // 읽씹 처리 없이 안 읽음 표시로 남음
    while (st.day < R.opening.weekReport.day) { act.hand.start(st); act.finishAll(st); clearUrgent(st); nextDay(st); }
    const rep = openWeekReport(st)!;
    expect(rep).not.toBeNull();
    const t = weekReportText(st, rep, R);
    expect(t.compare!.first).toBe('기록 부족');
    expect(t.compare!.recent).toBe('기록 부족');
    expect(t.compare!.change).toBeNull();
  });
});

describe('저장 후 이어 하기: 세 지점에서 중복이 없다', () => {
  it('① DAY 1 배치 뒤 · ② DAY 2 결과 뒤 · ③ 답장 뒤', () => {
    let st = started(6);
    intro(st);
    const uid = jointUid(st)!;
    act.hand.place(st, 'pm', uid);
    st = reload(st); // ①
    expect(st.hand!.slots.pm).toMatchObject({ type: 'card', card: uid });
    act.hand.ensure(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
    act.hand.start(st); act.finishAll(st);
    const first = JSON.stringify(fixedOf(st)!.first);
    st = reload(st);
    nextDay(st);
    act.hand.ensure(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
    playDay(st, { approach: 'order' });
    expect(JSON.stringify(fixedOf(st)!.first)).toBe(first); // 첫 결과는 한 번만
    st = reload(st); // ②
    act.t4.sync(st);
    expect(st.chat!.threads.filter((t) => t.id === LINK_THREAD)).toHaveLength(1);
    expect(fixedOf(st)!.link).toBe('sent');
    act.chat.reply(st, LINK_THREAD, 'front');
    const lines = st.chat!.threads.find((t) => t.id === LINK_THREAD)!.lines.length;
    const rapport = st.rel.mgr['T20']!.rapport;
    st = reload(st); // ③
    expect(act.chat.reply(st, LINK_THREAD, 'front')).toBe(false);
    act.t4.sync(st);
    act.hand.ensure(st);
    expect(st.chat!.threads.find((t) => t.id === LINK_THREAD)!.lines.length).toBe(lines);
    expect(st.rel.mgr['T20']!.rapport).toBe(rapport);
    expect(st.chat!.threads.filter((t) => t.id === LINK_THREAD)).toHaveLength(1);
  });
});

describe('다양한 시드 · 급한 사건 · 빈 칸', () => {
  it('실패 판정도 맞췄다고 쓰지 않고, 성공 · 실패가 모두 나온다', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const st = started(seed);
      intro(st);
      playDay(st);
      const f = fixedOf(st)!;
      const ok = f.first!.grade === 'great' || f.first!.grade === 'success';
      seen.add(ok ? 'ok' : 'bad');
      expect(fixedRecord(st)!.lines[0]).toBe(ok ? '네 명이 한 번도 틀리지 않고 후렴을 소화했다.' : '후렴 첫 동작에서 둘이 먼저 들어갔다.');
    }
    expect([...seen].sort()).toEqual(['bad', 'ok']);
  });

  it('급한 사건이 열려 있으면 LINK는 그 정리 뒤에 한 번', () => {
    const st = started(7);
    intro(st);
    playDay(st);
    nextDay(st);
    st.hand!.slots.am = null;
    act.hand.start(st);
    st.phase = 'night'; st.queue = []; st.running = null; // 두 칸이 끝난 저녁으로
    forceIncident(st, 'sick', ['T01']);
    st.incidents.forEach((i) => { if (i.status === 'open') i.blocking = true; });
    expect(st.incidents.some((i) => i.status === 'open' && i.blocking)).toBe(true);
    expect(act.t4.sync(st)).toBe(false);
    expect(fixedOf(st)!.link).toBe('none');
    const inc = st.incidents.find((i) => i.status === 'open')!;
    act.choose(st, inc.uid, inc.id === 'sick' ? 'rest' : '');
    clearUrgent(st);
    act.t4.sync(st);
    expect(fixedOf(st)!.link).toBe('sent');
    expect(act.t4.later(st)).toBe(true);
    expect(act.t4.openLink(st)).toBe('T20'); // 미뤄도 다시 열 수 있음
    nextDay(st); // 막히지 않음
    expect(st.day).toBe(2);
  });

  it('오전만 채우면 시작된다 · 빈 오후 칸은 추가 조작 없이 지나간다', () => {
    const st = started(11);
    intro(st);
    expect(st.hand!.slots.pm).toBeNull();
    playDay(st);
    expect(st.results.filter((c) => c.day === 0 && c.id !== 't4:name')).toHaveLength(2);
  });

  it('첫 합동 연습 카드는 두 날 모두 한 장 · 이미 있으면 더 안 준다', () => {
    const st = started(12);
    expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
    act.hand.ensure(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
    // 오늘 놓지 않고 넘겨도 다음 날 한 장
    act.hand.start(st); act.finishAll(st);
    nextDay(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
    nextDay(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_team4').length).toBeLessThanOrEqual(1);
  });
});

describe('데뷔조 4명(DEC-116)', () => {
  it('새 저장은 4명이 가득 — 보충 캐스팅이 안 열린다', () => {
    const st = started(5);
    expect(R.opening.debutTeamSizeFixed4).toBe(4);
    st.day = R.opening.unlocksFixed4.street;
    st.phase = 'morning';
    expect(routeBlock(st, 'street', R)).toBe('빈자리 없음');
    expect(castRoute(st, 'street', R, F)).toEqual([]);
    expect(fwPick(st, R)?.variant).not.toBe('vacancy');
  });
  it('옛 저장은 5명 기준 그대로 — 4명이면 빈자리 보충이 열린다', () => {
    const old = newStoryGame(5, 'select');
    act.nameCompany(old, '온결엔터'); act.prologue(old, '한결', 'f', 'nerve');
    for (const c of old.opening!.select!.cands.slice(0, 5)) act.togglePick(old, c.member.id);
    act.confirmTeam(old);
    expect(teamSize(old, R)).toBe(5);
    act.skipTips(old);
    old.members.pop();
    old.phase = 'morning';
    expect(routeBlock(old, 'street', R)).toBeNull();
  });
});

describe('옛 저장 호환', () => {
  it('flow 칸이 없는 셀렉 · 첫 주 저장이 예전처럼 불러지고 돈다', () => {
    const st = newStoryGame(5, 'select');
    act.nameCompany(st, '온결엔터'); act.prologue(st, '한결', 'f', 'nerve');
    expect(st.opening!.flow).toBeUndefined();
    expect(st.opening!.t4).toBeUndefined();
    const raw = JSON.parse(serialize(st));
    delete raw.opening.flow; delete raw.opening.t4; // 옛 저장 모양
    const old = deserialize(JSON.stringify(raw));
    expect(old.opening!.stage).toBe('select');
    expect(old.opening!.select!.cands).toHaveLength(8);
    for (const c of old.opening!.select!.cands.slice(0, 5)) act.togglePick(old, c.member.id);
    expect(act.confirmTeam(old)).toBeNull();
    expect(old.members).toHaveLength(5);
    expect(featureOpen(old, 'queue', R)).toBe(false); // 옛 표: 일정은 DAY 2
    act.endDay(old);
    expect(featureOpen(old, 'queue', R)).toBe(true);
    expect(featureOpen(old, 'approach', R)).toBe(false);
    expect(old.hand!.cards.some((c) => c.title === '첫 합동 연습')).toBe(false); // 카드 보장 없음
    expect(fixedOf(old)).toBeNull();
    expect(featureOpen(old, 'link', R)).toBe(false); // 연락은 옛 날짜(DAY 4)
    old.day = R.opening.unlocks.incident;
    expect(featureOpen(old, 'link', R)).toBe(true);
    const again = deserialize(serialize(old));
    expect(again.opening!.flow).toBeUndefined();
    ensureChat(again);
    expect(absNow(again)).toBeGreaterThan(0);
    expect(replyChat).toBeTypeOf('function');
  });
});

describe('DEC-117: 그룹 이름(DAY 1) · 팬덤 이름(DAY 5) · 네 명 합동 연습', () => {
  it('단체 인사 다음에 그룹 이름을 지음: 이름 칸에 들어가고 이름 카드가 남으며 데뷔 뒤 이름 투표는 안 열림', () => {
    const st = started(3);
    act.t4.next(st); act.t4.done(st, false);
    expect(fixedIntroView(st)!.step).toBe('name');
    expect(st.group.name).toBe(R.naming.placeholder.group);
    expect(act.t4.nameGroup(st, '   ')).toBeTruthy(); // 빈 이름
    expect(act.t4.nameGroup(st, 'ㅁ'.repeat(R.naming.maxLen + 1))).toBeTruthy(); // 너무 김
    expect(act.t4.nameGroup(st, '<b>')).toBeTruthy(); // 기호
    expect(st.naming!.group).toBe(false);
    expect(act.t4.nameGroup(st, '  온새미  ')).toBeNull(); // 앞뒤 공백은 뺌
    expect(st.group.name).toBe('온새미');
    expect(st.naming!.group).toBe(true);
    expect(st.results.some((c) => c.id === 't4:name' && c.text.includes('온새미'))).toBe(true);
    expect(act.t4.nameGroup(st, '다른이름')).toBeTruthy(); // 두 번 짓지 않음
    expect(st.group.name).toBe('온새미');
    expect(fixedIntroView(st)!.step).toBe('named');
    act.t4.done(st, false);
    expect(fixedIntroView(st)).toBeNull();
    // 새로고침해도 그대로
    const again = reload(st);
    expect(again.group.name).toBe('온새미');
    expect(again.results.filter((c) => c.id === 't4:name')).toHaveLength(1);
    // 데뷔 뒤 단톡 투표는 없음
    again.company.debutDay = again.day;
    expect(groupVoteDue(again)).toBe(false);
  });

  it('이름 단계 도중 저장해도 이어서 이름 칸이 열린다', () => {
    const st = started(4);
    act.t4.next(st); act.t4.done(st, false);
    const again = reload(st);
    expect(fixedIntroView(again)!.step).toBe('name');
  });

  it('안내 건너뛰기여도 이름은 지어야 오늘 일정으로 간다', () => {
    const st = started(5);
    act.t4.done(st, true); // 첫 출근에서 바로 건너뜀
    expect(fixedOf(st)!.skipped).toBe(true);
    expect(fixedIntroView(st)!.step).toBe('name');
    expect(fixedIntroView(st)!.skip).toBe(''); // 이름 단계엔 건너뛰기 버튼이 없음
    expect(act.t4.nameGroup(st, '늘봄')).toBeNull();
    act.t4.done(st, false);
    expect(fixedIntroView(st)).toBeNull();
    expect(st.group.name).toBe('늘봄');
  });

  it('팬덤 이름: DAY 5(day 4)부터 한 번 · 안 지어도 하루를 끝낼 수 있고 저장되며 글 변수로 읽힘', () => {
    const st = started(6);
    intro(st);
    expect(fandomNameDue(st, R)).toBe(false);
    expect(R.opening.fixed4.fandomNameDay).toBe(4);
    for (let d = 0; d < 4; d++) { clearUrgent(st); act.start(st); act.finishAll(st); clearUrgent(st); nextDay(st); }
    expect(st.day).toBe(4);
    expect(fandomNameDue(st, R)).toBe(true);
    // 안 짓고 하루를 끝냄 — 막지 않음
    clearUrgent(st); act.start(st); act.finishAll(st); clearUrgent(st);
    nextDay(st);
    expect(st.day).toBe(5);
    expect(fandomNameDue(st, R)).toBe(true); // 줄은 계속 남음
    expect(act.t4.nameFandom(st, '')).toBeTruthy();
    expect(act.t4.nameFandom(st, '{팬}')).toBeTruthy();
    expect(act.t4.nameFandom(st, ' 새벽별 ')).toBeNull();
    expect(st.naming!.fandomName).toBe('새벽별');
    expect(act.t4.nameFandom(st, '다른별')).toBeNull(); // 두 번째는 무시
    expect(st.naming!.fandomName).toBe('새벽별');
    expect(fandomNameDue(st, R)).toBe(false);
    expect(reload(st).naming!.fandomName).toBe('새벽별');
  });

  it('첫 합동 연습 = 네 명 전원: DAY 1 · 2 같은 카드 한 장씩, 중복 없음, 방식 이름이 원고 그대로', () => {
    for (const seed of SEEDS) {
      const st = started(seed);
      intro(st);
      const cards = st.hand!.cards.filter((c) => c.task === 'train_team4');
      expect(cards).toHaveLength(1);
      expect([...cards[0]!.members].sort()).toEqual([...TEAM].sort());
      expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(0); // 두 명 합동 카드가 섞이지 않음
      st.hand = st.hand!; act.hand.ensure(st);
      expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
      playDay(st);
      expect(fixedOf(st)!.first).not.toBeNull();
      nextDay(st);
      expect(st.hand!.cards.filter((c) => c.task === 'train_team4')).toHaveLength(1);
      expect([...st.hand!.cards.find((c) => c.task === 'train_team4')!.members].sort()).toEqual([...TEAM].sort());
    }
    const t = taskDef('train_team4')!;
    expect(t.arity).toBe(4);
    expect(t.approaches.map((a) => a.label)).toEqual(['트레이너가 순서를 짚는다', '멤버끼리 먼저 맞춘다']);
  });

  it('네 명 합동 연습 결과: 성공 · 실패 줄이 원고(화면 4)와 맞음', () => {
    const grades = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const st = started(seed);
      intro(st);
      playDay(st);
      const c = st.results.find((x) => x.title.includes('합동')) ?? st.results.filter((x) => x.id !== 't4:name')[0]!;
      const ok = fixedRecord(st)!.lines[0]!;
      grades.add(c.roll?.grade ?? '?');
      if (c.roll && (c.roll.grade === 'success' || c.roll.grade === 'great')) { expect(ok).toBe('네 명이 한 번도 틀리지 않고 후렴을 소화했다.'); expect(c.text).toContain(ok); }
      else expect(ok).toContain('둘이 먼저');
    }
    expect(grades.size).toBeGreaterThan(1);
  });

  it('team.* 효과는 대상 네 명의 모든 쌍(6쌍)에 같은 값, 둘이면 pair와 같음', () => {
    const st = started(2);
    const base = { id: 'x', day: 0, minute: 0, kind: 'task' as const };
    const four = buildEvent(st, base, { 'team.combi': 1 }, { members: TEAM, scale: 1 }, R);
    expect(four.deltas.filter((d) => d.kind === 'pair')).toHaveLength(6);
    const two = buildEvent(st, base, { 'team.combi': 1 }, { members: TEAM.slice(0, 2), scale: 1 }, R);
    const pair = buildEvent(st, base, { 'pair.combi': 1 }, { members: TEAM.slice(0, 2), scale: 1 }, R);
    expect(two.deltas).toEqual(pair.deltas);
  });

  it('옛 저장: 두 명 합동 연습 그대로, 그룹 이름은 데뷔 뒤 투표, 팬덤 이름 줄 없음', () => {
    const old = newStoryGame(5, 'select');
    act.nameCompany(old, '온결엔터'); act.prologue(old, '한결', 'f', 'nerve');
    for (const c of old.opening!.select!.cands.slice(0, 5)) act.togglePick(old, c.member.id);
    act.confirmTeam(old);
    expect(taskDef('train_joint')!.arity).toBe(2);
    expect(fixedIntroView(old)).toBeNull();
    expect(fandomNameDue(old, R)).toBe(false);
    old.day = R.opening.fixed4.fandomNameDay + 1;
    expect(fandomNameDue(old, R)).toBe(false);
    expect(act.t4.nameGroup(old, '늘봄')).toBeTruthy(); // 새 흐름 전용
    expect(old.naming!.group).toBe(false);
    old.company.debutDay = old.day;
    expect(groupVoteDue(old)).toBe(true); // 옛 흐름의 데뷔 뒤 이름 투표는 그대로
    expect(old.hand?.cards.some((c) => c.task === 'train_team4') ?? false).toBe(false);
  });
});
