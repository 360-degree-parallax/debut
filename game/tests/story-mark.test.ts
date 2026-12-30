// 본 이벤트 · 고른 답의 기록, 조건, 게임 id → 툴 id
import { afterAll, beforeEach, expect, it } from 'vitest';
import { act, newTestGame, R } from '../src/game';
// @ts-ignore 이벤트 툴과 함께 쓰는 규칙
import { check as checkDb } from '../tools/event-tool/check-db.mjs';
import type { ChatThread } from '../src/core/chat-model';
import type { GameState, Incident } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { DB, read, type Cond } from '../src/core/stat';
import { bare, check, has, incKey, note, open, threadKey } from '../src/core/story-mark';
import { monday } from './week1';

const was = structuredClone(DB);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
beforeEach(() => {
  put(DB.stats, { 'v.a': { name: '소문', who: 'team', type: 'num', init: 0, min: 0, max: 100 } });
  put(DB.marks, {});
});
afterAll(() => { put(DB.stats, was.stats); put(DB.marks, was.marks); });
const first = monday(), game = (): GameState => structuredClone(first);

it('본 것과 고른 답을 적고, 대목을 빼고도 찾는다', () => {
  const s = game();
  expect(has(s, { ev: 'INC/sick' })).toBe(false);
  note(s, R, 'INC/sick', 'rest');
  note(s, R, 'CONTACT/job', 'a1', 'p2');
  const back = deserialize(serialize(s));
  for (const x of [s, back]) {
    expect(has(x, { ev: 'INC/sick' })).toBe(true);
    expect(has(x, { ev: 'INC/sick', ans: 'rest' })).toBe(true);
    expect(has(x, { ev: 'INC/sick', ans: 'clinic' })).toBe(false);
    expect(has(x, { ev: 'CONTACT/job', beat: 'p2', ans: 'a1' })).toBe(true);
    expect(has(x, { ev: 'CONTACT/job', ans: 'a1' })).toBe(true);
    expect(has(x, { ev: 'CONTACT/job', beat: 'p8', ans: 'a1' })).toBe(false);
  }
});

it('툴에서 답에 더한 지표를 고를 때마다 준다. 답이 없으면 다 봤을 때의 몫이다', () => {
  DB.marks['INC/sick#main'] = { fx: { rest: [{ stat: 'v.a', who: 'team', op: '+', a: 3 }], '': [{ stat: 'v.a', who: 'team', op: '+', a: 10 }] } };
  const s = game();
  expect(note(s, R, 'INC/sick', 'rest')).toMatchObject([{ key: 'v.a', by: 3, now: 3 }]);
  note(s, R, 'INC/sick', 'rest');
  expect(note(s, R, 'INC/sick', 'clinic')).toEqual([]);
  expect(read(s, 'team', 'v.a')).toBe(6);
  note(s, R, 'INC/sick');
  expect(read(s, 'team', 'v.a')).toBe(16);
});

it('라이브 업무의 선택 효과는 출연자에게만 한 번 적용한다', () => {
  const base = newTestGame(21);
  for (const m of base.members) m.state.motivation = 50;
  const id = base.members[0]!.id;
  const run = () => {
    const s = structuredClone(base);
    expect(act.enqueue(s, 'pr_fan', 'live', [id])).toBeNull();
    act.start(s); act.finishAll(s);
    return s.members.map(m => m.state.motivation);
  };
  const before = run();
  DB.marks['TASK/pr_fan#main'] = { fx: { live: [{ who: 'actor', stat: 'motivation', op: '+', a: 1 }] } };
  expect(run()).toEqual(before.map((v, i) => i === 0 ? v + 1 : v));
  const s = game();
  for (const m of s.members) m.state.motivation = 50;
  expect(note(s, R, 'TASK/pr_fan', 'live')).toEqual([]);
  expect(note(s, R, 'TASK/pr_fan', 'live', 'main', false, ['T03', 'T03', 'T01', 'T99'])
    .map(x => x.who).sort()).toEqual(['T01', 'T03']);
});

it('일정 참여 멤버는 업무의 멤버 지표에만 허용하고 겹치는 지급을 막는다', () => {
  const fx = { who: 'actor', stat: 'motivation', op: '+', a: 1 };
  const errors = (key: string, ...rows: typeof fx[]) => checkDb({ marks: { [key]: { fx: { live: rows } } } }, {});
  expect(errors('TASK/pr_fan#main', fx)).toEqual([]);
  expect(errors('TASK/pr_fan#main', { ...fx, stat: 'fandom' })).not.toEqual([]);
  expect(errors('INC/sick#main', fx)).not.toEqual([]);
  for (const who of ['T01', 'actor', 'all'])
    expect(errors('TASK/pr_fan#main', fx, { ...fx, who })).not.toEqual([]);
});

