// 등급 개편 시뮬 표(평소엔 건너뜀). GRADE_SIM=시드 수 GRADE_SIM_OUT=파일 npx vitest run tests/grade-sim.print.test.ts --silent=false
import { it } from 'vitest';
import { simulateGrade } from './grade-sim';
import type { Style } from './debut-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!ENV.GRADE_SIM)('등급 개편 시뮬', async () => {
  const n = Number(ENV.GRADE_SIM) || 40;
  const seeds = Array.from({ length: n }, (_, i) => 100 + i * 7);
  const out = [];
  for (const style of ['practice', 'mixed', 'field'] as Style[]) for (const s of seeds) out.push(simulateGrade(style, s, 140, Number(ENV.GRADE_SIM_YEAR) || 0));
  const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { writeFileSync: (f: string, d: string) => void };
  fs.writeFileSync(ENV.GRADE_SIM_OUT ?? '/tmp/grade-sim.json', JSON.stringify(out));
}, 3600000);
