// 배치 유형(tools/event-tool/app/place.mjs): 독립형 · 고정형 · 종속형. 옮기는 규칙은 저장 검사(check-db.mjs)와 견준다.
import { afterAll, describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as P from '../tools/event-tool/app/place.mjs';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as T from '../tools/event-tool/app/time.mjs';
// @ts-ignore 저장소 도구
import { check as checkDb, LOCK } from '../tools/event-tool/check-db.mjs';
import { dueScenes, eventChoose, eventDone, eventStart } from '../src/core/event-run';
import { R } from '../src/game';
import { DB, type EventDef } from '../src/core/stat';
import { monday } from './week1';

type Any = any;
const scenes = days.scenes as Record<string, Any>;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name);
const { execFileSync } = await load('node:child_process');
/** 툴에 실리는 그대로의 이벤트 */
const events: Any[] = JSON.parse(execFileSync('node', ['--input-type=module', '-e', "const { DATA } = await import('./tools/event-tool/build.mjs'); process.stdout.write(JSON.stringify(DATA.events))"], { encoding: 'utf8', maxBuffer: 1e8 }));
const rowOf = (id: string) => (id.startsWith('TUT/') ? scenes[id.slice(4)] : undefined);
const lockOf = (id: string) => (rowOf(id) ? LOCK[id.slice(4)] ?? '' : '게임이 정한 때에 나와서 자리를 못 옮겨요.');
const item = (v: Any, row?: object, lock = '') => ({ v, t: T.timing(v, row, lock) });
const real = events.map((v) => item(v, rowOf(v.id), lockOf(v.id)));
const realOf = (id: string) => P.placeOf(real.find((x) => x.v.id === id)!.v, real);

const own = (id: string, list: Any[] = [], more: object = {}) => ({ id: 'e.' + id, own: true, area: '본편', kind: '장면', title: id, who: ['T01'], when: '', pages: [{ list }], ...more });
const askGo = (...gos: string[]) => ({ c: 'ask', opts: gos.map((go, i) => ({ id: 'o' + i, label: '답' + i, go })) });
/** 화면의 이동과 같은 길: 유형 · 범위를 보고, 되면 새 행 */
const moveIn = (all: Any[], v: Any, row: Any, to: object) => (T.check(row, to, P.placeOf(v, all)) ? row : T.move(row, to));

describe('있던 이벤트의 판정', () => {
  it('이벤트마다 유형 하나와 툴팁', () => {
    const got = real.map((x) => P.placeOf(x.v, real));
    for (const p of got) {
      expect(['free', 'fixed', 'chain']).toContain(p.type);
      expect(p.tip).toBe(p.type === 'free' && p.why ? P.NOT_YET : P.TIPS[p.type]);
      expect(p.name).toBe(P.TYPES[p.type]);
    }
    expect(P.TIPS).toEqual({ free: '기존 날짜와 조건 규칙 안에서 일정을 옮길 수 있어요.', fixed: '게임에서 정한 일정이라 옮길 수 없어요.', chain: '앞 이벤트를 옮기면 함께 이동해요.' });
  });
  it('생일 · 월말은 고정형, 바로 붙는 반응은 종속형', () => {
    expect(realOf('INC/birthday')).toMatchObject({ type: 'fixed', sub: '날짜 고정' });
    expect(realOf('BDAY/T01.noon')).toMatchObject({ type: 'fixed', sub: '날짜 고정' });
    expect(realOf('EVAL/month1')).toMatchObject({ type: 'fixed', sub: '주기 고정' });
    expect(realOf('MONTH/report')).toMatchObject({ type: 'fixed', sub: '주기 고정' });
    expect(realOf('DRAFT/2').type).toBe('free'); // 「월말 평가 뒤」는 때를 정하는 규칙이 아니다
    expect(realOf('TREND/birthday')).toMatchObject({ type: 'chain', from: { id: 'INC/birthday' } });
    expect(realOf('PP/portrait')).toMatchObject({ type: 'chain', sub: '선택 연계', from: { id: 'PP/S41' } });
    expect(realOf('CAST/reply')).toMatchObject({ type: 'chain', why: P.NO_PARENT });
    expect(realOf('CAST/reply').from).toBeUndefined();
  });
  it('아직 옮길 길이 없는 것은 고정형이 아니라 까닭이 붙은 독립형', () => {
    const p = realOf('TUT/d6.doha');
    expect(p.type).toBe('free');
    expect(p.why).toContain('아직 옮길 수 없어요');
    expect(p.tip).toBe(P.NOT_YET);
    const x = real.find((y) => y.v.id === 'PP/S30')!, moved = [{ v: x.v, t: { ...x.t, edit: true } }];
    expect(P.placeOf(x.v, moved)).toMatchObject({ type: 'free', tip: P.TIPS.free });
    expect(P.placeOf(x.v, moved).why).toBeUndefined();
  });
  it('까닭 없는 독립형 = 지금 옮길 수 있는 것이고, 저장 검사도 같은 답이다', () => {
    const movable = real.filter((x) => { const p = P.placeOf(x.v, real); return p.type === 'free' && !p.why; });
    expect(movable.map((x) => x.v.id).sort()).toEqual(real.filter((x) => x.t.edit).map((x) => x.v.id).sort());
    const errors = (id: string, to: object) => checkDb({ stats: {}, maps: {}, events: {} }, { ...scenes, [id]: T.move(scenes[id], to) }).filter((x: Any) => !x.soft && x.where === 'TUT/' + id && /장면은|옮길 수 없는/.test(x.text));
    for (const x of movable) {
      const id = x.v.id.slice(4), { range } = P.placeOf(x.v, real);
      expect([id, errors(id, { day: range.to })]).toEqual([id, []]);
      if (range.to < T.LAST_DAY) expect([id, errors(id, { day: range.to + 1 }).length > 0]).toEqual([id, true]);
      expect(T.check(scenes[id], { day: range.to + 1 }, P.placeOf(x.v, real))).toBe(P.OUT_OF_RANGE);
    }
    // 못 옮기는 고정형 · 종속형 장면은 저장 검사도 막는다
    for (const x of real) {
      const id = x.v.id.slice(4), p = P.placeOf(x.v, real);
      if (!rowOf(x.v.id) || p.type === 'free') continue;
      expect([id, errors(id, { day: scenes[id].day + 1 }).length > 0]).toEqual([id, true]);
    }
  });
});

