import { readFileSync } from 'node:fs';
import MOVES from './moves.mjs';
// node table.mjs <기록 폴더>/result.json
if (!process.argv[2]) { console.error('node table.mjs <result.json>'); process.exit(2); }
const R = JSON.parse(readFileSync(process.argv[2]));
const ALIAS = (id) => [id, 'seen:' + id, ...(/^[^\/]+$|^PAIR\//.test(id) ? ['scene:' + id, 'seen:TUT/' + id] : []), 'seen:TUT/' + id.split('/').pop(), 'scene:' + id.split('/').pop()];
const find = (g, id) => ALIAS(id).filter((k) => g[k]).map((k) => [k, g[k]]);
console.log('옮긴 것\t정한 날\t' + R.map((r) => r.spec + ' 전 → 뒤').join('\t'));
for (const [id, day, until] of MOVES) {
  const cell = (g) => { const f = find(g, id); if (!f.length) return '-'; return f.map(([k, v]) => k.split(/[:]/)[0].slice(0, 4) + '@' + [...new Set(v.map((x) => x.day))].slice(0, 4).join(',') + (v.length > 1 ? '(x' + v.length + ')' : '')).join(' '); };
  console.log(`${id}\t${day}${until > day ? '~' + until : ''}\t` + R.map((r) => cell(r.base) + ' → ' + cell(r.moved)).join('\t'));
}
const movedKeys = new Set(MOVES.flatMap(([id]) => ALIAS(id)));
const kindOf = (k) => k.replace(/^seen:/, 's:').split(/[\/:]/).slice(0, k.startsWith('seen:') || k.startsWith('scene:') ? 2 : 1).join(':');
for (const r of R) {
  const sum = {};
  for (const k of new Set([...Object.keys(r.base), ...Object.keys(r.moved)])) {
    if (movedKeys.has(k) || k.startsWith('inbox:')) continue;
    const a = r.base[k], b = r.moved[k], t = (sum[kindOf(k)] ??= { n: 0, gone: [], fresh: [], shift: [], dup: [] });
    if (a) t.n++;
    if (a && !b) t.gone.push(k);
    if (!a && b) t.fresh.push(k);
    if (a && b) { const d = Math.min(...b.map((x) => x.day)) - Math.min(...a.map((x) => x.day)); if (d) t.shift.push([k, d]); if (b.length > a.length) t.dup.push(`${k} ${a.length}→${b.length}`); }
  }
  console.log('\n== ' + r.spec);
  for (const [k, t] of Object.entries(sum)) if (t.gone.length || t.shift.length || t.fresh.length || t.dup.length)
    console.log(k, '원래', t.n, '사라짐', t.gone.length, t.gone.slice(0, 6).join(' '), '| 새로', t.fresh.length, '| 날 바뀜', t.shift.length, t.shift.length ? Math.min(...t.shift.map((x) => x[1])) + '~' + Math.max(...t.shift.map((x) => x[1])) : '', '| 늘어남', t.dup.length, t.dup.slice(0, 3).join(', '));
}
