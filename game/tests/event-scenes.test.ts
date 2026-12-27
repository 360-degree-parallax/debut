// 이벤트맵이 읽는 1~8주 장면 글. 게임이 실제로 보여 주는 원고를 그대로 뽑아 04-scenario/event-scenes.json과 맞춘다.
// 글이나 자리를 바꿨으면: npx vitest run tests/event-scenes.test.ts -u → python3 ../04-scenario/event-map.py --record "바꾼 내용" [--pr 번호]
import { expect, it } from 'vitest';
import { monday } from './week1';
import { choiceRow, sceneScript, tutScene } from '../src/core/tutscene';
import { lineText as row } from '../src/core/event-edits';
import { WEEK4_FLAG, WEEK8_FLAG } from '../src/core/week-beats';
import { WEEK1_FLAG } from '../src/core/week1-day';
import week1 from '../data/week1-day.json';
import later from '../data/week2-8-day.json';
import weekly from '../data/weekly-prologue.json';
import guests from '../data/rival-week8.json';

type Days = Record<string, string[]>;

it('이벤트맵의 장면 글 = 게임이 보여 주는 글', async () => {
  const at: [string, number][] = ['d1.pro-a', 'd1.pro-b', 'd1.door', 'd1.call', 'd1.call-b', 'd1.meet'].map((id) => [id, 0]);
  const put = (days: Days, from: number, to: number) => { for (const [d, ids] of Object.entries(days)) if (+d >= from && +d < to) for (const id of ids) at.push([id, +d]); };
  for (const k of ['morning', 'start', 'noon', 'end', 'night'] as const) put(week1[k] as Days, 0, 4);
  for (const k of ['morning', 'night'] as const) put(weekly[k] as Days, 4, 56);
  for (const k of ['start', 'noon', 'end'] as const) put(later[k] as Days, 4, 56);
  for (const g of guests as { id: string; day?: number; dayMin?: number }[]) at.push([g.id, g.day ?? g.dayMin!]);
  const out: Record<string, string[]> = {}, ends: Record<string, number> = {}; // ends = 답에 딸린 마지막 줄 번호
  for (const [id, day] of at.sort((a, b) => a[1] - b[1])) {
    const sc = tutScene(id);
    if (!sc || out[id]) continue;
    const s = monday();
    Object.assign(s.opening!.t4!.flags!, { [WEEK1_FLAG]: '1', [WEEK4_FLAG]: '1', [WEEK8_FLAG]: '1' });
    s.day = day; s.phase = 'night';
    const v = sceneScript(s, sc);
    out[id] = [...v.lines.map(row), ...(v.choice?.options ?? []).flatMap((o) => [choiceRow(v, o), ...(o.lines ?? []).map(row)]), ...(v.after ?? []).map(row)].filter((t) => t.trim());
    if (v.choice) ends[id] = out[id]!.length - (v.after ?? []).map(row).filter((t) => t.trim()).length;
  }
  // 관리자 페이지가 답마다 갈라지는 글과 다시 함께 나오는 글을 나누어 그린다
  expect(Object.entries(out).filter(([, v]) => !v.length)).toEqual([]);
  await expect(JSON.stringify(out, null, 1) + '\n').toMatchFileSnapshot('../../04-scenario/event-scenes.json');
  await expect(JSON.stringify(ends, null, 1) + '\n').toMatchFileSnapshot('../../04-scenario/event-ends.json');
});
