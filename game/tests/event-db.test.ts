// 이벤트 툴의 자료(data/event-db.json · event-days.json)가 게임에서 도는 모양인가. 규칙은 tools/event-tool/check-db.mjs 하나를 툴 · 저장 · 시험이 같이 쓴다.
import { expect, it } from 'vitest';
// @ts-ignore 툴과 함께 쓰는 규칙
import { check } from '../tools/event-tool/check-db.mjs';
import db from '../data/event-db.json';
import days from '../data/event-days.json';
import { lineText } from '../src/core/event-edits';
import { REL_LABEL, SKILL_LABEL, STATE_LABEL } from '../src/core/labels';
import { APT_NAME, SKILL_NAME } from '../src/core/manager';
import { choiceRow, sceneScript, tutScene } from '../src/core/tutscene';
import { WEEK1_FLAG, WEEK4_FLAG, WEEK8_FLAG } from '../src/core/weekly-prologue';
import { read } from '../src/core/stat';
import { monday } from './week1';
import { pinPlan } from './pin-plan';

type Any = any;
const real = structuredClone({ db, days: days.scenes }) as Any;
pinPlan(); // 게임을 돌려 보는 곳은 정해 둔 배치로, 지금 자료는 위의 사본으로 본다
const say = { c: 'say', who: 'T01', text: '안녕하세요' };
const ev = (more: Any = {}) => ({ title: '첫 녹음', kind: '장면', who: ['T01'], cmds: [say], ...more });
const base = (more: Any = {}) => ({ stats: { 'v.a': { name: '녹음 결과', who: 'team', type: 'num', init: 0, min: 0, max: 100 }, 'v.b': { name: '녹음함', who: 'member', type: 'flag', init: 0, min: 0, max: 1 } }, maps: { 'm.a': { name: '일본 활동', lanes: ['첫째 주'] } }, events: { 'e.a': ev() }, start: {}, marks: {}, lines: {}, ...more });
const seat = { 'e.a': { spot: 'night' } }, old = { 'INC/sick': ['rest', 'go'], 'TUT/d1.greet': ['a'] };
const texts = (d: Any, at: Any = seat, ids: Any = old): string[] => check(d, at, ids).map((x: Any) => `${x.where} ${x.text}`);
/** 이 이벤트 하나만 넣었을 때의 문제 */
const of = (more: Any) => texts(base({ events: { 'e.a': ev(more) } }));
const set = (more: Any) => ({ c: 'set', stat: 'v.a', who: 'team', op: '+', a: 1, ...more });
const ask = (...opts: Any[]) => ({ c: 'ask', opts: opts.map((o, i) => ({ id: 'o' + i, label: '답 ' + i, ...o })) });
const fork = (...arms: Any[]) => ({ c: 'if', stat: 'v.a', who: 'team', arms: arms.map((a, i) => ({ id: 'a' + i, ...a })) });

it('지금 자료에 문제가 없다', () => {
  expect(check(real.db, real.days).filter((x: Any) => !x.soft)).toEqual([]);
});

/** 툴에서 고치기 전의 원고 */
function script(id: string) {
  const s = monday(), sc = tutScene(id);
  Object.assign(s.opening!.t4!.flags!, { [WEEK1_FLAG]: '1', [WEEK4_FLAG]: '1', [WEEK8_FLAG]: '1' });
  Object.assign(s, { day: real.days[id]?.day ?? 0, phase: 'night' });
  if (!sc) return [];
  const v = sceneScript(s, sc), opts = v.choice?.options ?? [];
  return [...v.lines, ...(v.after ?? []), ...opts.flatMap((o) => o.lines ?? [])].map(lineText).concat(opts.map((o) => choiceRow(v, o)));
}
/** 고친 줄의 원래 글이 지금 원고에 있는가. 없으면 게임에서 조용히 빠진다 */
const lost = (lines: Record<string, { at: string; n?: number }[]>) => Object.entries(lines).flatMap(([id, list]) => {
  const rows = script(id);
  return list.filter((e) => rows.filter((t) => t === e.at).length <= (e.n ?? 0)).map((e) => `${id} ${e.at}`);
});
it('본편에서 고친 줄은 모두 지금 원고에 있다', () => {
  expect(lost(real.db.lines)).toEqual([]);
  const row = script('w2.brow')[0]!;
  expect(lost({ 'w2.brow': [{ at: row }, { at: row, n: 9 }], 'no.scene': [{ at: row }] })).toEqual([`w2.brow ${row}`, `no.scene ${row}`]);
});

