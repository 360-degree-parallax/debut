// 첫 이틀 튜토리얼(고정 4인, DEC-114 · 07-ideation/first-two-days-tutorial-flow.md 인수 기준) + 데뷔조 4명(DEC-116).
// 새 저장만 새 흐름, 옛 저장(select · 첫 주 진행 중)은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { absNow, ensureChat, replyChat, threadOptions } from '../src/core/chat';
import { fixedIntroView, fixedMorning, fixedOf, fixedRecord, linkPrompt, LINK_THREAD } from '../src/core/fixed4';
import { fwPick } from '../src/core/firstweek';
import { forceIncident } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { castRoute, featureOpen, openWeekReport, routeBlock, teamSize, weekReportText } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { F, act, newStoryGame } from '../src/game';
import first from '../data/first-cast.json';

const TEAM = first.assignment.members;
const started = (seed: number): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const reload = (st: GameState): GameState => deserialize(serialize(st));
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const jointUid = (st: GameState) => st.hand!.cards.find((c) => c.task === 'train_joint')?.uid;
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
    expect(g.members.map((m) => m.id)).toEqual(TEAM);
    expect(g.members.every((m) => m.greet.length > 0)).toBe(true);
    expect(act.t4.done(st, false)).toBe(true);
    expect(fixedIntroView(st)).toBeNull();
    expect(JSON.stringify({ ...st, opening: { ...st.opening, t4: null } })).toBe(before);
  });

  it('안내 건너뛰기: 네 명 그대로, 일정 · 재화 · 해금이 안 바뀐다', () => {
    const st = started(4);
    const snap = JSON.stringify({ m: st.members, b: st.company.balance, e: st.manager.energy, d: st.day, hand: st.hand, skip: st.opening!.skipTips });
    expect(act.t4.done(st, true)).toBe(true);
    expect(JSON.stringify({ m: st.members, b: st.company.balance, e: st.manager.energy, d: st.day, hand: st.hand, skip: st.opening!.skipTips })).toBe(snap);
    expect(fixedOf(st)!.skipped).toBe(true);
    expect(featureOpen(st, 'approach', R)).toBe(false); // 모든 기능을 여는 skipTips가 아님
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
      act.t4.next(st); act.t4.done(st, false);
      // DAY 1: 합동 연습 카드가 한 장 보장 · 한 칸만 채워도 시작
      expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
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
      expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
      playDay(st, { approach: seed % 2 ? 'free' : 'order' });
      expect(f.second!.approach).toBe(seed % 2 ? 'free' : 'order');
      expect(f.first!.event).not.toBe(f.second!.event);
      // 저녁: 안준희 방에 한 번
      expect(f.link).toBe('sent');
      const ts = st.chat!.threads.filter((t) => t.id === LINK_THREAD);
      expect(ts).toHaveLength(1);
      expect(ts[0]!.room).toBe('T20');
      expect(ts[0]!.lines.map((l) => l.text)).toEqual(['매니저님, 내일 조금 일찍 가도 될까요?', '제 앞부분만 다시 보고 싶어서요.']);
      expect(linkPrompt(st)).not.toBeNull();
      act.t4.sync(st); act.t4.sync(st);
      expect(st.chat!.threads.filter((t) => t.id === LINK_THREAD)).toHaveLength(1);
      expect(act.t4.openLink(st)).toBe('T20');
      expect(linkPrompt(st)).toBeNull();
      const opts = threadOptions(st, ts[0]!);
      expect(opts.map((o) => o.label)).toContain('연습실 시간 확인해 볼게.');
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
    act.t4.done(st, true);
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
    act.t4.done(st, false);
    const uid = jointUid(st)!;
    act.hand.place(st, 'pm', uid);
    st = reload(st); // ①
    expect(st.hand!.slots.pm).toMatchObject({ type: 'card', card: uid });
    act.hand.ensure(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
    act.hand.start(st); act.finishAll(st);
    const first = JSON.stringify(fixedOf(st)!.first);
    st = reload(st);
    nextDay(st);
    act.hand.ensure(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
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
      act.t4.done(st, false);
      playDay(st);
      const f = fixedOf(st)!;
      const ok = f.first!.grade === 'great' || f.first!.grade === 'success';
      seen.add(ok ? 'ok' : 'bad');
      expect(fixedRecord(st)!.lines[0]).toBe(ok ? '후렴에서 네 사람 동작이 처음으로 같이 끝났다.' : '후렴 첫 동작에서 둘이 먼저 들어갔다.');
    }
    expect([...seen].sort()).toEqual(['bad', 'ok']);
  });

  it('급한 사건이 열려 있으면 LINK는 그 정리 뒤에 한 번', () => {
    const st = started(7);
    act.t4.done(st, false);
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
    act.t4.done(st, false);
    expect(st.hand!.slots.pm).toBeNull();
    playDay(st);
    expect(st.results.filter((c) => c.day === 0)).toHaveLength(2);
  });

  it('첫 합동 연습 카드는 두 날 모두 한 장 · 이미 있으면 더 안 준다', () => {
    const st = started(12);
    expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
    act.hand.ensure(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
    // 오늘 놓지 않고 넘겨도 다음 날 한 장
    act.hand.start(st); act.finishAll(st);
    nextDay(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_joint')).toHaveLength(1);
    nextDay(st);
    expect(st.hand!.cards.filter((c) => c.task === 'train_joint').length).toBeLessThanOrEqual(1);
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
