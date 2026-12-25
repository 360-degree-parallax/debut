// LINK 멤버 상태 사연 · 상태 보고 묻기 · 연락 습관 · 단계 오름 선톡 · 준희 하트 이름(link-status.ts, 기획 link-status-story §2 · §7).
// 사연 시험은 새 저장(고정 4인 T01 · T02 · T03 · T20)으로, 하루씩 넘기며 본다. 글은 모두 자리글이라 글 대신 상태 · 사진 id · 사연 칸으로 가름.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { CHAT, ensureChat, firstLeft, refreshProfiles, stageOfMember, threadOptions } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import { firstChoices } from '../src/core/hint';
import {
  MA_DEFS, habitAt, habitDraw, habitFormat, maActive, maChoice, maKeys, maState, memberPool, noteCardOpen, savedName, statusAskReady,
} from '../src/core/link-status';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { fixedIntroView } from '../src/core/fixed4';
import { act, newStoryGame, newTestGame } from '../src/game';

const A = R.linkStory.arc;
const IDS = ['T01', 'T02', 'T03', 'T20'];
const started = (seed = 7, flags: Record<string, string> = {}): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  act.t4.next(st);
  act.t4.done(st, false);
  expect(fixedIntroView(st)!.step).toBe('name');
  act.t4.nameGroup(st, '온새미');
  act.t4.done(st, false);
  st.opening!.t4!.flags = { ...(st.opening!.t4!.flags ?? {}), ...flags };
  return st;
};
/** 어제까지 답 없던 연락이 쌓여 LINK가 닫히지 않게 비움(이 시험은 사연 흐름만 본다) */
const calm = (st: GameState) => {
  const ch = ensureChat(st);
  for (const t of ch.threads) if (t.status === 'wait' && !t.tpl.startsWith('ma:')) t.status = 'done';
  ch.strain = {}; ch.warn = {}; ch.closed = {}; ch.sulk = {};
  for (const i of st.incidents) if (i.status === 'open') i.status = 'done';
};
/** 하루를 넘기고 아침 뽑기 */
const nextDay = (st: GameState) => { calm(st); st.day += 1; st.minute = 9 * 60; st.phase = 'morning'; if (st.hand) st.hand.day = st.day; act.chat.pulse(st); calm(st); };
/** 지정한 DAY(1부터)의 아침까지 한 날씩 넘김 */
const toDay = (st: GameState, dayNo: number) => { st.day = Math.min(st.day, 1); while (st.day + 1 < dayNo) nextDay(st); };
/** 승재 방에 풀림 선택이 떠 있으면 고름(다른 사연이 2~3단계 자리를 기다리지 않게) */
const settle = (st: GameState, pick = 'self') => { for (const t of ensureChat(st).threads) if (t.tpl === 'ma:resolve:T01' && t.status === 'wait') { t.at = 0; act.chat.reply(st, t.id, pick); } };
const stages = (st: GameState) => Object.fromEntries(IDS.map((id) => [id, maState(st, id)?.stage ?? 0]));
const mid = (st: GameState) => IDS.filter((id) => { const a = maState(st, id); return a && !a.done && a.stage >= 2 && a.stage <= 3; }).length;