it('게임에 있는 지표를 모두 알고, 이름도 같다', () => {
  const s = monday(), group = { popularity: '인기', fandom: '팬덤', opinion: '여론' };
  const all: [string, Record<string, string>][] = [['T01', { ...REL_LABEL, ...STATE_LABEL, ...SKILL_LABEL }], ['team', group], ['manager', { ...SKILL_NAME, ...APT_NAME }], ['company', { balance: '돈' }]];
  for (const [who, list] of all) for (const [stat, name] of Object.entries(list)) {
    expect(read(s, who, stat), stat).toBeTypeOf('number');
    expect(of({ cond: { stat, who, min: 1 } }), stat).toEqual([]);
    expect(texts(base({ stats: { 'v.a': { name, who: 'team', type: 'num', init: 0, min: 0, max: 9 } } })), stat).toEqual([`v.a 「${name}」 이름을 쓰는 지표가 또 있어요. 이름을 바꿔 주세요.`]);
  }
});

it('제대로 만든 것은 막지 않는다', () => {
  const events = {
    'e.a': ev({ cond: { all: [{ ev: 'INC/sick', ans: 'rest' }, { any: [{ stat: 'chemi', who: 'T02', min: 30, max: 50 }, { ev: 'e.b', not: true }] }] }, cmds: [
      say, ask({ fx: [set({ op: '=', a: { rand: [1, 100] } })], list: [say] }, { if: { stat: 'v.b', who: 'T01', min: 1 }, go: 'e.b' }), set({ a: { stat: 'balance', who: 'company' } }), set({ stat: 'v.b', who: 'T01', op: '=' }), fork({ min: 60, go: 'e.b' }, {})] }),
    'e.b': ev({ kind: 'LINK', room: 'group', cmds: [say, fork({ min: 60, go: 'e.a' }, { min: 20 })] }), // 끝날 때도 있는 되돌아가기
    'e.c': ev({ cmds: [set({ op: '=', a: { rand: [1, 6] } }), fork({ min: 4, go: 'e.d' }, { go: 'e.a' })] }), // 화면 없이 지나가는 이벤트
    'e.d': ev({ kind: 'PULSE', cmds: [say, { c: 'say', who: '팬', text: '와' }] }), 'e.e': ev({ kind: '메일', cmds: [{ ...say, who: '' }] }),
  };
  const at = { 'e.a': { map: 'm.a', lane: '첫째 주', order: 10, spot: 'night' }, 'e.c': { map: '본편', day: 8, until: 9, spot: 'noon', time: '13:00' }, 'e.e': { day: 3, spot: 'morning' }, 'd1.greet': { day: 14, spot: 'morning' } };
  const marks = { 'INC/sick#main': { if: { ev: 'TUT/d1.greet' }, fx: { rest: [set({})], '': [set({})] } } }, d = base({ events, marks, start: { T01: { vocal: 40, 'v.b': 1 } }, lines: { 'd1.greet': [{ at: '표승재　안녕하세요', add: [] }] } });
  expect(texts(d, at)).toEqual([]);
  expect(texts(d, at, Object.keys(old))).toEqual([]);
  expect(texts(d, at, undefined)).toEqual([]);
});

