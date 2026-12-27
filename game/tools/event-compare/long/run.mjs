// node run.mjs <game 폴더> <기록 폴더> [--days 168] [--runs 101:first,202:last,...] [--jobs 2]
// node run.mjs <game 폴더> <기록 폴더> --dump 202:last:45   (그 날 저장 전체를 적음)
import { fork } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.mjs';
import { newGame, play } from './play.mjs';

const RUNS = '101:first,707:last,303:rand,404:lazy,505:rand,606:first';
const args = process.argv.slice(2);
const opt = (k, v) => { const i = args.indexOf(k); return i < 0 ? v : args.splice(i, 2)[1]; };
const days = Number(opt('--days', 168)), runs = opt('--runs', RUNS).split(','), jobs = Number(opt('--jobs', 2));
const dumpArg = opt('--dump'), code = opt('--code');
const [game, out] = args.map((x) => resolve(x));
if (!out) { console.error('node run.mjs <game 폴더> <기록 폴더>'); process.exit(2); }

async function one(file, spec) {
  const M = await import(file);
  const [seed, style, day] = spec.split(':');
  const t = Date.now();
  const dump = day === undefined ? undefined : { day: Number(day) };
  const r = play(M, newGame(M, Number(seed), style), dump ? dump.day + 1 : days, { dump });
  if (dump) { writeFileSync(`${out}/dump-${seed}-${style}-${day}.json`, dump.save ?? 'null'); return; }
  writeFileSync(`${out}/${seed}-${style}.json`, JSON.stringify({ seed: Number(seed), style, days, rows: r.rows, weeks: r.weeks, problems: r.problems, end: r.end }));
  const w = r.weeks.at(-1) ?? {};
  console.log(`${spec}: day ${r.end} · ${((Date.now() - t) / 1000).toFixed(1)}초 · ${JSON.stringify(r.n)} · 잔고 ${w.balance} 인원 ${w.members} 데뷔 ${w.debut}${r.problems.length ? `\n  문제: ${r.problems.join('\n  ')}` : ''}`);
}

if (code) { for (const spec of runs) await one(code, spec); }
else {
  mkdirSync(out, { recursive: true });
  const file = await bundle(game, `${out}/code.mjs`);
  if (dumpArg) await one(file, dumpArg);
  else {
    const t = Date.now();
    const fails = await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((done) => {
      const mine = runs.filter((_, i) => i % jobs === j);
      if (!mine.length) return done(0);
      fork(fileURLToPath(import.meta.url), [game, out, '--code', file, '--days', String(days), '--runs', mine.join(',')]).on('exit', done);
    })));
    console.log(`모두 ${((Date.now() - t) / 1000).toFixed(1)}초 → ${out}`);
    process.exit(fails.some(Boolean) ? 1 : 0);
  }
}
