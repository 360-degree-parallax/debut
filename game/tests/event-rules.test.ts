// 본편 장면의 자리 · 순서 · 시각 · 답을 지키는 규칙(옛 배치 문법에서 이어 온 것), 그리고 지금 자료를 첫날부터 8주까지 실제로 읽기.
// 규칙은 고정 자료(fixtures/event-plan.json)를 일부러 어겨 보고, 읽기는 지금의 data/event-days.json 그대로 한다(pinPlan을 쓰지 않는다).
import art from '../data/dialogue-art.json';
import vnArt from '../data/vn-art.json';
import { expect, it } from 'vitest';
// @ts-ignore 툴과 함께 쓰는 규칙
import { AFTER, check, LOCK, SCENES } from '../tools/event-tool/check-db.mjs';
import db from '../data/event-db.json';
import days from '../data/event-days.json';
import plan from './fixtures/event-plan.json';
import catalog from '../../04-scenario/event-types.json';
import bond from '../../04-scenario/bond-plan.json';
import tutorial from '../data/tutorial-scenes.json';
import bonds from '../data/bond-scenes.json';
import incidents from '../data/incidents.json';
import { lineText } from '../src/core/event-edits';
import { APT_NAME, SKILL_NAME } from '../src/core/manager';
import { deserialize, serialize } from '../src/core/save';
import { sceneScript, tutPick, tutScene, tutSeen } from '../src/core/tutscene';
import { WEEK1_FLAG, WEEK4_FLAG, WEEK8_FLAG } from '../src/core/weekly-prologue';
import { act, monday, R } from './week1';

type Any = any;
const table = days.scenes as Record<string, Any>, base = plan.scenes as Record<string, Any>, edits = db.lines as Record<string, Any[]>, made = db.events as Record<string, Any>;
const empty = { stats: {}, maps: {}, events: {} };
/** 고정 배치에서 이 줄들만 바꿨을 때의 문제 */
const move = (rows: Record<string, Any>, more: Any = {}): string[] => {
  const next = structuredClone(base);
  for (const [id, r] of Object.entries(rows)) next[id] = { ...next[id], ...r };
  return check({ ...empty, ...more }, next).map((x: Any) => `${x.where} ${x.text}`);
};
const first = (rows: Record<string, Any>) => move(rows)[0] ?? '';

it('고정 배치와 지금 자료는 규칙에 맞고, 본편 장면의 줄이 하나도 빠지지 않았다', () => {
  expect(move({})).toEqual([]);
  expect(check(db, table).filter((x: Any) => !x.soft)).toEqual([]);
  // 있던 장면은 뺄 수 없다. 새 본편 장면은 check-db.mjs의 HOME에도 적어야 자리를 지킨다
  expect(Object.keys(table).filter((id) => !id.startsWith('e.')).sort()).toEqual([...SCENES].sort());
});

it('게임 코드가 묶어 둔 장면은 날 · 시간대 · 보내는 방식을 바꿀 수 없고 조건도 못 건다', () => {
  const locked = SCENES.filter((id: string) => LOCK[id]);
  for (const id of locked) {
    const r = base[id];
    for (const next of [{ day: r.day + 1 }, { spot: r.spot === 'night' ? 'morning' : 'night' }, { until: r.day + 9 }]) expect(move({ [id]: next }).join('\n'), id).toContain(`TUT/${id} 옮길 수 없는 장면이에요. ${LOCK[id]}`);
  }
  for (const id of ['d1.pro-a', 'd1.meet', 'w1.first', 'd1.dm', 'w05.side-train', 'd5.office', 'd6.pick', 'd7.exit', 'd3.front', 'w02.link', 'd4.junhee-c', 'd2.junhee', 'w8.pay', 'w09.link']) expect(LOCK[id], id).toBeTruthy();
  for (const id of ['w1.fall', 'w2.brow', 'w02.lesson', 'd1.greet', 'd2.doha', 'w09', 'w10']) expect(LOCK[id], id).toBeUndefined();
  expect(move({ 'd5.held': { send: false } })[0]).toContain('보낼지는 바꿀 수 없어요');
  const cond = { stat: 'chemi', who: 'T01', min: 1 };
  expect(move({}, { marks: { 'TUT/d1.meet#main': { if: cond } } })[0]).toContain('조건을 걸 수 없는');
  expect(move({}, { marks: { 'TUT/w2.brow#main': { if: cond }, 'TUT/d1.meet#main': { fx: { '': [] } } } })).toEqual([]);
  // 시각만 고치는 것은 막지 않는다
  expect(move({ 'd2.junhee': { time: '18:30' } })).toEqual([]);
});

