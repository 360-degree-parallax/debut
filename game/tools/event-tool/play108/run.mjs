// 108주 자동 플레이 600판(플레이 방식 6 × 시드 100). 한 판이 끝날 때마다 따로 남기고, 다시 부르면 없는 판만 돈다.
//   node tools/event-tool/play108/run.mjs --out <폴더>            600판(4코어 약 2시간)
//     --seeds 2 앞의 시드 몇 개만 · --ways normal,quiet(실험용 field) · --jobs 4 · --days 756 · --game <실험본 game 폴더>
// 게임 코드 · 자료 · 이 러너가 바뀌면 지난 판과 섞지 않도록 멈춘다. 새 폴더를 쓴다.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { catalog } from './catalog.mjs';
import { prepare } from './pilot.mjs';
import { DAYS, SEEDS, run } from './play.mjs';
import { ANY, WAYS } from './ways.mjs';
import { ready } from './ears.mjs';

if (!isMainThread) {
  const { dir, out, list, days, C, marks } = workerData, M = await import(dir + '/game.mjs'), P = await import(dir + '/pilot.mjs');
  parentPort.on('message', (i) => {
    if (i === null) return process.exit(0);
    const [way, seed] = list[i], file = join(out, `${way}-${seed}.json.gz`); let r;
    try { r = run(M, P, C, way, seed, days, { marks }); } catch (e) { r = { way, seed, end: 0, state: '러너 오류', why: [String(e.stack).slice(0, 900)], rows: [], days: [], members: [] }; }
    writeFileSync(file + '.part', gzipSync(JSON.stringify(r))); renameSync(file + '.part', file);
    parentPort.postMessage([way, seed, r.state, r.end, r.ms]);
  });
  parentPort.postMessage(null);
} else {
  const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
  const game = resolve(arg('game', join(import.meta.dirname, '../../..'))), out = resolve(arg('out')), days = +arg('days', DAYS), ways = arg('ways', Object.keys(WAYS).join()).split(',').filter((w) => { if (!ANY[w]) throw Error('없는 방식: ' + w); return true; }), seeds = SEEDS.slice(0, +arg('seeds', 100));
  mkdirSync(out, { recursive: true });
  const h = createHash('sha256'); for (const [root, dirs] of [[game, ['src', 'data', 'config']], [import.meta.dirname, ['.']]]) for (const d of dirs) for (const f of readdirSync(join(root, d), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !/sum\.mjs$|\.json$/.test(root === game ? '' : f.name)).map((f) => join(f.parentPath, f.name)).sort()) h.update(f.slice(root.length)).update(readFileSync(f));
  const key = h.digest('hex').slice(0, 16), note = join(out, 'about.json'), git = (...a) => execFileSync('git', a, { cwd: game, encoding: 'utf8' }).trim();
  if (existsSync(note) && JSON.parse(readFileSync(note)).key !== key) throw Error('이 폴더의 판은 다른 버전으로 돈 것이에요. 새 폴더를 쓰세요.');
  const list = seeds.flatMap((s) => ways.map((w) => [w, s])).filter(([w, s]) => !existsSync(join(out, `${w}-${s}.json.gz`)));
  if (!existsSync(note)) writeFileSync(note, JSON.stringify({ key, sha: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain', '--', 'src', 'data', 'config') !== '', at: new Date().toISOString(), days, ways, seeds, total: ways.length * seeds.length }, null, 1));
  const dir = join(out, 'build'); await prepare(game, dir); const C = catalog(), marks = await ready(); let next = 0, done = 0; console.log(`남은 판 ${list.length}`);
  await Promise.all(Array.from({ length: Math.min(list.length, +arg('jobs', availableParallelism())) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { dir, out, list, days, C, marks }, resourceLimits: { maxOldGenerationSizeMb: 3000 } });
    w.on('message', (m) => { if (m) console.log(`${++done}/${list.length} ${m.join(' ')}`); w.postMessage(next < list.length ? next++ : null); });
    w.once('error', no); w.once('exit', () => ok());
  })));
}
