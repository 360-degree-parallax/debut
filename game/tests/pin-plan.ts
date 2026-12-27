// 이야기 규칙(나눠 읽기 · 저장 복귀 · 답 갈래)을 보는 시험은 정해 둔 배치와 원고로 돈다. 관리자 페이지에서 장면을 옮기거나 줄을 고쳐도 규칙 시험은 그대로다.
// 지금 배치가 실제로 문서대로 나오는지는 event-play.test.ts, 고친 줄은 event-layout.test.ts와 event-scenes.test.ts가 본다.
import { afterAll, beforeAll } from 'vitest';
import plan from './fixtures/event-plan.json';
import week1 from '../data/week1-day.json';
import later from '../data/week2-8-day.json';
import weekly from '../data/weekly-prologue.json';
import guests from '../data/rival-week8.json';
import edits from '../data/event-edits.json';

type Box = Record<string, unknown>;
const fill = (to: Box, from: Box) => { for (const k of Object.keys(to)) delete to[k]; Object.assign(to, structuredClone(from)); };
export function pinPlan() {
  const pairs: [Box, Box][] = [[week1, plan.week1], [later, plan.later], [weekly, plan.weekly]];
  const boxes = pairs.flatMap(([d, p]) => Object.keys(p).map((k) => [d[k], p[k]] as [Box, Box])), lines = edits.lines as Box, days = plan.guests as Record<string, number>;
  let was: Box[] = [], wasLines: Box = {}, wasDays: (number | undefined)[] = [];
  beforeAll(() => {
    was = boxes.map(([d]) => structuredClone(d)); wasLines = structuredClone(lines); wasDays = guests.map((g) => (g as { day?: number }).day);
    for (const [d, p] of boxes) fill(d, p);
    fill(lines, {});
    for (const g of guests as { id: string; day?: number }[]) if (days[g.id] !== undefined) g.day = days[g.id];
  });
  afterAll(() => { boxes.forEach(([d], i) => fill(d, was[i]!)); fill(lines, wasLines); guests.forEach((g, i) => { if (wasDays[i] !== undefined) (g as { day?: number }).day = wasDays[i]; }); });
}
