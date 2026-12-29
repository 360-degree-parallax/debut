// 통합 검색: 멤버 · 지표 · 이벤트 · 하는 말 · 본문 언급 · 조건 · 수치 · 그림 · 설정 · 문제 · 변경. 고르면 그 대사 · 조건 줄 · 원본까지 간다.
// 결과는 갈 곳(to)을 값으로 들고 있어 최근 연 것에 그대로 남긴다.
import { $, h, toast } from './dom.mjs';
import { DATA, MEMBERS, codeOf } from './data.mjs';
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { STAT, nameOf, readable, rows, setText, startOf, textOf } from './text.mjs';
import { entries, entry, passes } from './entries.mjs';
import { cast } from './stats.mjs';
import { fxTexts, go } from './map.mjs';
import { openItem } from './database.mjs';
import { openEvent } from './select.mjs';
import { panel } from './panel.mjs';
import { textHow } from './refs.mjs';
import { FIELDS, valueOf } from './fields.mjs';
import { openField } from './db-set.mjs';
import { changes, copyText, toggleSave } from './changes.mjs';
import { GRADES, brief, issues } from './dash-issues.mjs';
import { openIssue } from './dash.mjs';
import { git } from './dash-git.mjs';
import { getLocal, putLocal } from './kept.mjs';

