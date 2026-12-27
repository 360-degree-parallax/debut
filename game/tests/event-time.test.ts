// 이벤트 툴의 시간 셈(tools/event-tool/app/time.mjs). 시각은 게임 코드 · 저장 검사의 값과 견준다.
import { describe, expect, it } from 'vitest';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as T from '../tools/event-tool/app/time.mjs';
import rules from '../config/rules.json';
import eventRun from '../src/core/event-run.ts?raw';
import checkDb from '../tools/event-tool/check-db.mjs?raw';

const own = (id: string, more: object = {}) => ({ id: 'e.' + id, own: true, area: '본편', kind: '장면', title: id, who: ['T01'], when: '', pages: [{ list: [] }], ...more });
const ask = [{ list: [{ c: 'ask', opts: [{ id: 'a', label: '네', list: [] }] }] }];
const item = (v: any, row?: object, lock = '') => ({ v, t: T.timing(v, row, lock) });

describe('게임 값과 같은 시각', () => {
  it('AT은 event-run.ts의 AT', () => {
    const src = /const AT: Record<Spot, number> = \{([^}]*)\}/.exec(eventRun)![1]!;
    expect(T.AT).toEqual(Object.fromEntries([...src.matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], +m[2]!])));
    expect(T.AT.morning).toBe(rules.time.dayStartMinute.value);
  });
  it('HOURS는 check-db.mjs의 HOURS', () => {
    const src = /const HOURS = \{(.*)\};/.exec(checkDb)![1]!;
    expect(T.HOURS).toEqual(Object.fromEntries([...src.matchAll(/(\w+): \['[^']*', '([\d:]+)', '([\d:]+)'\]/g)].map((m) => [m[1], [m[2], m[3]]])));
  });
  it('CLOCK은 app의 처음 값이고 모두 저장할 수 있다', () => {
    for (const [spot, time] of Object.entries(T.CLOCK)) expect(T.offHours({ spot, time })).toBe('');
    for (const [spot, time] of Object.entries(T.CLOCK)) expect(T.toMinute(time)).toBe(T.AT[spot]);
    expect(T.LAST_DAY).toBe(108 * 7 - 1);
  });
});

describe('channelOf', () => {
  it('받는 방법이 먼저이고 돌발은 돌발', () => {
    const ch = (area: string, kind: string, more = {}) => T.channelOf({ area, kind, id: 'x', ...more });
    expect(ch('돌발', 'LINK')).toBe('돌발');
    expect(ch('돌발', 'LINK', { own: true })).toBe('LINK');
    expect(ch('본편', '단톡')).toBe('LINK');
    expect(ch('PULSE', '메일')).toBe('POST');
    expect(ch('본편', '장면')).toBe('본편');
    expect(ch('관계', '장면')).toBe('서브');
    expect(ch('업무', '업무')).toBe('활동');
    expect(ch('PULSE', '알림')).toBe('PULSE');
    for (const c of [ch('결산', '결과'), ch('활동', '장면')]) expect(T.CHANNELS).toContain(c);
  });
});

describe('timing', () => {
  it('새 이벤트의 갈래', () => {
    expect(T.timing(own('a'), { day: 3, spot: 'noon' }, '')).toMatchObject({ how: 'main', day: 3, until: 3, minute: null, from: 'spot', send: false, edit: true });
    expect(T.timing(own('a', { kind: 'LINK' }), { day: 3, until: 9, spot: 'noon', time: '12:07' }, '')).toMatchObject({ how: 'period', until: 9, minute: 727, from: 'time', send: true });
    expect(T.timing(own('a'), { spot: 'night' }, '')).toMatchObject({ how: 'cond', day: null, until: null });
    expect(T.timing(own('a', { when: '바로 이어서 나와요' }), undefined, '').how).toBe('chain');
    expect(T.timing(own('a', { when: '아직 안 놓음' }), undefined, '').how).toBe('none');
  });
  it('있던 것: 글에 적힌 시각은 옮기지 못하고, 잠긴 장면은 까닭을 돌려준다', () => {
    const v = { id: 'LINK/x', area: 'LINK', kind: 'LINK', when: '5주 월~목 18:00', day: [28, 31] };
    expect(T.timing(v, undefined, '못 옮겨요.')).toMatchObject({ how: 'period', minute: 1080, from: 'text', edit: false, why: '못 옮겨요.' });
    expect(T.timing({ ...v, day: [60, null] }, undefined, 'x')).toMatchObject({ day: 60, until: null });
    expect(T.timing({ ...v, when: '1시간 안에 답', day: undefined }, undefined, '')).toMatchObject({ how: 'cond', minute: null, from: null, edit: false });
    expect(T.timing({ id: 'TUT/d1.door', area: '본편', kind: '장면' }, { day: 0, spot: 'morning' }, '잠겼어요.')).toMatchObject({ edit: false, why: '잠겼어요.' });
  });
});

describe('move', () => {
  it('기간 길이 · 분 · 모르는 칸을 지키고 원래 행은 그대로', () => {
    const row = { day: 3, until: 9, spot: 'noon', time: '12:07', order: 5, map: '본편', extra: 1 };
    expect(T.move(row, { day: 100 })).toEqual({ ...row, day: 100, until: 106 });
    expect(row.day).toBe(3);
  });
  it('끝나는 날과 메인 · 기간 · 조건 오가기', () => {
    expect(T.move({ day: 3, spot: 'night' }, { until: 6 })).toMatchObject({ day: 3, until: 6 });
    expect(T.move({ day: 3, until: 6, spot: 'night' }, { until: null })).not.toHaveProperty('until');
    expect(T.move({ day: 3, until: 6, spot: 'night' }, { until: 3 })).not.toHaveProperty('until');
    expect(T.move({ day: 3, until: 6, spot: 'night' }, { day: null })).toEqual({ spot: 'night' });
    expect(T.move({ spot: 'night' }, { day: 8 })).toEqual({ day: 8, spot: 'night' });
    expect(T.move(undefined, { day: 8, minute: 547 })).toEqual({ day: 8, spot: 'morning', time: '09:07' });
  });
  it('분을 바꾸면 칸이 따라가고, 지금 칸에 들어가면 그대로', () => {
    expect(T.move({ day: 1, spot: 'noon' }, { minute: 867 })).toMatchObject({ spot: 'noon', time: '14:27' });
    expect(T.move({ day: 1, spot: 'noon' }, { minute: 1210 })).toMatchObject({ spot: 'night', time: '20:10' });
    expect(T.move({ day: 1, spot: 'morning', time: '09:07' }, { minute: 547 })).toMatchObject({ spot: 'morning', time: '09:07' });
    expect(T.move({ day: 1, spot: 'side' }, { minute: 1200 }).spot).toBe('side');
  });
  it('시간대만 바꾸면 분을 지키고 알린다', () => {
    const next = T.move({ day: 1, spot: 'noon', time: '12:07' }, { spot: 'night' });
    expect(next).toMatchObject({ spot: 'night', time: '12:07' });
    expect(T.check({ day: 1, spot: 'noon', time: '12:07' }, { spot: 'night' })).toBe('');
    expect(T.offHours(next)).toContain('18:00~23:59');
    expect(T.move({ day: 1, spot: 'noon' }, { spot: 'night' })).not.toHaveProperty('time');
  });
  it('일요일에서 월요일, 12주 뒤, 108주 끝', () => {
    expect(T.move({ day: 6, spot: 'night' }, { day: 7 }).day).toBe(7);
    expect(T.check({ day: 83, spot: 'night' }, { day: 84 })).toBe('');
    expect(T.check({ day: 0, spot: 'night' }, { day: 755 })).toBe('');
    expect(T.check({ day: 0, spot: 'night' }, { day: 756 })).toContain('108주');
    expect(T.check({ day: 0, spot: 'night' }, { day: -1 })).toContain('108주');
    expect(T.check({ day: 700, until: 706, spot: 'night' }, { day: 752 })).toContain('끝나는 날이 108주');
    expect(T.check({ day: 9, spot: 'night' }, { until: 8 })).toContain('시작보다');
    expect(T.check({ spot: 'night' }, { until: 8 })).toContain('시작하는 날');
  });
  it('23:55와 자정 넘기기', () => {
    expect(T.move({ day: 6, spot: 'night' }, { minute: 1435 })).toMatchObject({ day: 6, time: '23:55' });
    expect(T.move({ day: 6, until: 8, spot: 'night' }, { minute: 1445 })).toMatchObject({ day: 7, until: 9, time: '00:05', spot: 'morning' });
    expect(T.check({ day: 6, spot: 'night' }, { minute: 1445 })).toContain('06:00');
    expect(T.move({ day: 6, spot: 'night' }, { minute: -5 })).toMatchObject({ day: 5, time: '23:55' });
  });
  it('주말', () => {
    expect(T.check({ day: 1, spot: 'noon' }, { day: 5 })).toContain('주말');
    expect(T.check({ day: 5, spot: 'morning' }, { minute: 840 })).toContain('주말');
    expect(T.check({ day: 5, spot: 'morning' }, { minute: 1140 })).toBe('');
  });
});

describe('주간표 · 하루', () => {
  const items = [
    item(own('main'), { day: 8, spot: 'noon' }),
    item(own('band'), { day: 6, until: 9, spot: 'night' }),
    item(own('long'), { day: 0, until: 30, spot: 'night' }),
    item(own('cond'), { spot: 'night' }),
    item(own('late'), { day: 100, spot: 'night' }),
    item(own('none', { when: '아직 안 놓음' })),
  ];
  const ids = (l: any[]) => l.map((x) => x.v.id.slice(2));
  it('카드 · 띠 · 그 밖', () => {
    const w = T.inWeek(items, 2);
    expect([ids(w.cards), ids(w.bands), ids(w.open)]).toEqual([['main'], ['band'], ['long', 'cond']]);
    expect(ids(T.onDay(items, 10).bands)).toEqual([]);
    expect(ids(T.onDay(items, 100).cards)).toEqual(['late']);
  });
  it('읽는 시간은 글자 수로', () => {
    const v = own('t', { pages: [{ list: [{ c: 'say', text: '가'.repeat(900) }, { c: 'ask', opts: [{ label: '네', list: [{ c: 'say', text: '나'.repeat(200) }] }, { label: '아니', list: [] }] }] }] });
    expect(T.load([item(v, { day: 1, spot: 'noon' })])).toEqual({ count: 1, must: 1, answers: 1, minutes: 3 });
  });
});

describe('clashes', () => {
  const link = (id: string, who: string, more: object = {}) => own(id, { kind: 'LINK', who: [who], pages: ask, ...more });
  const at = { day: 2, spot: 'noon', time: '12:00' };
  it('같은 방의 답할 LINK만. 다른 방 · PULSE는 아니다', () => {
    const found = T.clashes([item(link('a', 'T01'), at), item(link('b', 'T01'), at), item(link('c', 'T02'), at), item(own('p', { kind: 'PULSE' }), at), item(own('q', { kind: 'PULSE' }), at)]);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ level: 'warn', kind: 'room', ids: ['e.a', 'e.b'], day: 2 });
  });
  it('반대 답이 조건이면 빼고, 조건이 있으면 함께 나오면', () => {
    const c = (ans: string) => ({ cond: { all: [{ ev: 'e.z', ans }] } });
    expect(T.clashes([item(link('a', 'T01', c('x')), at), item(link('b', 'T01', c('y')), at)])).toEqual([]);
    const [found] = T.clashes([item(link('a', 'T01', c('x')), at), item(link('b', 'T01'), at)]);
    expect(found.level).toBe('info');
    expect(found.text).toContain('함께 나오면');
  });
  it('같은 시간대 같은 멤버의 장면은 새 것이 있을 때만, 차례로 나온다고 알린다', () => {
    const scene = (id: string) => ({ id: 'TUT/' + id, area: '본편', kind: '장면', title: id, who: ['T01'] });
    const row = { day: 2, spot: 'noon' };
    expect(T.clashes([item(scene('a'), row), item(scene('b'), row)])).toEqual([]);
    expect(T.clashes([item(scene('a'), row), item(own('b'), row)])[0]).toMatchObject({ level: 'info', kind: 'member' });
  });
  it('순서 역전과 주말에 이르게 감', () => {
    const later = own('b', { who: [], cond: { all: [{ ev: 'e.a' }] } });
    expect(T.clashes([item(own('a'), { day: 9, spot: 'noon' }), item(later, { day: 2, spot: 'noon' })])[0]).toMatchObject({ level: 'warn', kind: 'order', ids: ['e.a', 'e.b'], day: 2 });
    expect(T.clashes([item(link('s', 'T01'), { day: 5, spot: 'morning', time: '11:00' })])[0]).toMatchObject({ kind: 'early' });
  });
  it('답할 것이 몰림', () => {
    const many = Array.from({ length: T.BUSY_ANSWERS + 1 }, (_, i) => item(link('m' + i, 'x' + i, { pages: ask }), at));
    expect(T.clashes(many).filter((x: any) => x.kind === 'busy')).toHaveLength(1);
  });
});

