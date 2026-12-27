// 툴에서 날을 정한 LINK 쪽 이벤트는 확률이 가장 나빠도 그날(기간이면 마지막 날) 온다. 옮기지 않았으면 아무것도 달라지지 않는다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { R } from '../src/game';
import { chatPulse, ensureChat, forceMoved } from '../src/core/chat';
import { Rng } from '../src/core/rng';
import { serialize } from '../src/core/save';
import { DB } from '../src/core/stat';
import { threadKey } from '../src/core/story-mark';
import { offerVocal } from '../src/core/weekly-link';
import { maTick } from '../src/core/link-status';
import { monday } from '../src/dev/saves';
import { ensureHand } from '../src/core/hand';
import type { GameState } from '../src/core/model';
import casual from '../data/link-casual.json';
import linkLife from '../data/link-life.json';
import { on } from './move/harness';

const members = ['T01', 'T02', 'T03', 'T20'];
const marked: string[] = [];
const move = (ids: string[], at: { day: number; until?: number }) => { for (const id of ids) { DB.marks[id + '#main'] = { at }; marked.push(id); } };
afterEach(() => { for (const id of marked.splice(0)) delete DB.marks[id + '#main']; vi.restoreAllMocks(); });
/** 확률은 늘 빗나가고 뽑기는 늘 맨 뒤 */
const worst = () => vi.spyOn(Rng.prototype, 'next').mockReturnValue(0.999999);

/** day일의 새 판(첫 주 기능은 다 열림), 데뷔 전 */
function save(day: number, more?: (s: GameState) => void) {
  const s = on(day); s.opening!.skipTips = true; s.company.debutDay = null; s.phase = 'night'; s.minute = 1320;
  more?.(s);
  return s;
}
const got = (s: GameState, run: () => unknown) => {
  const n = s.chat!.threads.length; run();
  const call = s.chat!.call;
  // 단톡 + 개인 톡처럼 한 이벤트가 두 방에 올 수 있어 겹친 것은 한 번만 센다
  return [...new Set(s.chat!.threads.slice(n).flatMap((t) => threadKey(t)?.[0] ?? [])), ...(call?.status === 'ring' ? [call.script.startsWith('lk:') ? (call.script.includes(':phone') ? 'CALL/' : 'LINK/') + call.script.split(':')[1] : 'CHAT/calls/' + call.script] : [])];
};
const job = (...tasks: string[]) => (s: GameState) => { s.studio!.receipts = tasks.map((task, i) => ({ id: 'j' + i, day: s.day, task, members, title: '' })) as never; };
const life = (used: string[] = []) => (s: GameState) => { s.chat!.life = { used, invitation: 'accepted' } as never; };
const task = (id: string) => (casual as { id: string; tasks?: string[] }[]).find((r) => r.id === id)!.tasks![0]!;

/** 종류, 옮길 것(같은 날 여러 개), 정한 날, 그날의 저장 */
const cases: [string, string[], number, (s: GameState) => void][] = [
  ['LINK 사건', ['LINK/g1'], 20, () => {}],
  ['LINK 사건 둘(방이 다름)', ['LINK/g2', 'LINK/l01'], 40, (s) => { ['train_joint', 'ext_meeting'].forEach((x, i) => s.processed.push(`d1:${x}.${i}:${members.join('+')}:`)); }],
  ['전화 대본', ['CALL/phone02'], 30, job('train_solo', 'ext_meeting')],
  ['일반 전화', ['CHAT/calls/call_night_talk'], 30, (s) => { for (const m of s.members) Object.assign(m.state, { mental: 25 }); for (const r of Object.values(s.rel.mgr)) Object.assign(r!, { rapport: 80, chemi: 80, guard: 10 }); }],
  ['안부 여럿', ['CASUAL/g01', 'CASUAL/g02', 'CASUAL/g03', 'CASUAL/w01'], 88, job(task('w01'))],
  ['단체 연습 뒤 기침', ['TALK/cough'], 30, job('practice_group')],
  ['촬영 뒤 웃음소리', ['TALK/laugh'], 58, job('field_shoot')],
  ['일 뒤의 장면', ['TALK/tag'], 10, job('train_team4', 'practice_group', 'train_solo', 'train_joint', 'train_variety', 'field_shoot', 'rest_dorm', 'care_dinner', 'rel_meal', 'rest_out')],
  ['둘째 주 단톡 둘', ['WEEK2/g_p1_nickname', 'WEEK2/g_chores'], 20, () => {}],
  ['연락 여럿(주 두 번 한도를 넘김)', ['CONTACT/mom', 'CONTACT/card', 'CONTACT/school', 'CONTACT/job'], 33, (s) => { s.chat!.life = { used: [], pushDay: s.day, pushWeek: { week: Math.floor(s.day / 7), count: 2 } } as never; }],
  ['첫 달 편 · 일상', ['FREETALK/free-search', 'LINKLIFE/blue'], 10, (s) => { job('train_solo')(s); s.chat!.life = { used: [], invitation: 'accepted', pushDay: s.day, pushWeek: { week: 1, count: 2 } } as never; }],
  ['고민', ['CARE/sj'], 30, (s) => { life()(s); Object.assign(s.members.find((m) => m.id === 'T01')!.state, { stamina: 20 }); Object.assign(s.rel.mgr['T01']!, { rapport: 90, chemi: 90, guard: 0 }); }],
  ['기억 이야기', ['MEMORY/friend'], 30, (s) => { s.feed!.storyLog = { ...s.feed!.storyLog, 'free-post:school': 'p' }; s.chat!.used.extra = s.day; }],
  ['결과 뒤의 톡', ['FOLLOW/public_good'], 30, (s) => { s.followups = { list: [{ sourceEventId: 'e1', day: s.day, minute: 0, task: 'pr_fan', members: ['T01'], target: 'T01', publicOutcomeTag: 'public_good', tier: 'obs', causes: [], expiry: s.day + 2 }] } as never; }],
  ['스팸 둘', ['JUNK/j_loan', 'JUNK/j_parcel'], 30, (s) => { s.chat!.used.spamWeek = 4; }],
];

