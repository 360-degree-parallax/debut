// 108주 자동 플레이 기록의 셈(tools/event-tool/app/life-count.mjs). 지시서의 집계 약속을 지키는지 본다
import { expect, it } from 'vitest';
// @ts-ignore 저장소 도구
import { base, cut, grade, lack, part, pieces, total, weeks } from '../tools/event-tool/app/life-count.mjs';

// @ts-ignore 저장소 도구
import { stampFiles } from '../tools/event-tool/dash-data.mjs';
const wk = (f: number[], n = 10) => (n ? { n, f, a: f, d: f, m: f[0]! + f[1]!, p: [0, 0, 0], open: 0, board: 0, chars: 0, read: 1, reply: 1, decide: 0, said: 0, done: 0, main: 0, wait: 0, busy: 0, zero: 0 }
  : { n: 0, f: [null, null], a: [null, null], d: [null, null], m: null, p: [null, null, null], open: null });
/** 1 · 2주 [10,2] [6,0], 3주 과밀 [20,0], 4주 부족 [2,0], 5주는 아무도 못 감 */
const make = (more: object = {}) => { const list = [wk([10, 2]), wk([6, 0]), wk([20, 0]), wk([2, 0]), wk([], 0)];
  return { ch: ['가', '나'], spans: [[1, 2], [3, 4], [5, 5]], ways: { x: { name: 'x', weeks: list, cut: { k: 1 } }, y: { name: 'y', weeks: list.map((w) => ({ ...w })), cut: {} } }, all: { cut: { k: 2 } }, use: [[0.5, 0.25], null], tries: [] as object[], ...more }; };

it('기준은 1주와 2주를 같은 무게로, 아무도 못 간 주는 0이 아니라 못 잰 것', () => {
  const L = make();
  expect(base(L, 'x')).toEqual([8, 1]);
  expect(weeks(L, 'all')[4]!.f).toEqual([null, null]);
  expect(part(L, 'x', [5, 5])).toBeNull();
  expect(part(L, 'x', [3, 4])!.rate).toBe(122);
  expect([cut(L, 'all', 'k'), cut(L, 'x', 'k')]).toEqual([2, 1]);
  expect([121, 120, 85, 84, 70, 69, 50, 49, null].map((r) => grade(r)[1])).toEqual(['과밀 검토', '적정', '적정', '보완 후보', '보완 후보', '부족', '부족', '우선 보완', '기준 없음']);
});
it('부족은 주마다 세고 넘친 주로 메우지 않으며, 실험이 없으면 회복은 못 잰 것', () => {
  const [a, c] = lack(make(), 'x', 'b100')[0]!;
  expect(a).toMatchObject({ goal: 16, now: 22, lack: 6, net: 6, back: null });
  expect(c).toMatchObject({ lack: 2, net: 2 });
  const L = make({ tries: [{ name: '실험', by: { x: { add: [null, null, [5, 0], [4, 1], null] } } }] });
  expect(lack(L, 'x', 'b100')[0]![0]).toMatchObject({ lack: 6, net: 2, back: 4 });
});
it('편수는 한 편이 실제로 나온 비율로 나누고, 방식 수를 곱하지 않는다. 근거가 없으면 미룬다', () => {
  const L = make();
  expect(pieces(L, 0, 6)).toEqual([12, 24]);
  expect(pieces(L, 0, 0)).toEqual([0, 0]);
  expect(pieces(L, 1, 6)).toBeNull();
  expect(total(L, 'b100')).toMatchObject({ n: 16, net: 8, hold: 2, ch: [16, 0] });
});
it('지금 자료와 견주는 지문에 배포할 때 다시 만드는 파일을 넣지 않는다', () => {
  const names = (stampFiles() as string[]).map((f) => f.split('/').slice(-2).join('/'));
  expect(names).toContain('core/link-casual.ts');
  expect(names).toContain('data/link-casual.json');
  expect(names).not.toContain('core/reach.json');
});
