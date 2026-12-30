import { authoredAnswer } from './answer-fx.mjs';
// 플로우: 전체 구조(마인드맵) · 이벤트 연결 · 조건 추적. 색인과 자리 셈은 refs.mjs.
//   고른 것 · 보던 자리는 ui.scroll.flow에 둔다(새로 고쳐도 남는다).
import { $, comma, h, icon, toast } from './dom.mjs';
import { MEMBERS, NAME, deep } from './data.mjs';
import { draft, editEvent, mine, next, ui, undo } from './state.mjs';
import { EV, REV, deafAns, deafEnd, picked, statRefs, statUse } from './model.mjs';
import { STAT, armText, atoms, link, readable, textOf } from './text.mjs';
import { entries, entry } from './entries.mjs';
import { buildRefs, reaches } from './refs.mjs';
import { answerPane, drawLanes } from './flow-view.mjs';
import { mapView } from './map-view.mjs';
import { setRoute } from './map.mjs';
import { filterButton } from './weekbar.mjs';
import { openEvent } from './select.mjs';
import { gradesOf } from './week.mjs';
import { bar, openPane } from './panel.mjs';
import { problems } from './changes.mjs';
import { follow, goTo } from './event-page.mjs';
import { paint } from './frame.mjs';
import { onView, setView } from './views.mjs';

const MODES = [['links', '이어짐'], ['all', '전체 구조'], ['trace', '조건 추적']];
const state = () => (ui.scroll.flow ??= { mode: 'links', center: null, back: 2, fwd: 2, more: {}, history: [], cam: null, kind: 'stat', key: null, q: '', who: '' });

let cache = { rev: -1 };
/** 이벤트가 바뀐 뒤 처음 쓸 때만 다시 만든다 */
function refs() {
  if (cache.rev !== REV) cache = { rev: REV, R: buildRefs(entries(), { refs: statRefs(), use: statUse, stats: STAT }) };
  return cache.R;
}
const title = (id) => EV.get(id)?.title ?? '지운 이벤트';
const COND_WORD = (e) => {
  const said = e.answers.map((a) => `「${readable(a) || '빈 답'}」`).join(' · ');
  if (e.kind === 'auto') return '';
  if (e.kind === 'answer') return said;
  return said ? `${said} ${e.not ? '안 고르면' : '고르면'}` : e.not ? '안 봤으면' : e.any ? '보면(하나만)' : '본 뒤';
};
const degree = (id) => (refs().out.get(id)?.length ?? 0) + (refs().inn.get(id)?.length ?? 0);

/** 다른 화면에서 조건 하나를 따라가 본다. key: stat:지표 · ev:이벤트 · ans:이벤트[#대목]=답 · in:멤버 · text:글 */
export function traceCond(key) {
  Object.assign(state(), { mode: 'trace', key, kind: key.split(':')[0], q: '' });
  setView('map');
}
function centerOn(id, keepBack) {
  const S = state();
  if (S.center && S.center !== id && !keepBack) { S.history.push(S.center); if (S.history.length > 30) S.history.shift(); }
  Object.assign(S, { mode: 'links', center: id, more: {}, cam: null, focus: id, pick: null, showOld: false });
}
// 검색 결과 · 오른쪽 칸의 카드: 플로우를 보는 중이면 그 이벤트를 가운데로. 맵 쪽으로 가는 다른 길(toMap, 「맵에서 보기」)은 전체 구조로
// 시작할 때 main.mjs가 맵을 한 번 여는 것은 사람이 고른 것이 아니라 보던 보기를 바꾸지 않는다
let booted = false;
setTimeout(() => { booted = true; });
setRoute((id) => {
  if (!booted) return false;
  const S = state();
  if (!id || !onView('map') || S.mode === 'all') { S.mode = 'all'; return false; }
  centerOn(id); openEvent(id); return true;
});

