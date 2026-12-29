// 대시보드 「대조」의 셈: 기획 대조 · 안 쓰는 파일 · PR 겹침. 화면은 tests/event-tool-dash.mjs
import { expect, it, vi } from 'vitest';
// @ts-ignore 저장소 도구
import { assetsOf, decisions, oldBasis, plan, planOf, staleFree } from '../tools/event-tool/audit.mjs';

vi.mock('../tools/event-tool/app/kept.mjs', () => ({ getLocal: () => null, putLocal: () => true }));
vi.mock('../tools/event-tool/app/github.mjs', () => ({ get: async () => null }));
vi.mock('../tools/event-tool/app/entries.mjs', () => ({ entries: () => [] }));
// @ts-ignore 저장소 도구
const { clashOf, textIndex, unitsIn } = await import('../tools/event-tool/app/pr-clash.mjs');

it('기획 대조: 문서가 지난 값이면 문서, 결정이 대체됐거나 정할 것이 있으면 판단, 적힌 곳이 없으면 없음', () => {
  const decs = decisions('| DEC-1 | 확정 | a |\n| DEC-2 | 대체됨(DEC-1) | b |'), rules = { a: { value: 55, status: '확정', source: 'DEC-1' }, b: { value: { x: 3 }, source: 'DEC-2' } };
  const row = (more: object) => planOf([{ group: 'g', name: 'n', at: 'a', as: 'week', dec: 'DEC-1', ...more }], rules, decs, () => '첫 줄\n무료 4주차까지')[0];
  expect(row({ docs: [{ file: 'd.md', find: '무료 (\\d+)주차' }] })).toMatchObject({ verdict: 'doc', real: '8주차', docs: [{ line: 2, says: '4주차', ok: false }] });
  expect(row({}).verdict).toBe('none');
  expect(row({ at: 'b#x', as: 'n', dec: 'DEC-2' })).toMatchObject({ verdict: 'judge', real: '3' });
  expect(row({ at: '없는.자리' })).toMatchObject({ verdict: 'doc', real: null });
  expect(oldBasis(rules, decs)).toMatchObject([{ at: 'b' }]);
  expect(staleFree(['x'], () => '첫 월말 뒤에 구매 화면\n8주차 뒤에 구매 화면, 처음 기획은 4주차').map((x: { line: number }) => x.line)).toEqual([1]);
});

it('지금 저장소: 무료 8주와 가격 · 해금이 문서와 같고, 지난 무료 구간이 남은 현행 문서가 없다', () => {
  const p = plan();
  expect(p.stale).toEqual([]);
  expect(p.rows.filter((r: { verdict: string }) => r.verdict === 'doc').map((r: { name: string }) => r.name)).toEqual([]);
  expect(p.rows.find((r: { name: string }) => r.name === '무료로 하는 마지막 주')).toMatchObject({ real: '8주차', verdict: 'ok' });
});

it('안 쓰는 파일: 이름을 이어 붙이는 것은 확인 필요로 남기고, 작은 그림은 큰 그림을 따라간다', () => {
  const f = (path: string) => ({ path, bytes: 2048 });
  const got = assetsOf(['art/used.webp', 'art/used.sm.webp', 'art/lost.webp', 'art/day-1.webp', 'audio/c-win.ogg', 'art/OFL.txt', 'art/old.webp'].map(f), [
    ['src/ui/a.tsx', "const a = 'art/used.webp', b = 'art/day-' + n + '.webp', c = `c-${name}`, d = 'art/none.webp';"], ['src/core/save.ts', "'art/old.webp'"],
  ]);
  expect(got.unused.map((x: { path: string }) => x.path)).toEqual(['art/lost.webp']);
  expect(got.check.map((x: { path: string }) => x.path)).toEqual(['art/day-1.webp', 'audio/c-win.ogg']);
  expect(got.old.map((x: { path: string }) => x.path)).toEqual(['art/old.webp']);
  expect(got.broken).toMatchObject([{ path: 'art/none.webp' }]);
});

it('작업 겹침: 같은 원고만 겹침이고, 다른 종류 · 똑같은 고침 · 새 글의 흔한 말은 아니다', () => {
  const index = textIndex([{ v: { id: 'A', title: '첫 이벤트', pages: [{ list: [{ c: 'say', text: '밥 먹었어요?' }] }] } }]);
  const pr = (no: number, ...patch: string[]) => ({ no, files: [{ f: 'game/data/x.json', units: unitsIn('game/data/x.json', '@@ -1 +1 @@\n' + patch.join('\n'), index) }] });
  const one = pr(1, '-  "밥 먹었어요?",', '+  "밥은요?",'), two = pr(2, '-  "밥 먹었어요?",', '+  "점심은요?",');
  expect(clashOf([one, two]).hit).toMatchObject([{ ev: 'A', k: 'text', sides: [{ no: 1 }, { no: 2 }] }]);
  expect(clashOf([one, { ...one, no: 3 }])).toMatchObject({ hit: [], note: [{ ev: 'A', why: '똑같이 고쳤어요' }] });
  expect(clashOf([one, pr(4, '   "밥 먹었어요?",', '-  "art": "a"', '+  "art": "b"')])).toMatchObject({ hit: [], note: [{ ev: 'A' }] });
  expect(clashOf([one, pr(5, '+  "밥 먹었어요?",')]).hit).toEqual([]);
  expect(clashOf([one], ['A']).hit).toMatchObject([{ ev: 'A', mine: true }]);
  const cfg = (no: number, key: string) => ({ no, files: [{ f: 'game/config/rules.json', units: unitsIn('game/config/rules.json', `@@ -1 +1 @@\n   "${key}": {\n+    "value": ${no}`, index) }] });
  expect(clashOf([cfg(1, 'aa'), cfg(2, 'bb')]).hit).toEqual([]);
  expect(clashOf([cfg(1, 'aa'), cfg(2, 'aa')]).hit).toMatchObject([{ ev: 'rules.json · aa', k: 'value' }]);
});
