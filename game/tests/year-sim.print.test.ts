// 1년 · 회사 돈 시뮬 표 찍기(평소엔 건너뜀). YEAR_SIM=시드 수 npx vitest run tests/year-sim.print.test.ts --silent=false
// YEAR_SIM_DAYS=끝 날(기본 500) · YEAR_SIM_OUT=파일이면 결과 JSON을 씀(보고서 표 만들기용, tools/year-report.mjs).
import { it } from 'vitest';
import { moneySummary, simulateYear, type YearRun } from './year-sim';
import { STYLE_NAME, type Style } from './debut-sim';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!ENV.YEAR_SIM)('1년 시뮬 표', async () => {
  const n = Number(ENV.YEAR_SIM) || 30;
  const until = Number(ENV.YEAR_SIM_DAYS) || 500;
  const seeds = Array.from({ length: n }, (_, i) => 100 + i * 7);
  const out: YearRun[] = [];
  console.log('| 방식 | 데뷔 | 첫 회사 흑자 달(중앙) | 첫 정산 흑자(데뷔 뒤 달, 중앙 · 본 판) | 데뷔 날 잔고 | 데뷔 뒤 최저 잔고(중앙) | 끝 잔고(중앙 · 최대) | 대출 · 투자 · 구조조정 판 |');
  for (const style of ['practice', 'mixed', 'field'] as Style[]) {
    const runs = seeds.map((s) => simulateYear(style, s, until));
    out.push(...runs);
    const m = moneySummary(runs);
    console.log(`| ${STYLE_NAME[style]} | ${m.debuted}/${n} | ${m.firstPlus} | ${m.firstBlack} · ${m.blackRuns}/${m.debuted} | ${m.atDebut} | ${m.minBal} | ${m.endBal} · ${m.maxEnd} | ${m.loanRuns} · ${m.investRuns} · ${m.cutRuns} |`);
  }
  if (ENV.YEAR_SIM_OUT) {
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { writeFileSync: (f: string, d: string) => void };
    fs.writeFileSync(ENV.YEAR_SIM_OUT, JSON.stringify(out));
  }
}, 3600000);
