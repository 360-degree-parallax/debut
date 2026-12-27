// 이벤트 배치 문법: 글 ↔ 배치 왕복 · 막아야 할 자리 · 게임 자료에 적기
import { expect, it } from 'vitest';
// @ts-ignore 문서 도구와 함께 쓰는 규칙
import { changes, edited, entries, FX, parse, patch, place, readFx, render, toLine } from '../../04-scenario/event-layout-rules.mjs';
import plan from './fixtures/event-plan.json';
import map from '../../04-scenario/event-map.json';
// @ts-ignore 글 그대로 읽기
import doc from '../../04-scenario/event-layout.txt?raw';
import week1 from '../data/week1-day.json';
import later from '../data/week2-8-day.json';
import weekly from '../data/weekly-prologue.json';
import guests from '../data/rival-week8.json';
import edits from '../data/event-edits.json';
import scenes from '../../04-scenario/event-scenes.json';
import { SKILL_NAME } from '../src/core/manager';
import { applyEdits, lineText, readLine } from '../src/core/event-edits';
import { fxText, readFx as gameFx } from '../src/core/choice-fx';

const live = entries(map.vnCalendar); // 지금 게임의 배치
const base = entries(plan.calendar); // 규칙을 볼 때 쓰는 고정 배치
const real = () => structuredClone({ week1, later, weekly, guests, edits }) as any;
const data = () => { const d = real(); for (const k of ['week1', 'later', 'weekly'] as const) Object.assign(d[k], structuredClone(plan[k])); for (const g of d.guests) if (g.id in plan.guests) g.day = (plan.guests as Record<string, number>)[g.id]; d.edits.scenes = []; d.edits.lines = {}; return d; };
const texts = (t: string) => parse(t, base, scenes).problems.map((p: { text: string }) => p.text).join('\n');

it('배치 문서 = 게임의 배치', () => {
  const r = parse(doc, live, scenes);
  expect(r.problems).toEqual([]);
  expect(r.moved, '배치 문서가 게임과 다름: node 04-scenario/event-layout.mjs로 확인').toEqual([]);
  expect(render(r.list)).toBe(doc.slice(doc.indexOf('{1주')));
  expect(place(live, real(), readLine)).toEqual([]);
});

it('적은 장면만 옮기고 순서는 시각이 정한다', () => {
  const r = parse('{2주 수}\n낮 13:20::저는 세 개면 돼요\n낮 11:10::아무 때나 @w02.lyrics', base);
  expect(r.problems).toEqual([]);
  expect(r.moved.map((m: { id: string }) => m.id)).toEqual(['w02.lyrics', 'w02.monitor']);
  const d = data();
  expect(place(r.list, d, readLine)).toEqual(['later']);
  expect(d.later.noon[9]).toEqual(['w02.lyrics', 'w02.monitor']);
  expect(d.later.noon[10]).toBeUndefined();
  expect(d.later.titles['w02.lyrics']).toEqual(['아무 때나', '11:10']);
  // 바뀐 줄만 다시 읽어도 같은 배치
  expect(changes(r.list, parse(patch(base, r.list), base).list)).toEqual([]);
});

it('시간대를 넘기면 다른 표로 옮기고 외부 이야기는 날도 함께 바꾼다', () => {
  const d = data(), r = parse('{4주 금}\n밤 18:40::진짜 재하예요?\n{8주 목}\n낮 13:00::데뷔 무대', base);
  expect(r.problems).toEqual([]);
  place(r.list, d, readLine);
  expect(d.weekly.night[25]).toEqual(['d2.doha']);
  expect(d.later.end[24]).toBeUndefined();
  expect(d.later.noon[52]).toEqual(['w08.side-stage']);
  expect(d.guests.find((g: { id: string }) => g.id === 'w08.side-stage').day).toBe(52);
  expect(d.weekly.morning[56]).toEqual(plan.weekly.morning[56]);
});

it('게임에서 나올 수 없는 자리는 막는다', () => {
  expect(texts('{3주 화}\n밤 18:30::문은 내가 열게')).toContain('옮길 수 없어요');
  expect(texts('{3주 토}\n낮 13:00::저는 세 개면 돼요')).toContain('주말에는 연습이 없어서');
  expect(texts('{3주 월}\n연습 끝 17:00::지금 나한테 몇 초냐고 물어본 사람')).toContain('다음에');
  expect(texts('{2주 월}\n낮 13:00::정기권 끊으실래요?')).toContain('1주 안에서만');
  expect(texts('{2주 목}\n낮 19:00::저는 세 개면 돼요')).toContain('11:00~14:59');
  expect(texts('{3주 화}\n낮 13:00::외부 · 여기서부터 보세요')).toContain('「조건」에만');
  expect(texts('낮 13:00::저는 세 개면 돼요')).toContain('날을 먼저');
  expect(texts('{2주 목}\n낮 13:00::없는 장면')).toContain('장면이 없어요');
  expect(texts('{1주 월}\n첫 출근::연습실')).toContain('@d1.call-b');
});

