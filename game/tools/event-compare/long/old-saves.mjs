// 옛 저장 잇기: node old-saves.mjs <고치기 전 game> <새 game> <기록 폴더> [--runs 101:first,303:rand]
// 고치기 전 코드로 여러 날의 저장을 만들고, 그 저장을 두 코드에서 불러 4주씩 더 진행해 견준다.
import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.mjs';
import { newGame, play, load, cells } from './play.mjs';
import { diff, show } from './diff.mjs';

const DAYS = [3, 10, 31, 59, 87, 136], MORE = 28;
const args = process.argv.slice(2);
const opt = (k, v) => { const i = args.indexOf(k); return i < 0 ? v : args.splice(i, 2)[1]; };
const runs = opt('--runs', '101:first,303:rand,404:lazy,505:rand').split(','), child = args[0] === '--child';
if (child) args.shift();
const [a, b, out] = args.map((x) => resolve(x));
if (!out) { console.error('node old-saves.mjs <고치기 전 game> <새 game> <기록 폴더>'); process.exit(2); }

if (!child) {
  mkdirSync(out, { recursive: true });
  const old = await bundle(a, `${out}/old.mjs`), neu = await bundle(b, `${out}/new.mjs`);
  const t = Date.now();
  const codes = await Promise.all([0, 1].map((j) => new Promise((done) => {
    const mine = runs.filter((_, i) => i % 2 === j);
    if (!mine.length) return done(0);
    fork(fileURLToPath(import.meta.url), ['--child', old, neu, out, '--runs', mine.join(',')]).on('exit', done);
  })));
  console.log(`모두 ${((Date.now() - t) / 1000).toFixed(1)}초 · ${codes.some(Boolean) ? '다른 것이 있음' : '모두 같음'}`);
  process.exit(codes.some(Boolean) ? 1 : 0);
}

const [O, N] = [await import(a), await import(b)];
let bad = 0;
for (const spec of runs) {
  const [seed, style] = spec.split(':');
  const made = play(O, newGame(O, Number(seed), style), DAYS.at(-1) + 1, { snapAt: DAYS });
  for (const day of DAYS) {
    const snap = made.snaps[day], name = `${spec} day ${day} 저장`;
    if (!snap) { console.log(`못 만듦 ${name} (진행이 day ${made.end}에서 끝남)`); bad++; continue; }
    writeFileSync(`${out}/${seed}-${style}-d${day}.save.json`, snap.save);
    const go = (M) => {
      try {
        const run = load(M, snap), first = { day: run.s.day, phase: run.s.phase, cells: cells(M, run.s), acts: ['불러옴'] };
        const r = play(M, run, day + MORE);
        return { ...r, rows: [first, ...r.rows] };
      } catch (e) { return { rows: [], problems: [`불러오기 오류: ${e.stack?.split('\n').slice(0, 4).join(' | ')}`], end: -1 }; }
    };
    const x = go(O), y = go(N), r = diff(x, y);
    if (r.at) bad++;
    console.log(show(`${name} → day ${x.end} (${x.rows.length}줄)${x.problems.length ? ` · 옛 코드 멈춤/오류 ${x.problems.length}` : ''}`, r));
  }
}
process.exit(bad ? 1 : 0);