// ── 이어짐(답마다 세로 길) ──
let lastTap = { id: null, at: 0 };
function tap(id) {
  const now = performance.now(), twice = lastTap.id === id && now - lastTap.at < 500, S = state();
  lastTap = { id, at: now }; S.focus = id; S.pick = null;
  if (twice) { centerOn(id); paint(); } else openEvent(id);
}
/** 답 머리를 누르면 그 길만 진하게, 오른쪽 칸에 그 답. 다시 누르면 푼다 */
function pick(key) {
  const S = state();
  S.pick = S.pick === key ? null : key; ui.sel = null; ui.picks.clear();
  if (S.pick) answerPane(ctx(), key, guarded); else openPane(null);
  paint();
}
const ctx = () => ({ S: state(), R: refs(), centerOn, tap, pick });
function drawLinks(box) {
  const S = state(), R = refs();
  if (!S.center || !EV.has(S.center)) S.center = ui.sel && EV.has(ui.sel) ? ui.sel : null;
  if (!S.center) return box.replaceChildren(h('div.fl', {}, choose()));
  if (ui.sel) S.pick = null;
  const bad = R.broken.length + R.loops.run.length + R.loops.wait.length;
  const depth = (label, key) => h('label.fl-depth', {}, label, h('select', { 'aria-label': `${label} 몇 단계`, onchange: (ev) => { S[key] = +ev.target.value; S.more = {}; S.cam = null; paint(); } }, [1, 2, 3, 4].map((n) => h('option', { value: n, selected: S[key] === n }, `${n}단계`))));
  const selected = ui.sel && EV.has(ui.sel) ? ui.sel : S.center;
  const tools = h('div.fl-tools', {},
    h('button.btn.soft', { disabled: !S.history.length, onclick: () => { centerOn(S.history.pop(), true); paint(); } }, icon('back'), '이전'),
    h('button.btn.soft', { disabled: selected === S.center, onclick: () => { centerOn(selected); paint(); } }, '가운데로'),
    h('button.btn.soft', { 'aria-expanded': String(!!S.steps), onclick: () => { S.steps = !S.steps; paint(); } }, `단계 ${S.back} · ${S.fwd}`),
    S.steps && [depth('앞', 'back'), depth('뒤', 'fwd')],
    h('button.btn.line', { onclick: () => linkPane(selected) }, '연결 고치기'),
    bad > 0 && h('button.btn.soft.fl-bad', { onclick: badPane }, `끊어짐 ${R.broken.length} · 고리 ${R.loops.run.length + R.loops.wait.length}`),
    h('button.btn.soft', { onclick: () => { S.center = null; ui.sel = null; openPane(null); paint(); } }, icon('find'), '다른 이벤트'),
    S.legend && h('span.fl-key', { 'aria-hidden': 'true' }, h('span.fl-chip.good', {}, '좋아짐'), h('span.fl-chip.bad', {}, '나빠짐'), h('span.fl-chip.mgr', {}, '매니저'), h('i.chain'), '종속형 · 함께 이동', h('i.free'), '독립형 · 날 따로'),
    h('button.btn.soft.fl-help', { 'aria-expanded': String(!!S.legend), 'aria-label': '범례', title: '색과 선의 뜻', onclick: () => { S.legend = !S.legend; paint(); } }, '?'));
  const root = h('div.fl', {}, tools);
  box.replaceChildren(root);
  drawLanes(root, ctx());
}
/** 가운데에 둘 이벤트를 아직 안 골랐을 때: 이름으로 찾거나 연결이 많은 것에서 */
function choose() {
  const S = state(), R = refs(), list = h('div.fl-picks');
  const busy = [...R.branches].filter(([id]) => degree(id)).sort((a, b) => Math.min(b[1], 6) - Math.min(a[1], 6) || degree(b[0]) - degree(a[0])).slice(0, 8).map(([id]) => id);
  const fill = () => {
    const word = S.q.trim().toLowerCase(), ids = word ? entries().filter((e) => e.v.title.toLowerCase().includes(word)).slice(0, 30).map((e) => e.v.id) : busy;
    list.replaceChildren(...(ids.length ? ids.map((id) => h('button.go', { onclick: () => { centerOn(id); openEvent(id); } }, h('span', {}, h('b', {}, title(id)), h('small', {}, `${EV.get(id).when} · 갈림 ${R.branches.get(id) ?? 0} · 연결 ${degree(id)}`)))) : [h('p.none', {}, '찾는 이벤트가 없어요.')]));
  };
  const q = h('input', { type: 'search', placeholder: '이벤트 이름', 'aria-label': '가운데에 둘 이벤트 찾기', value: S.q, oninput: () => { S.q = q.value; fill(); } });
  fill();
  return h('div.fl-start', {}, h('h2', {}, '가운데에 둘 이벤트를 골라 주세요'), q, h('p.none', {}, '갈림이 많은 이벤트를 먼저 보여 드려요.'), list);
}
function badPane() {
  const R = refs();
  const row = (id, note) => h('button.go', { onclick: () => { centerOn(id); openEvent(id); } }, h('span', {}, h('b', {}, title(id)), h('small', {}, note)));
  const loops = (l, head) => l.length > 0 && [h('h3', {}, `${head} ${l.length}`), l.slice(0, 40).map((g) => row(g[0], g.map(title).join(' → ')))];
  openPane(() => [bar('연결 살피기'), h('article.post', {}, h('h3', {}, `끊어진 연결 ${R.broken.length}`),
    R.broken.length ? R.broken.slice(0, 60).map((b) => row(b.id, `${b.text} (${b.ev})`)) : h('p.none', {}, '없어요.'),
    loops(refs().loops.run, '바로 이어지며 되도는 고리'), loops(refs().loops.wait, '조건이 서로를 기다리는 고리'))]);
}