it('새 장면: 글 · 배경 · 답 · 지표를 그대로 적고, 빼면 남는 것이 없다', () => {
  const text = '{2주 금}\n낮 13:00::커피 드실래요?\n> {장소::사무실}\n> 문이 열렸다. # 하나 더\n> 안준희::커피 드실래요?\n> * 네가 산 거야? {안준희::호감도+2}\n> 안준희::대표님 카드요.\n> * 연습은? {안준희::신뢰도 +1, 의욕-2}{나::관찰+1}\n> 김 기사::배달이요.\n> ---\n> 도망갔다.';
  const r = parse(text, base, scenes), d = data();
  expect(r.problems).toEqual([]);
  expect(parse(patch(base, r.list), base, scenes).list.find((e: any) => e.fresh).body).toEqual(r.list.find((e: any) => e.fresh).body);
  place(r.list, d, readLine);
  const sc = d.edits.scenes.at(-1), id = sc.id;
  expect(id).toMatch(/^e\.\d{3}$/);
  expect(d.later.noon[11]).toContain(id);
  expect(d.later.titles[id]).toEqual(['커피 드실래요?', '13:00']);
  expect(sc).toMatchObject({ art: 'tut/office', lines: [{ who: '', text: '문이 열렸다. # 하나 더' }, { who: 'T20', text: '커피 드실래요?' }], after: [{ text: '도망갔다.' }] });
  expect(sc.choice.options.map((o: any) => o.label)).toEqual(['네가 산 거야? {안준희::호감도+2}', '연습은? {안준희::신뢰도+1, 의욕-2}{나::관찰+1}']);
  expect(sc.choice.options[1].lines[0]).toEqual({ who: 'guest', name: '김 기사', text: '배달이요.' });
  const now = entries({ ...plan.calendar, [id]: { order: 999, day: [11, 11], slot: '낮', time: '13:00', title: '커피 드실래요?', branch: '', channel: '장면', named: true, timed: true, added: true } });
  const gone = parse('빼기::커피 드실래요?', now, scenes);
  expect(gone.problems).toEqual([]);
  place(gone.list, d, readLine);
  expect(d.edits.scenes.map((x: any) => x.id)).not.toContain(id);
  expect(JSON.stringify(d.later) + JSON.stringify(d.weekly)).not.toContain(id);
});

it('있는 줄 고치기: 바꾸고 · 빼고 · 뒤에 넣은 글이 게임과 문서에서 같다', () => {
  const id = 'w02.monitor', rows = (scenes as Record<string, string[]>)[id]!, cut = rows.map((t, i) => [t, i] as const).filter(([t]) => !t.startsWith('▸') && rows.indexOf(t) === rows.lastIndexOf(t));
  const [[a], [b], [c]] = [cut[0]!, cut[2]!, cut[4]!], spot = base.find((e: any) => e.id === id);
  const day = render([spot]).split('\n').slice(0, 2).join('\n');
  const r = parse(`${day}\n- ${toLine(a)}\n+ 표승재::바꾼 줄\n+ 이어지는 줄\n- ${toLine(b)}\n= ${toLine(c)}\n+ 넣은 줄`, base, scenes);
  expect(r.problems).toEqual([]);
  const ops = r.list.find((e: any) => e.id === id).edits[id];
  const want = rows.flatMap((t) => (t === a ? ['표승재　바꾼 줄', '이어지는 줄'] : t === b ? [] : t === c ? [t, '넣은 줄'] : [t]));
  expect(edited(rows, ops)).toEqual(want);
  const plain = rows.filter((t) => !t.startsWith('▸'));
  expect(applyEdits({ id, slot: 'morning', lines: plain.map(readLine) }, undefined, ops).lines.map(lineText)).toEqual(want.filter((t) => !t.startsWith('▸')));
  expect(texts(`${day}\n- 없는 줄\n+ 새 줄`)).toContain('이 줄이 없어요');
  expect(texts(`${day}\n+ 새 줄`)).toContain('먼저 적어 주세요');
  expect(texts(`${day}\n> 새 줄`)).toContain('이미 있는 장면');
});

it('지표 이름과 양을 확인하고, 문서와 게임이 같은 뜻으로 읽는다', () => {
  expect(FX.나).toEqual(Object.values(SKILL_NAME));
  const t = '응 {모두::체력+5}{그룹::팬덤-1}{나::마음+2}', r = readFx(t);
  expect(r.bad).toBe('');
  expect(gameFx(t).label).toBe('응');
  expect(fxText(gameFx(t).fx)).toBe(r.fx);
  for (const bad of ['응 {도하::호감도+1}', '응 {표승재::팬덤+1}', '응 {표승재::호감도+99}', '응 {표승재::호감도}', '응 {표승재::호감도+1', '응 {나::마음-1}']) expect(readFx(bad).bad, bad).not.toBe('');
});
