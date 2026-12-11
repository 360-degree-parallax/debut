// 데뷔 평가 통과율 표 찍기(평소엔 건너뜀). DEBUT_SIM=시드 수 npx vitest run tests/debut-sim.print.test.ts --silent=false
import { it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { simulateDebut, STYLE_NAME, type Style } from './debut-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const OLD = [45, 52, 58]; // 옛 6명 오디션 흐름 기준(2026-12-11 앞)
it.skipIf(!ENV.DEBUT_SIM)('데뷔 평가 통과율 표', () => {
  const n = Number(ENV.DEBUT_SIM) || 60;
  const seeds = Array.from({ length: n }, (_, i) => 100 + i * 7);
  const now = R.opening.checkpoints.map((c) => c.target);
  console.log(`| 방식 | 옛 기준 ${OLD.join(' · ')} | 새 기준 ${now.join(' · ')} |`);
  for (const st of ['practice', 'mixed', 'field'] as Style[]) {
    const runs = seeds.map((s) => simulateDebut(st, s));
    const rate = (T: number[]) => T.map((t, i) => `${Math.round((runs.filter((r) => (r.checks[i]?.avg ?? 0) >= t).length / n) * 100)}%`).join(' · ');
    console.log(`| ${STYLE_NAME[st]} | ${rate(OLD)} | ${rate(now)} |`);
  }
}, 600000);
