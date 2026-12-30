// 대시보드가 쓰는, 이벤트가 아닌 자료: 만든 버전 · 제작 산출물(PROJECT.md) · 그림 목록 · 초안 수 · 사람이 적은 것(dash-notes.json).
// 못 읽은 것은 null로 둔다. 화면은 null을 「미측정」으로 적고 0으로 바꾸지 않는다.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { GAME, read } from './load.mjs';
import { assets, plan } from './audit.mjs';

const ROOT = join(GAME, '..');
const attempt = (fn) => { try { return fn(); } catch { return null; } };
const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });

/** PROJECT.md 제작 진행판의 산출물 표 → { items, done, checks, total, left: [[이름, 확인, 남은 것]] } */
export function board(text) {
  const rows = [...text.matchAll(/^\| (\d+ [^|]+?) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (\d)\/3 \|/gm)].map(([, name, a, b, c, n]) => ({ name, n: +n, left: [a, b, c].filter((x) => !x.trim().startsWith('✓')).map((x) => x.trim().replace(/^\S\s+/, '')) }));
  if (!rows.length) return null;
  return { items: rows.length, done: rows.filter((r) => r.n === 3).length, checks: rows.reduce((n, r) => n + r.n, 0), total: rows.length * 3, left: rows.filter((r) => r.n < 3).map((r) => [r.name, `${r.n} / 3`, r.left.join(' · ')]) };
}
/** 그림 목록 → { kinds: { 갈래: { 상태: 수 } }, member: { T01: 연결된 수 }, by: { 이벤트: [[그림, 상태]] }, open: 연결이 아닌 줄 } */
export function pictures(rows) {
  const kinds = {}, member = {}, by = {};
  for (const r of rows) {
    const k = (kinds[r.channel] ??= {});
    k[r.state] = (k[r.state] ?? 0) + 1;
    for (const id of String(r.event ?? '').split(/[,\s]+/).filter(Boolean)) (by[id] ??= []).push([r.file || r.name || r.key, r.state]);
    if (r.state === '연결') for (const id of String(r.member ?? '').match(/T\d+/g) ?? []) member[id] = (member[id] ?? 0) + 1;
  }
  return { kinds, member, by, open: rows.filter((r) => r.state !== '연결').map((r) => ({ ch: r.channel, state: r.state, name: r.name || r.key, file: r.file, note: r.note, who: String(r.member ?? '').match(/T\d+/g) ?? [] })) };
}

/** 지문에 넣는 파일. reach.json은 배포할 때마다 나머지에서 다시 만드는 결과라 뺀다(넣으면 배포본이 늘 「이전 버전」이 된다) */
export const stampFiles = () => ['src/core', 'data', 'config'].flatMap((d) => readdirSync(join(GAME, d), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'reach.json').map((f) => join(f.parentPath, f.name)).sort());
/** 게임 코드 · 자료의 지문. 108주 기록이 지금 자료로 잰 것인지 견준다 */
export function stamp() {
  const h = createHash('sha256');
  for (const f of stampFiles()) h.update(f.slice(GAME.length)).update(readFileSync(f));
  return h.digest('hex').slice(0, 16);
}

export const dash = () => ({
  sha: attempt(() => run('git', ['rev-parse', 'HEAD']).trim()), at: attempt(() => run('git', ['log', '-1', '--format=%cI']).trim()),
  board: attempt(() => board(read('../PROJECT.md'))),
  cg: attempt(() => pictures(JSON.parse(run('python3', ['04-scenario/cg-page.py', '--json'])))),
  plan: attempt(plan), assets: attempt(assets),
  pairs: attempt(() => JSON.parse(read('data/pair-common.json')).length),
  drafts: attempt(() => JSON.parse(read('data/pair-common.json')).filter((x) => x.status === '초안').length),
  free: attempt(() => JSON.parse(read('config/rules.json')).release.freeThroughDay.value),
  notes: ((n) => ({ ...n, balance: { ...n.balance, fresh: n.balance.data === stamp() } }))(JSON.parse(read('tools/event-tool/dash-notes.json'))),
  life: attempt(() => { const l = JSON.parse(read('tools/event-tool/dash-108.json')); return { ...l, fresh: l.v.data === stamp() }; }),
  shown: attempt(() => JSON.parse(read('tools/event-tool/dash-shown.json'))),
});
