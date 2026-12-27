// node compare.mjs <기준 기록 폴더> <견줄 기록 폴더>
// node compare.mjs --state <dump A.json> <dump B.json>   (run.mjs --dump로 적은 저장 두 개에서 다른 칸의 길)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { diff, show } from './diff.mjs';

const args = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
if (args[0] === '--state') {
  const out = [];
  const walk = (a, b, path) => {
    if (out.length >= 40) return;
    if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], path ? `${path}.${k}` : k); return; }
    if (a !== b) out.push(`${path}: ${JSON.stringify(a)?.slice(0, 120)} → ${JSON.stringify(b)?.slice(0, 120)}`);
  };
  const [a, b] = [read(args[1]), read(args[2])];
  delete a.story; delete b.story;
  walk(a, b, '');
  console.log(out.join('\n') || '같음(story 빼고)');
  process.exit(out.length ? 1 : 0);
}
const [A, B] = args;
const files = readdirSync(A).filter((f) => /^\d+-[a-z]+\.json$/.test(f)).sort();
if (!files.length) throw new Error(`기록 없음: ${A}`);
let bad = 0;
for (const f of files) {
  if (!existsSync(`${B}/${f}`)) { console.log(`없음   ${f}`); bad++; continue; }
  const [a, b] = [read(`${A}/${f}`), read(`${B}/${f}`)];
  const r = diff(a, b);
  if (r.at) bad++;
  console.log(show(`${f} (${a.rows.length}줄, day ${a.end}까지)`, r));
  if (r.at) {
    const w = a.weeks.find((x, i) => JSON.stringify(x) !== JSON.stringify(b.weeks[i]));
    if (w) console.log(`  주간 수치가 처음 다른 주 ${w.week}\n    A: ${JSON.stringify(w)}\n    B: ${JSON.stringify(b.weeks[a.weeks.indexOf(w)])}`);
  }
}
console.log(bad ? `다른 기록 ${bad}/${files.length}` : `${files.length}개 모두 같음`);
process.exit(bad ? 1 : 0);