it('없는 것을 가리키면 알린다', () => {
  const stat = 'e.a 지운 지표를 쓰고 있어요. 다른 지표를 골라 주세요.';
  for (const x of [{ cond: { stat: 'v.x', who: 'team', min: 1 } }, { cmds: [say, set({ stat: 'v.x' })] }, { cmds: [say, set({ a: { stat: 'v.x', who: 'team' } })] }, { cmds: [{ ...say, only: { any: [{ stat: 'v.x', who: 'team', min: 1 }] } }] }, { cmds: [say, { ...fork({ min: 1 }, {}), stat: 'v.x' }] }]) expect(of(x)).toEqual([stat]);
  expect(of({ cond: { stat: 'chemi', who: 'team', min: 1 } })[0]).toContain('누구 값인지');
  expect(of({ cond: { ev: 'e.x' } })[0]).toContain('지운 이벤트를 가리키고');
  expect(of({ cond: { ev: 'INC/none' } })[0]).toContain('지운 이벤트를 가리키고');
  expect(of({ cond: { ev: 'INC/sick', ans: 'none' } })[0]).toContain('지운 답을');
  expect(of({ cmds: [say, ask({ go: 'e.x' }, {})] })[0]).toContain('지운 이벤트로 이어져요');
  expect(texts(base(), { ...seat, 'e.x': { spot: 'night' } })).toEqual(['e.x 지운 이벤트가 맵에 남아 있어요. 맵에서 빼 주세요.']);
  expect(texts(base(), { 'e.a': { spot: 'night', map: 'm.x' } })).toEqual(['e.a 지운 맵에 놓여 있어요. 다른 맵을 골라 주세요.']);
  expect(of({ kind: 'LINK', who: [], room: 'T09' })[0]).toContain('LINK 방');
  expect(texts(base({ marks: { 'INC/sick#main': { fx: { none: [set({})] } }, 'INC/none#main': { if: { ev: 'e.a' } } }, lines: { gone: [] } })).map((t) => t.split(' ')[0])).toEqual(['INC/sick#main', 'INC/none#main', 'TUT/gone']);
});

it('게임에서 막히거나 빈 화면이 되는 이벤트를 알린다', () => {
  for (const kind of ['장면', 'LINK', 'PULSE', '메일']) expect(of({ kind, cmds: [] })).toEqual(['e.a 글이 하나도 없어요. 글을 적어 주세요.']);
  expect(of({ cmds: [{ ...say, text: ' ' }] })[0]).toContain('글이 하나도 없어요');
  expect(of({ kind: 'LINK', cmds: [set({})] })[0]).toContain('글이 하나도 없어요');
  expect(of({ cmds: [say, { ...say, text: '' }] })[0]).toContain('빈 글이 있어요');
  for (const kind of ['PULSE', '메일']) expect(of({ kind, cmds: [say, ask({}, {})] })).toEqual([`e.a ${kind}에는 답 고르기를 넣을 수 없어요. 답 고르기를 빼 주세요.`]);
  expect(of({ kind: 'PULSE', cmds: [{ ...say, who: '팬' }] })[0]).toContain('멤버가 올려야');
  expect(of({ cmds: [say, ask({})] })[0]).toContain('답이 하나뿐');
  const only = { if: { stat: 'chemi', who: 'T01', min: 5 } };
  expect(of({ cmds: [say, ask(only, only)] })[0]).toContain('모든 답에 조건');
  expect(of({ cmds: [say, ask({ label: '' }, {})] })[0]).toContain('이름이 빈 답');
  expect(of({ cmds: [say, ask({}, {}), ask({}, { id: 'z' })] })[0]).toContain('구별되지 않는 답');
  expect(of({ title: '' })[0]).toContain('제목');
  for (const arms of [[{ min: 20 }, { min: 60 }, {}], [{}, { min: 20 }], [{ min: 20 }, { min: 20 }]]) expect(of({ cmds: [say, fork(...arms)] })[0]).toContain('갈 수 없는 갈래');
});

it('끝없이 도는 갈림길을 알린다', () => {
  const loop = '어느 갈래로 가도 되돌아와서 끝나지 않아요. 끝나는 갈래를 하나 만들어 주세요.';
  expect(of({ cmds: [say, fork({ min: 50, go: 'e.a' }, { go: 'e.a' })] })).toEqual(['e.a ' + loop]);
  expect(of({ cmds: [say, fork({ min: 50, go: 'e.a' })] })).toEqual([]);
  expect(texts(base({ events: { 'e.a': ev({ cmds: [say, ask({ go: 'e.b' }, { go: 'e.b' })] }), 'e.b': ev({ cmds: [say, fork({ go: 'e.a' })] }) } }))).toEqual(['e.a ' + loop, 'e.b ' + loop]);
});