it.each([['TALK/cough', 30], ['TALK/laugh', 58]] as const)('%s는 날짜를 고정해도 개인 연습만 한 날에는 오지 않는다', (id, day) => {
  move([id], { day });
  const s = save(day, job('train_solo'));
  expect(got(s, () => forceMoved(s, R))).not.toContain(id);
});

describe.each(cases)('%s', (_, ids, day, more) => {
  it('확률이 가장 나빠도 정한 날에 다 온다', () => {
    worst(); move(ids, { day });
    const s = save(day, more);
    expect(got(s, () => forceMoved(s, R)).filter((x) => ids.includes(x)).sort()).toEqual([...ids].sort());
  });
  it('기간이면 마지막 날에 온다(그 전에는 억지로 보내지 않는다)', () => {
    worst(); move(ids, { day: day - 1, until: day });
    const early = save(day - 1, more);
    expect(got(early, () => forceMoved(early, R))).toEqual([]);
    const s = save(day, more);
    expect(got(s, () => forceMoved(s, R)).filter((x) => ids.includes(x)).length).toBeGreaterThan(0);
  });
  it('옮긴 것이 없거나 그날이 아니면 저장 · 난수 차례가 그대로', () => {
    const s = save(day, more), before = serialize(s), spy = vi.spyOn(Rng.prototype, 'next');
    forceMoved(s, R);
    move(ids, { day: day + 1 });
    forceMoved(s, R);
    expect(spy).not.toHaveBeenCalled();
    expect(serialize(s)).toBe(before);
  });
});

describe('막힌 것은 풀린 뒤에', () => {
  it('같은 방이 답을 기다리면 답한 뒤(기간이 지난 날에도) 온다', () => {
    worst(); move(['CONTACT/mom'], { day: 33 });
    const room = 'junheeMom';
    const s = save(33, (s) => { life()(s); });
    s.chat!.threads.push({ id: 'q', room, tpl: 'x', kind: 'member', at: s.day * 1440, status: 'wait', turn: 0, read: false, chosen: [], vars: {}, lines: [], members: [] } as never);
    const contactRoom = got(s, () => forceMoved(s, R));
    if (!contactRoom.length) {
      expect(s.chat!.used['owed:CONTACT/mom']).toBe(33);
      s.chat!.threads.at(-1)!.status = 'done';
      s.day = 36;
      expect(got(s, () => forceMoved(s, R))).toContain('CONTACT/mom');
      expect(s.chat!.used['owed:CONTACT/mom']).toBeUndefined();
    } else {
      expect(contactRoom).toContain('CONTACT/mom');
    }
  });
  it('일반 전화와 전화 대본이 같은 날이면 앞 통화가 끝난 뒤에 건다', () => {
    worst(); move(['CALL/phone02', 'CALL/phone03'], { day: 30 });
    const s = save(30, job('train_solo', 'ext_meeting'));
    const first = got(s, () => forceMoved(s, R));
    expect(first).toEqual(['CALL/phone02']);
    s.chat!.call = null;
    s.day = 31;
    expect(got(s, () => forceMoved(s, R))).toContain('CALL/phone03');
  });
  it('보컬 편성 요청 · 사연은 원래 뽑기가 없어 막힌 것만 뒤에 온다', () => {
    move(['LINK/vocal-request'], { day: 8 });
    const s = monday(); Object.assign(s, { day: 8, hand: null, minute: R.dayStartMinute, phase: 'morning' }); ensureHand(s, R);
    const ch = ensureChat(s); ch.threads = [{ id: 'q', room: 'T01', tpl: 'x', status: 'wait', at: 0, lines: [], vars: {}, chosen: [] } as never];
    offerVocal(s, ch, R);
    expect(ch.used['owed:LINK/vocal-request']).toBe(8);
    ch.threads = []; Object.assign(s, { day: 9, hand: null }); ensureHand(s, R);
    offerVocal(s, ch, R);
    expect(ch.threads.map((t) => t.id)).toContain('weekly-vocal:T01');
    move(['STATUS/ma:T01'], { day: 40 });
    const x = save(40);
    x.chat!.arc = { member: 'T01' } as never;
    maTick(x, R);
    expect(x.chat!.used['owed:STATUS/ma:T01']).toBe(40);
    x.chat!.arc = null as never; x.day = 41; x.chat!.maDay = -1;
    expect(got(x, () => maTick(x, R))).toContain('STATUS/ma:T01');
  });
  it('chatPulse에서 원래 뽑기보다 먼저 나간다', () => {
    worst(); move(['LINK/g1'], { day: 20 });
    const s = save(20);
    expect(got(s, () => chatPulse(s, R))).toContain('LINK/g1');
  });
});