describe('explain', () => {
  const text = (v: any, row?: object, near: any[] = []) => T.explain(v, T.timing(v, row, ''), near).map((x: any) => x.k + ' ' + x.text).join('\n');
  it('장면은 단계 진입, 연락은 지나면 도착', () => {
    expect(text(own('a'), { day: 16, spot: 'noon', time: '14:30' })).toContain('예정 3주 수 점심 · 단계 진입 · 표시 14:30');
    const send = text(own('b', { kind: 'LINK' }), { day: 16, spot: 'noon', time: '14:30' });
    expect(send).toContain('14:30이 지나면');
    expect(send).toContain('마감 그날 못 가면 다음 날');
    expect(send).toContain('주의 밤 단계와 주말');
  });
  it('글에서 읽은 시각은 따로 말한다', () => {
    expect(text({ id: 'LINK/x', area: 'LINK', kind: 'LINK', when: '다음 날 08:00' })).toContain('글에 적힌 시각 08:00');
  });
});

it('2,700개를 한 주로 거르는 데 몇 ms', () => {
  const items = Array.from({ length: 2700 }, (_, i) => item(own('n' + i), i % 3 ? { day: i % 756, spot: 'noon' } : { spot: 'night' }));
  const from = performance.now();
  for (let w = 1; w <= 20; w++) T.inWeek(items, w);
  expect((performance.now() - from) / 20).toBeLessThan(20);
});