it('숫자와 이름의 잘못을 알린다', () => {
  const flag = '켜거나 끄기만';
  for (const x of [{ op: '+' }, { op: '=', a: 3 }, { op: '=', a: { rand: [0, 5] } }, { op: '=', a: { stat: 'v.a', who: 'team' } }]) expect(of({ cmds: [say, set({ stat: 'v.b', who: 'T01', ...x })] })[0]).toContain(flag);
  expect(of({ cmds: [say, set({ stat: 'v.b', who: 'T01', op: '=', a: { rand: [0, 1] } })] })).toEqual([]);
  expect(of({ cond: { stat: 'v.a', who: 'team', min: 5, max: 1 } })[0]).toContain('가장 작은 값이');
  const stat = (more: Any) => texts(base({ stats: { 'v.a': { name: '가', who: 'team', type: 'num', init: 0, min: 0, max: 100, ...more }, 'v.c': { name: '나', who: 'team', type: 'num', init: 0, min: 0, max: 100 } } }));
  expect(stat({})).toEqual([]);
  expect(stat({ min: 5, max: 1 })[0]).toContain('가장 작은 값이');
  expect(stat({ init: 101 })[0]).toContain('처음 값이');
  expect(stat({ name: ' ' })[0]).toContain('지표 이름을');
  expect(stat({ name: '나' })).toHaveLength(2);
  expect(texts(base({ start: { T01: { 'v.b': 2 }, team: { 'v.a': 3 } } }))).toEqual(['T01 「녹음함」 처음 값이 넣을 수 있는 범위를 벗어났어요.']);
});

it('놓지 않은 이벤트는 알리기만 한다', () => {
  const d = base({ events: { 'e.a': ev({ cmds: [say, ask({ go: 'e.b' }, {})] }), 'e.b': ev(), 'e.c': ev() } });
  expect(check(d, seat, old)).toEqual([{ where: 'e.c', text: '아직 어디에도 놓지 않아서 게임에 나오지 않아요.', soft: true }]);
});

it('모양이 틀린 자료에도 멈추지 않고 그 자리를 알린다', () => {
  const shape = '자료의 모양이 맞지 않아요. 툴에서 다시 저장해 주세요.';
  for (const x of [3, {}, ev({ cmds: [{ c: 'jump' }] }), ev({ cmds: [say, { c: 'ask' }] }), ev({ cmds: [say, set({ a: undefined })] }), ev({ cmds: [say, set({ op: '^' })] }), ev({ kind: '영상' })]) expect(texts(base({ events: { 'e.a': x } }))).toEqual(['e.a ' + shape]);
  for (const x of [null, { day: -1, spot: 'night' }, { spot: 'dawn' }, { day: 1.5, spot: 'night' }, { day: 5, until: 3, spot: 'night' }, { spot: 'night', time: '9시' }, { spot: 'night', order: 'a' }]) expect(texts(base(), { 'e.a': x })).toEqual(['e.a ' + shape]);
  expect(texts(base(), { ...seat, 'd1.greet': { spot: 'night' } })).toEqual(['TUT/d1.greet ' + shape]); // 본편은 날이 있어야 한다
  expect(texts(base({ stats: { chemi: { name: '새', who: 'team', type: 'num', init: 0, min: 0, max: 9 }, 'v.a': 1 }, maps: { x: 1 }, start: { T01: { vocal: 'a' } }, marks: { x: {} }, lines: { 'd1.greet': [{ add: 1 }] } })).filter((t) => t.endsWith(shape)).map((t) => t.split(' ')[0])).toEqual(['chemi', 'v.a', 'x', 'T01', 'TUT/d1.greet']);
});

it('본편 장면의 자리 규칙은 저장할 때도 본다', () => {
  const rows = check(base(), { ...seat, 'w2.brow': { day: 2, spot: 'start', time: '09:00', title: '가' } });
  expect(rows.map((x: Any) => `${x.where} ${x.text}`)).toEqual(['TUT/w2.brow 설정된 기간 안에서만 옮길 수 있어요. 2~8주 장면은 2주부터 8주 사이에서만 옮길 수 있어요.']);
});