it('기록 칸이 없던 저장도 본편에서 읽은 장면과 고른 답을 안다', () => {
  const s = game();
  delete s.story;
  Object.assign(s.opening!.t4!.flags!, { 's:d1.greet': '1', 'c:d1.greet.greet': 'B', 's:w08.link': '1', 'c:w08.link.reply': 'a' });
  expect(has(s, { ev: 'TUT/d1.greet' })).toBe(true);
  expect(has(s, { ev: 'TUT/d1.greet', ans: 'B' })).toBe(true);
  expect(has(s, { ev: 'TUT/d1.greet', ans: 'A' })).toBe(false);
  expect(has(s, { ev: 'TUT/w08' })).toBe(false);
  expect(has(s, { ev: 'TUT/w08', ans: 'a' })).toBe(false); // 이름이 앞부분만 같은 다른 장면
  expect(has(s, { ev: 'TUT/w08.link', ans: 'a' })).toBe(true);
  expect(s.story).toBeUndefined();
  // 진짜 길로 고른 답도 같은 이름으로 남는다
  expect(first.opening!.t4!.flags!['s:d1.meet']).toBe('1');
  expect(has(first, { ev: 'TUT/d1.meet' })).toBe(true);
});

it('조건: 지표 범위 · 모두 · 하나라도 · 아님 · 본 이벤트 · 고른 답. 저장을 바꾸지 않는다', () => {
  const s = game();
  s.rel.mgr.T01!.chemi = 59.5; // 화면에 60으로 보인다
  note(s, R, 'INC/sick', 'rest');
  const text = JSON.stringify(s), yes: Cond = { stat: 'chemi', who: 'T01', min: 60 }, no: Cond = { ev: 'BOND/B01' };
  const want: [Cond | undefined, boolean][] = [
    [undefined, true], [yes, true], [no, false],
    [{ stat: 'chemi', who: 'T01', min: 61 }, false], [{ stat: 'chemi', who: 'T01', max: 60 }, true], [{ stat: 'chemi', who: 'T01', min: 10, max: 59 }, false],
    [{ stat: 'v.a', who: 'team', max: 0 }, true], [{ stat: 'v.없음', who: 'team', max: 0 }, false],
    [{ stat: 'chemi', who: 'T99' }, false], // 없는 사람의 지표는 범위를 안 적어도 거짓
    [{ all: [yes, no] }, false], [{ any: [no, yes] }, true], [{ all: [] }, true], [{ any: [] }, true], [{ any: [no, { all: [yes, { ev: 'INC/sick' }] }] }, true],
    [{ ev: 'INC/sick', ans: 'rest' }, true], [{ ev: 'INC/sick', ans: 'clinic' }, false], [{ ev: 'INC/sick', ans: 'clinic', not: true }, true], [{ ev: 'INC/sick', not: true }, false],
  ];
  for (const [c, ok] of want) expect(check(s, c), JSON.stringify(c)).toBe(ok);
  expect(JSON.stringify(s)).toBe(text);
});

it('있던 이벤트의 조건은 더하지 않으면 언제나 열려 있다', () => {
  const s = game();
  expect(open(s, 'INC/sick')).toBe(true);
  DB.marks['INC/sick#main'] = { if: { stat: 'v.a', who: 'team', min: 5 } };
  expect(open(s, 'INC/sick')).toBe(false);
  note(s, R, 'x');
  s.story!.vars['team.v.a'] = 5;
  expect(open(s, 'INC/sick')).toBe(true);
});

it('일상 톡은 이어지는 대화가 어느 이벤트에 묶여 있든 대목으로 찾는다', () => {
  const s = game();
  DB.marks['DAILY/D0#video'] = { if: { ev: 'DAILY/D0', ans: 'daily-0' }, fx: { 'daily-1': [{ stat: 'v.a', who: 'team', op: '=', a: 9 }] } };
  const [ev, beat] = threadKey(thread({ tpl: 'daily:video', vars: { daily: 'video' } }))!;
  expect(open(s, ev, beat)).toBe(false);
  note(s, R, 'DAILY/D0', 'daily-0', 'D0');
  expect(open(s, ev, beat)).toBe(true);
  expect(has(s, { ev: 'DAILY/D0', beat: 'video' })).toBe(false);
  note(s, R, ev, 'daily-1', beat);
  expect(read(s, 'team', 'v.a')).toBe(9);
  expect(has(s, { ev: 'DAILY/D0', beat: 'video', ans: 'daily-1' })).toBe(true);
});