// ── 연결 고치기: 툴에서 만든 이벤트의 것만
/** 고친 뒤 게임이 못 받는 연결이 새로 생기면 되돌리고 까닭을 말한다 */
function guarded(change) {
  const had = new Set(problems().map((p) => p.text));
  change();
  const bad = problems().find((p) => !p.soft && !had.has(p.text) && /되돌아|멤버 것|따로 적지 않아|지운 (답|이벤트)/.test(p.text));
  if (!bad) return true;
  undo(); next.pop(); toast(bad.text); return false;
}
const condList = (c) => (!c ? [] : c.all ?? [c]);
/** 새 이벤트 to가 조건 what을 기다리게 한다 */
function waitFor(to, what) {
  if (what.ev === to) return toast('자기 자신에는 이을 수 없어요.');
  if (reaches(refs(), to, what.ev.split('@')[0])) return toast('서로를 기다리게 돼서 어느 쪽도 안 나와요. 다른 이벤트를 골라 주세요.');
  if (guarded(() => editEvent(to, (e) => { const l = [...condList(e.cond), what]; e.cond = l.length > 1 ? { all: l } : l[0]; }))) toast('이었어요. 이 조건이 맞아야 나와요.', '되돌리기', undo);
}
/** 조건에서 from을 가리키는 마디를 뺀다 */
function strip(c, from) {
  if (!c) return undefined;
  const key = c.all ? 'all' : c.any ? 'any' : null;
  if (!key) return link(c)?.ev === from ? undefined : c;
  const l = c[key].map((x) => strip(x, from)).filter(Boolean);
  return l.length > 1 ? { [key]: l } : l[0];
}
/** e의 조건(나오는 조건)과 이어서에서 from과의 연결을 푼다. 되돌리기 한 번 */
function unlink(from, to) {
  const own = (id) => !!mine.events[id] || EV.get(id)?.own;
  const goes = own(from) && deep(draft(from).cmds).some((c) => [...(c.opts ?? []), ...(c.arms ?? [])].some((o) => o.go === to));
  if (goes) editEvent(from, (e) => { for (const c of deep(e.cmds)) for (const o of [...(c.opts ?? []), ...(c.arms ?? [])]) if (o.go === to) delete o.go; });
  else editEvent(to, (e) => { const c = strip(e.cond, from); if (c) e.cond = c; else delete e.cond; });
  toast('연결을 풀었어요.', '되돌리기', undo);
}
const ownPick = (label, skip, on) => {
  const s = h('select', { 'aria-label': label, onchange: () => { const id = s.value; s.value = ''; if (id) on(id); } }, h('option', { value: '' }, label),
    [...EV.values()].filter((v) => v.own && v.id !== skip).map((v) => h('option', { value: v.id }, v.title)));
  return s;
};
/** 답 · 갈래마다 한 칸 */
function ways(id) {
  const v = EV.get(id), out = [];
  const way = (head, ...kids) => out.push(h('div.fl-way', {}, h('b', {}, head), kids));
  if (v.own) {
    const e = draft(id), change = (fn) => { if (!guarded(() => editEvent(id, fn))) paint(); };
    for (const c of deep(e.cmds)) {
      for (const o of c.opts ?? []) way(`답 「${readable(o.label) || '빈 답'}」`, goTo(e, o, change));
      for (const a of c.arms ?? []) way(`갈래 ${armText(c, a)}`, goTo(e, a, change, `${e.title} · ${armText(c, a)}`));
    }
  } else {
    for (const p of v.pages) for (const c of p.list) for (const o of c.opts ?? []) {
      if (!authoredAnswer(v.id, o.id)) continue;
      const stuck = deafAns(id, p.id, o.id);
      way(`답 「${readable(o.label) || '빈 답'}」`, stuck ? h('p.none', {}, '게임이 이 답을 따로 적지 않아서 이을 수 없어요.') : h('div.fl-acts', {},
        h('button.btn.soft', { onclick: () => { const had = new Set(Object.keys(mine.events)); follow(v, p, o); const made = Object.keys(mine.events).find((x) => !had.has(x)); if (made) { setView('map'); centerOn(id, true); openEvent(made); linkPane(id); } } }, icon('plus'), '이어지는 새 이벤트'),
        ownPick('만든 이벤트 잇기', id, (to) => waitFor(to, picked(v, { ...o, beat: p.id })))));
    }
  }
  // 다 본 뒤에 나오는 것: 그 이벤트의 조건에 적는다
  const after = (to) => waitFor(to, { ev: id });
  way('다 본 뒤', deafEnd(id) ? h('p.none', {}, '게임이 이 이벤트를 다 본 것을 따로 적지 않아서 이을 수 없어요.') : h('div.fl-acts', {},
    h('button.btn.soft', { onclick: () => {
      const to = 'e.' + Date.now().toString(36).slice(-6);
      editEvent(to, (e) => Object.assign(e, { title: `${v.title} 그 뒤`.slice(0, 40), kind: '장면', who: (v.who ?? []).filter((x) => NAME[x]), cond: { ev: id }, cmds: [] }));
      toast('새 이벤트를 만들었어요. 글을 적어 주세요.', '되돌리기', undo);
    } }, icon('plus'), '새 이벤트'), ownPick('만든 이벤트 잇기', id, after)));
  return out;
}
function linkPane(id) {
  openPane(() => {
    const v = EV.get(id); if (!v) return null;
    const R = refs();
    const tied = (dir) => (dir === '<' ? R.inn : R.out).get(id) ?? [];
    const row = (e, other) => {
      const from = e.to === id ? other : id, to = e.to === id ? id : other;
      const mineOne = EV.get(to)?.own && atoms(draft(to).cond).some((a) => link(a)?.ev === from) || EV.get(from)?.own && deep(draft(from).cmds).some((c) => [...(c.opts ?? []), ...(c.arms ?? [])].some((o) => o.go === to));
      return h('div.fl-way', {}, h('button.go', { onclick: () => { centerOn(other); openEvent(other); } }, h('span', {}, h('b', {}, title(other)), h('small', {}, COND_WORD(e) || '바로 이어져요'))),
        mineOne ? h('button.btn.line', { onclick: () => unlink(from, to), 'aria-label': `${title(other)}와 잇기 풀기` }, '잇기 풀기') : h('small.none', {}, '게임에 있던 연결은 여기서 못 풀어요.'));
    };
    const list = (head, dir) => { const l = tied(dir); return [h('h3', {}, `${head} ${l.length}`), l.slice(0, 30).map((e) => row(e, dir === '<' ? e.from : e.to)), l.length > 30 && h('p.none', {}, `${l.length - 30}개 더 있어요.`)]; };
    return [bar('연결 고치기', h('button.btn.soft', { onclick: () => openEvent(id) }, '이벤트 보기')),
      h('article.post.form.fl-edit', {}, h('h2', {}, v.title), h('p.none', {}, v.own ? '답이나 갈래마다 이어질 이벤트를 골라 주세요.' : '게임에 있던 이벤트예요. 툴에서 만든 이벤트만 이어 붙일 수 있어요.'),
        h('h3', {}, '이어 붙이기'), ways(id), list('앞', '<'), list('뒤', '>'))];
  });
}

