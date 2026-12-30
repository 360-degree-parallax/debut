// DEC-227 급한 일을 LINK로: 한 번만 도착 · yes로 일정 · 찬 날 · no 뒤 yes · 기한 · 저장 · 24개+대표 글 · 첫 주/2주차.
import {describe, expect, test} from 'vitest';
import {act, newStoryGame, enterMain, R} from '../src/game';
import {chatPulse, replyChat, threadOptions, waitingCount, linkOpen} from '../src/core/chat';
import {draft, proposals} from '../src/core/studio';
import {endDay, runUrgent} from '../src/core/day';
import {drawCards, placeCard} from '../src/core/hand';
import {TEST_FIXTURE as F} from '../src/core/config';
import {confirmWeek, saveEdit} from '../src/core/week-plan';
import {dayJobs, replaceJob} from '../src/core/week-grid';
import {applySets, DB} from '../src/core/stat';
import {serialize, deserialize} from '../src/core/save';
import {isUrgentLink, linkAsks, syncUrgentLink, urgentAsks, urgentChipAsks, acceptUrgent, urgentCardsHere, urgentTodayLine} from '../src/core/urgent-link';
import {endDayItems} from '../src/core/end-day';
import type {GameState, HandCard} from '../src/core/model';
import DATA from '../data/urgent-link.json';
import HAND from '../data/hand.json';

function game() {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, true); enterMain(s);
  return s;
}
function card(s: GameState, need: string, members: string[], days = 2): HandCard {
  const u = HAND.urgent.find((x) => x.id === need)!;
  const c = {uid: 'h-' + need + '-' + s.day + '-' + members.join(''), kind: 'urgent', task: u.task, approach: u.approach, members, need, reason: '', day: s.day, expires: s.day + days - 1} as HandCard;
  s.hand!.cards.push(c);
  return c;
}
const threads = (s: GameState) => (s.chat?.threads ?? []).filter(isUrgentLink);
const texts = (s: GameState) => threads(s).flatMap((t) => t.lines.map((l) => l.text));

describe('도착', () => {
  test('카드 하나에 한 번 · 저장 뒤 다시 열어도 두 번 오지 않음', () => {
    let s = game();
    expect(linkOpen(s, R)).toBe(true);
    card(s, 'stamina', ['T01']);
    chatPulse(s, R); chatPulse(s, R);
    expect(threads(s)).toHaveLength(1);
    s = deserialize(serialize(s))!;
    chatPulse(s, R);
    expect(threads(s)).toHaveLength(1);
    expect(urgentAsks(s).map((t) => t.room)).toEqual(['T01']);
  });
  test('멤버 24개 + 대표 글: 자리가 다 채워지고 형 호칭 · 조사가 맞음', () => {
    for (const need of Object.keys(DATA).filter((k) => !k.startsWith('_'))) {
      const scripts = (DATA as any)[need] as Record<string, unknown>;
      for (const who of Object.keys(scripts)) {
        const s = game();
        const other = who === 'T02' ? 'T01' : 'T02';
        const c = card(s, need, who === 'ceo' ? [] : need === 'crack' ? [who, other] : [who]);
        // 둘 사이 일은 보내는 사람을 씨앗 난수로 고름: 원하는 사람이 나올 때까지
        for (let seed = 1; seed < 200; seed++) {
          s.rng = seed; s.chat = null; syncUrgentLink(s, R);
          if (who === 'ceo' || threads(s)[0]!.room === who) break;
        }
        const t = threads(s)[0]!;
        expect(t.room, need + who).toBe(who);
        for (const [id] of threadOptions(s, t).map((o) => [o.id])) {
          const x = structuredClone(s);
          replyChat(x, t.id, id!, R);
          expect(texts(x).join(' '), need + who + id).not.toMatch(/[{}]/);
        }
        expect(c.need).toBe(need);
      }
    }
    const s = game();
    card(s, 'crack', ['T01', 'T02']);
    for (let seed = 1; seed < 200; seed++) { s.rng = seed; s.chat = null; syncUrgentLink(s, R); if (threads(s)[0]!.room === 'T01') break; }
    expect(texts(s).join(' ')).toContain('태건 형');
  });
  test('「하루를 마칠까요?」: 급한 톡은 기한까지 답할 수 있다고 적음(멤버가 대신 정하지 않음)', () => {
    for (const [days, note] of [[2, '내일 답해도 돼요'], [1, '오늘까지만 답할 수 있어요']] as const) {
      const s = game();
      card(s, 'stamina', ['T01'], days);
      chatPulse(s, R);
      s.chat!.threads = threads(s);
      s.minute += 30;
      expect(endDayItems(s, true).filter((x) => x.kind === 'link').map((x) => x.note)).toEqual([note]);
    }
  });
  test('LINK가 아직 안 받는 방(닫힘)은 묻지 않음 — HOME 카드로', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    s.chat!.closed.T02 = s.day;
    const d = card(s, 'stamina', ['T02']);
    expect(linkAsks(s, R, d)).toBe(false);
    expect(linkAsks(s, R, c)).toBe(true);
  });
});