describe('멤버별 상태 문구 풀', () => {
  it('4명 × 5띠에 글이 3줄 이상, 모두 글이 있고(자리글 아님) + codex 표시', () => {
    const pools = (CHAT.profiles as unknown as { memberPools: Record<string, Record<string, { lines: string[]; _todo?: string; _hint?: string }>> }).memberPools;
    for (const id of IDS) for (const band of ['plain', 'tired', 'down', 'fired', 'mem']) {
      const p = pools[id]![band]!;
      expect(p.lines.length, `${id}.${band}`).toBeGreaterThanOrEqual(3);
      expect(p.lines.every((x) => x.length > 0 && !/자리글/.test(x) && !/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성/.test(x))).toBe(true);
      expect(p._todo).toBeUndefined();
      expect(p._hint!.length).toBeGreaterThan(3);
    }
  });
  it('멤버 풀이 있으면 그 풀에서, 없는 멤버 · 빈 풀은 공유 풀로 돌아감', () => {
    const st = newTestGame(31); // 도하(T03)만 4명 틀에 있음
    st.day = 2;
    refreshProfiles(st, R);
    const by = Object.fromEntries(st.members.map((m) => [m.id, ensureChat(st).profiles[m.id]!.status]));
    expect(memberPool('T03', 'plain')).toContain(by['T03']); // 도하 풀
    const other = st.members.find((m) => m.id !== 'T03')!;
    expect(memberPool(other.id, 'plain')).toEqual([]);
    expect(CHAT.profiles.pools.plain).toContain(by[other.id]); // 공유 풀
    // 도하 풀을 비우면 공유 풀로
    const pools = (CHAT.profiles as unknown as { memberPools: Record<string, Record<string, { lines: string[] }>> }).memberPools;
    const saved = pools['T03']!.plain!.lines;
    pools['T03']!.plain!.lines = [];
    try {
      const st2 = newTestGame(31);
      st2.day = 2;
      refreshProfiles(st2, R);
      expect(CHAT.profiles.pools.plain).toContain(ensureChat(st2).profiles['T03']!.status);
    } finally { pools['T03']!.plain!.lines = saved; }
  });
});

describe('멤버 사연 · 시작과 단계 시간', () => {
  it('DAY 5 전에는 안 깔리고, DAY 5에 4명 모두 1단계, 1단계는 DAY 7까지', () => {
    const st = started();
    toDay(st, 4);
    expect(stages(st)).toEqual({ T01: 0, T02: 0, T03: 0, T20: 0 });
    nextDay(st); // DAY 5
    expect(st.day + 1).toBe(A.startDay);
    expect(stages(st)).toEqual({ T01: 1, T02: 1, T03: 1, T20: 1 });
    nextDay(st); nextDay(st); // DAY 6 · 7
    expect(stages(st)).toEqual({ T01: 1, T02: 1, T03: 1, T20: 1 });
  });
  it('2단계는 DAY 8부터, 승재 · 준희가 먼저 자리를 잡고 진행 중(2~3단계)은 최대 2개', () => {
    const st = started();
    toDay(st, 8);
    expect(stages(st)).toEqual({ T01: 2, T02: 1, T03: 1, T20: 2 }); // order: 승재 · 준희 먼저
    const seen: Record<string, number[]> = { T01: [], T02: [], T03: [], T20: [] };
    for (let d = 0; d < 40; d++) {
      nextDay(st);
      expect(mid(st), `DAY ${st.day + 1}`).toBeLessThanOrEqual(A.maxMid);
      for (const id of IDS) seen[id]!.push(maState(st, id)?.stage ?? 0);
    }
    for (const id of IDS) expect(seen[id]!.at(-1), id).toBeGreaterThanOrEqual(4); // 40일 안에 모두 풀림
  });
  it('묻지 않아도 단계가 gap(2~3일)마다 저절로 올라감', () => {
    const st = started();
    toDay(st, 8);
    const a = maState(st, 'T01')!;
    expect(a.stage).toBe(2);
    const entered = a.enteredDay;
    expect(a.next - entered).toBeGreaterThanOrEqual(A.gap[0]);
    expect(a.next - entered).toBeLessThanOrEqual(A.gap[1]);
    while (a.stage === 2) { expect(st.day).toBeLessThan(entered + A.gap[1] + 1); nextDay(st); }
    expect(a.stage).toBe(3);
    expect(a.enteredDay - entered).toBeGreaterThanOrEqual(A.gap[0]);
    expect(a.enteredDay - entered).toBeLessThanOrEqual(A.gap[1]);
  });
  it('갈래 열쇠: DAY 1~4 대본에서 고른 답을 읽음(없으면 기본)', () => {
    const none = started();
    toDay(none, 5);
    expect(IDS.map((id) => maState(none, id)!.keys)).toEqual([[], [], [], []]);
    const st = started(7, { 'd1.greet': 'B', 'c:d2.doha.doha': 'honest', 'd4.consent': '1', 'd4.first': 'T02', 'junhee.ans': 'time', 'junhee.done': '1', 'junhee.how': 'full' });
    toDay(st, 5);
    expect(maState(st, 'T01')!.keys).toEqual(['g:B']);
    expect(maState(st, 'T02')!.keys).toEqual(['first:T02']);
    expect(maState(st, 'T03')!.keys).toEqual(['doha:honest', 'consent']);
    expect(maState(st, 'T20')!.keys).toEqual(['late', 'ans:time']);
    // 1단계 갈래: 준희가 약속을 못 지킨 경로면 사진이 「밖에서 기다림」
    expect(ensureChat(st).profiles['T20']!.photo).toBe('ma-junhee-outside-wait');
    const st2 = started(7, { 'junhee.ans': 'front' });
    toDay(st2, 5);
    expect(ensureChat(st2).profiles['T20']!.photo).toBe('ma-junhee-outside-wait'); // 운동화 사진을 뺀 뒤 두 갈래가 같은 사진(DEC-318)
    expect(maKeys(st2, MA_DEFS.find((d) => d.member === 'T20')!)).toEqual(['ans:front']);
  });
  it('사연 단계마다 상태가 바뀌고 지난 상태는 프로필 기록에 남음(도하: 지워진 상태도 기록에)', () => {
    const st = started();
    toDay(st, 5);
    const photos = new Set<string>();
    for (let d = 0; d < 40 && maState(st, 'T03')!.stage < 4; d++) {
      nextDay(st);
      photos.add(ensureChat(st).profiles['T03']!.photo);
      if (maState(st, 'T03')!.stage === 3 && st.day > maState(st, 'T03')!.enteredDay) expect(ensureChat(st).profiles['T03']!.status).toBe(''); // 하루 뒤 지워짐
    }
    const hist = ensureChat(st).profiles['T03']!.history;
    expect(hist.some((h) => h.arc)).toBe(true);
    expect(hist.some((h) => h.status === '' && h.arc)).toBe(true); // 빈 칸도 기록
    expect([...photos].some((p) => p.startsWith('ma-doha-'))).toBe(true);
  });
  it('멤버 사연이 진행 중인 멤버에게는 공통 사연(arcs)이 안 걸림', () => {
    const st = started();
    toDay(st, 5);
    for (let d = 0; d < 30; d++) {
      for (const m of st.members) { m.state.stamina = 10; m.state.mental = 80; } // 몸 이상 사연의 시작 조건(체력 낮음)
      nextDay(st);
      const g = ensureChat(st).arc;
      if (g) expect(maActive(st, g.member), `DAY ${st.day + 1} ${g.id}`).toBe(false);
    }
  });
  it('저장 → 불러오기에도 사연 진행이 그대로', () => {
    const st = started();
    toDay(st, 9);
    const back = deserialize(serialize(st));
    expect(ensureChat(back).marcs).toEqual(ensureChat(st).marcs);
  });
});

