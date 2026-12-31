// 데이터베이스: 위 탭(멤버 · 지표), 이벤트 목록, 이벤트 더하기 · 지우기. 지표는 db-stat.mjs · db-new.mjs, 멤버는 db-member.mjs
import { reading, timeText } from './stats.mjs';
import { $, app, clone, comma, h, icon, toast, uid, uniq } from './dom.mjs';
import { DATA, MEMBERS, deep } from './data.mjs';
import { DB, draft, drafts, edit, mine, own, ui, undo } from './state.mjs';
import { statScreen } from './db-stat.mjs';
import { memberScreen } from './db-member.mjs';
import { sourceScreen } from './db-source.mjs';
import { SETS, setScreen } from './db-set.mjs';
import { peopleScreen } from './people.mjs';
import { newForm } from './db-new.mjs';
import { STAT, atoms, link, quote } from './text.mjs';
import { EV, fed, statUse } from './model.mjs';
import { placed } from './seat.mjs';
import { avatar } from './form.mjs';
import { close, openPane } from './panel.mjs';
import { eventPage } from './event-page.mjs';
import { paint } from './frame.mjs';
import { entry, CATS, entries, passes } from './entries.mjs';
import { TYPES } from './place.mjs';
import { placeBadge } from './badge.mjs';
import { choose, clearPicks } from './select.mjs';

