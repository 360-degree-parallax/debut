// DEC-378 HOME 밤 「차오르는 달」: 요일마다 달 · 「내일로 가기 전에」 순서 · 세 줄과 그 밖 · 검수 잠금 · 넘겼을 때의 결과 · 네 사람 줄.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import data from '../data/feed.json';
import { ensureChat } from '../src/core/chat';
import { endDayItems } from '../src/core/end-day';
import { ensureFeed } from '../src/core/feed';
import { serialize } from '../src/core/save';
import { draft } from '../src/core/studio';
import { MOON_FILL, companyNames, memberRows, moonDay, moonPath, nightDay, nightItems, pageItems, teamLine, type NightInput } from '../src/ui/night-moon-view';

function game(day = 8, seed = 8) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true); act.t4.nameGroup(s, '연습'); act.t4.done(s, false);
  s.inbox = []; s.incidents = []; s.hand = null; s.results = []; ensureFeed(s, R).tasks = [];
  ensureChat(s).threads = [];
  s.day = day; s.phase = 'night'; s.minute = 21 * 60;
  return s;
}
type S = ReturnType<typeof game>;
const input = (more: Partial<NightInput> = {}): NightInput => ({ chips: [], todo: [], blocked: false, ...more });
const thread = (s: S, room: string, more: Record<string, unknown> = {}) =>
  s.chat!.threads.push({ id: 't:' + room, room, tpl: 'x', kind: 'member', status: 'wait', at: s.day * 1440, lines: [], read: false, members: [room], turn: 0, chosen: [], vars: {}, ...more } as never);
const review = (s: S, member: string) =>
  ensureFeed(s, R).tasks.push({ uid: 'draft:' + member, member, item: data.drafts.findIndex((d) => d.topic === 'word:2'), day: s.day, kind: 'draft', status: 'open', chosen: null });

describe('달', () => {
  it('월요일 초승달에서 금요일 보름달까지 요일마다 더 참', () => {
    expect([0, 1, 2, 3, 4].map((d) => MOON_FILL[moonDay(7 + d)])).toEqual([0.22, 0.42, 0.62, 0.82, 1]);
    expect(new Set(MOON_FILL.map((f) => moonPath(f, 17))).size).toBe(5);
    expect(nightDay(1)).toBe('화요일 밤');
  });
});

describe('내일로 가기 전에', () => {
  it('할 일이 없으면 빈 목록', () => {
    expect(nightItems(game(), R, input())).toEqual([]);
  });
  it('검수 → 오늘까지 답 → 내일도 되는 것 순서, 기한은 실제 규칙대로', () => {
    const s = game();
    const [a, b, c] = s.members.map((m) => m.id);
    thread(s, a!, { tpl: 'sj:x' });
    thread(s, b!);
    review(s, c!);
    const items = nightItems(s, R, input());
    expect(items.map((x) => [x.act.type, x.due, !!x.must])).toEqual([['review', 'today', true], ['talk', 'today', false], ['talk', '', false]]);
    expect(items[1]!.room).toBe(b);
  });
  it('답하면 사라짐', () => {
    const s = game();
    thread(s, s.members[0]!.id);
    expect(nightItems(s, R, input())).toHaveLength(1);
    s.chat!.threads[0]!.status = 'done'; s.chat!.threads[0]!.read = true;
    expect(nightItems(s, R, input())).toEqual([]);
  });
  it('앞에 선 사람이 지금 묻는 방은 목록에 다시 넣지 않음', () => {
    const s = game();
    const a = s.members[0]!.id;
    thread(s, a);
    expect(nightItems(s, R, input({ asking: a }))).toEqual([]);
  });
  it('세 줄까지, 네 개부터는 두 줄 + 그 밖 n, 누를 때마다 다음 묶음', () => {
    expect(pageItems([1, 2, 3], 0)).toEqual({ rows: [1, 2, 3], rest: 0 });
    expect(pageItems([1, 2, 3, 4, 5], 0)).toEqual({ rows: [1, 2], rest: 3 });
    expect(pageItems([1, 2, 3, 4, 5], 1).rows).toEqual([3, 4]);
    expect(pageItems([1, 2, 3, 4, 5], 2).rows).toEqual([5]);
    expect(pageItems([1, 2, 3, 4, 5], 3).rows).toEqual([1, 2]);
  });
});

describe('답하지 않고 넘기기', () => {
  it('목록을 만들어도 저장이 바뀌지 않고, 다음 날 결과는 전과 같음', () => {
    const s = game();
    thread(s, s.members[0]!.id);
    const t = structuredClone(s);
    const before = serialize(s);
    nightItems(s, R, input()); memberRows(s, R, draft(s, R)); teamLine(s, R, draft(t, R), false);
    expect(endDayItems(s, false).length).toBeGreaterThan(0);
    act.endDay(s); act.endDay(t);
    expect(serialize(s)).toBe(serialize(t));
    expect(serialize(s)).not.toBe(before);
  });
});

describe('네 사람', () => {
  it('오른 사람은 합계 한 번, 쉰 사람도 줄이 남고, 체력이 낮으면 지침', () => {
    const s = game();
    const [a, b] = s.members;
    for (const m of s.members) m.state.stamina = 80;
    b!.state.stamina = R.studio.lowStamina - 1;
    s.results.push({ id: 'x', day: s.day, minute: 0, slot: 'am', title: '', approach: null, text: '', roll: null, relationNotes: [],
      changes: [{ label: `${a!.name} 댄스`, by: 9 }, { label: `${a!.name} 보컬`, by: 3 }] } as never);
    const rows = memberRows(s, R, draft(s, R));
    expect(rows).toHaveLength(s.members.length);
    expect(rows[0]).toMatchObject({ what: '댄스·보컬', value: 12, bar: 1, tired: false });
    expect(rows[1]).toMatchObject({ value: 0, bar: 0, tired: true });
    expect(rows[1]!.what).not.toBe('');
    expect(rows[2]!.tired).toBe(false);
  });
  it('회사 일정 밤: 일정 이름이 네 줄과 아래 한 줄에', () => {
    const s = game();
    s.hand = { day: s.day, cards: [], slots: { am: { type: 'fixed', task: 'act_live', time: '09:00', label: '생방', approach: 'quick', members: [] }, pm: null } } as never;
    s.studio = undefined as never;
    expect(companyNames(s)).toEqual(['생방']);
    expect(teamLine(s, R, draft(s, R), false).parts[0]).toEqual({ text: '생방' });
  });
  it('숨김 값이 글에 없음', () => {
    const s = game();
    thread(s, s.members[0]!.id); review(s, s.members[1]!.id);
    const text = JSON.stringify([memberRows(s, R, draft(s, R)).map((r) => [r.name, r.what]), teamLine(s, R, draft(s, R), true), nightItems(s, R, input()).map((x) => x.label)]);
    expect(text).not.toMatch(/케미|라포|가드|콤비|크랙|충성|기질|화법|포텐|성공 ?확률|신임|완성도/);
  });
});