describe('승재 ↔ 준희 · 풀림', () => {
  const toReady = (flags: Record<string, string> = {}) => {
    const st = started(7, flags);
    toDay(st, 8);
    for (let d = 0; d < 20 && !(maState(st, 'T01')!.ready && maState(st, 'T20')!.ready); d++) nextDay(st);
    return st;
  };
  const resolveThread = (st: GameState): ChatThread | undefined => ensureChat(st).threads.find((t) => t.tpl === 'ma:resolve:T01');
  it('3단계에서 서로를 기다리다 둘 다 3단계가 되면 승재 방에 풀림 선택이 뜸', () => {
    const st = toReady();
    expect(stages(st)).toMatchObject({ T01: 3, T20: 3 });
    nextDay(st);
    const th = resolveThread(st)!;
    expect(th).toBeTruthy();
    expect(th.status).toBe('wait');
    expect(threadOptions(st, th).map((o) => o.id)).toEqual(['self', 'junhee']); // 기본 「선 긋기」 답은 안 붙음
    expect(stages(st)).toMatchObject({ T01: 3, T20: 3 }); // 고르기 전에는 같이 기다림
  });
  it('매니저가 직접 찍기: 둘이 같은 날 4단계, 준희는 따로 풀림(승재 사진 = 매니저가 찍음)', () => {
    const st = toReady({ 'd1.greet': 'B' });
    nextDay(st);
    const th = resolveThread(st)!;
    th.at = 0; // 도착한 것으로
    expect(act.chat.reply(st, th.id, 'self')).toBe(true);
    expect(stages(st)).toMatchObject({ T01: 4, T20: 4 });
    expect(maChoice(st, 'T01')).toBe('self');
    expect(maState(st, 'T20')!.pick).toBe('self');
    expect(maState(st, 'T01')!.keys).toContain('g:B');
    refreshProfiles(st, R);
    expect(ensureChat(st).profiles['T01']!.photo).toBe('ma-seungjae-shot-by-mgr');
    expect(ensureChat(st).profiles['T20']!.photo).toBe('ma-junhee-other-shot'); // 「승재 형 다른 사람이 찍었네」 쪽
  });
  it('준희에게 맡기기: 둘이 같이 풀림(승재 사진 = 준희가 찍음, 준희 = 찍사)', () => {
    const st = toReady();
    nextDay(st);
    const th = resolveThread(st)!;
    th.at = 0;
    expect(act.chat.reply(st, th.id, 'junhee')).toBe(true);
    expect(stages(st)).toMatchObject({ T01: 4, T20: 4 });
    refreshProfiles(st, R);
    expect(ensureChat(st).profiles['T01']!.photo).toBe('ma-seungjae-shot-by-junhee');
    expect(ensureChat(st).profiles['T20']!.photo).toBe('ma-junhee-shot-seungjae');
  });
  it('선택을 안 하면 choiceWaitDays 뒤 기본(매니저가 찍음)으로 닫혀 사연이 멈추지 않음', () => {
    const st = toReady();
    nextDay(st);
    expect(resolveThread(st)!.status).toBe('wait');
    for (let d = 0; d < A.choiceWaitDays + 1; d++) nextDay(st);
    expect(stages(st)).toMatchObject({ T01: 4, T20: 4 });
    expect(maChoice(st, 'T01')).toBe('self');
  });
  it('준희가 없으면(시험 틀) 승재는 혼자 풀림', () => {
    const st = started();
    st.members = st.members.filter((m) => m.id !== 'T20');
    toDay(st, 8);
    for (let d = 0; d < 20 && maState(st, 'T01')!.stage < 4; d++) nextDay(st);
    expect(maState(st, 'T01')!.stage).toBe(4);
    expect(maChoice(st, 'T01')).toBe('self');
  });
  it('태건 · 도하는 4단계에서 풀림 선택 자리가 열리고 고른 값이 기록됨(조각)', () => {
    const st = started();
    toDay(st, 8);
    for (let d = 0; d < 40 && !(maState(st, 'T02')!.stage === 4 && maState(st, 'T03')!.stage === 4); d++) {
      nextDay(st);
      for (const t of ensureChat(st).threads.filter((x) => x.tpl === 'ma:resolve:T01' && x.status === 'wait')) { t.at = 0; act.chat.reply(st, t.id, 'junhee'); }
    }
    for (const [id, pick, kind] of [['T02', 'split', 'choice'], ['T03', 'adjust', 'choice']] as const) {
      const th = ensureChat(st).threads.find((t) => t.tpl === `ma:${kind}:${id}`)!;
      expect(th, id).toBeTruthy();
      th.at = 0;
      expect(act.chat.reply(st, th.id, pick)).toBe(true);
      expect(maChoice(st, id)).toBe(pick);
    }
  });
  it('교차 언급: 다른 멤버가 그 일을 비추는 선톡 + 수첩 「들은 것」 한 줄', () => {
    const st = started();
    toDay(st, 6);
    const ch = ensureChat(st);
    expect(ch.threads.some((t) => t.tpl === 'ma:cross:T02' && t.room === 'T20')).toBe(true); // 준희가 태건 일을 흘림
    expect(ch.threads.some((t) => t.tpl === 'ma:cross:T20' && t.room === 'T02')).toBe(true);
    expect(ch.heard.length).toBeGreaterThanOrEqual(2);
    for (let d = 0; d < 12; d++) { nextDay(st); settle(st); }
    expect(ensureChat(st).threads.filter((t) => t.tpl.startsWith('ma:cross:')).length).toBeLessThanOrEqual(4); // 사연마다 한 번
  });
});

