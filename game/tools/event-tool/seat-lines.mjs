// 이벤트의 글마다 원본 자리를 정한다. 꼬리표가 알려 준 자리 → 앞뒤 줄과 가까운 같은 글 → 하나뿐인 같은 글 → 이름 · 숫자를 끼워 넣은 글 차례.
// 어디에도 없으면 추출기가 지은 설명인지 본다. 그것도 아니면 left에 남고 build.mjs --check가 멈춘다.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from '@babel/parser';
import { source } from './source.mjs';

const CUT = /(\\n|[\n|\u3000])/, esc = (t) => t.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
const core = (t) => t.replace(/\\(['"`])/g, '$1').replace(/\*\*/g, '').trim().replace(/^[〔(「“]|[〕)」”]$/g, '').trim();
/** 대본에 적는 머리표(「31:승 」 · 「> 」 · 「이름:」 · 「첨부 · 」)를 뗀 꼴까지 */
const HEAD = [/^[^\s:：]{1,12}[:：]\s*(?=\S)/, /^(?:\d+:)?(?:\d\d\s?)?[가-힣_]\s+(?=\S)/, /^\d+:[가-힣_]?\s*/, /^\*\*[^*]+\*\*\s*/, /^[가-힣]{2,4}\s*[「“]/, /^>\s*/, /^첨부 · /, /^\((?:사진|영상)\)\s*/];
const forms = (t) => [...new Set([t, core(t), ...HEAD.filter((r) => r.test(t)).map((r) => core(t.replace(r, '')))])];

/** 원본의 글 토막 전부: { file, at(json이면 칸의 길, 코드면 몇 번째 글), part, t, ord } */
function segments({ json, code }) {
  const segs = [], add = (file, at, text, base) => {
    let from = 0;
    text.split(CUT).forEach((t, i) => { const a = from; from += t.length; if (i % 2 === 0 && t.trim()) segs.push({ file, at, part: i / 2, a, b: from, t, ord: base + a }); });
    if (CUT.test(text)) segs.push({ file, at, part: -1, a: 0, b: from, t: text, ord: base });
  };
  for (const [file, o] of Object.entries(json)) { let n = 0; const go = (v, p) => { if (typeof v === 'string') { add(file, p, v, n); n += v.length + 1000; } else if (v && typeof v === 'object') for (const k of Object.keys(v)) go(v[k], [...p, Array.isArray(v) ? +k : k]); }; go(o, []); }
  for (const [file, list] of Object.entries(code)) list.forEach((x, i) => add(file, i, x.raw.slice(1, x.raw.endsWith('${') ? -2 : -1), x.start));
  return segs;
}
/** 추출기 코드에 적힌 글: 이벤트 맵이 스스로 붙이는 설명 */
function toolSays() {
  const says = new Set(), made = [], see = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(see);
    if (n.type === 'StringLiteral') for (const p of n.value.split(CUT)) says.add(core(p));
    if (n.type === 'TemplateLiteral' && n.quasis.some((q) => /[가-힣]/.test(q.value.cooked))) made.push(new RegExp(`^${n.quasis.map((q) => esc(q.value.cooked)).join('[\\s\\S]*?')}$`));
    if (n.type === 'BinaryExpression' && n.operator === '+') { const l = []; const go = (x) => (x.type === 'BinaryExpression' && x.operator === '+' ? (go(x.left), go(x.right)) : l.push(x.type === 'StringLiteral' ? esc(x.value) : '[\\s\\S]*?')); go(n); if (/[가-힣]{2}/.test(l.join(''))) made.push(new RegExp(`^${l.join('')}$`)); }
    for (const k in n) if (!/^(loc|extra|.*Comments)$/.test(k)) see(n[k]);
  };
  for (const f of readdirSync(import.meta.dirname)) if (f.endsWith('.mjs') && !/^(build|check-db|trace|load|source|seat)/.test(f)) see(parse(readFileSync(join(import.meta.dirname, f), 'utf8'), { sourceType: 'module' }).program);
  return (t) => says.has(core(t)) || made.some((r) => r.test(t));
}
const trace = () => {
  const dir = mkdtempSync(join(tmpdir(), 'event-trace-')), out = join(dir, 'trace.json');
  try { execFileSync(process.execPath, [join(import.meta.dirname, 'trace-run.mjs'), out], { env: { ...process.env, EVENT_TOOL_TRACE: '1' }, stdio: ['ignore', 'ignore', 'inherit'] }); return JSON.parse(readFileSync(out, 'utf8')); } finally { rmSync(dir, { recursive: true, force: true }); }
};
const pairs = (t) => { const o = new Set(); for (let i = 1; i < t.length; i++) o.add(t[i - 1] + t[i]); return o; };
const alike = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return (2 * n) / (a.size + b.size || 1); };

/**
 * raw = [{ id, src, lines: [글] }] → { segs, seats: { id: [[토막 번호, …] | 'say' | 'num' | null] }, count, left }
 * 'say' = 이벤트 맵이 지은 설명, 'num' = 수치로 만든 설명. 토막이 여럿이면 여러 글을 이어 붙인 줄
 */
export function seatLines(raw, src = source()) {
  const segs = segments(src), { events, seats } = trace(), made = toolSays();
  const idx = new Map(); segs.forEach((s, n) => { for (const k of forms(s.t)) { const l = idx.get(k); if (l) l.push(n); else idx.set(k, [n]); } });
  const where = new Map(), codeAt = new Map();
  for (const [f, l] of Object.entries(src.code)) l.forEach((x, i) => codeAt.set(`${f}#${x.start + 1}`, i));
  segs.forEach((s, n) => where.set(JSON.stringify([s.file, s.at, s.a, s.b]), n));
  const segOf = (n) => { const s = seats[n]; return where.get(JSON.stringify([s.file, s.path ?? codeAt.get(`${s.file}#${s.start}`), ...s.part])); };
  /** 이름 · 숫자가 들어가는 칸이 있는 글은 칸을 비워 견준다 */
  const holes = segs.flatMap((s, n) => (s.part >= 0 && /\{[^{}]+\}|○○|△△/.test(s.t) && s.t.replace(/\{[^{}]+\}|[○△]/g, '').replace(/[^가-힣]/g, '').length > 3 ? forms(s.t).map((t) => [new RegExp(`^${esc(t).replace(/\\\{.+?\\\}|○○|△△/g, '[\\s\\S]{0,40}?')}$`), n]) : []));
  const byFile = Map.groupBy(segs.map((s, n) => n), (n) => segs[n].file), bag = new Map(), bagOf = (n) => bag.get(n) ?? bag.set(n, pairs(core(segs[n].t))).get(n);
  const holds = (n, t) => { const c = core(t); return !!c && core(segs[n].t).includes(c); };
  const out = {}, left = [], count = { 전체: 0, 꼬리표: 0, 이웃: 0, 하나뿐: 0, 칸: 0, 이음: 0, 비슷함: 0, 수치: 0, 설명: 0, 모름: 0 };
  for (const { id, src: from, lines } of raw) {
    const seen = events[id] ?? [], ok = seen.length === lines.length, home = /^game\/(.+)$/.exec(from)?.[1], res = [];
    const mark = lines.map((t, i) => (ok && seen[i][0] === t ? [...new Set(seen[i][1].map(segOf).filter((n) => n !== undefined))] : []));
    const sure = mark.map((l, i) => l.find((n) => holds(n, lines[i])));
    lines.forEach((t, i) => {
      const done = (how, v) => { count[how]++; res[i] = v; };
      count.전체++;
      if (sure[i] !== undefined) return done('꼬리표', [sure[i]]);
      const same = [...new Set(forms(t).flatMap((k) => idx.get(k) ?? []))];
      // 가까운 앞줄과 뒷줄의 자리
      const by = lines.map((_, k) => [Math.abs(k - i), k < i && Array.isArray(res[k]) ? res[k][0] : sure[k]]).filter(([d, n]) => d && d <= 6 && n !== undefined).sort((a, b) => a[0] - b[0]).map(([, n]) => n), near = by[0];
      let tie;
      for (const at of by) {
        const close = same.filter((n) => segs[n].file === segs[at].file).map((n) => [Math.abs(segs[n].ord - segs[at].ord), n]).sort((a, b) => a[0] - b[0]);
        if (close.length && (close.length === 1 || close[0][0] < close[1][0])) return done('이웃', [close[0][1]]);
        if (close.length) tie ??= close.filter((x) => x[0] === close[0][0]).map((x) => x[1]);
      }
      const own = same.filter((n) => segs[n].file === home), one = same.length === 1 ? same[0] : own.length === 1 ? own[0] : undefined;
      if (one !== undefined) return done('하나뿐', [one]);
      if (mark[i].length) return done('이음', mark[i]);
      if (/[+−±]\d|판정한다|실력이 조금 (?:더 )?늚$/.test(t) || !/[가-힣]/.test(t)) return done('수치', 'num');
      const fit = holes.filter(([r]) => r.test(t)).map(([, n]) => n), files = new Set([home, near !== undefined && segs[near].file]);
      const best = fit.find((n) => files.has(segs[n].file)) ?? fit[0];
      if (best !== undefined) return done('칸', [best]);
      if (made(t)) return done('설명', 'say');
      const piece = t.split(' · ').map((x) => idx.get(x)?.[0]);
      if (piece.length > 1 && piece.every((n) => n !== undefined)) return done('이음', piece);
      if (tie) return done('이음', tie);
      const b = pairs(core(t)); let top = 0, hit;
      for (const list of [[...files].flatMap((f) => byFile.get(f) ?? []), segs.keys()]) { if (hit !== undefined) break; for (const n of list) { if (segs[n].part < 0) continue; const v = alike(b, bagOf(n)); if (v > top && v >= .6) { top = v; hit = n; } } }
      if (hit !== undefined) return done('비슷함', [hit]);
      // 여러 글을 이어 붙인 줄: 그 줄 안에 통째로 들어 있는 원본 글들
      const inside = [...files].flatMap((f) => byFile.get(f) ?? []).filter((n) => segs[n].part >= 0 && core(segs[n].t).length > 1 && /[가-힣]/.test(segs[n].t) && t.includes(core(segs[n].t))).sort((x, y) => segs[y].t.length - segs[x].t.length);
      if (inside.length) return done('이음', inside.slice(0, 4));
      done('모름', null); left.push({ id, src: from, text: t });
    });
    out[id] = res;
  }
  return { segs, seats: out, count, left };
}
