import { pinPlan } from './pin-plan';
// DEC-395: 2~8주차 이야기를 하루 중간중간에. 자리 · 빠지는 줄 없음 · 두 번 나오지 않음 · 옛 저장
import { expect, it } from 'vitest';
import { act, monday, R } from './week1';
import { beatView, tutPick, tutScene, tutSeen, tutView } from '../src/core/tutscene';
import { placed, type Place } from '../src/core/weekly-prologue';
import third from '../data/week03-additions.json';
import final from '../data/first-team-final.json';
import days from '../data/event-days.json';
import copy from '../data/event-copy.json';
import script from '../data/weekly-scripts.json';
import type { GameState } from '../src/core/model';
pinPlan();

const text = (s: GameState, id: string) => { const v = tutView(s, R, tutScene(id)!); return [...v.lines, ...v.after].map((l) => l.text); };
const read = (s: GameState, id: string, pick = 0) => { const v = tutView(s, R, tutScene(id)!); if (v.choice) expect(act.tut.choose(s, id, v.choice.options[pick]!.id), id).toBe(true); expect(act.tut.done(s, id), id).toBe(true); };
const body = (rows: string[]) => rows.map((r) => r.replace(/^(나|표승재|진태건|남도하|안준희):/, ''));
const BEATS = ['start', 'noon', 'end'] as const;
const nightBeats = (s: GameState) => BEATS.flatMap((k) => placed(s, k));
/** 밤만 남은 날(라이브가 없던 날)의 순서로 끝까지 읽는다 */
const night = (s: GameState, day: number, pick = 0) => {
  s.day = day; s.phase = 'night'; s.incidents = []; s.queue = [];
  const out: string[] = [];
  for (let v = tutPick(s, R, 'night'); v; v = tutPick(s, R, 'night')) { out.push(v.id); read(s, v.id, pick); }
  return out;
};
const morning = (s: GameState, day: number) => {
  s.day = day; s.phase = 'morning';
  const out: string[] = [];
  for (let v = tutPick(s, R, 'morning'); v; v = tutPick(s, R, 'morning')) { out.push(v.id); read(s, v.id); }
  return out;
};
const start = () => { const s = monday(); s.opening!.t4!.flags!['s:d1.first-practice'] = '1'; for (const id of ['d1.leave', 'd1.dm', 'd1.group', 'd2.morning', 'd2.office']) s.opening!.t4!.flags!['s:' + id] = '1'; return s; };

it.each([[0, 'time'], [1, 'front']])('지도대로 하루하루 나온다(준희에게 한 답 %i)', (pick, ans) => {
  const s = start(), seen: Record<number, string[]> = {};
  for (let d = 7; d < 25; d++) { if (d % 7 > 4) continue; const list = [...morning(s, d), ...night(s, d, pick)]; if (list.length) seen[d] = list; }
  expect(s.opening!.t4!.flags!['junhee.ans']).toBe(ans);
  expect(seen[7]).toEqual(['w2.brow', 'd2.junhee']);
  if (ans === 'time') expect(seen[8]!.filter((x) => !x.startsWith('d3.time'))).toEqual(tutSeen(s, 'd3.time-a') ? ['w02.lesson', 'w02.side-lost'] : ['w02.lesson']);
  else expect(seen[8]).toEqual(['d3.front', 'w02.lesson']);
  expect(seen[9]).toEqual(['w02.lyrics']);
  expect(seen[10]).toEqual(['w02.monitor', 'w02.office']);
  expect(seen[14]).toEqual(['d1.greet']);
  expect(seen[15]).toEqual(['w3.files', 'w03.side-cover']);
  expect(seen[16]).toEqual(['d3.files']);
  expect(seen[17]).toEqual(['w3.retake', 'd3.night']);
  expect(seen[21]).toEqual(['d4.morning']);
  expect(seen[22]).toEqual(['w04.side-radio']);
  expect(seen[23]!.slice(0, 2)).toEqual(['w4.intro', 'w04.open']);
  expect(seen[23]!.at(-1)).toBe('d4.group');
  expect(seen[23]).toContain(pick ? 'd4.first-T02' : 'd4.first-T01');
  for (const [id, time] of [['d4.junhee-d', '19:00'], ['d4.first-T01', '19:30'], ['w02.side-lost', '20:00']] as const) expect(tutView(s, R, tutScene(id)!).time).toBe(time);
  expect(seen[24]).toEqual(['d2.doha', 'w04.side-teaser']);
  // POST로 빠지던 글은 이제 장면에만 있고, 톡은 읽은 대화로 남는다
  expect(s.inbox.some((m) => /story:(lyrics|office|footage|retake|review|imitate|memo|profiles|doha)$/.test(m.id))).toBe(false);
  for (const id of ['intro:w03:T01', 'intro:w04.group', 'intro:w04.sj']) expect(s.chat!.threads.find((t) => t.id === id)?.read, id).toBe(true);
});

