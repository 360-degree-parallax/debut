// 하루에 뜨는 서브이벤트 수 재기(평소엔 건너뜀). 이벤트맵 대시보드가 결과(tools/event-tool/dash-shown.json)를 읽는다.
//   DAY_EVENTS=6 DAY_EVENTS_OUT=tools/event-tool/dash-shown.json npx vitest run tests/day-events.print.test.ts
// 화면과 같은 길로 도는 자동 플레이(year-balance-sim)를 그대로 쓰고 날마다 새로 생긴 것만 센다. 규칙 · 값은 바꾸지 않는다.
import { expect, it, vi } from 'vitest';
import type { GameState } from '../src/core/model';

const noted: [number, string][] = [];
vi.mock('../src/core/story-mark', async (orig) => { const m = await orig<typeof import('../src/core/story-mark')>(); return { ...m, note: (...a: Parameters<typeof m.note>) => { noted.push([a[0].day, a[2]]); return m.note(...a); } }; });
import { simulateYear, STRAT_NAME, type Strat } from './year-balance-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const KINDS = ['돌발', 'LINK', 'PULSE', '개인 · 관계'] as const;
type Row = number[][]; // 갈래마다 [날]
/** 한 판: 갈래마다 날별로 새로 생긴 수. 플레이어가 직접 고르는 활동 · 공식 글 올리기는 뜨는 것이 아니라 뺀다 */
function play(strat: Strat, seed: number, until: number) {
  noted.length = 0;
  const seen = KINDS.map(() => new Map<string, number>()), put = (k: number, id: string, day: number) => { if (!seen[k]!.has(id)) seen[k]!.set(id, day); };
  const look = (s: GameState) => {
    for (const i of s.incidents) put(0, i.uid, i.day);
    for (const t of s.chat?.threads ?? []) if (t.room !== 'junk' && !t.heldForReply) put(1, t.id, Math.floor(t.at / 1440));
    for (const p of s.feed?.posts ?? []) if (/^T\d+$/.test(p.author)) put(2, p.id, Math.floor(p.at / 1440));
    return false;
  };
  const run = simulateYear(strat, seed, until, { observe: look, sameStart: false });
  for (const [day, ev] of noted) if (/^(BOND|LIFE|WEEKEND|SEEN|STORY)\//.test(ev)) put(3, day + ev, day);
  const rows: Row = seen.map((m) => { const out = Array<number>(until).fill(0); for (const d of m.values()) if (d >= 0 && d < until) out[d]!++; return out; });
  return { run, rows };
}
it.skipIf(!ENV.DAY_EVENTS)('하루에 뜨는 수', async () => {
  const n = Number(ENV.DAY_EVENTS), until = 364, strats: Strat[] = ['balanced', 'random', 'goal'], spans = [[1, 4], [5, 8], [9, 12], [13, 52]] as const;
  const all: Row[] = [];
  for (const s of strats) for (let i = 0; i < n; i++) { const { run, rows } = play(s, 100 + i * 7, until); expect(run.crash ?? run.softlock).toBeFalsy(); all.push(rows); }
  const mean = (l: number[]) => Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 100) / 100;
  const early = (k: number) => Array.from({ length: 84 }, (_, d) => mean(all.map((rows) => rows[k]![d]!)));
  const out = { at: new Date().toISOString().slice(0, 10), runs: all.length, how: strats.map((s) => STRAT_NAME[s]), days: until, kinds: [...KINDS], day: KINDS.map((_, k) => early(k)), spans: spans.map(([a, b]) => {
    const cut = (r: number[]) => r.slice((a - 1) * 7, b * 7), days = all.flatMap((rows) => cut(rows[0]!).map((_, d) => rows.reduce((t, r) => t + cut(r)[d]!, 0))).sort((x, y) => x - y);
    return { weeks: [a, b], kinds: Object.fromEntries(KINDS.map((k, i) => [k, mean(all.flatMap((rows) => cut(rows[i]!)))])), all: mean(days), mid: days[days.length >> 1], most: days.at(-1), none: Math.round((days.filter((x) => !x).length / days.length) * 100) };
  }) };
  console.log(JSON.stringify(out.spans));
  if (ENV.DAY_EVENTS_OUT) { const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { writeFileSync: (f: string, d: string) => void }; fs.writeFileSync(ENV.DAY_EVENTS_OUT, JSON.stringify(out) + '\n'); }
}, 600000);