describe('갈림 · 조사', () => {
  const at = { day: 2, spot: 'morning', time: '08:30' };
  const scene = (id: string, title: string, cond?: object) => item({ id: 'TUT/' + id, area: '본편', kind: '장면', title, who: [], cond }, at);
  const after = { from: { ev: 'TUT/q', ans: 'time' } };
  it('안 봤을 때의 대신 장면 · 다른 답은 갈림', () => {
    const a = scene('a', '뒤요', after), b = scene('b', '뒤요 · 방이 찬 날', { all: [after, { from: { ev: 'TUT/a' }, not: true }] });
    expect(T.forks([a, b])).toMatchObject([{ kind: 'fork', ids: ['TUT/a', 'TUT/b'] }]);
    expect(T.forks([scene('c', '가', { from: { ev: 'TUT/q', ans: 'x' } }), scene('d', '나', { from: { ev: 'TUT/q', ans: 'y' } })])[0].kind).toBe('fork');
    expect(T.clashes([a, b])).toEqual([]);
  });
  it('이름이 같은데 알 수 없으면 확인 필요, 아니면 아무것도', () => {
    expect(T.forks([scene('a', '같은 이름'), scene('b', '같은 이름')])[0].kind).toBe('check');
    expect(T.forks([scene('a', '하나'), scene('b', '둘')])).toEqual([]);
  });
  it('받침에 맞는 조사', () => {
    expect([T.josa('약속', '이', '가'), T.josa('연락', '은', '는'), T.josa('뒤요', '이', '가'), T.josa('DAY 3', '이', '가'), T.josa('전화(1)', '이', '가')]).toEqual(['이', '은', '가', '이', '이']);
  });
});

describe('타임라인', () => {
  const it0 = (title: string, m: number, t: object = {}) => ({ e: { v: { title }, t: { send: false, spot: 'noon', ...t } }, m });
  it('예상 차례: 장면은 시간대에 들어갈 때, 연락은 시각이 지난 뒤', () => {
    const list = T.expected([it0('연락', 700, { send: true }), it0('늦게 적은 장면', 780), it0('밤 장면', 1140, { spot: 'night' }), it0('이른 연락', 500, { send: true })]);
    expect(list.map((x: any) => [x.e.v.title, x.when])).toEqual([['이른 연락', 500], ['늦게 적은 장면', 660], ['연락', 700], ['밤 장면', 1080]]);
  });
  it('겹치면 아래 칸, 넘치면 개수로 묶음', () => {
    const list = ['a', 'b', 'c', 'd', 'e'].map((n) => it0(n, 600)).concat(it0('f', 900));
    expect(T.stack(list, (m: number) => m, 100)).toBe(5);
    const { shown, groups } = T.bundle(list, 100, 3);
    expect(shown.map((x: any) => x.e.v.title)).toEqual(['a', 'b', 'f']);
    expect(groups.map((g: any) => g.list.length)).toEqual([3]);
  });
});