describe('상태 보고 묻기(status_ask)', () => {
  /** 오늘 상태가 바뀐 멤버 + 카드를 열어 본 상태 */
  const ready = (st: GameState, id: string) => { calm(st); act.chat.view(st, id); };
  it('상태가 오늘 바뀌고 카드를 열어야 열림 · 목록 맨 위 · 다른 날 · 안 바뀐 멤버는 안 열림', () => {
    const st = started();
    toDay(st, 5);
    expect(statusAskReady(st, 'T03', R)).toBe(false); // 카드를 안 열었음
    expect(firstChoices(st, 'T03', R)!.kinds.some((k) => k.id === 'status_ask')).toBe(false);
    ready(st, 'T03');
    expect(statusAskReady(st, 'T03', R)).toBe(true);
    expect(firstChoices(st, 'T03', R)!.kinds[0]!.id).toBe('status_ask');
    nextDay(st); // 다음 날: 오늘 바뀐 게 아님
    expect(statusAskReady(st, 'T03', R)).toBe(false);
    const early = started();
    toDay(early, 3);
    noteCardOpen(early, 'T03');
    expect(statusAskReady(early, 'T03', R)).toBe(false); // DAY 5 전
  });
  it('사연 단계: 일부 털어놓고 단계 +1(다음은 하루 이상 뒤) · 하루 2번 안', () => {
    const st = started();
    toDay(st, 8);
    const a = maState(st, 'T01')!;
    expect(a.stage).toBe(2); // 오늘 2단계가 됨 = 상태가 오늘 바뀜
    ready(st, 'T01');
    const left = firstLeft(st, R);
    expect(left).toBe(R.chat.first.perDay);
    const t = act.chat.first(st, 'T01', 'status_ask')!;
    expect(t).toBeTruthy();
    expect(t.lines.some((l) => l.from === 'T01')).toBe(true);
    expect(a.stage).toBe(3);
    expect(a.asked).toBe(false); // 새 단계는 아직 안 물음
    expect(a.next - st.day).toBeGreaterThanOrEqual(A.askNextGap);
    expect(firstLeft(st, R)).toBe(left - 1); // 하루 2번 안에서 씀
    expect(act.chat.first(st, 'T01', 'status_ask')).toBeNull(); // 같은 날 같은 종류는 한 번
    expect(act.chat.first(st, 'T01', 'hi')).not.toBeNull();
    expect(act.chat.first(st, 'T02', 'hi')).toBeNull(); // 2번 다 씀
  });
  it('묻기로 3단계까지 가면 승재는 준희를 기다리는 중(바로 4단계로 안 감)', () => {
    const st = started();
    toDay(st, 8);
    for (let d = 0; d < 3 && maState(st, 'T01')!.stage < 3; d++) { ready(st, 'T01'); act.chat.first(st, 'T01', 'status_ask'); nextDay(st); }
    const a = maState(st, 'T01')!;
    expect(a.stage).toBe(3);
    ready(st, 'T01');
    if (statusAskReady(st, 'T01', R)) { act.chat.first(st, 'T01', 'status_ask'); expect(a.stage).toBe(3); expect(a.ready).toBe(true); }
  });
  it('1단계에서 DAY 8 전에 물으면 털어놓기만 하고 단계는 DAY 8에 오름', () => {
    const st = started();
    toDay(st, 5);
    ready(st, 'T02');
    expect(act.chat.first(st, 'T02', 'status_ask')).not.toBeNull();
    const a = maState(st, 'T02')!;
    expect(a.asked).toBe(true);
    expect(a.stage).toBe(1);
  });
  it('평소 상태(사연 없음): 짧은 잡담 · 단계는 안 움직임', () => {
    const st = started();
    toDay(st, 5);
    st.chat!.marcs = {}; // 사연 없이 평소 상태만 남김
    const p = ensureChat(st).profiles['T01']!;
    p.day = st.day; p.history = [p.history[0]!, p.history[0]!]; // 오늘 바뀜
    ready(st, 'T01');
    const t = act.chat.first(st, 'T01', 'status_ask')!;
    expect(t.lines.filter((l) => l.from === 'T01').length).toBeGreaterThan(0);
    expect(st.chat!.marcs).toEqual({});
  });
  it('경계심이 높으면 막힘: 먼저 보내기 1번만 쓰고 관계 · 결과 줄 · 사연 단계는 그대로(도하는 그날 밤 흉내 내기 톡)', () => {
    const st = started();
    toDay(st, 8);
    for (let d = 0; d < 25 && maState(st, 'T03')!.stage < 3; d++) { nextDay(st); settle(st); }
    const a = maState(st, 'T03')!;
    expect(a.stage).toBe(3);
    ready(st, 'T03');
    st.rel.mgr['T03']!.guard = 90;
    const before = { ...st.rel.mgr['T03']! };
    const left = firstLeft(st, R);
    const t = act.chat.first(st, 'T03', 'status_ask')!;
    expect(firstLeft(st, R)).toBe(left - 1);
    expect(st.rel.mgr['T03']).toEqual(before);
    expect(t.lines.some((l) => l.kind === 'result')).toBe(false);
    expect(a.asked).toBe(false);
    expect(a.stage).toBe(3);
    expect(ensureChat(st).threads.some((x) => x.tpl === 'ma:block:T03')).toBe(true);
  });
  it('보상: 사연 단계 · 평소는 공개 값 증감 한 줄(DEC-138), 숨김 낱말은 글에 없음', () => {
    const st = started();
    toDay(st, 8);
    ready(st, 'T01');
    const t = act.chat.first(st, 'T01', 'status_ask')!;
    const text = t.lines.map((l) => l.text).join('\n');
    for (const w of ['케미', '라포', '가드', '콤비', '크랙']) expect(text).not.toContain(w);
  });
});

