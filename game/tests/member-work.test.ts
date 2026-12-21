import { deserialize, serialize } from '../src/core/save';
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { replyChat, threadOptions, stageOfMember } from '../src/core/chat';
import { ownedSongs } from '../src/core/concert';
import { taskDef } from '../src/core/tasks';
import { HAND_DATA } from '../src/core/hand';
import { ACTS } from '../src/core/week-blocks';
import type { TaskResult } from '../src/core/tasks';
import type { GameState } from '../src/core/model';
import {
  bSideCandidates, memberWorkNight, mwTpl, openWork, recordMemberWork, releaseWork, seedCandidates, sessionsThisWeek,
  trySeed, workCardLock, workCardShown, workJob, workingNow, workQuality, WORK_TASK, type MemberWork,
} from '../src/core/member-work';
import rules from '../config/rules.json';

const MW = rules.memberWork;
const COMEBACK = 200;

/** 첫 팀 넷, 공백기(다음 컴백 200일째 → 준비는 158일째부터), 관계 단계가 넉넉한 판. */
function game(day = 100): GameState {
  const s = newGame(31, ['T02', 'T01', 'T03', 'T20'], R, F);
  s.calendar = { comebacks: [COMEBACK], day0Weekday: 0 };
  s.company.debutDay = 0;
  s.day = day - (day % 7); // 월요일
  s.mode = 'offseason';
  for (const m of s.members) { const r = s.rel.mgr[m.id]!; r.rapport = 85; r.chemi = 85; r.guard = 10; delete r.stage; }
  return s;
}
const cal = (s: GameState) => s.calendar!;
const later = (s: GameState) => { s.minute += 30; };
const reply = (s: GameState, w: MemberWork, opt: string) => {
  later(s);
  expect(replyChat(s, w.thread, opt, R)).toBe(true);
};
const result = (member: string, grade = 'success', approach = 'lead'): TaskResult =>
  ({ order: { task: WORK_TASK, approach, members: [member] }, roll: { grade } } as unknown as TaskResult);
/** 씨앗 → 같이 해 보자 → 혼자 → 연습실까지 간 곡. */
function working(s: GameState): MemberWork {
  const w = trySeed(s, R, cal(s))!;
  reply(s, w, 'go');
  reply(s, w, 'solo');
  reply(s, w, 'room');
  return w;
}

