import { pinPlan } from './pin-plan';
// 1~8주 장면 글이 뜻밖에 바뀌면 멈춘다. 게임이 실제로 보여 주는 원고(자르기 · 고친 말까지)를 그대로 뽑아 fixtures/event-scenes.json과 맞춘다.
// 원고를 일부러 바꿨으면: npx vitest run tests/event-scenes.test.ts -u. 이벤트 툴로 옮기거나 고친 것은 pinPlan이 빼고 본다.
import { expect, it } from 'vitest';
import { monday } from './week1';
import { choiceRow, sceneScript, tutScene } from '../src/core/tutscene';
import { lineText as row } from '../src/core/event-edits';
import { WEEK1_FLAG, WEEK4_FLAG, WEEK8_FLAG } from '../src/core/weekly-prologue';
import days from '../data/event-days.json';
pinPlan();

it('게임이 보여 주는 장면 글이 그대로다', async () => {
  const at: [string, number][] = ['d1.pro-a', 'd1.pro-b', 'd1.door', 'd1.call', 'd1.call-b', 'd1.meet'].map((id) => [id, 0]);
  for (const [id, { day }] of Object.entries(days.scenes as Record<string, { day?: number }>)) if (day !== undefined && day < 56) at.push([id, day]);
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
  expect(Object.entries(out).filter(([, v]) => !v.length)).toEqual([]);
  await expect(JSON.stringify(out, null, 1) + '\n').toMatchFileSnapshot('./fixtures/event-scenes.json');
  await expect(JSON.stringify(ends, null, 1) + '\n').toMatchFileSnapshot('./fixtures/event-ends.json');
});