it('하루 중간의 자리: 연습 전 · 점심 · 연습 끝', () => {
  const s = start();
  s.phase = 'night';
  // 칸마다 그날의 첫 장면
  const rows = Object.entries(days.scenes as Record<string, Place>).filter(([, p], i, all) => p.day! >= 7 && BEATS.some((k) => k === p.spot) && all.findIndex(([, q]) => q.day === p.day && q.spot === p.spot) === i);
  expect(rows).toHaveLength(15);
  for (const [id, { day, spot, title, time }] of rows) {
    if (['d3.front', 'd2.doha', 'w07.side-route'].includes(id)) continue; // 조건이 있는 장면
    s.day = day!;
    expect(beatView(s, R, spot)?.id).toBe(id);
    const v = tutView(s, R, tutScene(id)!);
    expect(v.chapter).toBe(`WEEK 0${Math.floor(s.day / 7) + 1} · ${title}`);
    expect(v.time).toBe(time);
    expect(v.slot).toBe('morning'); // 낮 배경
  }
});

it('나눠 읽어도 빠지는 줄이 없다', () => {
  const s = start();
  s.day = 21;
  const imitate = text(s, 'd4.morning'); read(s, 'd4.morning');
  s.day = 23;
  const intro = text(s, 'w4.intro');
  expect(imitate.length + intro.length).toBe(final.morning.length);
  expect(imitate.at(-1)).toBe('그러게.');
  expect(intro[0]).toBe('어제 저녁을 먹고 단톡방에 공지를 하나 올렸다.');
  expect(intro.at(-1)).toBe('남도하가 소리 없이 웃었다.');
  s.day = 24;
  expect(tutView(s, R, tutScene('d2.doha')!).slot).toBe('morning');
  expect(text(s, 'd2.doha').slice(-2)).toHaveLength(2);
  expect(text(s, 'd2.doha')).toEqual(expect.arrayContaining(body(final.drama)));
  expect(text(s, 'd2.doha')).toContain('사실 나도 기범이었다.');
  s.day = 15;
  const files = text(s, 'w3.files'); read(s, 'w3.files');
  s.day = 16;
  const v = tutView(s, R, tutScene('d3.files')!);
  expect(files).toEqual(expect.arrayContaining(body([...third.ice, ...third.song])));
  expect(files.at(-1)).toContain('일단 표승재부터 찾았다.');
  expect(v.lines.map((l) => l.text).slice(0, 2)).toEqual([copy.lead['d3.files'][0], '승재야.']);
  expect(v.choice?.options).toHaveLength(2);
  expect(v.after).toHaveLength(0);
  expect(text(s, 'w3.retake')).toHaveLength(third.four.length);
  s.day = 7;
  const brow = text(s, 'w2.brow'); read(s, 'w2.brow');
  s.day = 8;
  expect(brow.at(-1)).not.toContain('트레이너');
  expect(text(s, 'w02.lesson')[0]).toBe('연습이 끝나 갈 때쯤 트레이너가 도착했다.');
});

