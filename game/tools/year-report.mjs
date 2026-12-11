// 1년 밸런스 표: tests/year-sim.print.test.ts가 쓴 JSON(YEAR_SIM_OUT)을 읽어 마크다운 표를 찍는다(docs/balance-report-*.md 재료).
// 쓰는 법: YEAR_SIM=30 YEAR_SIM_DAYS=364 YEAR_SIM_OUT=/tmp/y.json npx vitest run tests/year-sim.print.test.ts && node tools/year-report.mjs /tmp/y.json
// 모든 숫자는 [계산 · 시뮬, 가안 값 기준]. 중앙값(가운데 판) · 사분위(p25~p75)로 적음.
import { readFileSync } from 'node:fs';

const runs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const STYLES = [['practice', '연습 위주'], ['mixed', '섞기'], ['field', '현장 위주']];
const inc = JSON.parse(readFileSync(new URL('../data/incidents.json', import.meta.url), 'utf8')).incidents;
const off = JSON.parse(readFileSync(new URL('../data/offseason.json', import.meta.url), 'utf8')).incidents;
const SIDE = Object.fromEntries([...inc.map((x) => [x.id, x.side]), ...off.map((x) => [x.id, '공백기'])]);
const q = (xs, p) => { const v = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) * p)] : null; };
const med = (xs) => q(xs, 0.5);
const man = (v) => (v === null ? '—' : `${Math.round(v / 10000).toLocaleString('ko-KR')}만`);
const by = (s) => runs.filter((r) => r.style === s);
const L = [];
const row = (...c) => L.push(`| ${c.join(' | ')} |`);
const N = by('mixed').length;

L.push(`판: 방식마다 ${N}판(시드 100 + 7k) · 날 0~${Math.max(...runs.map((r) => r.lastDay))} · 한 달 = 28일. 숫자는 모두 [계산 · 시뮬, 가안 값 기준].`, '');

L.push('### 1. 달마다 잔고(중앙값, 게임 달 끝)', '');
const months = Math.max(...runs.map((r) => r.balanceByMonth.length));
row('달(날)', ...STYLES.map(([, n]) => n));
row('---', ...STYLES.map(() => '---'));
for (let m = 0; m < months; m++) if (runs.some((r) => r.balanceByMonth[m] !== undefined && r.balanceByMonth[m] !== null)) row(`${m + 1}달(~${(m + 1) * 28 - 1}일)`, ...STYLES.map(([s]) => `${man(med(by(s).map((r) => r.balanceByMonth[m])))} (${man(q(by(s).map((r) => r.balanceByMonth[m]), 0.25))}~${man(q(by(s).map((r) => r.balanceByMonth[m]), 0.75))})`));

L.push('', '### 2. 돈 사건 · 흑자', '');
row('방식', '데뷔한 판', '데뷔 날(중앙)', '첫 회사 월 흑자(데뷔 뒤 몇째 달, 중앙)', '첫 정산 흑자(데뷔 뒤 달, 중앙 · 본 판)', '대출 판', '투자 판', '구조조정 판', '승급 판', '잔고 < 0 밤(중앙 · 최대)');
row('---', '---', '---', '---', '---', '---', '---', '---', '---', '---');
for (const [s, n] of STYLES) {
  const R = by(s), D = R.filter((r) => r.debutDay !== null);
  const fb = D.filter((r) => r.money.firstBlackDay !== null).map((r) => (r.money.firstBlackDay - r.debutDay) / 28);
  row(n, `${D.length}/${R.length}`, med(D.map((r) => r.debutDay)), med(D.map((r) => r.firstPlusMonth)) ?? '—',
    `${fb.length ? med(fb).toFixed(1) : '—'} · ${fb.length}/${D.length}`, R.filter((r) => r.money.loans).length, R.filter((r) => r.money.invest).length,
    R.filter((r) => r.money.cuts).length, R.filter((r) => r.money.tierUps.length).length, `${med(R.map((r) => r.negDays))} · ${Math.max(...R.map((r) => r.negDays))}`);
}

L.push('', '### 3. 팬 수(코어 / 라이트, 중앙값)', '');
const fanDays = [...new Set(runs.flatMap((r) => r.fansAt.map((f) => f.day)))].sort((a, b) => a - b);
row('날', ...STYLES.map(([, n]) => n));
row('---', ...STYLES.map(() => '---'));
for (const d of fanDays) {
  const cell = (s) => { const xs = by(s).map((r) => r.fansAt.find((f) => f.day === d)).filter(Boolean); return xs.length ? `${med(xs.map((f) => f.core)).toLocaleString('ko-KR')} / ${med(xs.map((f) => f.light)).toLocaleString('ko-KR')} (${xs.length}판)` : '—'; };
  row(`${d}일`, ...STYLES.map(([s]) => cell(s)));
}