/** 그 항목을 고치는 자리로. 이벤트는 「이벤트 > 목록」 */
function openItem(db, id) {
  if (db === '이벤트') {
    Object.assign(ui, { page: '이벤트', view: 'list', item: id, sel: id, detail: true });
    if (entry(id) && !passes(entry(id), ui.f, ui.q.trim().toLowerCase())) ui.peek = id;
  } else {
    Object.assign(ui, { page: '데이터베이스', db, dbItem: id, dbq: '', detail: true, dbShow: true, dbReveal: true, dbForm: null, dbFrom: null });
    if (ui.dbf) ui.dbf.own = false;
  }
  ui.picks.clear(); ui.reveal = true; ui.lo = false; openPane(null); paint(); $('.detail')?.focus({ preventScroll: true });
}
// ── 데이터베이스
const DBS = ['멤버', '인물 명부', '지표', '음악', '의상', '운영', '결말', '배경', '원본 자료'];
const isNew = (id) => id.startsWith('e.');
function newEvent(more = {}, also) { const id = 'e.' + uid(); edit(() => { mine.events[id] = { title: '새 이벤트', kind: '장면', who: [], ...(DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cmds: [], ...more }; also?.(id); }); return id; }
function dbItems() {
  return [...entries()].sort((a, b) => !!b.v.own - !!a.v.own).map((e) => ({ id: e.v.id, e, mark: e.v.old ? '옛 저장' : !placed(e.v) && !fed.has(e.v.id) && '안 놓음' }));
}
/** 줄 높이. 보이는 줄만 그리려고 모두 같게 둔다 */
const ROW_H = 60, FEW = 100;
/** 데이터베이스 위 탭. 탭마다 고른 것을 따로 기억한다 */
function dbTabs() {
  const to = (n) => { if (n === ui.db) return; ui.dbSel = { ...ui.dbSel, [ui.db]: ui.dbItem }; Object.assign(ui, { db: n, dbItem: ui.dbSel[n] ?? null, dbq: '', detail: false, dbShow: false, dbForm: null, dbReveal: true, lo: false }); paint(); };
  return h('div.dbtabs', {}, h('div.tabs', { role: 'group', 'aria-label': '데이터베이스' }, DBS.map((n) => h('button' + (ui.db === n ? '.on' : ''), { 'aria-current': ui.db === n ? 'true' : null, onclick: () => to(n) }, n))),
    ui.db === '지표' && h('button.btn.main', { onclick: newForm }, icon('plus'), '새 지표'));
}
/** 「…(으)로 돌아가기」: 지표의 줄에서 온 이벤트에만 */
const ro = (w) => { const c = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (c > 0 && c !== 8 ? '으로' : '로'); };
function backToStat(id) {
  const from = ui.dbFrom;
  if (from?.id !== id) return false;
  return h('button.btn.dbback', { onclick: () => { const db = from.db ?? '지표'; Object.assign(ui, { page: '데이터베이스', db, dbItem: db === '멤버' ? from.member : from.stat, detail: true, dbShow: true, dbFrom: null }); openPane(null); paint(); } }, icon('back'), `${ro(from.label)} 돌아가기`);
}
function database(box) {
  const events = ui.page === '이벤트', kind = events ? '이벤트' : ui.db, idKey = events ? 'item' : 'dbItem', qKey = events ? 'q' : 'dbq', scroll = events ? 'list' : 'db';
  if (!events && !DBS.includes(ui.db)) ui.db = DBS[0];
  let root = $('.db', box);
  if (root?.classList.contains('ev') !== events) root = null;
  if (!root) { root = h('div.db' + (events ? '.ev' : '')); box.replaceChildren(root); }
  if (!events) { const tabs = dbTabs(), was = $(':scope > .dbtabs', box); if (was) was.replaceWith(tabs); else box.prepend(tabs); root.classList.toggle('dbx', kind === '지표'); root.classList.toggle('mbx', kind === '멤버'); root.classList.toggle('ppx', kind === '인물 명부'); root.classList.toggle('srx', kind === '원본 자료'); root.classList.toggle('stx', SETS.includes(kind)); }
  if (kind === '지표') return statScreen(root);
  if (kind === '멤버') return memberScreen(root);
  if (kind === '인물 명부') return peopleScreen(root);
  if (kind === '배경') return backgroundScreen(root);
  if (kind === '원본 자료') return sourceScreen(root);
  if (SETS.includes(kind)) return setScreen(root, kind);
  root.classList.remove('show');
  const items = dbItems();
  if (!items.some((x) => x.id === ui[idKey])) ui[idKey] = items[0]?.id;
  const num = new Map(items.map((x, i) => [x.id, i + 1]));
  let hits = [];
  const ul = h('div.items'), inner = h('div.vrows'), count = h('small');
  const q = h('input', { type: 'search', placeholder: `${kind} 찾기`, 'aria-label': `${kind} 찾기`, value: ui[qKey], oninput: () => { ui[qKey] = q.value; ui.scroll[scroll] = 0; ul.scrollTop = 0; filter(); draw(); } });
  const filter = () => {
    const word = ui[qKey].trim().toLowerCase();
    hits = events ? items.filter((x) => passes(x.e, ui.f, word)) : items.filter((x) => !word || (x.name + x.note).toLowerCase().includes(word));
    count.textContent = comma(hits.length) + (hits.length < items.length ? ` / ${comma(items.length)}` : '') + (events ? ` · 읽기 예상 ${timeText(reading(hits.map((x) => x.e)))}` : '');
  };
  const row = (x, i) => {
    const v = x.e?.v, name = v?.title ?? x.name, on = x.id === ui[idKey], picked = events && ui.picks.has(x.id);
    const onclick = events ? (ev) => choose(ev, x.id, hits.map((y) => y.id)) : () => { Object.assign(ui, { [idKey]: x.id, detail: true, focusItem: true }); paint(); };
    return h('button' + (on ? '.on' : '') + (picked ? '.picked' : ''), { style: hits.length > FEW ? `top:${i * ROW_H}px` : null, 'aria-current': on ? 'true' : null, 'aria-pressed': events && (ui.multi || ui.picks.size) ? String(picked) : null, onclick },
      h('i', {}, events && (ui.multi || ui.picks.size) ? (picked ? '✓' : '○') : String(num.get(x.id)).padStart(4, '0')), v ? avatar(v) : x.av, h('span', {}, h('b', {}, name), h('small', {}, v ? `${v.when} · ${v.kind}` : x.note)),
      v?.for && h('span.tag.for', {}, `${v.for.length}명`), x.e && x.e.cat && x.e.cat !== 'main' && h('span.tag.br-' + x.e.cat, {}, CATS[x.e.cat]), x.e && x.e.place.type === 'free' && x.e.place.why && h('span.tag', { title: x.e.place.why }, '아직 못 옮김'), v && placeBadge(v), x.mark && h('span.tag' + (x.mark === '옛 저장' ? '' : '.k-지표'), {}, x.mark));
  };
  let drawn = '';
  const draw = (scrolled) => {
    const many = hits.length > FEW, from = many ? Math.max(0, Math.floor(ul.scrollTop / ROW_H) - 4) : 0, to = many ? from + Math.ceil((ul.clientHeight || innerHeight) / ROW_H) + 9 : hits.length;
    if (scrolled && drawn === `${from}:${to}`) return;
    drawn = `${from}:${to}`;
    inner.classList.toggle('many', many); inner.style.height = many ? hits.length * ROW_H + 'px' : '';
    inner.replaceChildren(...hits.slice(from, to).map((x, i) => row(x, from + i)), ...(hits.length ? [] : [h('p.none', {}, '찾는 것이 없어요.')]));
  };
  ul.append(inner);
  ul.addEventListener('scroll', () => { ui.scroll[scroll] = ul.scrollTop; draw(true); });
  const chips = (label, key, all, opts) => h('div.chips.only', { role: 'group', 'aria-label': label }, [['', all], ...opts].map(([k, t]) => h('button' + (ui.f[key] === k ? '.on' : ''), { 'aria-pressed': String(ui.f[key] === k), onclick: () => { ui.f[key] = k; ui.peek = null; ui.scroll[scroll] = 0; paint(); } }, t)));
  const how = events && h('div.howrow', {}, chips('갈래', 'how', '모두', Object.entries(CATS)), chips('배치 유형', 'place', '전체', Object.entries(TYPES)),
    ui.f.week && h('button.weekchip', { 'aria-label': '주 거르기 풀기', onclick: () => { ui.f.week = ''; ui.scroll[scroll] = 0; paint(); } }, ui.f.week === 'none' ? '주가 없는 것만' : `${ui.f.week}주만`, icon('x')));
  const add = () => { openItem(kind, newEvent()); $('.form input[type=text]')?.select(); };
  const body = eventPage(ui[idKey]);
  const key = kind + ui[idKey], detail = h('div.detail', { tabIndex: -1 }, h('button.btn.soft.backto', { onclick: () => { ui.detail = false; paint(); } }, icon('back'), events ? '목록으로' : `${kind} 목록`), events && backToStat(ui[idKey]), body);
  detail.addEventListener('scroll', () => { ui.scroll.detail = [key, detail.scrollTop]; });
  root.replaceChildren(h('div.list', {}, h('div.lhead', {}, h('h2', {}, kind, count),
    events && h('button.btn.soft' + (ui.multi ? '.on' : ''), { 'aria-pressed': String(ui.multi), onclick: () => { if (ui.multi) return clearPicks(); ui.multi = true; paint(); } }, '여러 개'),
    kind !== '멤버' && h('button.btn.main', { onclick: add }, icon('plus'), `새 ${kind}`)), events ? '' : h('div.find', {}, icon('find'), q), how || '', ul), detail);
  root.classList.toggle('show', ui.detail); filter();
  // 고른 것을 보여 줘야 하면 그 자리로, 아니면 보던 자리로
  if (ui.reveal) { const i = hits.findIndex((x) => x.id === ui[idKey]); if (i >= 0) ui.scroll[scroll] = Math.max(0, i * ROW_H - (ul.clientHeight || 400) / 2); ui.reveal = false; }
  draw(); ul.scrollTop = ui.scroll[scroll] ?? 0; draw(true);
  detail.scrollTop = ui.scroll.detail?.[0] === key ? ui.scroll.detail[1] : 0;
}
/** 시작값 한 칸을 고친다. 게임에 있던 값과 같아지면 저절로 빠진다 */
function putStart(who, stat, v) { edit(() => { const m = own('start', who), was = MEMBERS.find((x) => x.id === who)?.start?.[stat] ?? STAT.get(stat).init ?? 0; if (v === was) delete m[stat]; else m[stat] = v; }); }
const limit = (s, v) => Math.min(s.max ?? Infinity, Math.max(s.min ?? -Infinity, v));
const dropStart = (id) => { for (const m of MEMBERS) if (DB.start[m.id]?.[id] !== undefined) delete own('start', m.id)[id]; };
const usedBy = (id) => (statUse.get(id) ?? { up: [], see: [] });
const whereText = (l) => uniq(l.map((x) => quote(EV.get(x)?.title ?? '이벤트'))).slice(0, 3).join(', ') + (uniq(l).length > 3 ? ` 말고도 ${uniq(l).length - 3}곳` : '');
function dropStat(id) {
  const l = [...usedBy(id).up, ...usedBy(id).see].map((x) => x.id);
  if (l.length) return toast(`${whereText(l)}에서 쓰고 있어요. 거기서 먼저 빼 주세요.`);
  edit(() => { mine.stats[id] = null; dropStart(id); });
  toast('지표를 지웠어요.', '되돌리기', undo);
}
/** 이 이벤트로 이어지거나 이것을 조건으로 보는 다른 이벤트 */
function leansOn(id) {
  const out = [];
  for (const v of EV.values()) if (v.id !== id) {
    const conds = [v.cond, v.add, ...(v.own ? deep(v.pages[0].list).flatMap((c) => [c.only, ...[...(c.opts ?? []), ...(c.arms ?? [])].map((o) => o.if)]) : [])];
    if (conds.some((c) => c && typeof c === 'object' && atoms(c).some((a) => link(a)?.ev === id)) || (v.own && deep(v.pages[0].list).some((c) => [...(c.opts ?? []), ...(c.arms ?? [])].some((o) => o.go === id)))) out.push(v.id);
  }
  return out;
}
function dropEvent(id) {
  const l = leansOn(id); if (l.length) { toast(`${whereText(l)}에서 쓰고 있어요. 거기서 먼저 빼 주세요.`); return false; }
  if (ui.sel === id) close();
  edit(() => { mine.events[id] = null; mine.days[id] = null; drafts.delete(id); }); toast('이벤트를 지웠어요.', '되돌리기', undo); return true;
}
/** 사본. 안의 답과 갈래에는 새 이름표를 붙인다 */
function copyEvent(id) {
  const e = clone(draft(id)); for (const c of deep(e.cmds)) for (const o of [...(c.opts ?? []), ...(c.arms ?? [])]) o.id = uid();
  openItem('이벤트', newEvent({ ...e, title: `${e.title} 사본` })); toast('사본을 만들었어요. 아직 맵에 놓지 않았어요.');
}

export { DBS, backToStat, copyEvent, database, dropEvent, dropStat, isNew, limit, newEvent, openItem, putStart };
function backgroundScreen(root) {
  const { cuts, routes, screens } = DATA.backgroundLibrary;
  const grid = h('div', {style:'display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:16px'});
  const count = h('strong');
  const query = h('input', {type:'search', placeholder:'장소 · BG 번호 · 이벤트 ID', oninput:draw});
  const filter = h('select', {onchange:draw, 'aria-label':'시간대'}, h('option',{value:''},'전체 시간대'),
    [...new Set(Object.values(cuts).map(row=>row[1]))].map(x=>h('option',{},x)));
  function draw() {
    const cards = [];
    for (const [id,[name,time]] of Object.entries(cuts)) {
      const matches = key => id === key || !Object.hasOwn(cuts,key) && id.startsWith(key+'-');
      const links = Object.entries(routes).filter(([,key])=>matches(key)).map(([key])=>key);
      const uses = Object.entries(screens).filter(([key])=>matches(key)).map(([,value])=>value);
      if (filter.value && time !== filter.value) continue;
      if (![id,name,time,...links,...uses].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())) continue;
      const src = 'backgrounds/'+id+'.webp';
      cards.push(h('article',{style:'overflow-wrap:anywhere'},
        h('a',{href:src,target:'_blank',rel:'noopener'},h('img',{src,loading:'lazy',alt:name,style:'width:100%;aspect-ratio:16/9'})),
        h('strong',{},id+' · '+name+' · '+time), h('div',{},uses.join(' / ')),
        links.length ? h('details',{},h('summary',{},'연결 규칙 '+links.length+'개'),links.map(k=>h('div',{},k))) : null));
    }
    grid.replaceChildren(...cards);
    count.textContent = '배경 '+cards.length+' / '+Object.keys(cuts).length;
  }
  root.replaceChildren(h('section',{style:'grid-column:1/-1;height:100%;overflow:auto;padding:16px'},count,' ',query,' ',filter,grid));
  draw();
}
