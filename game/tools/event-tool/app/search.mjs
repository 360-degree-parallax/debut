// 통합 검색: 멤버 · 등장 이벤트 · 본문 언급 · 발생 조건 · 지표 변화. 고르면 그 대사 · 조건 줄까지 간다.
import { $, h } from './dom.mjs';
import { MEMBERS, codeOf } from './data.mjs';
import { ui } from './state.mjs';
import { REV } from './model.mjs';
import { readable, rows, setText, textOf } from './text.mjs';
import { entries, passes } from './entries.mjs';
import { cast } from './stats.mjs';
import { fxTexts, go } from './map.mjs';
import { openItem } from './database.mjs';
import { openEvent } from './select.mjs';
import { panel } from './panel.mjs';

let cache = { rev: -1 };
/** 이벤트마다 대사(답 안의 것까지) · 조건 · 지표 변화 줄. opt = 그 줄이 있는 답 */
function index() {
  if (cache.rev === REV) return cache.list;
  const list = entries().map((e) => {
    const { v } = e, say = [], cond = [...rows(v.cond), ...rows(v.add)].map((c) => ({ text: textOf(c) })), fx = [];
    const walk = (l, opt) => {
      for (const c of l ?? []) {
        if (c.c === 'say' && !c.gone) say.push({ text: readable(c.text), opt });
        else if (c.c === 'set') fx.push({ text: setText(c), opt });
        else if (c.c === 'ask') for (const o of c.opts) { say.push({ text: readable(o.label), opt: o.id, label: true }); for (const t of fxTexts(o)) fx.push({ text: t, opt: o.id, label: o.label }); walk(o.list, o.id); }
      }
    };
    for (const p of v.pages) { walk(p.list); for (const c of rows(p.cond)) cond.push({ text: textOf(c) }); for (const f of p.end ?? []) fx.push({ text: setText(f) }); }
    return { e, say, cond, fx };
  });
  cache = { rev: REV, list };
  return list;
}
/** [{ name, total, list: [{ title, line, run }] }] 비어 있는 갈래는 뺀다 */
function find(query, max = 5) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const has = (t) => t?.toLowerCase().includes(q), members = MEMBERS.filter((m) => has(m.name));
  const words = [q, ...members.flatMap((m) => [m.name, m.name.slice(1)])].map((w) => w.toLowerCase()), says = (t) => words.some((w) => t?.toLowerCase().includes(w));
  const group = (name) => ({ name, total: 0, list: [] });
  const who = group('멤버'), code = group('번호'), seen = group(members.length ? '등장 이벤트' : '이벤트 제목'), mention = group('본문 언급'), cond = group('발생 조건'), fx = group('지표 변화');
  const add = (g, item) => { g.total++; if (g.list.length < max) g.list.push(item); };
  const to = (e, key, hit) => () => goHit(e.v.id, key, hit);
  for (const m of members) add(who, { title: m.name, run: () => openItem('멤버', m.id) });
  for (const x of index()) {
    const { e } = x, { v } = e, named = members.some((m) => cast(v).named.includes(m.id));
    if (codeOf(v.id).toLowerCase().includes(q) && /\d/.test(q)) add(code, { title: v.title, line: codeOf(v.id), run: to(e) });
    if (members.length ? named : has(v.title)) add(seen, { title: v.title, line: `${v.when} · ${v.kind}`, run: to(e) });
    const line = !named && x.say.find((s) => says(s.text));
    if (line) add(mention, { title: v.title, line: line.text, run: to(e, 'body', line) });
    const c = x.cond.find((s) => says(s.text));
    if (c) add(cond, { title: v.title, line: c.text, run: to(e, 'cond', c) });
    const f = x.fx.find((s) => says(s.text));
    if (f) add(fx, { title: v.title, line: f.text, run: to(e, 'body', f) });
  }
  return [code, who, seen, mention, cond, fx].filter((g) => g.total);
}
/** 이벤트를 열고, 줄이 있으면 그 칸을 펴서 그 줄로 간다. 거르기에 안 걸리면 잠깐 보인다 */
function goHit(id, key, hit) {
  const e = entries().find((x) => x.v.id === id);
  if (e && !passes(e, ui.f, '')) ui.peek = id;
  if (key) { ui.acc.add(key); ui.pick = hit.opt ?? null; ui.whole = new Set(entries().find((x) => x.v.id === id)?.v.pages.map((p) => id + p.id)); }
  go(id); if (ui.paneId !== id) openEvent(id);
  if (key) requestAnimationFrame(() => mark(key, hit));
}
function mark(key, hit) {
  const box = $(`.pane .fold2[data-key="${key}"]`); if (!box) return panel();
  const near = (hit.label ?? hit.text) === true ? hit.text : hit.label ?? hit.text;
  const el = [...box.querySelectorAll('p,.opt,.why > *,.cmd,.tag,span')].filter((x) => x.textContent.includes(near)).sort((a, b) => a.textContent.length - b.textContent.length)[0] ?? box;
  el.classList.add('hitline'); el.scrollIntoView({ block: 'center' });
}
/** 검색 칸 아래 목록 */
const hitList = (query, done) => {
  const groups = find(query);
  return groups.length ? groups.flatMap((g) => [h('h4', {}, `${g.name} ${g.total}`), ...g.list.map((x) => h('button', { onclick: () => { done(); x.run(); } }, x.title, x.line && h('small', {}, x.line.slice(0, 60))))]) : [h('p', {}, '찾는 것이 없어요.')];
};

export { find, hitList };
