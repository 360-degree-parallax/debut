// DEC-227 급한 일을 LINK로: 한 번만 도착 · yes로 일정 · 찬 날 · no 뒤 yes · 기한 · 저장 · 24개+대표 글 · 첫 주/2주차.
import {describe, expect, test} from 'vitest';
import {act, newStoryGame, enterMain, R} from '../src/game';
import {chatPulse, replyChat, threadOptions, waitingCount, linkOpen} from '../src/core/chat';
import {draft, proposals} from '../src/core/studio';
import {confirmWeek, saveEdit, WEEK_LOCKED} from '../src/core/week-plan';
import {dayJobs, replaceJob} from '../src/core/week-grid';
import {serialize, deserialize} from '../src/core/save';
import {isUrgentLink, linkAsks, syncUrgentLink, urgentAsks, urgentChipAsks} from '../src/core/urgent-link';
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
  test('급한 순서로 두 개까지 · 칩에 없는 방은 LINK에 그대로 남음', () => {
    const s = game();
    card(s, 'stamina', ['T01'], 3); card(s, 'mental', ['T02'], 1); card(s, 'motivation', ['T03'], 2);
    chatPulse(s, R);
    expect(urgentAsks(s)).toHaveLength(3);
    expect(urgentChipAsks(s).map((t) => t.room)).toEqual(['T02', 'T03']);
  });
});

describe('답', () => {
  test('yes: 오늘 빈 칸에 들어가고 한 줄 · 두 번 눌러도 한 번 · 제안 목록에 다시 없음', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    const before = structuredClone(s.members);
    expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    expect(replyChat(s, t.id, 'yes', R)).toBe(false);
    expect(s.studio!.jobs.filter((j) => j.card === c.uid)).toHaveLength(1);
    expect(t.lines.at(-1)).toMatchObject({kind: 'note'});
    expect(t.lines.at(-1)!.text).toMatch(/^오늘 (오전|오후)에 30분 넣었어요$/);
    expect(s.members).toEqual(before); // 효과는 일정이 끝날 때
    expect(proposals(s, R).some((p) => p.job.card === c.uid)).toBe(false);
  });
  test('대표 방: 바깥 반응 카드', () => {
    const s = game();
    const c = card(s, 'opinion', []);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    expect(t.room).toBe('ceo');
    replyChat(s, t.id, 'yes', R);
    expect(s.studio!.jobs.some((j) => j.card === c.uid), t.lines.at(-1)!.text).toBe(true);
  });
  test('no 뒤 yes: 값 변화 없음 · yes 하나만 남음 · 답할 일 수에서 빠짐', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    const before = waitingCount(s);
    const rel = structuredClone(s.rel);
    expect(replyChat(s, t.id, 'no', R)).toBe(true);
    expect(threadOptions(s, t).map((o) => o.id)).toEqual(['yes']);
    expect(waitingCount(s)).toBe(before - 1);
    expect(urgentAsks(s)).toHaveLength(0);
    expect(s.rel).toEqual(rel);
    expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    expect(s.studio!.jobs.some((j) => j.card === c.uid)).toBe(true);
  });
  test('오늘이 이미 참: 다음 평일 · 그것도 없으면 까닭 한 줄, 카드는 남음', () => {
    for (const days of [1, 2]) {
      const s = game();
      let w = draft(s, R);
      const long = {task: 'field_escort', approach: 'spare', members: ['T02']};
      w = {...w, jobs: [long, {...long, members: ['T03'], half: 'pm' as const}]};
      s.studio = w;
      const c = card(s, 'stamina', ['T01'], days);
      chatPulse(s, R);
      const t = threads(s)[0]!;
      const ok = replyChat(s, t.id, 'yes', R);
      if (days === 1) {
        expect(ok).toBe(false);
        expect(t.status).toBe('wait');
        expect(t.lines.at(-1)!.kind).toBe('note');
        const n = t.lines.length;
        replyChat(s, t.id, 'yes', R);
        expect(t.lines).toHaveLength(n);
        expect(s.hand!.cards.some((x) => x.uid === c.uid)).toBe(true);
      } else {
        expect(ok, t.lines.at(-1)!.text).toBe(true);
        expect(dayJobs(s.studio!, 1).some((j) => j.card === c.uid)).toBe(true);
        expect(t.lines.at(-1)!.text).toMatch(/^화요일 (오전|오후)에/);
      }
    }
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
  test('주간 일정에 이미 넣은 카드는 묻지 않고, 빼면 다시 물음', () => {
    const s = game();
    const c = card(s, 'stamina', ['T01']);
    const w = draft(s, R);
    const job = proposals(s, R).find((p) => p.job.card === c.uid)!.job;
    expect(saveEdit(s, w, replaceJob(w, 1, 'am', -1, job, R), R)).toBe('');
    chatPulse(s, R);
    expect(threads(s)).toHaveLength(0);
    const v = draft(s, R);
    expect(saveEdit(s, v, replaceJob(v, 1, 'am', 0, null, R), R)).toBe('');
    expect(urgentAsks(s)).toHaveLength(1);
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
  test('월요일(확정 전): 오늘에 넣음', () => {
    const s = week2();
    const c = card(s, 'stamina', ['T01']);
    chatPulse(s, R);
    const t = threads(s)[0]!;
    expect(replyChat(s, t.id, 'yes', R), t.lines.at(-1)!.text).toBe(true);
    expect(s.studio!.jobs.some((j) => j.card === c.uid)).toBe(true);
  });
  test('확정한 주의 밤: 잠긴 평일에는 못 넣고 기존 까닭, 빈 금요일 여유 칸에는 넣음', () => {
    for (const [day, days, ok] of [[7, 2, false], [10, 2, true]] as const) {
      const s = week2();
      let w = draft(s, R);
      for (let d = 0; d < 4; d++) w = replaceJob(w, d, 'am', 0, {task: 'train_solo', approach: 'vocal', members: ['T02']}, R);
      s.studio = w;
      expect(confirmWeek(s, structuredClone(w), R, {daily: true})).toBe(true);
      s.day = day; s.phase = 'night'; s.hand!.day = day;
      s.studio!.day = day; s.studio!.jobs = dayJobs({...s.studio!, day: -1}, day % 7);
      const c = card(s, 'stamina', ['T01'], days);
      chatPulse(s, R);
      const t = threads(s).find((x) => x.vars.card === c.uid)!;
      expect(replyChat(s, t.id, 'yes', R), t.lines.at(-1)!.text).toBe(ok);
      if (ok) expect(dayJobs(s.studio!, 4).some((j) => j.card === c.uid)).toBe(true);
      else expect(t.lines.at(-1)!.text).toBe(WEEK_LOCKED);
    }
  });
});