describe('연락 습관', () => {
  it('멤버마다 뽑기 무게 · 시각 창이 크게 다름(승재 밤 · 태건 아침 · 준희 저녁~밤 가장 잦음)', () => {
    expect(habitDraw('T01', 'night', R)).toBeGreaterThan(habitDraw('T01', 'morning', R) * 4);
    expect(habitDraw('T02', 'morning', R)).toBeGreaterThan(habitDraw('T02', 'night', R) * 4);
    expect(habitDraw('T20', 'night', R)).toBeGreaterThan(habitDraw('T20', 'morning', R) * 3);
    expect(habitDraw('T03', 'night', R)).toBeCloseTo(habitDraw('T03', 'morning', R), 0); // 도하는 고르게
    expect(R.linkStory.habit['T20']!.rate).toBeGreaterThan(R.linkStory.habit['T01']!.rate * 2);
    expect(habitDraw('T99', 'night', R)).toBe(1); // 습관이 없는 멤버는 그대로
  });
  it('도착 시각: 승재 밤 · 태건 아침 창 안, 지난 창은 원래 시각', () => {
    const st = started();
    st.day = 10; st.minute = 8 * 60; st.phase = 'morning';
    const t = (id: string, n: number) => habitAt(st, id, st.day * 1440 + 8 * 60 + 100, `${id}:${n}`, R) % 1440;
    for (let n = 0; n < 30; n++) {
      expect(t('T01', n)).toBeGreaterThanOrEqual(1320);
      expect(t('T02', n)).toBeGreaterThanOrEqual(8 * 60 + 1);
      expect(t('T02', n)).toBeLessThanOrEqual(600);
    }
    st.minute = 15 * 60; // 태건 창(~10시)이 지남 → 원래 시각
    expect(habitAt(st, 'T02', st.day * 1440 + 16 * 60, 'x', R)).toBe(st.day * 1440 + 16 * 60);
  });
  it('형식 무게가 분포를 바꿈: 준희는 짧게 여러 개 · 음성이 잦고 도하는 거의 글 한 덩이', () => {
    const count = (id: string) => {
      const c: Record<string, number> = { text: 0, photo: 0, voice: 0, burst: 0, long: 0 };
      for (let i = 0; i < 2000; i++) c[habitFormat(id, `s${i}`, R)]!++;
      return c;
    };
    const j = count('T20'), d = count('T03'), t = count('T02'), s = count('T01'), x = count('T99');
    expect(j.burst!).toBeGreaterThan(600);
    expect(j.voice!).toBeGreaterThan(100);
    expect(d.burst! + d.voice! + d.long!).toBe(0);
    expect(d.text!).toBeGreaterThan(1700);
    expect(t.long!).toBeGreaterThan(500);
    expect(s.photo!).toBeGreaterThan(500);
    expect(x.text).toBe(2000);
  });
  it('실제 하루 뽑기에서도 시각이 갈림: 승재 톡은 밤 쪽 · 태건 톡은 아침 쪽', () => {
    const at: Record<string, number[]> = { T01: [], T02: [] };
    for (const seed of [3, 4, 5]) {
      const st = started(seed);
      toDay(st, 5);
      for (let d = 0; d < 30; d++) {
        nextDay(st);
        for (const th of ensureChat(st).threads) if (th.kind === 'member' && !th.tpl.startsWith('ma:') && !th.tpl.startsWith('tut:') && !th.tpl.startsWith('lk:') && (th.room === 'T01' || th.room === 'T02') && !th.tpl.startsWith('first-')) at[th.room]!.push(th.at % 1440);
      }
    }
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
    expect(at['T01']!.length).toBeGreaterThan(3);
    expect(at['T02']!.length).toBeGreaterThan(3);
    expect(avg(at['T01']!)).toBeGreaterThan(avg(at['T02']!) + 240);
  });
});