// ── 조건 추적 ──
const KINDS = [['stat', '지표'], ['flag', '스위치'], ['ev', '본 이벤트'], ['ans', '고른 답'], ['in', '멤버'], ['text', '상황 글']];
const kindOfKey = (key) => (key.startsWith('stat:') ? (STAT.get(key.slice(5))?.type === 'flag' ? 'flag' : 'stat') : key.slice(0, key.indexOf(':')));
function condName(key) {
  const i = key.indexOf(':'), kind = key.slice(0, i), rest = key.slice(i + 1);
  if (kind === 'stat') return STAT.get(rest)?.name ?? '지운 지표';
  if (kind === 'ev') return `「${title(rest)}」 봄`;
  if (kind === 'in') return `${NAME[rest] ?? '없는 멤버'} 팀에 있음`;
  if (kind === 'text') return rest;
  const ev = rest.slice(0, rest.indexOf('=')).split('#')[0];
  return `「${readable(refs().conds.get(key)?.set[0]?.text) || '답'}」 고름 · ${title(ev)}`;
}
const SECTIONS = [['set', '정하는 이벤트'], ['up', '올리는 이벤트'], ['down', '내리는 이벤트'], ['see', '참조하는 이벤트']];
function condRows(S, how, l) {
  const name = NAME[S.who], shown = name ? l.filter((x) => x.text.includes(name) || entry(x.id)?.v.who?.includes(S.who)) : l;
  const ids = [...new Set(shown.map((x) => x.id))], cut = S.all === how ? ids.length : 40, by = new Map();
  for (const x of shown) (by.get(x.id) ?? by.set(x.id, []).get(x.id)).push(x);
  // 이 지표를 등급에 연동한 이벤트는 등급 상자로
  const stat = how === 'see' && S.key.startsWith('stat:') && S.key.slice(5);
  const grade = (id) => stat && gradesOf(EV.get(id), entry(id)?.t.day).filter((g) => g.stat === stat).map((g) => h('span.gbox', { title: `${g.grade}등급 이상`, 'aria-label': `${g.grade}등급 이상` }, g.grade));
  return [h('h3', { 'data-how': how }, `${SECTIONS.find(([k]) => k === how)[1]} ${comma(ids.length)}개`),
    ids.length ? ids.slice(0, cut).map((id) => {
      const v = EV.get(id), x = by.get(id);
      return h('button.go' + (ui.sel === id ? '.on' : ''), { 'data-id': id, onclick: () => openEvent(id) }, h('span', {}, h('b', {}, title(id)), h('small', {}, [v?.when, readable(x.map((y) => y.text).filter(Boolean).slice(0, 2).join(' · '))].filter(Boolean).join(' · '))), grade(id), x.some((y) => !y.sure) && h('span.tag', { title: '자료에 글로 적힌 것을 읽었어요' }, '글에서'));
    }) : h('p.none', {}, '없어요.'),
    ids.length > cut && h('button.fold', { onclick: () => { S.all = how; paint(); } }, `${comma(ids.length - cut)}개 더 보기`)];
}
/** 고른 이벤트가 기다리는 조건들 */
function mineConds(id) {
  const R = refs();
  return [...R.conds.values()].filter((c) => c.see.some((x) => x.id === id)).map((c) => c.key);
}
function drawTrace(box) {
  const S = state(), R = refs();
  if (S.key && !R.conds.has(S.key)) S.key = null;
  const chosen = ui.sel && EV.has(ui.sel) ? ui.sel : S.center && EV.has(S.center) ? S.center : null;
  if (S.kind === 'here' && !chosen) S.kind = 'stat';
  const size = (k) => { const c = R.conds.get(k); return new Set([...c.up, ...c.down, ...c.see, ...(kindOfKey(k) === 'flag' ? c.set : [])].map((x) => x.id)).size; };
  // 처음에는 고른 이벤트의 조건, 없으면 가장 많이 쓰는 지표를 골라 둔다
  if (!S.key) {
    const most = (l) => l.sort((a, b) => size(b) - size(a))[0], own = chosen && most(mineConds(chosen));
    S.key = own || most([...R.conds.keys()].filter((k) => kindOfKey(k) === 'stat')) || null;
    if (S.key) S.kind = own ? 'here' : 'stat';
  }
  const items = h('div.fl-conds'), count = h('small');
  const fill = () => {
    const word = S.q.trim().toLowerCase();
    let keys = S.kind === 'here' ? mineConds(chosen) : [...R.conds.keys()].filter((k) => kindOfKey(k) === S.kind);
    keys = keys.map((k) => [k, condName(k)]).filter(([, n]) => !word || n.toLowerCase().includes(word)).sort((a, b) => size(b[0]) - size(a[0]));
    count.textContent = `${comma(keys.length)}개`;
    items.replaceChildren(...keys.slice(0, 120).map(([k, n]) => h('button' + (S.key === k ? '.on' : ''), { 'aria-pressed': String(S.key === k), 'data-key': k, title: n, onclick: () => { Object.assign(S, { key: k, all: null }); paint(); } }, h('span', {}, n), h('small', {}, comma(size(k))))),
      ...(keys.length > 120 ? [h('p.none', {}, '더 있어요. 이름으로 찾아 주세요.')] : keys.length ? [] : [h('p.none', {}, '조건이 없어요.')]));
  };
  const q = h('input', { type: 'search', placeholder: '조건 찾기', 'aria-label': '조건 찾기', value: S.q, oninput: () => { S.q = q.value; fill(); } });
  const chips = h('div.chips.fl-kinds', { role: 'group', 'aria-label': '조건 종류' }, [...(chosen ? [['here', '이 이벤트']] : []), ...KINDS].map(([k, t]) => h('button' + (S.kind === k ? '.on' : ''), { 'aria-pressed': String(S.kind === k), onclick: () => { S.kind = k; S.q = ''; paint(); } }, t)));
  const c = S.key && R.conds.get(S.key), kind = c && kindOfKey(S.key), texts = chosen && S.kind === 'here' ? R.texts.get(chosen) : null;
  const who = kind === 'stat' || kind === 'flag' ? h('select', { 'aria-label': '멤버', onchange: (ev) => { S.who = ev.target.value; paint(); } }, h('option', { value: '' }, '모든 멤버'), MEMBERS.map((m) => h('option', { value: m.id, selected: S.who === m.id }, m.name))) : null;
  if (!who) S.who = '';
  const shownParts = !c ? [] : SECTIONS.map(([how]) => how).filter((how) => (kind === 'stat' || kind === 'flag' ? how !== 'set' || c.set.length || kind === 'flag' : how === 'see' || how === 'set' && kind !== 'text' && kind !== 'in'));
  const detail = h('div.fl-detail', {}, !c ? h('p.none', {}, '왼쪽에서 조건을 고르면 어디에서 정하고 어디에서 보는지 보여 드려요.') : [
    h('div.fl-dhead', {}, h('h2', {}, condName(S.key)), who),
    h('div.chips.fl-jump', {}, shownParts.map((how) => h('button', { onclick: () => $(`h3[data-how="${how}"]`).scrollIntoView() }, `${SECTIONS.find(([k]) => k === how)[1].split(' ')[0]} ${comma(new Set(c[how].map((x) => x.id)).size)}`))),
    kind === 'text' && h('p.none', {}, '자료에 글로만 적힌 조건이라 어디에서 정하는지는 확인할 수 없어요.'),
    shownParts.map((how) => condRows(S, how, c[how]))]);
  box.replaceChildren(h('div.fl.fl-trace', {}, h('div.fl-side', {}, chips, h('div.fl-find', {}, q, count), texts?.length ? h('p.none', {}, `글로만 적힌 조건 ${texts.length}개는 상황 글에 있어요.`) : null, items), detail));
  fill();
  detail.scrollTop = S.top?.[0] === S.key ? S.top[1] : 0;
  detail.addEventListener('scroll', () => { S.top = [S.key, detail.scrollTop]; });
}