describe('HOME 칩', () => {
  test('기한 순서대로 하나씩 · 대기 중인 카드는 먼저 답할 수 없음', () => {
    const s = game();
    card(s, 'stamina', ['T01'], 3); card(s, 'mental', ['T02'], 1); card(s, 'motivation', ['T03'], 2);
    chatPulse(s, R);
    expect(threads(s)).toHaveLength(3);
    expect(urgentChipAsks(s).map(t=>t.room)).toEqual(['T02']);
    expect(replyChat(s,threads(s).find(t=>t.room==='T03')!.id,'yes',R)).toBe(false);
    expect(replyChat(s,urgentAsks(s)[0]!.id,'yes',R)).toBe(true);
    expect(urgentAsks(s).map(t=>t.room)).toEqual(['T03']);
  });
});

describe('답(DEC-235 들어주기: 일정 칸에 넣지 않고 일정 전 30분)', () => {
  const booked = (s: GameState) => s.urgentBooked ?? [];
  const planned = (s: GameState) => JSON.stringify([s.studio?.jobs, s.studio?.calendar, s.studio?.afternoons, s.hand?.slots]);
  test('yes: 일정 · 손패 칸은 그대로 · 한 줄 · 두 번 눌러도 한 번 · 카드와 칩이 사라짐 · 효과는 일정 시작 때 한 번', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    const before = structuredClone(s.members), plan = planned(s), minute = s.minute;
    expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    expect(replyChat(s, t.id, 'yes', R)).toBe(false);
    expect(planned(s)).toBe(plan);
    expect(booked(s)).toMatchObject([{day: s.day, card: {uid: c.uid}}]);
    expect(t.lines.at(-1)).toMatchObject({kind: 'note', text: '오늘 일정 전에 30분 보기로 했어요'});
    expect(s.members).toEqual(before);
    expect(s.hand!.cards.some((x) => x.uid === c.uid)).toBe(false);
    expect(urgentChipAsks(s)).toHaveLength(0);
    expect(urgentTodayLine(s, R)).toMatch(/^일정 전 30분 · /);
    const u = deserialize(serialize(s))!;
    const out = runUrgent(u, R);
    expect(out).toHaveLength(1);
    expect(out[0]!.order).toMatchObject({urgentHalf: true, minutes: 30, task: 'sched_rest'});
    expect(out[0]!.order.slot).toBeUndefined();
    expect(u.members.find((m) => m.id === 'T01')!.state.stamina).toBeGreaterThan(before.find((m) => m.id === 'T01')!.state.stamina - 0.001);
    expect(u.members).not.toEqual(before);
    expect(u.minute).toBe(minute);
    const after = structuredClone(u.members);
    expect(runUrgent(u, R)).toHaveLength(0);
    expect(u.members).toEqual(after);
    expect(planned(u)).toBe(plan);
  });
  test('대표 방: 바깥 반응 카드', () => {
    const s = game();
    card(s, 'opinion', []);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    expect(t.room).toBe('ceo');
    expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    const opinion = s.group.opinion;
    runUrgent(s, R);
    expect(s.group.opinion).not.toBe(opinion);
  });
  test('no 뒤 yes: 두 답의 효과를 따로 적용하고 나중에 수락하면 한 번만 편성', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    const before = waitingCount(s);
    const expected = structuredClone(s);
    applySets(expected, R, DB.marks['URGENT/stamina:T01#main']?.fx?.no ?? [], '');
    expect(replyChat(s, t.id, 'no', R)).toBe(true);
    expect(threadOptions(s, t).map((o) => o.id)).toEqual(['yes']);
    expect(waitingCount(s)).toBe(before - 1);
    expect(urgentAsks(s)).toHaveLength(0);
    expect(s.rel).toEqual(expected.rel);
    expect(booked(s)).toHaveLength(0);
    applySets(expected, R, DB.marks['URGENT/stamina:T01#late']?.fx?.yes ?? [], '');
    expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    expect(replyChat(s, t.id, 'yes', R)).toBe(false);
    expect(s.rel).toEqual(expected.rel);
    expect(booked(s).map((b) => b.card.uid)).toEqual([c.uid]);
  });
  test('하루가 꽉 차 있어도 받음 · 같은 날 여러 건은 각각 30분', () => {
    const s = game();
    let w = draft(s, R);
    const long = {task: 'field_escort', approach: 'spare', members: ['T02']};
    w = {...w, jobs: [long, {...long, members: ['T03'], half: 'pm' as const}]};
    s.studio = w;
    card(s, 'stamina', ['T01'], 1); card(s, 'mental', ['T02'], 1);
    chatPulse(s, R);
    for (const t of threads(s)) expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    expect(s.studio!.jobs).toEqual(w.jobs);
    expect(urgentTodayLine(s, R)).toMatch(/외 1건$/);
    expect(runUrgent(s, R)).toHaveLength(2);
  });
  test('저녁 · 이미 시작한 날: 다음 평일 · 금요일 저녁은 다음 주 월요일(기한 뒤여도 받음, 사건 · 못 넣음 안내 없음)', () => {
    for (const [day, next, name] of [[0, 1, '화요일'], [4, 7, '월요일'], [5, 7, '월요일']] as const) {
      const s = game();
      s.day = day; s.phase = 'night'; s.hand!.day = day;
      const c = card(s, 'stamina', ['T01'], 1);
      chatPulse(s, R);
      const t = threads(s)[0]!;
      expect(replyChat(s, t.id, 'yes', R)).toBe(true);
      expect(t.lines.at(-1)!.text).toBe(name + ' 일정 전에 30분 보기로 했어요');
      expect(booked(s)).toMatchObject([{day: next, card: {uid: c.uid}}]);
      expect(urgentTodayLine(s, R)).toMatch(new RegExp('^' + name + ' 일정 전 30분 · '));
      expect(runUrgent(s, R)).toHaveLength(0);
      s.day = next; s.phase = 'morning';
      expect(runUrgent(s, R)).toHaveLength(1);
      expect(s.incidents.filter((i) => i.id === 'sick')).toHaveLength(0);
    }
  });
  test('일정을 시작하지 않고 넘어간 날은 마감 때 처리', () => {
    const s = game();
    card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    replyChat(s, threads(s)[0]!.id, 'yes', R);
    s.phase = 'night';
    endDay(s, R, F);
    expect(booked(s).filter((b) => !b.done)).toHaveLength(0);
    expect(s.processed.some((p) => p.includes('urg-'))).toBe(true);
  });
  test('들어줬고 처리 전인 일과 같은 카드는 다시 뽑히지 않음', () => {
    const s = game();
    s.members.find((m) => m.id === 'T01')!.state.stamina = 1;
    s.hand!.cards = [];
    const c = card(s, 'stamina', ['T01']);
    s.phase = 'night';
    expect(acceptUrgent(s, R, c.uid)).toEqual({day: s.day + 1});
    drawCards(s, 8, R);
    expect(s.hand!.cards.some((x) => x.need === 'stamina' && x.members[0] === 'T01')).toBe(false);
  });
  test('급한 카드는 칸 · 주간표에 넣을 수 없음 · LINK 없는 카드는 「들어주기」 목록', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    expect(proposals(s, R).some((p) => p.job.card === c.uid)).toBe(false);
    expect(placeCard(s, 'am', c.uid, R)).toBe(false);
    chatPulse(s, R);
    expect(urgentCardsHere(s, R)).toHaveLength(0); // LINK에서 묻는 카드
    s.chat!.closed.T01 = s.day;
    expect(urgentCardsHere(s, R).map((x) => x.uid)).toEqual([c.uid]);
  });
  test('급한 톡을 들어주지 않으면 난수 흐름 · 저장에 새 칸 없음', () => {
    const run = (answer: boolean) => {
      const s = game();
      card(s, 'stamina', ['T01']);
      chatPulse(s, R);
      replyChat(s, threads(s)[0]!.id, 'no', R);
      if (answer) replyChat(s, threads(s)[0]!.id, 'yes', R);
      runUrgent(s, R);
      return s;
    };
    const a = run(false), base = game();
    card(base, 'stamina', ['T01']); chatPulse(base, R);
    expect(a.urgentBooked).toBeUndefined();
    expect(a.rng).toBe(base.rng);
    expect(serialize(a)).not.toContain('urgentBooked');
  });
  test('기한 지남: 방은 닫히고 벌점 없음', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01'], 1);
    chatPulse(s, R);
    const rel = structuredClone(s.rel);
    s.day = c.expires + 1;
    syncUrgentLink(s, R);
    const t = threads(s)[0]!;
    expect([t.status, t.turn]).toEqual(['ignored', -1]);
    expect(threadOptions(s, t)).toHaveLength(0);
    expect(s.rel).toEqual(rel);
  });
  test('옛 저장: 이미 일정 칸에 든 급한 일은 그대로 진행 · 묻지 않고, 빼면 다시 물음', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    const w = draft(s, R);
    const job = {task: c.task, approach: c.approach!, members: [...c.members], card: c.uid};
    expect(saveEdit(s, w, replaceJob(w, 1, 'am', -1, job, R), R)).toBe('');
    chatPulse(s, R);
    expect(threads(s)).toHaveLength(0);
    expect(acceptUrgent(s, R, c.uid)).toHaveProperty('error');
    const u = deserialize(serialize(s))!;
    expect(dayJobs(u.studio!, 1).some((j) => j.card === c.uid)).toBe(true);
    const v = draft(u, R);
    expect(saveEdit(u, v, replaceJob(v, 1, 'am', 0, null, R), R)).toBe('');
    expect(urgentAsks(u)).toHaveLength(1);
  });
  test('같은 멤버 · 같은 이유의 사건이 열려 있으면 사건이 먼저', () => {
    const s = game();
    card(s, 'stamina', ['T01']);
    s.incidents.push({uid: 'x', id: 'sick', members: ['T01'], day: s.day, minute: 0, deadline: (s.day + 1) * 1440, blocking: false, status: 'open', chosen: null});
    chatPulse(s, R);
    expect(threads(s)).toHaveLength(0);
    s.incidents.at(-1)!.status = 'done';
    chatPulse(s, R);
    expect(threads(s)).toHaveLength(1);
  });
});

describe('2주차', () => {
  function week2() {
    const s = game();
    s.day = 7; s.phase = 'morning'; s.queue = []; s.running = null;
    s.hand!.day = 7; s.hand!.cards = []; s.firstWeek08!.free = true;
    return s;
  }
  test('확정한 주: 주간표는 그대로 · 시작 전이면 오늘, 밤이면 다음 날', () => {
    for (const [phase, day] of [['morning', 8], ['night', 9]] as const) {
      const s = week2();
      let w = draft(s, R);
      for (let d = 0; d < 4; d++) w = replaceJob(w, d, 'am', 0, {task: 'train_solo', approach: 'vocal', members: ['T02']}, R);
      s.studio = w;
      expect(confirmWeek(s, structuredClone(w), R, {daily: true})).toBe(true);
      s.day = 8; s.phase = phase; s.hand!.day = 8;
      const c = card(s, 'stamina', ['T01'], 2);
      chatPulse(s, R);
      const before = JSON.stringify(s.studio);
      expect(replyChat(s, threads(s).find((x) => x.vars.card === c.uid)!.id, 'yes', R)).toBe(true);
      expect(JSON.stringify(s.studio)).toBe(before);
      expect(s.urgentBooked).toMatchObject([{day}]);
    }
  });
});
