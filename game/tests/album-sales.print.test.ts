// 앨범 판매 분포(DEC-229 판 테두리 기준). 평소엔 건너뜀: ALBUM_SIM=시드 수 npx vitest run tests/album-sales.print.test.ts --silent=false
import { it } from 'vitest';
import { simulateYear } from './year-sim';
import { STYLE_NAME, type Style } from './debut-sim';
import { RULES as R } from '../src/core/config';
import { gameYearDays } from '../src/core/calendar';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!ENV.ALBUM_SIM)('앨범 판매 분포(데뷔부터 2년)', () => {
  const n = Number(ENV.ALBUM_SIM) || 30;
  const two = 2 * gameYearDays(R), year = gameYearDays(R);
  const q = (v: number[], p: number) => v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))]! : 0;
  const border = R.recordShop?.border;
  for (const style of ['practice', 'mixed', 'field'] as Style[]) {
    const runs = Array.from({ length: n }, (_, i) => simulateYear(style, 100 + i * 7, 140 + two)).filter((r) => r.debutDay !== null);
    const sold = runs.map((r) => (r.albums ?? []).filter((a) => a.day < r.debutDay! + two).map((a) => ({ sales: a.sales, age: a.day - r.debutDay! })));
    const all = sold.flat().map((a) => a.sales).sort((a, b) => a - b);
    const nth = (k: number) => sold.map((a) => a[k]?.sales).filter((x): x is number => x !== undefined).sort((a, b) => a - b);
    console.log(`${STYLE_NAME[style]} 판 ${runs.length} 앨범 ${all.length} 판당 ${(all.length / runs.length).toFixed(1)} · 전체 p10/25/50/75/90/97/max = ${[.1, .25, .5, .75, .9, .97, 1].map((p) => q(all, p)).join('/')}`);
    console.log(`  순서별 중앙값: ${Array.from({ length: 8 }, (_, k) => q(nth(k), .5)).join(' · ')} · 첫 앨범 p10/50/90: ${[.1, .5, .9].map((p) => q(nth(0), p)).join('/')}`);
    if (border) for (const [name, need] of Object.entries(border)) {
      const has = (lim: number) => sold.filter((a) => a.some((x) => x.age < lim && x.sales >= need)).length;
      console.log(`  ${name} ${need}: 첫 앨범 ${sold.filter((a) => a[0] && a[0].sales >= need).length}/${runs.length} · 1년 안 ${has(year)}/${runs.length} · 2년 안 ${has(two)}/${runs.length} · 앨범 비율 ${(all.filter((x) => x >= need).length / all.length).toFixed(2)}`);
    }
    console.log('  RAW ' + JSON.stringify(sold.map((a) => a.map((x) => [x.sales, x.age]))));
  }
}, 3600000);
