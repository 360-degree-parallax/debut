// 데이터베이스 「지표」: 지표마다 센 조건 · 값 변경을 게임 자료와 대조하고, 새 지표의 잘못 막기 · 옛 자료 · 게임에서 도는지를 본다.
import { afterAll, expect, it } from 'vitest';
// @ts-ignore 툴 스크립트
import { DATA } from '../tools/event-tool/build.mjs';
// @ts-ignore 툴의 셈
import { formErrors, gap, groupOf, reader, scan, tone, totals } from '../tools/event-tool/app/db-count.mjs';
// @ts-ignore 툴과 함께 쓰는 규칙
import { check } from '../tools/event-tool/check-db.mjs';
import { R } from '../src/game';
import { applySets, DB, read } from '../src/core/stat';
import { monday } from './week1';

type Any = any;
// data.mjs는 화면에 심은 자료를 읽는다. 여기서는 만든 자료를 그대로 건넨다
(globalThis as Any).document = { getElementById: () => ({ textContent: JSON.stringify(DATA) }) };
// @ts-ignore 있던 이벤트를 툴이 보는 꼴
const { VIEWS, MEMBERS } = await import('../tools/event-tool/app/data.mjs');
delete (globalThis as Any).document;
const map: Map<string, Any> = scan({ views: VIEWS, stats: DATA.stats, members: MEMBERS, vals: DATA.vals });
const id = (name: string) => DATA.stats.find((s: Any) => s.name === name).id;

it('값 변경 수가 답에 적힌 효과와 맞는다', () => {
  for (const name of ['신뢰도', '호감도', '멘탈']) {
    // 따로 센다: 답의 효과 글에서 이 지표를 올리고 내리는 글(같은 답의 같은 글은 한 번)
    const want = new Set<string>(), events = new Set<string>(), re = new RegExp(`(^|[\\s·])${name}(·[가-힣]+)*\\s*[+\\-−]\\s*\\d`); // ↑↓만 적힌 것은 수치가 아니라 세지 않는다
    for (const v of DATA.events) for (const b of v.beats) for (const o of b.ask ?? []) for (const f of o.fx ?? []) {
      const t = String(f).replace(/「[^」]*」/g, '');
      if (re.test(t) && !/^(판정|답하지 않으면|다음)/.test(t)) { want.add(`${v.id}|${b.id}|${o.id}|${f}`); events.add(v.id); }
    }
    const got = totals(map.get(id(name)));
    expect(new Set(map.get(id(name)).up.map((x: Any) => `${x.id}|${x.place.beat}|${x.place.ans}|${x.text}`)).size, name).toBe(want.size);
    expect(got.up, name).toBeGreaterThanOrEqual(want.size);
    expect(got.upEvents, name).toBe(events.size);
  }
});

it('조건은 적힌 글마다 한 번이고, 모두 그 지표 이름을 담는다', () => {
  for (const s of DATA.stats) {
    const see = map.get(s.id).see;
    expect(see.every((x: Any) => x.text.includes(s.name) || (s.name === '가진 돈' && x.text.includes('돈'))), s.name).toBe(true);
  }
  const gates = DATA.events.filter((v: Any) => /신뢰도 [\d,]+ (이상|이하)|신뢰도 (합 )?\d+|신뢰도가? *(높|낮|보통)/.test(JSON.stringify(v.cond ?? ''))).map((v: Any) => v.id);
  const counted = new Set(map.get('rapport').see.map((x: Any) => x.id));
  expect(gates.length).toBeGreaterThan(30);
  expect(gates.filter((x: string) => !counted.has(x))).toEqual([]);
});

it('이름 없는 효과와 두 사람 합은 어느 멤버에도 넣지 않는다', () => {
  for (const s of DATA.stats.filter((x: Any) => x.who === 'member')) for (const x of [...map.get(s.id).see, ...map.get(s.id).up]) {
    expect(x.day, `${x.id} ${x.text}`).toBe(!x.who);
    if (/그 멤버|답한 멤버|글쓴이/.test(x.text.split(s.name)[0])) expect(x.who, x.text).toBeNull();
  }
  const sums = map.get('rapport').see.filter((x: Any) => x.sum);
  expect(sums.length).toBeGreaterThan(0);
  expect(sums.every((x: Any) => x.day)).toBe(true);
  // 답의 수치는 build가 글에서 떼어 둔 vals에서만 읽는다
  const read_ = reader([{ id: 'rapport', name: '신뢰도' }], MEMBERS, {
    a: [{ stat: 'rapport', who: 'T01', n: -2 }], b: [{ stat: 'rapport', who: 'all', n: 1 }], c: [{ stat: 'rapport', who: 'that', n: 3 }],
  });
  expect(read_.effects('a')).toEqual([{ stat: 'rapport', who: ['T01'], delta: -2, dir: 'down' }]);
  expect(read_.effects('b')[0].who).toEqual(['T01', 'T02', 'T03', 'T20']);
  expect(read_.effects('c')[0].who).toBeNull();
  expect(read_.conds('승재 신뢰도 52 이상')).toMatchObject([{ who: ['T01'], need: { n: 52, op: '이상' } }]);
});