it('시간대마다 적을 수 있는 시각이 정해져 있다', () => {
  const HOURS = { morning: ['06:00', '11:59'], start: ['08:00', '10:59'], noon: ['11:00', '14:59'], end: ['15:00', '18:00'], night: ['18:00', '23:59'], side: ['18:00', '23:59'] };
  const before: Any = { '00:00': 1, '05:59': '06:00', '07:59': '08:00', '10:59': '11:00', '14:59': '15:00', '17:59': '18:00' };
  const after: Any = { '11:59': '12:00', '10:59': '11:00', '14:59': '15:00', '17:59': '18:00', '18:00': '18:01' };
  for (const [spot, [from, to]] of Object.entries(HOURS)) {
    const at = (time: string) => check(empty, { 'e.x': { day: 8, spot, time } }).map((x: Any) => x.text).join('\n');
    const out = [...Object.keys(before).filter((k) => before[k] === from), ...(from === '06:00' ? ['05:59'] : []), ...(after[to!] ? [after[to!]] : [])];
    for (const t of [from!, to!]) expect(at(t), `${spot} ${t}`).not.toContain('사이로');
    expect(out.length, spot).toBeGreaterThan(0);
    for (const t of out) expect(at(t), `${spot} ${t}`).toContain(`${from}~${to} 사이로`);
  }
});

it('나올 수 없는 자리: 주말의 연습 시간 · 첫 주와 그 뒤의 경계 · 밤의 외부 이야기 · 제목', () => {
  expect(first({ 'w02.lyrics': { day: 12 } })).toContain('주말에는 연습이 없어서');
  expect(check(empty, { 'e.x': { day: 13, spot: 'start' } }).map((x: Any) => x.text).join()).toContain('주말에는');
  expect(first({ 'w02.lyrics': { day: 3 } })).toContain('2~8주 장면은');
  expect(first({ 'w02.lyrics': { day: 56 } })).toContain('2~8주 장면은');
  expect(first({ 'w1.fall': { day: 8 } })).toContain('첫 주 안에서만');
  expect(first({ 'b.mirror': { day: 4 } })).toContain('월~목');
  expect(first({ w09: { day: 30 } })).toContain('9주 뒤');
  expect(first({ 'w02.lyrics': { spot: 'side', time: '20:00' } })).toContain('놓을 수 없어요');
  expect(first({ 'w02.side-lost': { spot: 'night' } })).toContain('「밤의 외부 이야기」에만');
  expect(first({ 'w2.brow': { title: undefined } })).toContain('제목과 시각');
  expect(first({ 'w02.lyrics': { time: undefined } })).toContain('제목과 시각');
  expect(move({ 'w02.lyrics': { day: 11, spot: 'morning', time: '09:00', title: '옮긴 제목' } })).toEqual([]);
});

it('앞뒤가 정해진 장면은 순서를 뒤집을 수 없다', () => {
  for (const [id, before] of Object.entries(AFTER as Record<string, string[]>)) for (const b of before) {
    const swapped = { [id]: { day: base[b].day, spot: base[b].spot, order: 1 }, [b]: { order: 2 } };
    expect(move(swapped).join('\n'), `${b} → ${id}`).toContain('다음에 나와야 해요');
  }
});

it('같은 날 같은 시간대에서는 시각이 순서를 거스르지 않는다', () => {
  expect(first({ 'd1.name': { time: '13:20' } })).toBe('TUT/d1.named 앞에 나오는 「이번에는 돈을 좀 썼어」(13:20)보다 이른 시각이에요. 시각이나 순서를 바꿔 주세요.');
  expect(move({ 'd1.name': { time: '13:20' }, 'd1.named': { time: '13:20' } })).toEqual([]);
  const late = { title: '새 이벤트', kind: '장면', cmds: [{ c: 'say', who: '', text: '글' }] };
  expect(move({ 'e.x': { day: 0, spot: 'noon', time: '14:00', order: 1 } }, { events: { 'e.x': late } })[0]).toContain('이른 시각');
});

const say = { c: 'say', who: '', text: '글' };
const opt = (i: number, more: Any = {}) => ({ id: 'o' + i, label: '답' + i, ...more });
const made1 = (...cmds: Any[]) => check({ ...empty, events: { 'e.a': { title: '새', kind: '장면', cmds } } }, { 'e.a': { spot: 'night' } }).map((x: Any) => x.text).join('\n');
const fxOf = (...fx: [string, string, number, string?][]) => made1(say, { c: 'ask', opts: [opt(0, { fx: fx.map(([stat, who, a, op = '+']) => ({ stat, who, op, a })) }), opt(1)] });