describe('공백기 멤버 프로듀싱(PR #238) 씨앗', () => {
  it('업무 · 카드 종류 · 주간표 카드가 등록돼 있다', () => {
    expect(taskDef(WORK_TASK)).toBeDefined();
    expect(HAND_DATA.kindOf[WORK_TASK]).toBe('producing');
    expect(ACTS.some((a) => a.id === 'studio')).toBe(true);
    for (const k of ['seed', 'session', 'budget', 'block', 'release'] as const) expect(MW[k].status).toBe('가안');
  });
  it('조건이 되면 멤버 방에 음성 메모 한 통이 오고, 열린 곡이 있으면 더 오지 않는다', () => {
    const s = game();
    for (const m of s.members) expect(stageOfMember(s, m.id, R)).toBeGreaterThanOrEqual(MW.seed.value.minStage);
    const w = trySeed(s, R, cal(s))!;
    expect(w.stage).toBe('seed');
    const t = s.chat!.threads.find((x) => x.id === w.thread)!;
    expect(t.status).toBe('wait');
    later(s);
    expect(threadOptions(s, t).map((o) => o.id)).toEqual(['go', 'rest']);
    expect(trySeed(s, R, cal(s))).toBeNull();
  });
  it('남은 공백기가 3주보다 짧으면 씨앗이 없다', () => {
    const s = game(COMEBACK - R.offseason.calendar.prepDays - 14);
    expect(trySeed(s, R, cal(s))).toBeNull();
  });
  it('관계 단계가 모자란 멤버는 후보가 아니고, 아직 차례가 안 온 멤버가 먼저다', () => {
    const s = game();
    const low = s.members[0]!.id;
    Object.assign(s.rel.mgr[low]!, { rapport: 5, chemi: 5, guard: 95 });
    expect(seedCandidates(s, R).map((x) => x.id)).not.toContain(low);
    const first = trySeed(s, R, cal(s))!;
    first.stage = 'released';
    first.offseason = -5; // 다른 공백기 곡으로 침
    expect(seedCandidates(s, R)[0]!.id).not.toBe(first.member);
  });
  it('태건은 다른 멤버가 대신 알려 준다', () => {
    const s = game();
    for (const m of s.members) if (m.id !== 'T02') Object.assign(s.rel.mgr[m.id]!, { rapport: 5, chemi: 5, guard: 95 });
    const w = trySeed(s, R, cal(s))!;
    expect(w.member).toBe('T02');
    expect(w.tipper).toBe('T01');
    const t = s.chat!.threads.find((x) => x.id === w.thread)!;
    expect(t.room).toBe('T01');
    expect(mwTpl(t)!.turns![0]!.replies[0]!.label).toContain('형');
  });
  it('「이번엔 쉬자」는 대화를 닫고 경계가 조금 오른다', () => {
    const s = game();
    const w = trySeed(s, R, cal(s))!;
    const guard = s.rel.mgr[w.member]!.guard;
    reply(s, w, 'rest');
    expect(w.stage).toBe('rested');
    expect(s.rel.mgr[w.member]!.guard).toBeGreaterThan(guard);
    expect(s.chat!.threads.find((x) => x.id === w.thread)!.status).toBe('done');
    expect(openWork(s)).toBeUndefined();
  });
  it('2주 동안 답이 없으면 씨앗이 사라진다', () => {
    const s = game();
    const w = trySeed(s, R, cal(s))!;
    s.day += MW.seed.value.expireDays;
    memberWorkNight(s, R, F);
    expect(w.stage).toBe('expired');
    expect(s.chat!.threads.find((x) => x.id === w.thread)!.status).toBe('done');
  });
  it('공백기 밤 정산이 씨앗을 만들고(PR #237로 공백기 LINK가 열림), 활동기에는 만들지 않는다', () => {
    const s = game();
    memberWorkNight(s, R, F);
    expect(s.memberWorks?.works.length).toBe(1);
    const t = game();
    t.mode = 'active';
    memberWorkNight(t, R, F);
    expect(t.memberWorks?.works.length ?? 0).toBe(0);
  });
});

