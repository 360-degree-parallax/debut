// 이벤트 하나를 여섯 단위로 나눈다: 원고 · 선택지 문구 · 발생 조건 · 지표 효과 · 사건 연결 · 이미지와 연출. 단위마다 읽을 줄과 내용 식별값(hash)을 낸다.
// 표정 하나를 바꾸면 「이미지 · 연출」만 달라지고 원고의 식별값은 그대로다. 검수 기록(review.mjs)과 지난 확인 비교(since.mjs)가 같이 쓴다.
import { DATA, MEMBERS, NAME } from './data.mjs';
import { rows, setText, textOf } from './text.mjs';

export const UNITS = { text: '원고', opts: '선택지 문구', cond: '발생 조건', fx: '지표 효과', link: '사건 연결', art: '이미지 · 연출' };
export const UKEYS = Object.keys(UNITS);
export const hash = (t) => { let n = 5381; for (let i = 0; i < t.length; i++) n = ((n * 33) ^ t.charCodeAt(i)) >>> 0; return n.toString(36); };
const cut = (t) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(); return s.length > 18 ? s.slice(0, 18) + '…' : s; };
const safe = (fn, x) => { try { return fn(x); } catch { return JSON.stringify(x); } };
const condText = (c) => (typeof c === 'string' ? c : rows(c).map((x) => safe(textOf, x)).join(' · '));
const fxText = (f) => (typeof f === 'string' ? f : safe(setText, f));
const person = (id) => (id === 'me' ? '나' : NAME[id] ?? id ?? '');
const MOOD = Object.fromEntries(DATA.moods ?? []);

function read(v) {
  const u = Object.fromEntries(UKEYS.map((k) => [k, []])), raw = { cond: [], fx: [], link: [], art: [] };
  const cond = (c, at) => { if (c) { u.cond.push(at + safe(condText, c)); raw.cond.push(c); } }, fx = (f, at) => { u.fx.push(at + fxText(f)); raw.fx.push(f); };
  const walk = (list, page) => {
    for (const c of list ?? []) {
      if (c.gone) continue;
      if (c.c === 'say') {
        u.text.push(`${person(c.who)}　${c.text ?? ''}`);
        for (const [id, t] of Object.entries(c.by ?? {})) u.text.push(`${person(c.who)}(${person(id)})　${t}`);
        cond(c.only, `「${cut(c.text)}」 줄: `);
        if (c.mood) u.art.push(`${person(c.who)} 「${cut(c.text)}」 표정 ${MOOD[c.mood] ?? c.mood}`);
      } else if (c.c === 'ask') for (const o of c.opts ?? []) {
        const at = `「${o.label ?? ''}」 `;
        u.opts.push(o.label ?? ''); cond(o.cond, at); cond(o.if, at);
        for (const f of [...(o.fx ?? []), ...(o.more ?? [])]) fx(f, at + '→ ');
        if (o.go) { u.link.push(`${at}→ ${o.go}`); }
        walk(o.list, page);
      } else if (c.c === 'set') fx(c, '');
      else if (c.c === 'if') { raw.cond.push({ ...c, arms: undefined }); (c.arms ?? []).forEach((a, i) => { cond(a.if, `갈래 ${i + 1}: `); if (a.min !== undefined) u.cond.push(`갈래 ${i + 1}: ${a.min} 이상`); if (a.go) u.link.push(`갈래 ${i + 1} → ${a.go}`); walk(a.list, page); }); }
      else { u.art.push(`${c.c} ${cut(c.text ?? '')}`); raw.art.push(c); }
    }
  };
  cond(v.cond, ''); cond(v.add, '더한 조건: ');
  for (const p of v.pages) { cond(p.cond, `${p.id}: `); walk(p.list, p); for (const f of p.end ?? []) fx(f, '다 보면 → '); if (p.wait) u.link.push(`${p.id} 앞에서 기다림 ${p.wait}`); }
  if (v.art) u.art.push(`배경 ${v.art}`);
  for (const [name, state] of DATA.dash?.cg?.by?.[v.id] ?? []) u.art.push(`그림 ${name} · ${state}`);
  u.art.unshift(`${v.kind}${v.room ? ` · ${v.room}` : ''}`);
  return { u, raw };
}
const kept = new WeakMap();
/** e = entries()의 것 → { lines: { text: [...] … }, sum: { text: 식별값 … }, raw: 띄어쓰기까지 본 원고의 식별값 } */
export function unitsOf(e) {
  let k = kept.get(e.v);
  if (!k) {
    const { u, raw } = read(e.v), sum = {};
    for (const x of UKEYS) sum[x] = hash(u[x].join('\n').replace(/\s+/g, '') + (raw[x]?.length ? JSON.stringify(raw[x]) : ''));
    kept.set(e.v, (k = { u, sum, raw: hash(u.text.join('\n')), linked: u.link.length ? u.link.join('\n') : '' }));
  }
  const p = e.place, when = [`나오는 때 ${e.v.when ?? ''}`, ...(p.from ? [`앞 이벤트 ${p.from.name}`] : [])];
  return { lines: { ...k.u, link: [...when, ...k.u.link] }, sum: { ...k.sum, link: hash([...when, k.linked, e.t.day ?? '', e.t.until ?? '', e.t.spot ?? '', e.v.order ?? ''].join('\n')) }, raw: k.raw };
}
/** 두 글의 다른 줄. [[' ' · '-' · '+', 줄]]. 같은 줄은 달라진 곳 앞뒤 near줄만 남기고 '…'로 줄인다 */
export function diff(a, b, near = 2) {
  let s = 0, x = a.length, y = b.length;
  while (s < x && s < y && a[s] === b[s]) s++;
  while (x > s && y > s && a[x - 1] === b[y - 1]) { x--; y--; }
  const A = a.slice(s, x), B = b.slice(s, y), out = a.slice(0, s).map((t) => [' ', t]);
  if (A.length * B.length > 400000) out.push(...A.map((t) => ['-', t]), ...B.map((t) => ['+', t]));
  else {
    const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < A.length || j < B.length) {
      if (i < A.length && j < B.length && A[i] === B[j]) { out.push([' ', A[i]]); i++; j++; }
      else if (j >= B.length || (i < A.length && L[i + 1][j] >= L[i][j + 1])) out.push(['-', A[i++]]);
      else out.push(['+', B[j++]]);
    }
  }
  out.push(...a.slice(x).map((t) => [' ', t]));
  const show = out.map(([m], i) => out.slice(Math.max(0, i - near), i + near + 1).some(([k]) => k !== ' ')), res = [];
  out.forEach((r, i) => { if (show[i]) res.push(r); else if (res.at(-1)?.[0] !== '…') res.push(['…', '']); });
  return res;
}
export const everyone = MEMBERS;