it('답은 네 개까지이고, 답보다 글이 먼저 나온다', () => {
  expect(made1(say, { c: 'ask', opts: [0, 1, 2, 3].map((i) => opt(i)) })).toBe('');
  expect(made1(say, { c: 'ask', opts: [0, 1, 2, 3, 4].map((i) => opt(i)) })).toContain('네 개까지');
  expect(made1({ c: 'ask', opts: [opt(0), opt(1)] }, say)).toContain('답보다 먼저');
});

it('답에 더하는 지표는 한 번에 20까지, 매니저 기술은 +1~+5이고 같은 지표를 두 번 적지 않는다', () => {
  for (const [stat, who] of [['chemi', 'T01'], ['rapport', 'T02'], ['guard', 'T03'], ['stamina', 'T20'], ['mental', 'T01'], ['motivation', 'T01'], ['popularity', 'team'], ['fandom', 'team'], ['opinion', 'team']] as const) {
    for (const a of [20, -20]) expect(fxOf([stat, who, a]), `${stat} ${a}`).toBe('');
    for (const a of [21, -21, 0]) expect(fxOf([stat, who, a]), `${stat} ${a}`).toContain('1부터 20까지');
    expect(fxOf([stat, who, 1], [stat, who, 1, '-']), stat).toContain('두 번');
  }
  for (const stat of Object.keys(SKILL_NAME)) {
    expect(fxOf([stat, 'manager', 5]), stat).toBe('');
    for (const bad of [fxOf([stat, 'manager', 6]), fxOf([stat, 'manager', 0]), fxOf([stat, 'manager', 1, '-'])]) expect(bad, stat).toContain('+1부터 +5까지');
  }
  for (const stat of Object.keys(APT_NAME)) expect(fxOf([stat, 'manager', 6]), stat).toBe('');
});

it('본편의 답은 빼거나 늘릴 수 없고, 줄의 조건과 그날 기록 줄은 그대로다', () => {
  const line = (at: string, add: string[]) => check({ ...empty, lines: { 'd1.greet': [{ at, add }] } }, base).map((x: Any) => x.text).join('\n');
  expect(line('▸ 좋아', ['▸ 그래'])).toBe('');
  expect(line('▸ 좋아', ['▸ 그래 {표승재::호감도+1}'])).toContain('{ }를 넣을 수 없어요');
  for (const add of [[], ['좋아'], ['▸ 가', '▸ 나']]) expect(line('▸ 좋아', add)).toContain('답은 빼거나');
  expect(line('표승재　안녕', ['▸ 답'])).toContain('답은 빼거나');
  expect(line('표승재　안녕', [])).toBe('');
  expect(line('〔ans:front〕표승재　안녕', ['〔ans:front〕표승재　또 봐요', '넣은 줄'])).toBe('');
  expect(line('〔ans:front〕표승재　안녕', ['〔ans:time〕표승재　또 봐요'])).toContain('조건은 바꿀 수 없어요');
  for (const at of ['(오늘 기록)', '〔ans:front〕(오늘 기록)']) expect(line(at, ['글'])).toContain('그날 기록');
});

const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name);
it('지금 자료: 고친 장면에 글이 남아 있고, 새 장면의 배경 그림이 있다', async () => {
  const { existsSync } = await load('node:fs');
  for (const [id, list] of Object.entries(edits)) {
    const s = monday(), sc = tutScene(id)!;
    Object.assign(s.opening!.t4!.flags!, { [WEEK1_FLAG]: '1', [WEEK4_FLAG]: '1', [WEEK8_FLAG]: '1' });
    s.day = table[id]?.day ?? 0; s.phase = 'night';
    const v = sceneScript(s, sc);
    expect(v.lines.map(lineText).filter((t) => t.trim()), id).not.toEqual([]);
  }
  for (const [id, e] of Object.entries(made)) if (e.art) { const bg = (art.backgrounds as Any)[(vnArt.scenes as Any)[e.art]?.bg]; expect(!!bg && existsSync(new URL(`../public/${bg.asset}`, import.meta.url)), `${id} ${e.art}`).toBe(true); } // art = vn-art.json의 장면 이름
});