describe('지시서의 검수 시나리오', () => {
  it('1. 메인을 옮기면 새로 고쳐도 날과 메인이 남는다', () => {
    const v = own('a'), row = moveIn([item(v, { day: 2, spot: 'noon' })], v, { day: 2, spot: 'noon' }, { day: 30 });
    const back = JSON.parse(JSON.stringify(row));
    expect(T.timing(v, back, '')).toMatchObject({ how: 'main', day: 30 });
    expect(P.placeOf(v, [item(v, back)])).toMatchObject({ type: 'free', sub: '메인' });
  });
  it('2. 허용 범위의 끝날은 되고 다음 날은 막힌다', () => {
    const x = real.find((y) => y.v.id === 'TUT/w02.lyrics')!, p = P.placeOf(x.v, real), row = scenes['w02.lyrics'];
    expect(p.range).toEqual({ from: 7, to: 55 });
    expect(T.check(row, { day: 53 }, p)).toBe('');
    expect(T.check(row, { day: 56 }, p)).toBe('설정된 기간 안에서만 옮길 수 있어요.');
    expect(moveIn(real, x.v, row, { day: 56 })).toBe(row);
  });
  it('3. 친밀도 조건은 그대로, 날짜만 바뀐다', () => {
    const cond = { all: [{ stat: 'chemi', who: 'T01', min: 60 }] }, v: Any = own('c', [], { cond }), row = { day: 2, spot: 'night', extra: 1 };
    const next = moveIn([item(v, row)], v, row, { day: 9 });
    expect(next).toEqual({ ...row, day: 9 });
    expect(v.cond).toBe(cond);
  });
  it('4. 생일 · 월말 평가는 끌어도 상세에서 고쳐도 막힌다', () => {
    for (const id of ['INC/birthday', 'EVAL/month1']) {
      const p = realOf(id);
      for (const to of [{ day: 40 }, { minute: 600 }, { spot: 'noon' }, { until: 60 }]) expect(T.check(undefined, to, p)).toBe(P.TIPS.fixed);
      expect(p.rule).toBeTruthy();
    }
  });
  it('5. A → B → C는 함께 움직이고 따로 못 옮긴다', () => {
    const a = own('a', [askGo('e.b')]), b = own('b', [{ c: 'if', arms: [{ id: 'x', go: 'e.c' }] }], { when: '바로 이어서 나와요' }), c = own('c', [], { when: '바로 이어서 나와요' });
    const at = (day: number) => [item(a, { day, spot: 'noon' }), item(b), item(c)];
    expect(P.followers('e.a', at(3))).toEqual(['e.b', 'e.c']);
    expect([P.dayFrom(b, at(3)), P.dayFrom(c, at(3)), P.dayFrom(c, at(20))]).toEqual([3, 3, 20]);
    expect(P.placeOf(b, at(3))).toMatchObject({ type: 'chain', sub: '선택 연계', from: { id: 'e.a', name: 'a' } });
    expect(P.placeOf(c, at(3))).toMatchObject({ type: 'chain', from: { id: 'e.b' } });
    for (const v of [b, c]) expect(T.check(undefined, { day: 5 }, P.placeOf(v, at(3)))).toBe(P.TIPS.chain);
    // 고정형에 이어진 것도 못 옮긴다
    const fixed = [item({ id: 'INC/birthday', area: '돌발', kind: 'LINK', title: '생일', when: '생일 아침' }), item({ id: 'TREND/b', area: 'PULSE', kind: '알림', title: 't', when: '그 일이 있은 날', cond: { all: [{ from: { ev: 'INC/birthday' } }] } })];
    expect(T.check(undefined, { day: 5 }, P.placeOf(fixed[1]!.v, fixed))).toBe(P.TIPS.chain);
  });
  it('놓여 있으면서 이어서도 나오는 것과 서로 부르는 것은 검토 목록에', () => {
    const a = own('a', [askGo('e.b')]), b = own('b');
    const both = [item(a, { day: 1, spot: 'noon' }), item(b, { day: 2, spot: 'noon' })];
    expect(P.placeOf(b, both)).toMatchObject({ type: 'free' });
    expect(P.reviews(both)).toEqual([{ id: 'e.b', text: expect.stringContaining('이어서도') }]);
    const x = own('x', [askGo('e.y')], { when: '바로 이어서 나와요' }), y = own('y', [askGo('e.x')], { when: '바로 이어서 나와요' });
    const loop = [item(x), item(y)];
    expect(P.reviews(loop).map((r: Any) => r.id)).toEqual(['e.x', 'e.y']);
    expect([P.dayFrom(x, loop), P.followers('e.x', loop)]).toEqual([null, ['e.y']]);
  });
  it('7. 독립형과 기간을 함께 거르면 둘 다 맞는 것만', () => {
    const got = real.filter((x) => P.placeOf(x.v, real).type === 'free' && x.t.how === 'period');
    expect(got.length).toBeGreaterThan(0);
    for (const x of got) expect(P.placeOf(x.v, real)).toMatchObject({ type: 'free', sub: '기간' });
  });
  it('8. 저장이 안 되면 앞 이벤트도 후속도 그대로', () => {
    const a = own('a', [askGo('e.b')]), b = own('b', [], { when: '바로 이어서 나와요' }), rows: Any = { 'e.a': { day: 1, spot: 'noon' } };
    const all = () => [item(a, rows['e.a']), item(b)];
    // 후속의 날은 저장하지 않으니 바뀌는 행은 앞 이벤트 하나뿐이다. 막히면 그 행도 그대로
    rows['e.a'] = moveIn(all(), a, rows['e.a'], { day: 800 });
    expect([rows, P.dayFrom(b, all())]).toEqual([{ 'e.a': { day: 1, spot: 'noon' } }, 1]);
    rows['e.a'] = moveIn(all(), a, rows['e.a'], { day: 9 });
    expect([Object.keys(rows), P.dayFrom(b, all())]).toEqual([['e.a'], 9]);
  });
});

describe('6. 플레이에서는 고른 답의 후속만', () => {
  const was = structuredClone(DB.events);
  afterAll(() => { Object.keys(DB.events).forEach((k) => delete DB.events[k]); Object.assign(DB.events, was); });
  it('두 답의 후속 가운데 하나', () => {
    const ev = (cmds: Any[], kind = '장면'): EventDef => ({ title: 't', kind: kind as EventDef['kind'], cmds });
    DB.events['e.a'] = ev([{ c: 'say', who: 'T01', text: '하나' }, askGo('e.p', 'e.q')]);
    DB.events['e.p'] = ev([{ c: 'say', who: 'T01', text: 'p' }], 'PULSE');
    DB.events['e.q'] = ev([{ c: 'say', who: 'T01', text: 'q' }], 'PULSE');
    const s = monday();
    eventStart(s, R, 'e.a');
    expect(eventChoose(s, R, 'e.a', 'o1')).toBe(true);
    eventDone(s, R, 'e.a');
    expect(s.story!.due).toEqual(['e.q']);
    expect(dueScenes(s)).toEqual([]);
  });
});
