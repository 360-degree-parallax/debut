// 1년 전체 밸런스 시뮬 표 찍기(평소엔 건너뜀). YEAR_BAL=시드 수 npx vitest run tests/year-balance.print.test.ts --silent=false
// YEAR_BAL_STRATS=train,care(쉼표로 전략 고르기) · YEAR_BAL_OUT=파일이면 판마다 결과 JSON을 씀(보고서 표 만들기용).
import { expect, it } from 'vitest';
import { ARC_WAIT, ensureChat } from '../src/core/chat';
import { deserialize, serialize } from '../src/core/save';
import { routeBlock, teamSize } from '../src/core/opening';
import { castVisible } from '../src/core/fixed-offer';
import { act, R, newStoryGame } from '../src/game';
import { simulateYear, STRATS, type Strat, type YearRun } from './year-balance-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!ENV.YEAR_BAL)('1년 밸런스 시뮬', async () => {
  const n = Number(ENV.YEAR_BAL);
  const strats = (ENV.YEAR_BAL_STRATS ? ENV.YEAR_BAL_STRATS.split(',') : STRATS) as Strat[];
  if (!Number.isSafeInteger(n) || n < 1 || strats.some(s => !STRATS.includes(s))) {
    throw new Error('YEAR_BAL에는 양의 정수, YEAR_BAL_STRATS에는 STRATS에 있는 전략을 입력하세요.');
  }
  const refill = ENV.YEAR_REFILL === '1';
  const seeds = Array.from({ length: n }, (_, i) => 100 + i * 7);
  const out: YearRun[] = [];
  const t0 = Date.now();
  for (const s of strats) {
    const runs = seeds.map(seed => simulateYear(s, seed, 364, refill ? {
      sameStart: false,
      observe(st) {
        if (st.phase !== 'morning' || st.life?.exit || !castVisible(st, R) || st.members.length >= teamSize(st, R)) return false;
        // 하루 업무는 그대로 두고, 짧은 캐스팅 경로로 한 명만 보충한다.
        const route = (['street', 'released'] as const).find(r => !routeBlock(st, r, R));
        const offer = st.opening?.offers[0] ?? (route && act.cast(st, route)[0]);
        if (offer) {
          const error = act.sign(st, offer.member.id);
          if (error) throw new Error('보충 캐스팅 실패 ' + error);
        }
        return false;
      },
    } : undefined));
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
  const failed = out.filter(r => r.crash || r.softlock || r.anomalies.length || r.lastDay < 364);
  expect(failed.map(r => [r.strat, r.seed, r.lastDay, r.crash, r.softlock, r.anomalies])).toEqual([]);
}, 3600000);

// 시뮬 중 발견 · 고침: 예전엔 arc.next = Infinity라 저장 뒤 null이 되어 화 사이 기다림이 풀렸음 → ARC_WAIT(큰 유한 수) + null도 기다림으로 읽음
it('사연 기다림 표시(ARC_WAIT)는 저장 → 불러오기 뒤에도 그대로', () => {
  const st = newStoryGame(1);
  ensureChat(st).arc = { id: 'x', member: 'T01', other: null, part: 0, next: ARC_WAIT, score: 0, vars: {} };
  const back = deserialize(serialize(st));
  expect(back.chat!.arc!.next).toBe(ARC_WAIT);
});