// ── 지금 배치를 첫날부터 8주까지 실제로 읽는다 ──
const RANK = ['morning', 'start', 'noon', 'end', 'night', 'side'];
/** 답에 따라 갈리거나 LINK로 오거나 화면이 따로 있는 장면 */
const loose = (id: string) => /^(d1\.(pro|door|call|meet|name)|d3\.(time|front|none)|d4\.(junhee|first)|d5\.|d6\.|d7\.|w02\.(link|side)|w05\.side|w06\.side|w07\.side|w08\.link|w03\.side|w08\.side-receipt|final\.)/.test(id);
/** 표에 적힌 그날의 순서 */
const onDay = (d: number) => Object.entries(table).map(([id, r], i) => ({ id, r, order: r.order ?? (i + 1) * 10 }))
  .filter((x) => x.r.day === d && !x.r.send && !x.id.startsWith('e.')).sort((a, b) => RANK.indexOf(a.r.spot) - RANK.indexOf(b.r.spot) || a.order - b.order).map((x) => x.id);

it.each([0, 1])('지금 배치대로 8주를 읽는다(고르는 답 %i)', (pick) => {
  let s = monday(11);
  s.day = 0;
  const all: string[] = [];
  for (let d = 0; d < 56; d++) {
    const got: string[] = [];
    for (const slot of ['morning', 'night'] as const) {
      s.day = d; s.phase = slot; s.incidents = []; s.queue = [];
      for (let v = tutPick(s, R, slot); v; v = tutPick(s, R, slot)) {
        expect(all, v.id).not.toContain(v.id);
        if (v.fresh) act.tut.start(s, v.id);
        for (let x = tutPick(s, R, slot); x?.id === v.id && x.choice && !x.choice.picked; x = tutPick(s, R, slot)) {
          expect(act.tut.choose(s, x.id, (x.choice.options[pick] ?? x.choice.options[0]!).id), x.id).toBe(true);
          if (!x.id.startsWith('e.')) break;
        }
        expect(act.tut.done(s, v.id), v.id).toBe(true);
        got.push(v.id); all.push(v.id);
      }
    }
    expect(got.filter((x) => !loose(x) && !x.startsWith('e.')), `DAY ${d + 1}`).toEqual(onDay(d).filter((x) => !loose(x)));
    if (d % 7 === 6) s = deserialize(serialize(s));
  }
  // 날을 정하고 조건이 없는 새 장면은 모두 나온다
  for (const [id, e] of Object.entries(made)) if (e.kind === '장면' && !e.cond && table[id]?.day < 56) expect(tutSeen(s, id) || !!s.story?.seen[id] || all.includes(id), id).toBe(true);
}, 60000);

// 옛 색인 생성기가 보던 분류표와 관계 편성표의 모양
it('분류표는 12개 유형과 그 세부 유형만 쓰고, 관계 편성표와 본편 · 관계 · 돌발 이벤트가 분류돼 있다', async () => {
  const types = catalog.types as Record<string, Any>, byId = catalog.byId as Record<string, string>, plans = bond as Record<string, Any>;
  expect(Object.keys(types).sort()).toEqual('BOND CALENDAR CAREER CRISIS DAILY MAIN MANAGEMENT MILESTONE PERSONAL PROMISE TRAINING UNIT'.split(' '));
  const ok = (code: string) => { const [main = '', sub = ''] = code.split(/-(.*)/); return !!types[main] && sub in types[main].subtypes; };
  expect(Object.entries(byId).filter(([, code]) => !ok(code))).toEqual([]);
  for (const [key, x] of Object.entries(plans)) {
    if (key !== 'B16-P') expect(types.BOND.subtypes, key).toHaveProperty([x.type.replace('BOND-', '')]);
    if (x.requires) expect(plans, key).toHaveProperty([x.requires]);
  }
  // 관계 장면의 갈래: B17 · B18은 네 사람 모두, B16의 고르는 답과 이어지는 갈래 · 그림이 맞는다
  const team = ['T01', 'T02', 'T03', 'T20'], b16 = plans.B16;
  for (const key of ['B17', 'B18']) expect(Object.keys(plans[key].routes).sort(), key).toEqual(team);
  expect(Object.keys(b16.branches).sort()).toEqual(Object.keys(plans['B16-P'].choices).sort());
  const { existsSync } = await load('node:fs');
  for (const [choice, v] of Object.entries(b16.branches as Record<string, Any>)) {
    expect(v.cg, choice).toBe(choice === 'water' ? 'water' : 'drinks');
    expect(existsSync(new URL(`../public/${b16.art[v.cg]}`, import.meta.url)), b16.art[v.cg]).toBe(true);
  }
  const ids = [...tutorial.scenes.map((x) => 'TUT/' + x.id), ...bonds.scenes.map((x) => 'BOND/' + x.id), ...incidents.incidents.map((x) => 'INC/' + x.id)];
  expect(ids.filter((id) => !byId[id])).toEqual([]);
});
