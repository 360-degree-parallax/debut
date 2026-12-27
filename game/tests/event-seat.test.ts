// 이벤트 관리자로 줄을 넣거나 고치거나 빼도, 줄이는 대목 · LINK로 가는 대목 · 원화가 원래 자리를 지킨다.
import { afterEach, expect, it } from 'vitest';
import { pinPlan } from './pin-plan';
import { monday, R } from './week1';
import edits from '../data/event-edits.json';
import { choiceRow, sceneScript, tutChoose, tutDone, tutFlags, tutScene, tutView, type TutView } from '../src/core/tutscene';
import { ensureChat } from '../src/core/chat';
import { lineText } from '../src/core/event-edits';
import { deliverStory } from '../src/core/story-channels';
import { WEEK1_FLAG } from '../src/core/week1-day';
import { WEEK4_FLAG, WEEK8_FLAG } from '../src/core/week-beats';
import { storyPages } from '../src/ui/short-story';
import { dialogueCut, lineCut } from '../src/ui/StoryArt';
import { lineMood } from '../src/ui/vn-expression';
import type { GameState } from '../src/core/model';

pinPlan();
const table = edits.lines as Record<string, { at: string; n?: number; keep?: boolean; add: string[] }[]>;
afterEach(() => { for (const k of Object.keys(table)) delete table[k]; });
const at = (day: number, phase: 'morning' | 'night' = 'night') => {
  const s = monday();
  Object.assign(s.opening!.t4!.flags!, { [WEEK1_FLAG]: '1', [WEEK4_FLAG]: '1', [WEEK8_FLAG]: '1' });
  s.day = day; s.phase = phase; s.incidents = []; s.queue = [];
  return s;
};
const script = (s: GameState, id: string) => sceneScript(s, tutScene(id)!);
const view = (s: GameState, id: string) => tutView(s, R, tutScene(id)!);
const pages = (v: TutView) => storyPages(v.id, v.lines, [], [], v.after, true, { main: v.size?.lines, end: v.size?.after }).lines.map((l) => l.text);
const thread = (s: GameState, id: string) => s.chat!.threads.find((t) => t.id === 'intro:' + id)?.lines.map((l) => l.text);

it.each([['d1.pro-a', 0], ['d1.pro-b', 0], ['d1.door', 0], ['d1.call', 0], ['d1.meet', 0], ['d1.name', 0], ['d1.named', 0], ['d1.leave', 0], ['w02.lesson', 7], ['w02.monitor', 7], ['d1.greet', 14]])('%s: 어디에 줄을 넣어도 넣은 줄만 더 보인다', (id, day) => {
  const s = at(day), was = pages(view(s, id)), rows = script(s, id).lines.map(lineText), hidden = view(s, id).lines.length + view(s, id).after.length - was.length;
  expect(hidden).toBeGreaterThan(0);
  for (const [i, row] of rows.entries()) {
    table[id] = [{ at: row, n: rows.slice(0, i).filter((t) => t === row).length, keep: true, add: ['새로 넣은 줄'] }];
    const now = pages(view(s, id));
    expect(now, `${i} ${row}`).toContain('새로 넣은 줄');
    expect(now.filter((t) => t !== '새로 넣은 줄'), `${i} ${row}`).toEqual(was);
  }
  // 뺀 줄은 그 줄만 없어진다
  const seen = script(at(day), id).lines.find((l) => was.filter((t) => t === l.text).length === 1 && rows.filter((t) => t === lineText(l)).length === 1)!;
  table[id] = [{ at: lineText(seen), add: [] }];
  expect(pages(view(s, id))).toEqual(was.filter((t) => t !== seen.text));
});

it('4주 수요일 단톡: 줄을 넣고 고쳐도 같은 대목이 LINK로 간다', () => {
  const send = () => { const s = at(23); expect(tutDone(s, R, 'd4.group')).toBe(true); return [thread(s, 'w04.group')!, thread(s, 'w04.sj')!]; };
  const [group, sj] = send() as [string[], string[]], rows = script(at(23), 'd4.group').lines.map(lineText);
  table['d4.group'] = [{ at: rows[0]!, keep: true, add: ['넣은 줄'] }, { at: rows[60]!, n: rows.slice(0, 60).filter((t) => t === rows[60]).length, add: [rows[60]!.replace(/[^　]+$/, '고친 줄')] }];
  const [group2, sj2] = send() as [string[], string[]];
  expect(group2).toEqual([group[0], '넣은 줄', ...group.slice(1)]);
  expect(sj2).toEqual(sj.map((t, i) => (i === 2 ? '고친 줄' : t)));
});

it('8주 월요일 LINK: 고친 줄이 게임에도 간다', () => {
  const send = () => { const s = at(49); ensureChat(s); expect(tutChoose(s, 'w08', script(s, 'w08').choice!.options[0]!.id, R)).toBe(true); for (const id of ['w8.pay', 'w08', 'w8.again']) expect(tutDone(s, R, id), id).toBe(true); deliverStory(s, R); return thread(s, 'w08.link')!; };
  const was = send(), first = script(at(49), 'w08.link').lines.map(lineText)[0]!;
  expect(was.length).toBeGreaterThan(3);
  table['w08.link'] = [{ at: first, add: [first.replace(/[^　]+$/, '고친 첫 줄')] }];
  expect(send()).toEqual(['고친 첫 줄', ...was.slice(1)]);
});

it('원화와 맞춰 둔 표정은 글을 고쳐도 이어진다', () => {
  const s = at(7), id = 'w02.monitor', line = script(s, id).lines.find((l) => dialogueCut(id, l.text))!, cut = dialogueCut(id, line.text);
  table[id] = [{ at: lineText(line), add: [lineText({ ...line, text: '고친 줄' }), '이어서 넣은 줄'] }];
  const lines = view(s, id).lines, i = lines.findIndex((l) => l.text === '고친 줄');
  expect(lineCut(id, lines[i]!)).toBe(cut);
  expect(lines[i + 1]).toMatchObject({ text: '이어서 넣은 줄', add: true });
  expect(lineMood('ceo', '다르게 고친 말', undefined, '너 이제 연습이나 해.')).toBe(lineMood('ceo', '너 이제 연습이나 해.'));
});

it('읽던 중에 답이 바뀌어도 멈추지 않는다', () => {
  const s = at(24, 'morning'), id = 'd2.doha', sc = script(s, id), [a, b] = sc.choice!.options, key = `c:${id}.${sc.choice!.id}`;
  tutFlags(s)[key] = 'gone';
  expect(view(s, id).choice!.picked).toBeNull();
  expect(tutChoose(s, id, a!.id, R)).toBe(true);
  expect(tutChoose(s, id, b!.id, R)).toBe(false); // 고른 답은 바꾸지 못한다
  expect(view(s, id).choice!.picked).toBe(a!.id);
  expect(choiceRow(sc, a!)).toContain('▸ ');
});