describe('관계 단계 오름 선톡 · 준희 하트 이름', () => {
  const raise = (st: GameState, id: string, v: number) => { const r = st.rel.mgr[id]!; r.chemi = v; r.rapport = v; r.guard = 100 - v; };
  const pushes = (st: GameState, id: string) => ensureChat(st).threads.filter((t) => t.room === id && t.tpl.startsWith('ma:stage:'));
  it('단계가 오를 때 그 멤버가 선톡 한 번(같은 단계는 다시 안 옴) · 내려가면 조용히', () => {
    const st = started();
    toDay(st, 6);
    refreshProfiles(st, R);
    const n0 = pushes(st, 'T03').length;
    raise(st, 'T03', 60); // 단계 올림
    const s1 = stageOfMember(st, 'T03', R);
    expect(s1).toBeGreaterThan(0);
    refreshProfiles(st, R);
    expect(pushes(st, 'T03').length).toBe(n0 + 1);
    refreshProfiles(st, R);
    refreshProfiles(st, R);
    expect(pushes(st, 'T03').length).toBe(n0 + 1); // 한 번뿐
    raise(st, 'T03', 40); // 내려감: 알림 없음
    refreshProfiles(st, R);
    expect(pushes(st, 'T03').length).toBe(n0 + 1);
    raise(st, 'T03', 60); // 다시 같은 단계로: 이미 보낸 단계라 안 옴
    refreshProfiles(st, R);
    expect(pushes(st, 'T03').length).toBe(n0 + 1);
    raise(st, 'T03', 90); // 더 높은 단계: 또 한 번
    refreshProfiles(st, R);
    expect(pushes(st, 'T03').length).toBe(n0 + 2);
    expect(stageOfMember(st, 'T03', R)).toBeGreaterThan(s1);
  });
  it('첫 주 대본(DAY 1~4) 중에는 조용히, DAY 5부터 지금 단계 몫으로 한 번', () => {
    const st = started();
    toDay(st, 3);
    refreshProfiles(st, R);
    raise(st, 'T02', 80);
    refreshProfiles(st, R);
    expect(pushes(st, 'T02').length).toBe(0);
    nextDay(st); nextDay(st); // DAY 5
    refreshProfiles(st, R);
    expect(pushes(st, 'T02').length).toBe(1);
  });
  it('준희 저장 이름: 단계가 오르면 하트가 늘고 경계심이 높으면 하트가 빠진 「우리 매니저님」', () => {
    const st = started();
    toDay(st, 3);
    const hearts = (s: string) => [...s].filter((c) => c === '♡').length / 2;
    const def = (n: number) => CHAT.profiles.relStages.list[n]!.saved;
    const name = () => savedName(st, 'T20', def(stageOfMember(st, 'T20', R)), R);
    expect(name()).toBe('♡우리 매니저님♡'); // DAY 1 대본의 이름 그대로(시작: 1단계 · 경계심 낮음)
    const set = (v: number, g: number) => { const r = st.rel.mgr['T20']!; r.chemi = v; r.rapport = v; r.guard = g; };
    set(80, 10);
    const s3 = stageOfMember(st, 'T20', R);
    expect(hearts(name())).toBe(R.linkStory.heart.byStage[s3]);
    expect(hearts(name())).toBeGreaterThan(1); // 단계가 오르면 하트가 늘어남
    set(80, 50); // 경계심 보통: 하트가 하나 빠짐
    expect(hearts(name())).toBe(R.linkStory.heart.byStage[stageOfMember(st, 'T20', R)]! - R.linkStory.heart.dropByGuard.mid);
    set(80, 90); // 경계심 높음: 하트가 모두 빠짐
    expect(name()).toBe('우리 매니저님');
    // 다른 멤버는 지금 방식 그대로
    expect(savedName(st, 'T03', def(2), R)).toBe(def(2));
  });
});