const kept = new WeakMap();
/** 이벤트 하나의 대사(답 안의 것까지) · 조건 · 지표 변화 줄. opt = 그 줄이 있는 답. 안 바뀐 이벤트는 같은 객체라 다시 만들지 않는다 */
function linesOf(v) {
  let x = kept.get(v); if (x) return x;
  const say = [], cond = [...rows(v.cond), ...rows(v.add)].map((c) => ({ text: textOf(c) })), fx = [];
  const walk = (l, opt) => {
    for (const c of l ?? []) {
      if (c.c === 'say' && !c.gone) say.push({ text: readable(c.text), who: nameOf(c.who), opt });
      else if (c.c === 'set') fx.push({ text: setText(c), opt });
      else if (c.c === 'ask') for (const o of c.opts) { say.push({ text: readable(o.label), opt: o.id, label: true }); for (const t of fxTexts(o)) fx.push({ text: t, opt: o.id, label: o.label }); walk(o.list, o.id); }
    }
  };
  for (const p of v.pages) { walk(p.list); for (const c of rows(p.cond)) cond.push({ text: textOf(c) }); for (const f of p.end ?? []) fx.push({ text: setText(f) }); }
  for (const s of [...say, ...cond, ...fx]) s.low = s.text?.toLowerCase() ?? '';
  kept.set(v, (x = { say, cond, fx, title: v.title.toLowerCase() }));
  return x;
}
/** 자료가 바뀌면 따라 달라지는 시작값 · 문제 · 변경은 그때그때 읽는다. → [{ name, total, list: [{ title, line, to }] }] 비어 있는 갈래는 뺀다 */
function find(query, max = 5) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const has = (t) => String(t ?? '').toLowerCase().includes(q), members = MEMBERS.filter((m) => has(m.name)), ids = members.map((m) => m.id), names = members.map((m) => m.name);
  const words = [...new Set([q, ...members.flatMap((m) => [m.name, m.name.slice(1)])].map((w) => w.toLowerCase()))], says = (s) => words.some((w) => s.low.includes(w));
  const stats = [...STAT.values()].filter((s) => has(s.name)), out = [];
  const group = (name) => { const g = { name, total: 0, list: [] }; out.push(g); return g; }, add = (g, title, line, to) => { g.total++; if (g.list.length < max) g.list.push({ title, line, to }); };
  const code = group('번호'), who = group('멤버'), stat = group('지표'), seen = group(members.length ? '등장 이벤트' : '이벤트 제목'), spoke = group('하는 말'), mention = group('본문 언급'), cond = group('발생 조건');
  const up = group(stats.length ? '올리는 이벤트' : '지표 변화'), down = group('내리는 이벤트'), pic = group('그림'), set = group('설정'), bad = group('문제 · 작업'), mine = group('최근 변경');
  const to = (v, key, hit) => ({ t: 'ev', id: v.id, key, hit: hit && { text: hit.text, opt: hit.opt, label: hit.label } });
  for (const m of members) { const n = Object.keys(DATA.outfits ?? {}).length, home = m.about?.art?.home?.length ?? 0; add(who, m.name, `프로필 · 처음 값 · 관계 · 옷 ${n}벌${home ? ` · 표정 ${home}장` : ''}`, { t: 'item', db: '멤버', id: m.id }); }
  for (const s of stats) add(stat, s.name, s.type === 'flag' ? '켜고 끄는 지표' : s.who === 'member' ? `처음 값 ${MEMBERS.map((m) => `${m.name.slice(1)} ${startOf(s.id, m.id)}`).join(' · ')}` : `처음 값 ${startOf(s.id)}`, { t: 'item', db: '지표', id: s.id });
  for (const { v } of entries()) {
    const x = linesOf(v), named = ids.length > 0 && cast(v).named.some((id) => ids.includes(id));
    if (/\d/.test(q) && codeOf(v.id).toLowerCase().includes(q)) add(code, v.title, codeOf(v.id), to(v));
    if (ids.length ? named : x.title.includes(q)) add(seen, v.title, `${v.when} · ${v.kind}`, to(v));
    const own = ids.length > 0 && x.say.find((s) => names.includes(s.who)); if (own) add(spoke, v.title, own.text, to(v, 'body', own));
    const line = x.say.find((s) => !names.includes(s.who) && says(s)); if (line) add(mention, v.title, line.text, to(v, 'body', line));
    const c = x.cond.find(says); if (c) add(cond, v.title, c.text, to(v, 'cond', c));
    if (!stats.length) { const f = x.fx.find(says); if (f) add(up, v.title, f.text, to(v, 'body', f)); } else {
      const hits = x.fx.filter(says), lower = (f) => stats.some((s) => f.text.includes(s.name) && textHow(f.text, s.name) === 'down'), a = hits.find((f) => !lower(f)), b = hits.find(lower);
      if (a) add(up, v.title, a.text, to(v, 'body', a)); if (b) add(down, v.title, b.text, to(v, 'body', b));
    }
    for (const [file, state] of DATA.dash.cg?.by[v.id] ?? []) if (named || has(file) || x.title.includes(q)) add(pic, file.split('/').at(-1), `${v.title} · ${state}`, to(v));
  }
  for (const f of FIELDS) if (has(f.label) || has(f.short)) add(set, f.label, `${f.tab} · ${f.page} · ${valueOf(f)}`, { t: 'field', id: f.id });
  for (const x of issues()) if (x.no.toLowerCase().includes(q) || x.who.some((id) => ids.includes(id)) || [x.title, x.where, x.sure, x.effect].some(has)) add(bad, x.title, `${x.no} · ${GRADES[x.g]}`, { t: 'issue', id: x.id });
  for (const c of changes()) if (has(c.name) || has(c.note)) add(mine, c.name, `아직 안 올림 · ${c.kind} · ${c.note}`, c.id ? { t: 'ev', id: c.id } : { t: 'check' });
  for (const p of git()?.merged ?? []) if (has(p.title) || words.some((w) => p.title.toLowerCase().includes(w))) add(mine, p.title, `병합한 PR · ${p.area}`, { t: 'pr', no: p.no });
  return out.filter((g) => g.total);
}
const REPO = 'https://github.com/360-degree-parallax/debut';
/** 갈 곳으로 간다. 그새 없어졌으면 까닭을 말한다 */
function openTo(x) {
  const { t, id } = x.to;
  if (t === 'ev' ? !EV.has(id) : t === 'issue' ? !issues().some((i) => i.id === id) : t === 'field' ? !FIELDS.some((f) => f.id === id) : false) { forget(x); return toast(t === 'issue' ? '지금은 없는 문제예요. 고쳐졌거나 묶음이 달라졌어요.' : '지금 자료에 없는 것이에요.'); }
  remember('items', x, (a, b) => JSON.stringify(a.to) === JSON.stringify(b.to));
  if (t === 'ev') goHit(id, x.to.key, x.to.hit); else if (t === 'item') openItem(x.to.db, id); else if (t === 'issue') openIssue(id); else if (t === 'field') openField(FIELDS.find((f) => f.id === id));
  else if (t === 'check') toggleSave(); else if (t === 'pr') window.open(`${REPO}/pull/${x.to.no}`, '_blank', 'noopener');
}
/** 작업자에게 넘길 글: 어디의 무엇인지 */
function ask(x) {
  if (x.to.t === 'issue') return brief(issues().find((i) => i.id === x.to.id));
  const e = x.to.t === 'ev' && entry(x.to.id)?.v, f = x.to.t === 'field' && FIELDS.find((y) => y.id === x.to.id);
  return [`# ${x.title}`, e && `- 이벤트: ${codeOf(e.id)} · ${e.id} · ${e.when}${e.src ? `\n- 파일: ${String(e.src).split(' ')[0]}` : ''}`, f && `- 파일: game/${f.file} · 자리 ${f.at.join('.')}`, x.to.db && `- 데이터베이스: ${x.to.db} · ${x.to.id}`, x.line && `- 찾은 줄: ${x.line}`, '- 이 자리만 고치고, 뜻이 정해지지 않은 것은 먼저 물어봐 주세요.', '- 할 일: '].filter(Boolean).join('\n');
}
const askCopy = async (x) => toast((await copyText(ask(x))) ? '지시문을 복사했어요. 할 일을 이어 적어 주세요.' : '복사하지 못했어요.');
// ── 최근 찾은 말 · 최근 연 것(이 브라우저)
const recent = () => ({ words: [], items: [], ...getLocal('recent') });
function remember(box, x, same) { const r = recent(); r[box] = [x, ...r[box].filter((y) => !same(x, y))].slice(0, 8); putLocal('recent', r); }
const forget = (x) => { const r = recent(); r.items = r.items.filter((y) => JSON.stringify(y.to) !== JSON.stringify(x.to)); putLocal('recent', r); };
const rememberWord = (w) => w.trim().length > 1 && remember('words', w.trim(), (a, b) => a === b);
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
const rowOf = (x, done) => h('button', { onclick: () => { done(); openTo(x); } }, h('span', {}, x.title), x.line && h('small', {}, x.line.slice(0, 80)));
/** 위 검색 칸 아래 목록 */
const hitList = (query, done) => {
  const groups = find(query), shut = () => { rememberWord(query); done(); };
  return groups.length ? groups.flatMap((g) => [h('h4', {}, `${g.name} ${g.total}`), ...g.list.map((x) => rowOf(x, shut))]) : [h('p', {}, '찾는 것이 없어요.')];
};

export { askCopy, find, hitList, openTo, recent, rememberWord };