const thread = (t: Partial<ChatThread>): ChatThread => ({ id: 'x', kind: 'member', room: 'T01', tpl: '', members: [], at: 0, lines: [], turn: 0, status: 'wait', read: false, chosen: [], vars: {}, ...t });
it('LINK 대화 → 툴 id', () => {
  const want: [Partial<ChatThread>, string | null][] = [
    [{ tpl: 'daily:T02-08', vars: { daily: 'T02-08', again: '1' } }, 'DAILY/T02-08#T02-08-again'],
    [{ tpl: 'casual:a01', vars: { casual: 'a01' } }, 'CASUAL/a01#a01'],
    [{ tpl: 'casual:end:a01', vars: { casual: 'end:a01' } }, 'CASUAL/a01-end#a01-end'],
    [{ tpl: 'eve:duo', vars: { story: 'sj', page: 'rate' } }, 'MEMORY/rate#rate'],
    [{ tpl: 'memory:front', vars: { story: 'front', page: '' } }, 'MEMORY/front#front'],
    [{ tpl: 'lk:g2:book' }, 'LINK/g2#book'],
    [{ tpl: 'lk:phone01:talk', kind: 'call' }, 'CALL/phone01#open'],
    [{ tpl: 'lk:phone01:talk', kind: 'call', chosen: ['seen'] }, 'CALL/phone01#talk'],
    [{ tpl: 'lk:phone02:talk:late' }, 'CALL/phone02#talk-missed'],
    [{ tpl: 'life:blue', life: 'blue', kind: 'life' }, 'LINKLIFE/blue#main'],
    [{ tpl: 'life:blue', life: 'blue', kind: 'life', turn: 1, chosen: ['r2'] }, 'LINKLIFE/blue#follow2'],
    [{ tpl: 'life:free-search', life: 'free-search', kind: 'life' }, 'FREETALK/free-search#main'],
    [{ tpl: 'life:side:job', life: 'side:job', kind: 'life', turn: 8 }, 'CONTACT/job#p8'],
    [{ tpl: 'life:care:sj2', life: 'care:sj2', kind: 'life' }, 'CARE/sj#sj2'],
    [{ tpl: 'life:care:absent', life: 'care:absent', kind: 'life', room: 'T03' }, 'CARE/absent-T03'],
    [{ tpl: 'life:seen:offer', life: 'seen:offer', kind: 'life' }, 'SEEN/link-offer'],
    [{ tpl: 'life:seen:clip.T03', life: 'seen:clip.T03', kind: 'life' }, 'SEEN/link-clip-T03'],
    [{ tpl: 'life:seen:end.T01.pair', life: 'seen:end.T01.pair', kind: 'life' }, 'SEEN/end-T01-pair'],
    [{ tpl: 'poster:T02:trainee', life: 'poster:T02:trainee', kind: 'life', room: 'T02' }, 'PHOTO/poster#T02'],
    [{ tpl: 'scene:mic', room: 'T20', vars: { scene: 'mic' } }, 'TALK/mic#main'],
    [{ tpl: 'scene:end:aside' }, 'TALK/end#aside'],
    [{ tpl: 'scene:end:result', room: 'group', vars: { choice: 'r1' } }, 'TALK/end#result1'],
    [{ tpl: 'scene:next' }, null],
    [{ tpl: 'g_chores', room: 'group', kind: 'group', vars: { source: 'intro:g_chores' } }, 'WEEK2/g_chores'],
    [{ tpl: 'rt:T02:3', room: 'T02', vars: { source: 'intro:g_chores' } }, 'WEEK2/g_chores#aside0'],
    [{ tpl: 'rt:T20:4', room: 'T20', vars: { source: 'intro:g_chores' } }, 'WEEK2/g_chores#aside1'],
    [{ tpl: 'rt:T01:1' }, 'RETURN/T01-b'],
    [{ tpl: 'urgent:mental' }, 'URGENT/mental:T01#main'],
    [{ tpl: 'urgent:opinion', room: 'ceo', turn: 1 }, 'URGENT/opinion:ceo#late'],
    [{ tpl: 'fu:practice_fail', room: 'T03' }, 'FOLLOW/practice_fail#T03'],
    [{ tpl: 'eve:lesson' }, 'EVE/lesson#T01'],
    [{ tpl: 'sj:seungjae_shoot_role', room: 'group' }, 'SJ/seungjae_shoot_role'],
    [{ tpl: 'ma:resolve:T01' }, 'STATUS/ma:T01#resolve'],
    [{ tpl: 'ma:push:2', room: 'T03' }, 'STATUS/ma:T03#s2'],
    [{ tpl: 'ma:cross:T01', room: 'T20' }, 'STATUS/ma:T01#cross'],
    [{ tpl: 'ma:block:T01' }, null],
    [{ tpl: 'mw:seed:mw0', room: 'T03' }, 'WORK/T03/seed'],
    [{ tpl: 'mw:seed:mw0', turn: 1, vars: { _tip: '1' } }, 'WORK/T02/form'],
    [{ tpl: 'mw:block:mw0', room: 'T02' }, 'WORK/T02/block'],
    [{ tpl: 'alumni:retire:1', room: 'alumni:x', kind: 'outsider' }, 'ALUMNI/retire/link#1'],
    [{ tpl: 'weekly-vocal:T01' }, 'LINK/vocal-request#ask'],
    [{ tpl: 'tut:link2' }, 'LINK/d2-first'],
    [{ tpl: 'intro:d6.lunch', room: 'group' }, 'FIRST/day6'],
    [{ tpl: 'intro:w08.link' }, null], // 본편 장면은 장면이 끝날 때 적는다
    [{ tpl: 'first-praise', kind: 'first' }, 'FIRST-TALK/praise'],
    [{ tpl: 'j_loan', kind: 'junk', room: 'junk' }, 'JUNK/j_loan'],
    [{ tpl: 'mt_jayo', turn: 1 }, 'CHAT/templates/mt_jayo#main1'],
    [{ tpl: 'g_snack_vote', kind: 'group', room: 'group' }, 'CHAT/group/g_snack_vote#main'],
    [{ tpl: 'ceo_push', kind: 'outsider', room: 'ceo' }, 'CHAT/outsiders/ceo_push#main'],
    [{ tpl: 'quit2', kind: 'arc', arc: { id: 'arc_quit', part: 1 } }, 'CHAT/arcs/arc_quit#quit2'],
    [{ tpl: 'call_homesick', kind: 'call' }, 'CHAT/calls/call_homesick#T01'],
    [{ tpl: 'ev:e.a' }, null], [{ tpl: 'concept-meeting', kind: 'group', room: 'group' }, null],
  ];
  for (const [t, id] of want) expect(threadKey(thread(t))?.filter(Boolean).join('#') ?? null, t.tpl).toBe(id);
  expect(['care-rest', 'side-0-1', 'side-10-0', 'poster1', 'daily-0', 'seen0', 'r0', 'line'].map(bare)).toEqual(['rest', 'a1', 'a0', '1', 'daily-0', 'seen0', 'r0', 'line']);
});

