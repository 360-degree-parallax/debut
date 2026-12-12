// 1년 전체 밸런스 시뮬 표 찍기(평소엔 건너뜀). YEAR_BAL=시드 수 npx vitest run tests/year-balance.print.test.ts --silent=false
// YEAR_BAL_STRATS=train,care(쉼표로 전략 고르기) · YEAR_BAL_OUT=파일이면 판마다 결과 JSON을 씀(보고서 표 만들기용).
import { expect, it } from 'vitest';
import { ensureChat } from '../src/core/chat';
import { deserialize, serialize } from '../src/core/save';
import { newStoryGame } from '../src/game';
import { simulateYear, STRATS, type Strat, type YearRun } from './year-balance-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!ENV.YEAR_BAL)('1년 밸런스 시뮬', async () => {
  const n = Number(ENV.YEAR_BAL) || 30;
  const strats = (ENV.YEAR_BAL_STRATS ? ENV.YEAR_BAL_STRATS.split(',') : STRATS) as Strat[];
  const seeds = Array.from({ length: n }, (_, i) => 100 + i * 7);
  const out: YearRun[] = [];
  const t0 = Date.now();
  for (const s of strats) {
    const runs = seeds.map((seed) => simulateYear(s, seed));
    out.push(...runs);
    const bad = runs.filter((r) => r.crash || r.softlock || r.anomalies.length);
    console.log(`${s}: ${runs.length}판, 평균 ${Math.round(runs.reduce((a, r) => a + r.ms, 0) / runs.length)}ms, 끝날 ${Math.min(...runs.map((r) => r.lastDay))}~${Math.max(...runs.map((r) => r.lastDay))}, 이상 ${bad.length}`);
    for (const r of bad.slice(0, 3)) console.log(`  seed ${r.seed}: ${r.crash ?? r.softlock ?? r.anomalies.slice(0, 3).join('; ')}`);
  }
  console.log(`전체 ${Math.round((Date.now() - t0) / 1000)}초`);
  if (ENV.YEAR_BAL_OUT) {
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { writeFileSync: (f: string, d: string) => void };
    fs.writeFileSync(ENV.YEAR_BAL_OUT, JSON.stringify(out));
  }
}, 3600000);

// 시뮬 중 발견(고치지 않음, 보고서 참고): 사연(arc) 한 화를 내보낼 때 arc.next = Infinity(chat.ts arcStep)로 두는데, 저장(JSON)을 거치면 null이 된다.
// 불러온 뒤 `a.next > st.day`가 false(null → 0)라 「화 사이 간격 기다림」이 풀린다. 고친 뒤 .skip을 빼면 통과해야 함.
it.skip('REPRO: 저장 → 불러오기 뒤 chat.arc.next가 Infinity로 남아야 한다', () => {
  const st = newStoryGame(1);
  ensureChat(st).arc = { id: 'x', member: 'T01', other: null, part: 0, next: Infinity, score: 0, vars: {} };
  const back = deserialize(serialize(st));
  expect(back.chat!.arc!.next).toBe(Infinity);
});
