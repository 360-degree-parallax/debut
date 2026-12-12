// DEC-120 균형 시뮬 표 찍기(평소엔 건너뜀). DEC120_SIM=시드 수 npx vitest run tests/dec120-sim.print.test.ts --silent=false
import { it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { passTable, STYLE_NAME } from './debut-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!ENV.DEC120_SIM)('데뷔 평가 통과율 · 본업 평균(DEC-120 전후 비교)', () => {
  const n = Number(ENV.DEC120_SIM) || 60;
  const seeds = Array.from({ length: n }, (_, i) => 100 + i * 7);
  const tg = R.opening.checkpoints.map((c) => c.target);
  console.log(`기준 ${tg.join(' · ')} (DAY ${R.opening.checkpoints.map((c) => c.day).join(' · ')})`);
  for (const t of passTable(seeds)) {
    console.log(`| ${STYLE_NAME[t.style]} | 통과율 ${t.rates.map((x) => `${Math.round(x * 100)}%`).join(' · ')} | 본업 평균(최소/평균/최대) ${t.avgs.map((a) => a.join('/')).join(' · ')} |`);
  }
}, 900000);