describe('작업 미팅 · 작업실 · 발매', () => {
  it('둘이 하면 짝이 정해지고, 돈 드는 녹음은 대표 결재를 거친다', () => {
    const s = game();
    s.company.balance = 1e9;
    const w = trySeed(s, R, cal(s))!;
    reply(s, w, 'go');
    expect(w.stage).toBe('meet');
    reply(s, w, 'combi');
    expect(w.partner).toBe(w.cands!.combi);
    const before = s.company.balance;
    reply(s, w, 'studio');
    expect(w.stage).toBe('work');
    expect(w.budget).toBe('studio');
    expect(s.company.balance).toBe(before - MW.budget.value.studio.cost);
    expect(s.chat!.threads.find((x) => x.id === w.thread)!.status).toBe('done');
  });
  it('잔고가 모자라 반려되면 연습실에서 한다', () => {
    const s = game();
    s.company.balance = 0;
    const w = trySeed(s, R, cal(s))!;
    reply(s, w, 'go');
    reply(s, w, 'solo');
    reply(s, w, 'arranger');
    expect(w.budget).toBe('room');
    expect(s.company.balance).toBe(0);
  });
  it('작업실 카드는 공백기 작업 중에만 보이고, 곡 주인은 작업실 · 나머지는 연습', () => {
    const s = game();
    expect(workCardShown(s)).toBe(false);
    const w = working(s);
    expect(workCardShown(s)).toBe(true);
    const job = workJob(s, (id) => ({ task: 'train_solo', approach: 'vocal', members: [id] }))!;
    expect(job).toMatchObject({ task: WORK_TASK, approach: 'lead', members: [w.member] });
    expect(job.alongside!.map((x) => x.task)).toEqual(['train_solo', 'train_solo', 'train_solo']);
    s.mode = 'active';
    expect(workCardShown(s)).toBe(false); // 컴백 준비가 시작되면 숨고, 곡은 남아 다음 공백기에 이어서
    expect(workingNow(s)).toBe(w);
  });
  it('공백기 저장 복귀 뒤 약속한 멤버와 작업 횟수를 유지하고 같은 블록을 중복 처리하지 않는다', () => {
    const s = game();
    const seed = trySeed(s, R, cal(s))!;
    const resumed = deserialize(serialize(s));
    const proposal = openWork(resumed)!;
    expect(proposal.thread).toBe(seed.thread);
    for (const option of ['go','solo','room']) reply(resumed, proposal, option);
    recordMemberWork(resumed, result(seed.member), R);
    const restored = deserialize(serialize(resumed));
    const song = workingNow(restored)!;
    expect(song.member).toBe(seed.member);
    expect(song.sessions).toHaveLength(1);
    expect(workCardShown(restored)).toBe(true);
    recordMemberWork(restored, result(song.member), R);
    expect(song.sessions).toHaveLength(1);
    restored.day += 2;
    recordMemberWork(restored, result(song.member), R);
    expect(sessionsThisWeek(song, restored.day)).toBe(2);
    expect(workCardLock(restored, 4)).not.toBe('');
  });
  it('블록마다 한 번만 세고 한 주 두 번까지, 세 번이면 다음 주 금요일 발매가 잡힌다', () => {
    const s = game();
    const w = working(s);
    recordMemberWork(s, result(w.member), R);
    recordMemberWork(s, result(w.member), R); // 같은 블록 이튿날
    expect(w.sessions).toHaveLength(1);
    recordMemberWork(s, result(w.member, 'success', 'partner'), R); // 짝의 일은 안 셈
    expect(w.sessions).toHaveLength(1);
    s.day += 2; // 수요일
    recordMemberWork(s, result(w.member, 'great'), R);
    expect(sessionsThisWeek(w, s.day)).toBe(2);
    expect(workCardLock(s, 4)).not.toBe('');
    s.day += 5; // 다음 주 월요일
    expect(workCardLock(s, 0)).toBe('');
    recordMemberWork(s, result(w.member), R);
    expect(w.stage).toBe('done');
    expect(w.releaseDay).toBe(s.day - (s.day % 7) + 7 + 4);
    expect(workCardShown(s)).toBe(false);
  });
  it('발매: 진열장 「멤버 작업물」 · 코어팬 · 기사 · 음원 수입 4주 · 수록곡 후보', () => {
    const s = game();
    const w = working(s);
    for (let i = 0; i < 3; i++) { recordMemberWork(s, result(w.member, 'great'), R); s.day += 7; }
    s.day = w.releaseDay!;
    const core = s.activity?.core[w.member] ?? 0;
    memberWorkNight(s, R, F);
    expect(w.stage).toBe('released');
    expect(w.tier).toBeDefined();
    expect(s.albumShelf!.at(-1)).toMatchObject({ kind: 'member', credit: w.member, cycle: -1, name: w.title });
    expect(s.inbox.some((m) => m.id === `life:mw:${w.id}`)).toBe(true);
    if (s.activity) expect(s.activity.core[w.member]!).toBeGreaterThan(core);
    expect(ownedSongs(s).some((x) => x.day === s.day)).toBe(false); // 콘서트 보유곡(타이틀)에는 안 섞임
    const bal = s.company.balance;
    for (let i = 0; i < 6 * 7; i++) { s.day += 1; memberWorkNight(s, R, F); }
    expect(w.streamPaid).toBe(MW.release.value.streamWeeks);
    expect(s.company.balance).toBe(bal + MW.release.value.streamWeeks * MW.release.value.stream[w.tier!]);
    expect(bSideCandidates(s).map((x) => x.title)).toEqual([w.title]);
  });
  it('품질은 작업 점수 평균 + 예산 덤 + 막힘 답 덤, 등급 문턱 40 · 60', () => {
    const s = game();
    const w = working(s);
    w.sessions = [{ key: 'a', day: 0, score: 50 }, { key: 'b', day: 0, score: 56 }, { key: 'c', day: 0, score: 56 }];
    w.budget = 'arranger';
    w.block = { thread: '', pick: 'listen', bonus: 6 };
    expect(workQuality(w)).toBeCloseTo(54 + 12 + 6);
    w.stage = 'done';
    releaseWork(s, w, R);
    expect(w.tier).toBe('hit');
  });
});