it('고친 말과 자르는 줄이 원고에 그대로 있다', () => {
  const s = start();
  const all: Record<string, string[]> = {};
  Object.assign(s.opening!.t4!.flags!, { 'd1.greet': 'B' });
  for (const [id, d] of [['d1.night', 0], ['d1.name', 0], ['d2.office', 1], ['b.handover', 2], ['w02.lesson', 8], ['d3.files', 16], ['w3.retake', 17], ['d3.night', 17], ['d4.morning', 21], ['d2.doha', 24]] as const) { s.day = d; if (id === 'd2.doha') s.opening!.t4!.flags!['w4.day'] = '1'; all[id] = text(s, id); }
  for (const [id, m] of Object.entries(copy.edits as Record<string, Record<string, string>>)) for (const [from, to] of Object.entries(m)) { expect(all[id], to).toContain(to); expect(all[id]).not.toContain(from); }
});

it('나누기 전에 통째로 읽은 저장에는 조각이 다시 나오지 않는다', () => {
  const s = start(), f = s.opening!.t4!.flags!;
  for (const id of ['w02.lesson', 'd3.files', 'd4.morning']) f['s:' + id] = '1';
  s.phase = 'night';
  for (const d of [7, 15, 16, 17, 21, 24]) { s.day = d; expect(nightBeats(s).filter((id) => !tutSeen(s, id)), String(d)).toEqual([]); }
  s.day = 23; s.phase = 'morning';
  expect(tutPick(s, R, 'morning')).toBeNull();
  // 지난 장면 다시 읽기도 예전에 읽은 그대로 한 편
  expect(text(s, 'd3.files').length).toBeGreaterThan(200);
  expect(text(s, 'd4.morning')).toHaveLength(final.morning.length);
});

it('5~8주차: 토요일 손님 뒤 이야기는 밤 · 8주 월요일은 월급 → 점심 노크 → 연습 구경', () => {
  const s = start(), f = s.opening!.t4!.flags!;
  const visit = morning(s, 40);
  expect(visit).toEqual(['d6.visit', 'd6.doha', 'd6.pick']);
  f['s:w05.side-train'] = '1'; f['c:w05.side-train.reply'] = 'ask';
  expect(night(s, 43)).toEqual(['w07.side-route']);
  s.day = 49;
  const src = script.w08, text0 = text(s, 'w8.pay');
  expect(morning(s, 49)).toEqual(['w8.pay']);
  s.phase = 'night';
  expect(beatView(s, R, 'noon')?.id).toBe('w08');
  const knock = text(s, 'w08'); read(s, 'w08');
  expect(beatView(s, R, 'noon')?.id).toBe('w8.again');
  const watch = text(s, 'w8.again'); read(s, 'w8.again');
  expect(beatView(s, R, 'noon')).toBeNull();
  const plain = (rows: string[]) => rows.map((r) => r.replace(/^(나|대표|실장|표승재|진태건|남도하|안준희):/, ''));
  expect(text0).toEqual(plain(src.lines.slice(0, 33)));
  expect(knock).toEqual(expect.arrayContaining(plain([...src.lines.slice(33), ...src.after.slice(0, 2)])));
  expect(watch).toEqual(plain(src.after.slice(2)));
  expect(s.inbox.some((m) => ['story:salary', 'story:practice'].includes(m.id))).toBe(false);
  expect(night(s, 50)).toEqual(['w08.side-stage']);
  expect(night(s, 51)).toEqual(['w08.side-wedding']);
});

it('8주 월요일을 예전에 통째로 읽은 저장에는 조각이 다시 나오지 않는다', () => {
  const s = start();
  s.opening!.t4!.flags!['s:w08'] = '1';
  expect(morning(s, 49)).toEqual([]);
  s.phase = 'night';
  expect(nightBeats(s).filter((id) => !tutSeen(s, id))).toEqual([]);
});
