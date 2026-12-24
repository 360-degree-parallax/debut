// A1 옛 카드 방식 정리(DEC-131 · DEC-133 · DEC-134): 손패에 넣던 것을 주간표(Studio) 흐름으로. 새 저장(fixed4) · 하루 단위 때만.
import { describe, expect, it } from 'vitest';
const UI = import.meta.glob('../src/ui/*.{ts,tsx}', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const SRC = import.meta.glob('../src/{core/*,game}.ts', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
import { act, newStoryGame, newTestGame, R } from '../src/game';
import { HAND_DATA, ensureHand } from '../src/core/hand';
import { devPressure } from '../src/core/pressure';
import { ensureActivity } from '../src/core/activity';
import { closedFlowError } from '../src/core/opening';
import { FAN_TASK, fanBlock } from '../src/core/dorm';
import { RECOG_TEXT, noteTier } from '../src/core/recognition-state';
import { closeMock, mockRecommend, promoDone } from '../src/core/signpost';
import { ceoPaid, doorNotices, draft, fanOffers, issue, jobCost, launch, offerList, proposals, type Job } from '../src/core/studio';
import type { GameState } from '../src/core/model';

function setup(day = 7, seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  return s;
}
function play(s: GameState, w: ReturnType<typeof draft>) {
  expect(issue(s, w, R)).toBe(''); expect(launch(s, w, R)).toBe(true); act.start(s);
  for (let n = 0; n < 20 && s.phase === 'running'; n++) { for (const i of s.incidents) i.status = 'done'; if (s.chat) s.chat.call = null; act.finishAll(s); }
  expect(s.phase).toBe('night');
}
const card = (s: GameState, task: string, uid: string, over: Record<string, unknown> = {}) => {
  s.hand!.cards.push({ uid, kind: 'chance', task, approach: null, members: [], reason: '', need: null, day: s.day, expires: s.day + 3, ...over } as never);
};
const P = R.signpost.tutPromo;
/** 데뷔한 새 저장 + 돈 · 신임 · 인지도(중간 문). */
function debuted(day = 20) {
  const s = setup(day);
  s.company.debutDay = 0; s.company.balance = 30_000_000; s.company.trust = 80; s.group.popularity = 45;
  for (const m of s.members) { m.state.stamina = 90; m.state.motivation = 90; m.state.mental = 80; }
  ensureActivity(s, R);
  return s;
}

describe('튜토리얼 홍보 일: 첫 주 주간표 DAY 5에 예약', () => {
  it('첫 주 처음 일정표에 홍보 일이 DAY 5(내부 4) 칸에 들어 있고, 그날 오늘 일정이 홍보 일이 됨', () => {
    const early = draft(setup(0), R);
    expect(early.calendar[P.days[0]!]).toEqual({ task: P.task, approach: P.approach, members: [] });
    const s = setup(P.days[0]!);
    const w = draft(s, R);
    expect(w.jobs).toEqual([{ task: P.task, approach: P.approach, members: [] }]);
    expect(issue(s, w, R)).toBe(''); // 손패 카드 없이도 잡힘
    const pop = s.group.popularity;
    play(s, w);
    expect(promoDone(s, R)).toBe(true);
    expect(s.group.popularity).toBeGreaterThanOrEqual(pop);
  });
  it('플레이어가 그 칸을 비우면 기본 일정으로 돌아가고, 다음 주에는 예약이 없음', () => {
    const s = setup(P.days[0]!);
    const w = draft(s, R);
    delete w.calendar[P.days[0]!];
    w.day = -1;
    expect(draft({ ...s, studio: w }, R).jobs[0]!.task).not.toBe(P.task);
    expect(draft(setup(7), R).calendar).toEqual({});
  });
  it('안 해도 DAY 7(내부 6) 아침 하루 시작을 막지 않음', () => {
    const s = setup(P.days[P.days.length - 1]!);
    const w = draft(s, R);
    expect(issue(s, w, R)).toBe('');
  });
  it('홍보 일은 이 판의 DAY 5~7에만 · 그 밖의 날 직접 넣으면 잡을 수 없음', () => {
    const s = setup(2);
    const w = draft(s, R);
    w.jobs = [{ task: P.task, approach: P.approach, members: [] }];
    expect(issue(s, w, R)).toContain('잡을 수 없는');
  });
});

describe('DEC-128 돈 되는 일 · 「들어온 일」 순서', () => {
  it('돈 압박 둘째 단계: 돈 되는 일이 급함 표시 · 맨 위, 대표 메모 한 줄(자리: studio.json ceoMemo)', () => {
    const s = setup(14);
    expect(ceoPaid(s, R)).toBe(false);
    devPressure(s, R, 'limit');
    expect(ceoPaid(s, R)).toBe(true);
    const list = offerList(s, R);
    const paid = list.filter((o) => R.pressure.paidTasks.includes(o.job.task));
    expect(paid.length).toBeGreaterThanOrEqual(R.pressure.paidCards);
    for (const o of paid) { expect(o.urgent).toBe(true); expect(o.paid).toBe(true); }
    expect(list.slice(0, paid.length).every((o) => o.urgent)).toBe(true);
    expect(proposals(s, R).map((o) => o.job.card).sort()).toEqual(list.map((o) => o.job.card).sort()); // 같은 카드, 순서만 다름
  });
  it('③ 순서: 급함 → 문이 여는 섭외 → 단골 일 → 나머지(같은 묶음 안은 들어온 순서)', () => {
    const s = setup(30);
    s.hand!.cards = [];
    s.group.popularity = 100; noteTier(s, R);
    const doorTask = HAND_DATA.chance.find((c) => c.tier)!.task;
    const plain = HAND_DATA.chance.find((c) => !c.tier && c.task !== 'ext_fee' && !R.recognition.payTasks.includes(c.task))!.task;
    const clientTask = R.recognition.payTasks.find((t) => !HAND_DATA.chance.some((c) => c.task === t && c.tier))!;
    s.recog!.clients[clientTask] = R.recognition.clients.levels[0]!;
    card(s, plain, 'p1'); card(s, clientTask, 'c1'); card(s, doorTask, 'd1'); card(s, 'train_solo', 'u1', { kind: 'urgent', members: ['T01'] }); card(s, plain, 'p2');
    expect(offerList(s, R).map((o) => o.job.card)).toEqual(['d1', 'c1', 'p1', 'p2']); // 급한 카드는 칸에 넣는 목록에 없음(DEC-235 들어주기)
    expect(offerList(s, R).find((o) => o.job.card === 'c1')!.client).toBeGreaterThan(0);
  });
  it('③ 문이 오늘 열렸을 때 문 열림 알림(data/recognition.json open) — 다음 날에는 사라짐', () => {
    const s = setup(30);
    expect(doorNotices(s, R)).toEqual([]);
    s.group.popularity = R.recognition.gates[1]!.at;
    ensureHand(s, R); s.hand!.day = -1; ensureHand(s, R); // 아침 처리(noteTier)
    expect(s.recog!.doors[R.recognition.gates[1]!.id]).toBe(s.day);
    expect(doorNotices(s, R)).toEqual([RECOG_TEXT.open[R.recognition.gates[1]!.id]!]);
    s.day += 1;
    expect(doorNotices(s, R)).toEqual([]);
  });
});

describe('DEC-131 모의 평가 추천은 주간 목표 강조(카드 아님)', () => {
  it('인기가 모자라면 외부 일정 목표(1) · 본업이 모자라면 합동 영상 목표(0)를 강조 · 손패 카드는 안 늚', () => {
    const s = setup(40);
    const gt = R.opening.checkpoints.length - 1;
    s.opening!.step = gt; s.checkpoint.day = s.day + R.signpost.mock.daysBefore; s.checkpoint.done = false; s.checkpoint.name = R.opening.checkpoints[gt]!.name;
    s.group.popularity = 12;
    s.signpost = { pop: [], down: 0, mock: { [String(s.opening!.extensions)]: { day: s.day, avg: true, pop: false } } };
    const cards = s.hand!.cards.length;
    expect(closeMock(s, R)).toBe('pop');
    expect(s.hand!.cards.length).toBe(cards);
    expect(mockRecommend(s, R)).toEqual({ goal: 1, kind: 'pop' });
    const g = draft(s, R, 1);
    expect(g.goal).toBe(1); // 강조한 목표를 그대로 고를 수 있음
    s.signpost.mock[String(s.opening!.extensions)] = { day: s.day, avg: false, pop: true, seen: s.day };
    expect(mockRecommend(s, R)).toEqual({ goal: 0, kind: 'skill' });
  });
});

describe('DEC-129 ④ 팬 행사 = 그 주 일정 한 칸', () => {
  it('열린 행사만 일정으로 잡히고, 값은 rules fanEvent · 한 칸을 차지(잔여 시간 줄어듦) · 하루 하나', () => {
    const s = debuted();
    const offers = fanOffers(s, R);
    expect(offers.map((o) => o.id)).toEqual(['host_small', 'host_event', 'host_big']);
    const small = offers[0]!, mid = offers[1]!, big = offers[2]!;
    expect(small.block).toBe('');
    expect(mid.block).toBe(''); // 인기 45 = 중간 문
    expect(big.block).toBe(''); // DEC-165 A1: 큰 행사도 중간 문(인기 40)부터
    expect(small.job).toEqual({ task: FAN_TASK, approach: 'host_small', members: [] });
    expect(jobCost(s, small.job, R)).toBe(R.fanEvent.events.find((e) => e.id === 'host_small')!.cost);
    const w = draft(s, R);
    w.jobs = [small.job];
    expect(issue(s, w, R)).toBe('');
    w.jobs = [small.job, mid.job];
    expect(issue(s, w, R)).toContain('하나만');
    s.group.popularity = R.recognition.gates[1]!.at - 1;
    w.jobs = [big.job];
    expect(issue(s, w, R)).toContain('잡을 수 없는');
  });
  it('일정으로 하루를 돌리면 돈 · 팬 반응이 한 번 일어나고 쉬는 날(cooldown)이 걸림', () => {
    const s = debuted();
    const w = draft(s, R);
    const job: Job = { task: FAN_TASK, approach: 'host_small', members: [] };
    w.jobs = [job];
    const bal = s.company.balance, fan = s.group.fandom;
    play(s, w);
    expect(s.fanEv!.count.host_small).toBe(1);
    expect(s.company.balance).toBeLessThan(bal);
    expect(s.group.fandom).toBeGreaterThan(fan);
    expect(fanBlock(s, 'host_small', R)).not.toBe(''); // 쉬는 날
    expect(s.results.at(-1)!.text).toContain(s.fanEv!.say!.lines[0]!); // 결과 글 끝에 행사 결과 줄
  });
  it('데뷔 전에는 팬 행사를 잡을 수 없음', () => {
    const s = setup(10);
    expect(fanOffers(s, R).every((o) => o.block !== '')).toBe(true);
  });
  it('주간표에 미리 잡은(예약) 팬 행사는 그날 막혀 있으면 기본 일정으로 돌아감', () => {
    const s = debuted();
    s.group.popularity = R.recognition.gates[1]!.at - 1; // 큰 행사 문 아래
    const w = draft(s, R);
    w.calendar[(s.day + 1) % 7] = { task: FAN_TASK, approach: 'host_big', members: [] };
    const d = (s.day + 1) % 7;
    const s2 = { ...s, day: s.day + 1 } as GameState;
    s2.studio = { ...w, day: -1 };
    s2.hand = { ...s.hand!, day: s2.day };
    expect(d).toBe(s2.day % 7);
    expect(draft(s2, R).jobs[0]!.task).not.toBe(FAN_TASK);
  });
});

describe('DEC-129 ① 외부 레슨 · 케어는 「직접 일정 잡기」로', () => {
  it('레슨 · 케어 업무가 주간표 일정으로 잡힘(비용 · 휴가 규칙은 기존 그대로)', () => {
    const s = debuted();
    const w = draft(s, R);
    for (const j of [{ task: 'lesson_ext', approach: 'vocal', members: ['T20'] }, { task: 'care_dinner', approach: 'team', members: [] }, { task: 'care_leave', approach: 'short', members: ['T01'] }, { task: 'care_talk', approach: 'listen', members: ['T01'] }] as Job[]) {
      w.jobs = [j];
      expect(issue(s, w, R), j.task).toBe('');
    }
  });
});

describe('DEC-133 4인 넘는 판은 열지 않음', () => {
  it('새 판 · 4인 판만 열림 · 옛 셀렉 판 · 시험 멤버 판은 불러오기에서 막힘', () => {
    expect(closedFlowError(newStoryGame(5), R)).toBeNull();
    expect(closedFlowError(newStoryGame(5, 'select'), R)).toContain('네 명으로 시작하는 판만');
    expect(closedFlowError(newTestGame(5), R)).toContain('네 명으로 시작하는 판만');
  });
  it('새 판 기본 흐름은 고정 4인(셀렉 단계가 없음)', () => {
    const s = newStoryGame(9);
    expect(s.opening!.flow).toBe('fixed4');
    expect(s.opening!.stage).toBe('prologue');
  });
  it('플레이어 화면 파일에는 옛 셀렉 시작 경로(newStoryGame(…, \'select\'))가 DevPanel 밖에 없음', () => {
    for (const [f, t] of Object.entries(UI)) {
      if (f.endsWith('/App.tsx')) expect(t.match(/, 'select'\)/g)?.length ?? 0).toBe(1); // DEV 개발자 서랍의 「옛 셀렉 흐름」 하나
      else expect(t).not.toMatch(/, 'select'\)/);
    }
  });
});

describe('#14 정리: rules.studio · 목표 중심 멤버는 데이터에서', () => {
  it('config/rules.json studio는 Rules에 실리고 leadByGoal이 있음', () => {
    expect(R.studio.leadByGoal).toEqual(['T20', 'T03', '', 'T01']);
    expect(R.studio.pointScale).toBe(100);
  });
  it('studio · opportunity · incidents · points · studio-scenes가 rules.json을 직접 불러오지 않음', () => {
    for (const f of ['studio', 'opportunity', 'incidents', 'points', 'studio-scenes']) {
      const t = SRC[`../src/core/${f}.ts`];
      expect(t, f).not.toMatch(/config\/rules\.json/);
      expect(t, f).not.toMatch(/studio\.value/);
    }
  });
  it('opportunity · game 에 목표 중심 멤버 id 배열이 박혀 있지 않음', () => {
    for (const f of ['core/opportunity.ts', 'game.ts']) {
      const t = SRC[`../src/${f.replace('.ts','')}.ts`.replace('/game.ts','/game.ts')];
      expect(t, f).not.toMatch(/\['T20',\s*'T03'/);
      expect(t, f).not.toMatch(/member\s*===?\s*'T03'|member!==?'T03'/);
    }
  });
});