it('갈래: 메인에 건 조건은 알리기만 하고, 기간의 끝이 시작보다 빠르면 막는다', () => {
  const warn = { where: 'e.a', text: '조건이 안 맞으면 이 이벤트는 안 나와요.', soft: true };
  const d = base({ events: { 'e.a': ev({ cond: { stat: 'chemi', who: 'T01', min: 1 } }) } }), at = (row: Any) => check(d, { 'e.a': { spot: 'night', ...row } }, old);
  expect(at({ day: 8 })).toEqual([warn]);
  expect(at({ day: 8, until: 8 })).toEqual([warn]);
  expect(at({ day: 8, until: 11 })).toEqual([]);
  expect(at({})).toEqual([]);
  expect(at({ day: 8, until: 7 }).some((x: Any) => !x.soft)).toBe(true);
});

it('조건 분기: 팀에 있는지 · 고른 답 · 가진 돈 갈래를 받고, 잘못된 갈래는 막는다', () => {
  const money = { stat: 'balance', who: 'company', min: 500000 };
  const arms = (...list: Any[]) => ({ c: 'if', arms: list.map((a, i) => ({ id: 'a' + i, ...a })) });
  const conds = [{ in: 'T01' }, { in: 'T20', not: true }, { ev: 'INC/sick', ans: 'rest' }, money, { any: [{ in: 'T02' }, { ev: 'TUT/d1.greet' }] }];
  expect(of({ cmds: [say, arms(...conds.map((x) => ({ if: x })), {})] })).toEqual([]);
  expect(of({ cond: { in: 'T03' }, cmds: [say, set({ stat: 'balance', who: 'company', op: '-', a: 1000 }), ask({ if: money }, {})] })).toEqual([]);
  expect(of({ cmds: [say, { ...fork({ if: { in: 'T01' } }, { min: 20 }, {}) }] })).toEqual([]);
  const bad = (cmd: Any) => of({ cmds: [say, cmd] }).join('\n');
  expect(bad(arms({ if: { in: 'T09' } }, {}))).toContain('없는 멤버');
  expect(bad(arms({ if: { ev: 'e.x' } }, {}))).toContain('지운 이벤트');
  expect(bad(arms({ if: { ev: 'INC/sick', ans: 'none' } }, {}))).toContain('지운 답');
  for (const x of [{}, { all: [] }, { any: [] }]) expect(bad(arms({ if: x }, {})), JSON.stringify(x)).toContain('빈 조건');
  expect(bad(arms({}, { if: { in: 'T01' } }))).toContain('맨 끝에');
  expect(bad(arms({ min: 3 }, {}))).toContain('지운 지표');
});

it('조건 분기가 조건 갈래만으로 끝없이 돌면 알리고, 마지막이 조건 갈래면 그대로 이어 갈 수 있다', () => {
  const arms = (...list: Any[]) => ({ c: 'if', arms: list.map((a, i) => ({ id: 'a' + i, ...a })) });
  expect(of({ cmds: [say, arms({ if: { in: 'T01' }, go: 'e.a' }, { go: 'e.a' })] }).join()).toContain('끝나지 않아요');
  expect(of({ cmds: [say, arms({ if: { in: 'T01' }, go: 'e.a' })] })).toEqual([]);
});

it('지표의 「같음」과 「같지 않음」 조건을 받는다', () => {
  const eq = { stat: 'v.a', who: 'team', min: 50, max: 50 };
  expect(of({ cond: { all: [eq, { ...eq, not: true }] } })).toEqual([]);
});