const flowView = {
  id: 'map', name: '플로우',
  get nav() { return state().mode === 'all' ? mapView.nav : undefined; },
  bar(mid, end) {
    const S = state();
    mid.append(h('div.seg.fl-modes', { role: 'group', 'aria-label': '플로우 보기' }, MODES.map(([k, t]) => h('button' + (S.mode === k ? '.on' : ''), { 'aria-pressed': String(S.mode === k), onclick: () => {
      if (S.mode === k) return;
      S.mode = k;
      if (k === 'links' && ui.sel && EV.has(ui.sel) && ui.sel !== S.center) centerOn(ui.sel);
      paint();
    } }, t))));
    if (S.mode === 'links') end.append(filterButton());
  },
  draw(box) {
    const S = state();
    if (S.mode === 'all') { if (box.firstElementChild?.classList.contains('fl')) box.replaceChildren(); return mapView.draw(box); }
    if (S.mode === 'links') drawLinks(box); else drawTrace(box);
  },
  enter() {
    const S = state();
    if (S.mode === 'all') return mapView.enter();
    if (S.mode === 'links' && ui.sel && EV.has(ui.sel) && ui.sel !== S.shown && ui.sel !== S.center) centerOn(ui.sel);
    return false;
  },
};

/** 다른 화면에서 「이 이벤트의 연결」로 */
function showLinks(id) { centerOn(id); setView('map'); openEvent(id); }

window.FLOW = { refs, state, traceCond, center: centerOn, showLinks }; // nav.mjs · move.mjs와 화면 시험이 쓴다
export { flowView, showLinks };
