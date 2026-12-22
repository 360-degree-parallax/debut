import { trySeed } from '../src/core/member-work';
import { replyChat } from '../src/core/chat';
import { assignBlock } from '../src/core/week-blocks';
import { ensureHand } from '../src/core/hand';
// PR #237(2026-12-18 사용자: 주간표 하나로 합쳐): 데뷔 뒤 공백기도 하루 모드 주간표(평일 3블록 · 주말 2일)로 돈다.
// 옛 공백기 주간 화면(GameState.week · 그룹 루틴 · 매니저 4칸)은 없어졌고, 공백기 주말 이틀은 매니저 개인 일정이다.
import { expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { draft } from '../src/core/studio';
import { handActive } from '../src/core/hand';
import { personalDay } from '../src/core/week-plan';
import { chatOpen, chatPulse, ensureChat, linkOpen } from '../src/core/chat';
import { modeOn, weekday } from '../src/core/calendar';
import { deserialize, serialize } from '../src/core/save';
import { SAVE_VERSION } from '../src/core/model';
import rules from '../config/rules.json';

function debuted(debut = 83) {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve');
  act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.firstWeek08 = { personal: [] }; s.calendar = { comebacks: [debut + 120], day0Weekday: 0 };
  s.company.debutDay = debut; s.checkpoint.done = true;
  s.day = debut + 8; s.mode = modeOn(s.day, s.calendar, R); s.studio = draft(s, R);
  return s;
}
const nextWith = (s: ReturnType<typeof debuted>, want: (wd: number) => boolean, mode: 'offseason' | 'active') => {
  for (let d = s.company.debutDay! + 1; d < s.company.debutDay! + 400; d++)
    if (want(weekday(d, s.calendar!)) && modeOn(d, s.calendar!, R) === mode) return d;
  throw new Error('no day');
};

it('공백기에도 손패 · 주간표 · 단톡 · LINK가 열린다(옛 공백기 화면이 막던 것)', () => {
  const s = debuted();
  expect(s.mode).toBe('offseason');
  expect(handActive(s, R)).toBe(true);
  expect(chatOpen(s, R)).toBe(true);
  expect(linkOpen(s, R)).toBe(true);
  expect('week' in s).toBe(false);
});

it('공백기 주말 이틀만 매니저 개인 일정 · 공백기 평일과 활동기 주말은 아니다', () => {
  const s = debuted();
  const offWeekend = nextWith(s, (wd) => wd >= 5, 'offseason');
  const offWeekday = nextWith(s, (wd) => wd < 5, 'offseason');
  const actWeekend = nextWith(s, (wd) => wd >= 5, 'active');
  expect(personalDay(s, offWeekend)).toBe(true);
  expect(personalDay(s, offWeekday)).toBe(false);
  expect(personalDay(s, actWeekend)).toBe(false);
  s.company.debutDay = null; s.mode = 'active'; // 데뷔 전은 예전처럼(DEC-173)
  expect(personalDay(s, offWeekend)).toBe(true);
});

it('데뷔 뒤 공백기 날은 멤버 선연락 하루 몫이 offseasonQuotaBonus만큼 많다 · 값은 가안', () => {
  expect(rules.chat.offseasonQuotaBonus).toMatchObject({ status: '가안', source: expect.stringContaining('PR #237') });
  const off = debuted();
  const on = deserialize(serialize(off));
  on.mode = 'active';
  chatPulse(off, R); chatPulse(on, R);
  expect(ensureChat(off).quota - ensureChat(on).quota).toBe(R.chat.offseasonQuotaBonus);
  expect(R.chat.offseasonQuotaBonus).toBeGreaterThan(0);
  const pre = deserialize(serialize(on));
  pre.company.debutDay = null; pre.mode = 'offseason'; pre.chat!.day = -1;
  const ref = deserialize(serialize(pre)); ref.mode = 'active';
  chatPulse(pre, R); chatPulse(ref, R);
  expect(ensureChat(pre).quota).toBe(ensureChat(ref).quota); // 데뷔 전에는 더하지 않음
});

it('공백기 날에도 밤 회복과 하루 사건 검사가 돈다(옛 화면은 건너뜀)', () => {
  const s = debuted();
  for (const m of s.members) m.state.stamina = 40;
  const day = s.day;
  act.endDay(s);
  expect(s.day).toBe(day + 1);
  expect(s.members.some((m) => m.state.stamina > 40)).toBe(true);
});

it('옛 저장(17판)의 공백기 주간 칸은 버리고 현재 판으로 이어진다', () => {
  expect(SAVE_VERSION).toBeGreaterThanOrEqual(24);
  const s = debuted();
  const old = JSON.parse(serialize(s));
  old.version = 17;
  old.week = { phase: 'plan', days: [s.day], slots: [], routine: [], incidents: [] };
  const back = deserialize(JSON.stringify(old));
  expect(back.version).toBe(SAVE_VERSION);
  expect('week' in back).toBe(false);
  expect(back.day).toBe(s.day);
});

it('공백기 ↔ 활동기가 바뀐 아침에 한 줄로 알린다', () => {
  const s = debuted();
  const end = nextWith(s, () => true, 'active') - 1;
  s.day = end; s.mode = 'offseason';
  act.endDay(s);
  expect(s.mode).toBe('active');
  expect(s.briefing.join('\n')).toContain('공백기가 끝났다');
});

it('공백기 주간표에서도 숏폼과 개인 연습을 실제로 배정한다',()=>{
  const s=debuted();
  ensureHand(s,R);
  for (const id of ['camera','practice']) {
    const result=assignBlock(s,draft(s,R),R,0,id);
    expect(result.error,id).toBe('');
  }
});

it('공백기 LINK 제안을 수락하면 실제 주간표에서 작업실을 배정할 수 있다',()=>{
  const s=debuted();
  ensureHand(s,R);
  for (const m of s.members) {
    const r=s.rel.mgr[m.id]!;
    r.rapport=85; r.chemi=85; r.guard=10; delete r.stage;
  }
  const song=trySeed(s,R,s.calendar!)!;
  for (const answer of ['go','solo','room']) {
    s.minute+=30;
    expect(replyChat(s,song.thread,answer,R)).toBe(true);
  }
  s.minute=R.dayStartMinute; // 다음 편성 시작 시각
  const first=assignBlock(s,draft(s,R),R,0,'studio');
  expect(first.error).toBe('');
  expect(first.next.jobs[0]?.task).toBe('prod_session');
  expect(first.next.jobs[0]?.members).toEqual([song.member]);
  const second=assignBlock(s,first.next,R,1,'studio');
  expect(second.error).toBe('');
  expect(assignBlock(s,second.next,R,2,'studio').error).not.toBe('');
});