it('「멤버마다 하나씩」 이벤트는 「이 멤버」를 넣어 펼친 꼴을 본다', () => {
  const me = { c: 'say', who: 'me', text: '고생했어', by: { T01: '수고했어' } };
  const each = (more: Any = {}) => ev({ for: ['T01', 'T02'], who: [], cmds: [me, set({ stat: 'chemi', who: 'me' })], ...more });
  const run = (events: Any) => texts(base({ events }), {}).filter((x) => !x.includes('놓지 않아서'));
  expect(run({ 'e.a': each() })).toEqual([]);
  expect(run({ 'e.a': each({ for: [] }) }).join()).toContain('만들 멤버를 한 명 이상');
  expect(run({ 'e.a': each({ for: ['T01', 'T09'] }) }).join()).toContain('없는 멤버');
  expect(run({ 'e.a': each({ for: ['T02'] }) }).join()).toContain('만들 멤버가 아닌 멤버의 글');
  expect(run({ 'e.a': each({ for: undefined }) }).join()).toContain('「멤버마다 하나씩」 이벤트에서만');
  expect(run({ 'e.a': ev({ cmds: [say, { c: 'if', arms: [{ id: 'x', if: { in: 'T01' }, go: 'e.b' }] }] }), 'e.b': each() }).join()).toContain('이 이벤트의 멤버 것이 없어요');
  expect(run({ 'e.a': each(), 'e.c': ev({ cond: { all: [{ ev: 'e.a' }, { ev: 'e.a@T02' }] } }) })).toEqual([]);
  expect(run({ 'e.a': each(), 'e.c': ev({ cond: { ev: 'e.a@T03' } }) }).join()).toContain('그 멤버 것이 없는');
});

it('「모든 멤버」는 멤버마다 있는 지표를 바꾸는 줄에만 쓴다', () => {
  const all = set({ stat: 'chemi', who: 'all' });
  expect(of({ cmds: [say, all, ask({ fx: [all] }, {})] })).toEqual([]);
  expect(of({ cmds: [say, set({ who: 'all' })] }).join()).toContain('「모든 멤버」로 바꿀 수 없어요');
  expect(of({ cond: { stat: 'chemi', who: 'all', min: 1 } }).join()).toContain('누구 값인지');
  expect(of({ cmds: [say, ask({ fx: [all, set({ stat: 'chemi', who: 'T01' })] }, {})] }).join()).toContain('두 번 바꿔요');
});

it('글 속 { } 칸은 있는 지표 · 멤버만, 켜짐 · 꺼짐 지표는 못 넣는다', () => {
  const line = (text: string, more: Any = {}) => of({ cmds: [{ c: 'say', who: '', text }], ...more }).join();
  expect(line('{이름:은/는} {그룹} {@T01:과/와} {@v.a:team} {@chemi:T02}', { cond: { in: 'T02' } })).toBe('');
  expect(line('{@chemi:T02}')).toContain('팀에 있는지');
  expect(line('{@v.x:team}')).toContain('지운 지표');
  expect(line('{@T09}')).toContain('없는 멤버');
  expect(line('{@v.b:T01}')).toContain('켜짐 · 꺼짐');
  expect(line('{@me}')).toContain('「멤버마다 하나씩」');
  expect(line('{@chemi:me}')).toContain('「멤버마다 하나씩」');
  expect(line('점수 {')).toContain('닫히지 않은');
  expect(line('{점수}')).toContain('넣을 수 없는');
});

it('지표끼리 견주는 조건은 숫자 지표 둘이 서로 달라야 한다', () => {
  const vs = (more: Any = {}) => ({ stat: 'vocal', who: 'T01', cmp: '>', to: { stat: 'vocal', who: 'T02' }, ...more });
  expect(of({ cond: vs() })).toEqual([]);
  expect(of({ cond: vs({ to: { stat: 'vocal', who: 'T01' } }) }).join()).toContain('같은 지표끼리');
  expect(of({ cond: vs({ to: { stat: 'v.b', who: 'T02' } }) }).join()).toContain('서로 견줄 수 없어요');
  expect(of({ cond: vs({ to: { stat: 'vocal', who: 'all' } }) }).join()).toContain('누구 값인지');
  expect(of({ cond: vs({ to: { stat: 'balance', who: 'company' } }) }).join()).toContain('숫자 폭이 달라요');
  expect(texts(base({ events: { 'e.a': ev({ for: ['T01', 'T02'], who: [], cond: vs({ who: 'me' }) }) } }), seat)).toEqual([]);
});