L.push('', '### 4. 컴백마다 최고 순위 · 1위', '');
row('방식', '활동', '판', '최고 순위 중앙(p25~p75)', '1위 후보 판', '1위 판', '앨범 수입 중앙', '제작비');
row('---', '---', '---', '---', '---', '---', '---', '---');
for (const [s, n] of STYLES) for (let c = 1; c <= 4; c++) {
  const xs = by(s).map((r) => r.cycles.find((x) => x.cycle === c)).filter(Boolean);
  if (!xs.length) continue;
  row(n, c === 1 ? '데뷔' : `${c - 1}번째 컴백`, xs.length, `${med(xs.map((x) => x.bestRank))}위 (${q(xs.map((x) => x.bestRank), 0.25)}~${q(xs.map((x) => x.bestRank), 0.75)})`,
    xs.filter((x) => x.nominee).length, xs.filter((x) => x.win).length, man(med(xs.map((x) => x.revenue))), man(med(xs.map((x) => x.production))));
}
L.push('', '첫 1위 날:', '');
for (const [s, n] of STYLES) { const w = by(s).filter((r) => r.firstWinDay !== null); L.push(`- ${n}: ${w.length}/${by(s).length}판${w.length ? `, 중앙 ${med(w.map((r) => r.firstWinDay))}일(데뷔 뒤 ${med(w.map((r) => r.firstWinDay - r.debutDay))}일)` : ''}`); }

L.push('', '### 5. 연말 시상식', '');
row('방식', '시상식 본 판', '상 받은 판', '상 이름별');
row('---', '---', '---', '---');
for (const [s, n] of STYLES) {
  const R = by(s), saw = R.filter((r) => r.awards.length), won = R.filter((r) => r.awards.some((a) => a.prize));
  const cnt = {};
  for (const r of R) for (const a of r.awards) if (a.prize) cnt[`${a.award} ${a.prize}`] = (cnt[`${a.award} ${a.prize}`] ?? 0) + 1;
  row(n, `${saw.length}/${R.length}`, won.length, Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(' · ') || '—');
}

L.push('', '### 6. 멤버 체력 · 멘탈 바닥', '');
row('방식', '체력 최저(중앙 · 가장 낮은 판)', '멘탈 최저(중앙 · 가장 낮은 판)', '누가 20 아래인 날(중앙 · 최대)', '무너짐 기록 밤(중앙 · 최대)');
row('---', '---', '---', '---', '---');
for (const [s, n] of STYLES) {
  const R = by(s);
  row(n, `${med(R.map((r) => r.low.stamina)).toFixed(0)} · ${Math.min(...R.map((r) => r.low.stamina)).toFixed(0)}`, `${med(R.map((r) => r.low.mental)).toFixed(0)} · ${Math.min(...R.map((r) => r.low.mental)).toFixed(0)}`,
    `${med(R.map((r) => r.low.under20))} · ${Math.max(...R.map((r) => r.low.under20))}`, `${med(R.map((r) => r.low.breakdowns))} · ${Math.max(...R.map((r) => r.low.breakdowns))}`);
}

L.push('', '### 7. 사건 수(판 하나 평균, 종류별)', '');
const sides = ['멤버', '쌍', '회사', '팬', '기사', '현장', '공백기', '기타'];
row('방식', ...sides, '합');
row('---', ...sides.map(() => '---'), '---');
for (const [s, n] of STYLES) {
  const R = by(s), acc = Object.fromEntries(sides.map((k) => [k, 0]));
  for (const r of R) for (const [id, c] of Object.entries(r.incidents)) acc[SIDE[id] ?? '기타'] += c;
  const tot = Object.values(acc).reduce((a, b) => a + b, 0);
  row(n, ...sides.map((k) => (acc[k] / R.length).toFixed(1)), (tot / R.length).toFixed(1));
}
L.push('', '많이 열린 사건(세 방식 합, 판 하나 평균 상위 10):', '');
const all = {};
for (const r of runs) for (const [id, c] of Object.entries(r.incidents)) all[id] = (all[id] ?? 0) + c;
for (const [id, c] of Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 10)) L.push(`- ${id}(${SIDE[id] ?? '기타'}) ${(c / runs.length).toFixed(1)}`);
console.log(L.join('\n'));
