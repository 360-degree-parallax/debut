// 대시보드의 「기획 대조」와 「안 쓰는 파일」: 만드는 때에 저장소를 읽어 견준다. 고치거나 지우지 않는다.
// 기획 대조 = plan-check.json의 줄마다 게임 값(config) · 문서의 숫자 · 결정 기록을 나란히 놓는다. 문서가 지난 값이면 문서를 고치면 된다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GAME } from './load.mjs';

const ROOT = join(GAME, '..'), text = (f) => readFileSync(join(ROOT, f), 'utf8');
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);

// ── 기획 대조
/** 결정 기록 → { 'DEC-359': 상태 } */
export const decisions = (md) => Object.fromEntries([...md.matchAll(/^\| (DEC-\d+) \| ([^|]+) \|/gm)].map((m) => [m[1], m[2].trim()]));
const gone = (state) => /^(대체|폐기|철회|보류|DEC-\d+로 대체|변경 →)/.test(state ?? '');
const SHOW = { week: (n) => `${Math.floor(n / 7) + 1}주차`, won: (n) => `${n.toLocaleString('ko-KR')}원`, score: (n) => `${(n * 100).toLocaleString('ko-KR')}점`, n: (n) => String(n) };
const READ = { week: (s) => `${+s}주차`, won: (s) => `${(+s.replace(/,/g, '')).toLocaleString('ko-KR')}원`, score: (s) => `${(+s.replace(/,/g, '')).toLocaleString('ko-KR')}점`, n: (s) => String(+s.replace(/,/g, '')) };
/** 줄마다 { group, name, real, from, state(가안 · 확정), dec, decState, docs: [{ file, line, says, ok }], verdict: 'ok' · 'doc' · 'judge' · 'none' } */
export function planOf(rows, rules, decs, read) {
  return rows.map((r) => {
    const own = at(rules, r.at.split('#')[0]), raw = r.at.includes('#') ? at(own.value, r.at.split('#')[1]) : own?.value, real = raw === undefined ? null : SHOW[r.as ?? 'n'](raw);
    const docs = (r.docs ?? []).map(({ file, find }) => {
      const body = read(file), m = body?.match(new RegExp(find, 'm')), says = m ? READ[r.as ?? 'n'](m[1]) : null;
      return { file, line: m ? body.slice(0, m.index + m[0].indexOf(m[1])).split('\n').length : null, says, ok: says === real };
    });
    const decState = r.dec ? decs[r.dec] ?? '없음' : null, wrong = docs.some((d) => !d.ok);
    const verdict = real === null || wrong ? 'doc' : r.ask || (decState && (decState === '없음' || gone(decState))) ? 'judge' : docs.length ? 'ok' : 'none';
    return { group: r.group, name: r.name, real, from: `game/config/rules.json · ${r.at.replace('#', '.')}`, state: own?.status ?? null, dec: r.dec ?? null, decState: decState?.slice(0, 80) ?? null, docs, verdict, ...(r.ask ? { ask: r.ask } : {}) };
  });
}
/** 근거로 적은 결정이 이미 대체 · 폐기된 게임 값 */
export function oldBasis(rules, decs) {
  const out = [], walk = (o, path) => {
    if (!o || typeof o !== 'object') return;
    if ('value' in o && 'source' in o) { const ids = [...new Set(String(o.source).match(/DEC-\d+/g) ?? [])]; if (ids.length && ids.every((d) => !decs[d] || gone(decs[d]))) out.push({ at: path, decs: ids.map((d) => `${d} ${decs[d]?.slice(0, 60) ?? '기록 없음'}`) }); return; }
    for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(rules, '');
  return out;
}
/** 현행 문서에서 지난 무료 구간(4주차 · 첫 월말)을 지금 것처럼 적은 줄. 지난 기록이라고 밝힌 줄은 뺀다 */
export const staleFree = (files, read) => files.flatMap((file) => read(file).split('\n').flatMap((l, i) => (/(4주차|첫 (월말|평가)|5주차).{0,40}(구매|무료|유료)|(구매|무료|유료).{0,40}(4주차|첫 월말|5주차)/.test(l) && !/8주|DEC-359|처음 기획|그 전에|전에는|옛|당시|안내 없이/.test(l) ? [{ file, line: i + 1, text: l.trim().slice(0, 160) }] : [])));
const LIVE_DOCS = ['00-bible', '08-spec/systems', '09-handoff', 'game/docs'];
const mdIn = (dir) => readdirSync(join(ROOT, dir), { recursive: true }).filter((f) => f.endsWith('.md') && !/text-handoff|archive/.test(f)).map((f) => `${dir}/${f}`);
export function plan() {
  const rules = JSON.parse(text('game/config/rules.json')), decs = decisions(text('06-decisions/decision-log.md')), read = (f) => (existsSync(join(ROOT, f)) ? text(f) : null);
  return { rows: planOf(JSON.parse(text('game/tools/event-tool/plan-check.json')).rows, rules, decs, read), basis: oldBasis(rules, decs), stale: staleFree(LIVE_DOCS.flatMap(mdIn), read) };
}

// ── 안 쓰는 파일
const under = (dir) => readdirSync(join(GAME, dir), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(GAME.length + 1));
const stem = (f) => f.replace(/\.[^./]+$/, '');
/** files: [{ path(public 아래), bytes }], sources: [[파일, 글]] → { unused, check, old, broken } */
export function assetsOf(files, sources) {
  const words = new Map(), pat = [], has = new Set(files.map((f) => f.path)), broken = [];
  for (const [file, body] of sources) {
    for (const [w] of body.matchAll(/[\w./@~\-가-힣]+/g)) { const set = words.get(w) ?? words.set(w, new Set()).get(w); set.add(file); }
    if (!/\.tsx?$/.test(file)) continue;
    // 코드가 그때 만드는 주소: `art/practice/${set}-${stage}.webp`
    body.split('\n').forEach((l, i) => { for (const [, t] of l.matchAll(/`([^`]*\$\{[^`]*)`/g)) {
      const path = t.replace(/^\$\{import\.meta\.env\.BASE_URL\}/, '');
      if (!/^[a-z][\w-]*\/[^$]*\$\{/.test(path)) continue;
      const re = path.split(/\$\{[^}]*\}/).map((x) => x.replace(/[.*+?^()|[\]\\{}$]/g, '\\$&')).join('[^/]*');
      pat.push([new RegExp(`^${re}`), `${file}:${i + 1}`]);
    }
    // 이어 붙이는 이름: 'weekend/meeting-' + n, `c-${name}`, `${곡}-thin`
    const esc = (x) => x.replace(/[.*+?^()|[\]\\{}$]/g, '\\$&');
    for (const [, head] of l.matchAll(/['"`]\.?\/?([a-z][\w/.-]*[-/])(?:['"]\s*\+|\$\{|['"]\s*[,)])/g)) if (head !== 'art/' && head !== 'audio/') pat.push([new RegExp(`(^|/)${esc(head)}[^/]*$`), `${file}:${i + 1}`]);
    for (const [, tail] of l.matchAll(/\}(-[a-z]\w*)[`.]/g)) pat.push([new RegExp(`${esc(tail)}\\.\\w+$`), `${file}:${i + 1}`]);
    });
  }
  const top = new Set(files.map((f) => f.path.split('/')[0]));
  for (const [w, from] of words) if (/\.(webp|png|svg|mp3|ogg|woff2?)$/.test(w) && !/T0x/.test(w) && top.has(w.replace(/^\.?\//, '').split('/')[0]) && w.includes('/') && !has.has(w.replace(/^\.?\//, ''))) broken.push({ path: w, from: [...from].slice(0, 3) });
  const seen = (f) => { const s = stem(f), b = s.split('/').at(-1); return new Set([f, './' + f, '/' + f, s, b, f.split('/').at(-1)].flatMap((w) => [...words.get(w) ?? []])); };
  const out = { unused: [], check: [], old: [] };
  for (const f of files) {
    if (/(^|\/)(README|OFL|[\w-]*-OFL|manifest)\.\w+$/.test(f.path)) continue; // 사용권 · 설명 · 목록
    const base = f.path.replace(/\.(sm|face)(\.\w+)$/, '$2'), used = seen(base), row = { path: f.path, kb: Math.ceil(f.bytes / 1024) };
    if (used.size) { if ([...used].every((x) => /src\/core\/save|expression-alias|-prev\./.test(x))) out.old.push({ ...row, why: [...used].join(', ') }); continue; }
    const by = [...new Set(pat.filter(([re]) => re.test(base)).map(([, w]) => w))], cut = stem(base).split('/').at(-1).match(/^(.+)-(\w+)$/);
    if (!by.length && cut && words.has(cut[1]) && words.has(cut[2])) by.push(...[...words.get(cut[1])].slice(0, 1)); // 「곡 이름」과 「편곡」을 따로 적어 두고 잇는 것
    (by.length ? out.check : out.unused).push({ ...row, why: by.length ? `주소를 그때 만들어요 · ${by.slice(0, 2).join(', ')}` : '이름을 적은 코드 · 자료가 없어요' });
  }
  return { ...out, broken };
}
/** 내용이 똑같은 파일 묶음 */
function same(files) {
  const size = Map.groupBy(files, (f) => f.bytes), out = [];
  for (const l of size.values()) if (l.length > 1) for (const g of Map.groupBy(l, (f) => createHash('sha1').update(readFileSync(join(GAME, 'public', f.path))).digest('hex')).values()) if (g.length > 1) out.push({ paths: g.map((f) => f.path), kb: Math.ceil(g[0].bytes / 1024) });
  return out;
}
export function assets() {
  const files = under('public').map((f) => ({ path: f.slice(7), bytes: statSync(join(GAME, f)).size })).filter((f) => !/^(sw\.js|manifest\.webmanifest)$/.test(f.path));
  const names = [...['src', 'data', 'config'].flatMap(under).filter((f) => /\.(tsx?|json|css)$/.test(f) && f !== 'data/reach.json'), 'index.html', 'vite.config.ts', 'public/sw.js', 'public/manifest.webmanifest', 'public/activity-cards/manifest.json'];
  return { total: files.length, mb: Math.round(files.reduce((n, f) => n + f.bytes, 0) / 1048576), ...assetsOf(files, names.map((f) => [f, readFileSync(join(GAME, f), 'utf8')])), same: same(files) };
}