it('툴로 넣은 조건 · 효과는 statRefs가 준 것을 그대로 센다', () => {
  const stats = [{ id: 'v.a', name: '녹음', who: 'member', type: 'num', own: true }];
  const refs = [
    { id: 'e.a', how: 'see', ref: { stat: 'v.a', who: 'T02', min: 5 }, text: '진태건 녹음 5 이상' },
    { id: 'e.a', how: 'up', ref: { stat: 'v.a', who: 'all', op: '-', a: 2 }, text: '모든 멤버 녹음 -2' },
    { id: 'e.b', how: 'up', ref: { stat: 'v.a', who: 'me', op: '+', a: 1 }, text: '녹음 +1' },
    { id: 'e.b', how: 'see', ref: { stat: 'v.a', who: 'T01' }, text: '녹음 값' },
  ];
  const box = scan({ refs, stats, members: MEMBERS, forOf: () => ['T01', 'T03'] }).get('v.a');
  expect(totals(box)).toEqual({ up: 2, upEvents: 2, see: 1, seeEvents: 1 });
  expect(box.read).toHaveLength(1);
  expect(box.up.map((x: Any) => [x.delta, x.who.length, x.day])).toEqual([[-2, 4, false], [1, 2, false]]);
  expect(groupOf(stats[0])).toBe('직접 만든 것');
});

it('필요한 만큼과 색: 경계심은 내려가는 것이 좋다', () => {
  expect([gap({ n: 52, op: '이상' }, 32), gap({ n: 30, op: '이상' }, 40), gap({ n: 45, op: '미만' }, 50), gap({ n: null, op: '높' }, 1)]).toEqual([20, 0, -6, null]);
  expect([tone('guard', 'down'), tone('guard', 'up'), tone('rapport', 'up'), tone('rapport', 'down'), tone('rapport', 'set')]).toEqual([1, -1, 1, -1, 0]);
});

it('새 지표의 잘못을 막는다', () => {
  const ok = { name: '녹음 감각', type: 'num', who: 'member', min: '0', max: '100', init: '10', starts: {} }, bad = (more: Any) => Object.keys(formErrors({ ...ok, ...more }, ['신뢰도', '돈']));
  expect(bad({})).toEqual([]);
  expect(bad({ name: '  ' })).toEqual(['name']);
  expect(bad({ name: ' 신뢰도 ' })).toEqual(['name']);
  expect(bad({ name: '돈' })).toEqual(['name']);
  expect(bad({ min: '50', max: '10' })).toEqual(['min', 'max']);
  expect(bad({ init: '101' })).toEqual(['init']);
  expect(bad({ init: '' })).toEqual(['init']);
  expect(bad({ starts: { T03: '120', T01: '5' } })).toEqual(['T03']);
  expect(bad({ type: 'flag', min: 'x', init: '1' })).toEqual([]);
});

const was = structuredClone(DB);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
afterAll(() => { put(DB.stats, was.stats); put(DB.start, was.start); });
const row = { name: '녹음 감각', who: 'member', type: 'num', init: 10, min: 5, max: 40 } as const;
const data = (stat: object) => ({ stats: { 'v.a': stat }, start: { T01: { 'v.a': 12 } } });

it('설명 · 분류는 선택 칸이다: 없는 옛 자료도, 있는 자료도 읽힌다', () => {
  expect(check(data(row), {})).toEqual([]);
  expect(check(data({ ...row, desc: '녹음실에서 쌓는 감각', group: '퍼포먼스' }), {})).toEqual([]);
  expect(check(data({ ...row, desc: 3 }), {}).length).toBeGreaterThan(0);
});

it('게임에서 새 지표가 멤버마다 처음 값과 범위대로 움직인다', () => {
  put(DB.stats, { 'v.a': { ...row, desc: '설명', group: '퍼포먼스' } }); put(DB.start, { T01: { 'v.a': 12 } });
  const s = monday(); // 새 게임을 만들며 처음 값이 들어간다
  expect([read(s, 'T01', 'v.a'), read(s, 'T02', 'v.a')]).toEqual([12, 10]);
  applySets(s, R, [{ stat: 'v.a', who: 'T01', op: '+', a: 100 }, { stat: 'v.a', who: 'T02', op: '-', a: 100 }], '');
  expect([read(s, 'T01', 'v.a'), read(s, 'T02', 'v.a')]).toEqual([40, 5]);
});