describe('데이터 점검', () => {
  const walk = (o: unknown, f: (k: string, v: unknown, p: Record<string, unknown>) => void) => {
    if (Array.isArray(o)) o.forEach((x) => walk(x, f));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { f(k, v, o as Record<string, unknown>); walk(v, f); }
  };
  const data = CHAT as unknown as { memberArcs: { list: unknown[] }; memberAsk: unknown; profiles: Record<string, unknown> };
  it('글 칸은 초안 글 + codex 표시 + 방향(_hint), 빈 글은 빈칸 신호만', () => {
    let n = 0;
    for (const root of [data.memberArcs, data.memberAsk, (data.profiles as { stagePush: unknown }).stagePush, (data.profiles as { habitText: unknown }).habitText]) {
      walk(root, (k, v, p) => {
        if (k !== 'text' || typeof v !== 'string') return;
        if (v === '') { expect(p._todo).toBeUndefined(); expect(String(p._hint).length).toBeGreaterThan(2); return; }
        n++;
        expect(v.length).toBeGreaterThan(0);
        expect(v).not.toMatch(/자리글/);
        expect(v).not.toMatch(/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성/);
        expect(p._todo).toBeUndefined();
        expect(String(p._hint).length).toBeGreaterThan(5);
        expect(String(p._hint)).not.toMatch(/케미|라포|가드/);
      });
    }
    expect(n).toBeGreaterThanOrEqual(120);
  });
  it('사연 4개 · 단계 4개 · 사진 id는 모두 photoDefs에 있고 그림 예시(sample)가 있음', () => {
    const defs = CHAT.profiles.photoDefs as Record<string, { pool?: string; sample?: string } | string>;
    expect(MA_DEFS.map((d) => d.member)).toEqual(['T01', 'T20', 'T02', 'T03']);
    walk(data.memberArcs, (k, v) => {
      if (k !== 'photo' || typeof v !== 'string') return;
      const d = defs[v];
      expect(d, v).toBeTruthy();
      expect(typeof d === 'object' && d.sample && d.pool === 'ma').toBeTruthy();
    });
    for (const d of MA_DEFS) { expect(d.stages.length).toBe(4); expect(d.stages.every((s) => s.photo)).toBe(true); }
  });
  it('첫 먼저 보내기 새 종류 status_ask가 데이터에 있음', () => {
    const k = CHAT.first.kinds.find((x) => x.id === 'status_ask')!;
    expect(k.label.length).toBeGreaterThan(0);
    expect(k.label).not.toMatch(/자리글/);
    expect((k as unknown as Record<string, unknown>)._todo).toBeUndefined();
    expect(R.chat.first.perDay).toBe(2);
  });
});