it('돌발 → 툴 id', () => {
  const inc = (id: string, x: object = {}) => incKey({ id, members: ['T03'], ...x } as unknown as Incident).filter(Boolean).join('#');
  expect(inc('sick')).toBe('INC/sick');
  expect(inc('sick', { page8: { code: 'care', key: '', again: false, short: false } })).toBe('CARE/T03#first');
  expect(inc('sick', { page8: { code: 'care', key: '', again: true, short: false } })).toBe('CARE/T03#again');
  expect(inc('sick', { page8: { code: 'care', key: '', again: true, short: true } })).toBe('CARE/T03#short');
  expect(inc('live_slip', { page8: { code: 'L1', key: '', take: 'k' } })).toBe('CLIP/L1#news');
  expect(inc('set8_F10', { page8: { code: 'F10', key: '' } })).toBe('FIELD/F10');
  expect(inc('duo_request')).toBe('INC/duo_request');
  expect(inc('duo_request', { story: { door: {} } })).toBe('DOOR/offer#answer');
  expect(inc('door_mirror')).toBe('DOOR/mirror#main');
  expect(inc('door_message')).toBe('DOOR/message#answer');
  expect(['lock', 'again', 'bag', 'trim', 'private'].map((chosen) => inc('door_shoot', { chosen }))).toEqual(['lock', 'lock', 'first', 'play', 'play'].map((b) => 'DOOR/shoot#' + b));
});
