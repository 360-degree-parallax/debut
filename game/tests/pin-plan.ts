// 이야기 규칙(나눠 읽기 · 저장 복귀 · 답 갈래)을 보는 시험은 정해 둔 배치와 원고로 돈다. 이벤트 툴에서 장면을 옮기거나 줄을 고치거나 새 이벤트를 넣어도 규칙 시험은 그대로다.
import { afterAll, beforeAll } from 'vitest';
import plan from './fixtures/event-plan.json';
import days from '../data/event-days.json';
import db from '../data/event-db.json';

type Box = Record<string, unknown>;
const fill = (to: Box, from: Box) => { for (const k of Object.keys(to)) delete to[k]; Object.assign(to, structuredClone(from)); };
export function pinPlan() {
  const { _about, ...base } = db;
  const boxes: [Box, Box][] = [[days.scenes, plan.scenes], ...Object.values(base).map((x): [Box, Box] => [x, {}])];
  let was: Box[] = [];
  beforeAll(() => { was = boxes.map(([d]) => structuredClone(d)); for (const [d, p] of boxes) fill(d, p); });
  afterAll(() => boxes.forEach(([d], i) => fill(d, was[i]!)));
}
