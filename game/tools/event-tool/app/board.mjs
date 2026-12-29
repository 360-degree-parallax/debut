// 등급 보드: 왼쪽은 묶음마다 등급 비율, 오른쪽은 등급별 칸. 카드를 끌어 놓거나 열어서 읽고 등급을 매긴다.
import { DATA, NAME, codeOf, MEMBERS } from './data.mjs';
import { $, comma, h, toast } from './dom.mjs';
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { nameOf, readable, textOf } from './text.mjs';
import { lf } from './list-data.mjs';
import { groupName, groupOf, inGroup, isTalk } from './list-groups.mjs';
import { GRADES, KINDS, keepQuality, qualityOf, setQuality } from './quality.mjs';
import { openPane, panel } from './panel.mjs';
import { choose, openEvent } from './select.mjs';
import { paint } from './frame.mjs';

const MODE = 'debut.tool.lmode', NONE = '-', ORDER = ['D', 'C', 'B', 'A', 'S', NONE], STEP = 30;
/** 보드가 처음 화면. 표를 고르면 이 브라우저에서는 표로 연다 */
export const boardOn = () => (ui.lmode ??= (() => { try { return localStorage.getItem(MODE); } catch { return null; } })() ?? 'board') !== 'table';
export function setMode(m) { ui.lmode = m; try { localStorage.setItem(MODE, m); } catch { /* 이번에만 */ } ui.bedit = null; if (ui.panel) openPane(null); paint(); }
/** 지금 보는 묶음. 고르지 않았으면 모든 톡 */
export const groupNow = () => lf().grp || 'talk';
export const pickGroup = (g) => { lf().grp = g; ui.scroll.bc = {}; ui.scroll.bx = 0; ui.bmore = {}; ui.peek = null; if (ui.panel) openPane(null); paint(); };

/** 대사 속 자리표시. 「{상대:이/가}」는 이름 자리라 ○○로 읽힌다 */
const shown = (t) => readable(t).replace(/\{상대(?::([^/}]*)(?:\/([^}]*))?)?\}/g, (_, a = '', b) => '○○' + (b ?? a));
const gradeOf = (r) => r.q?.g ?? NONE;
let cols = new Map(); // 등급 → 보이는 차례의 id
const colOf = (id) => [...cols.values()].find((l) => l.includes(id)) ?? [];
/** 오른쪽 칸의 앞뒤와 ↑↓: 고른 카드가 있는 칸 안에서 */
export const boardOrder = () => colOf(ui.sel);

const tally = (rows) => rows.reduce((m, r) => { const g = gradeOf(r); m[g] = (m[g] ?? 0) + 1; return m; }, {});
const LOW = ['B', 'C', 'D'];
function groupRow(g, rows) {
  const c = tally(rows), low = LOW.reduce((n, x) => n + (c[x] ?? 0), 0), on = groupNow() === g, talk = !g.startsWith('ch:') && g !== 'all';
  return h('button.bd-g', { 'aria-pressed': String(on), 'aria-label': `${groupName(g)} ${talk ? `${rows.length}편 중 손볼 톡 ${low}편` : `${rows.length}편`}`, onclick: () => pickGroup(g) }, h('b', {}, groupName(g)), h('i', {}, talk && [h('b', {}, comma(low)), ' / '], `${comma(rows.length)}편`),
    talk && h('span.bd-st', { 'aria-hidden': 'true' }, [...'SABCD', NONE].filter((x) => c[x]).map((x) => h('span.lv-' + (x === NONE ? 'none' : x), { style: `flex:${c[x]}` }))));
}
/** 묶음마다 줄. 톡은 편수가 많은 것부터, 「그 밖의 톡」은 끝에 */
function groups(base) {
  const by = new Map();
  for (const r of base) { const g = groupOf(r); by.has(g) ? by.get(g).push(r) : by.set(g, [r]); }
  const now = groupNow(); if (!['talk', 'all'].includes(now) && !by.has(now)) by.set(now, []);
  const all = [...by], last = 'talk:그 밖의 톡';
  return { talks: all.filter(([g]) => g.startsWith('talk:')).sort((a, b) => (a[0] === last) - (b[0] === last) || b[1].length - a[1].length), rest: all.filter(([g]) => g.startsWith('ch:')).sort((a, b) => b[1].length - a[1].length) };
}
export function groupPick(base) {
  const { talks, rest } = groups(base), opt = (g, l) => h('option', { value: g, selected: groupNow() === g }, `${groupName(g)} ${comma(l.length)}`);
  return h('select.bd-pick', { 'aria-label': '묶음', onchange() { pickGroup(this.value); } }, opt('talk', base.filter((r) => isTalk(r.v))), talks.map(([g, l]) => opt(g, l)), h('optgroup', { label: '다른 이벤트' }, rest.map(([g, l]) => opt(g, l)), opt('all', base)));
}
function groupRail(base) {
  const { talks, rest } = groups(base);
  const nav = h('nav.bd-groups', { 'aria-label': '묶음', onscroll: () => { ui.scroll.bg = nav.scrollTop; } }, h('p', {}, '손볼 톡(B · C · D) / 전체'), groupRow('talk', base.filter((r) => isTalk(r.v))), talks.map(([g, l]) => groupRow(g, l)), rest.length > 0 && h('p', {}, '다른 이벤트'), rest.map(([g, l]) => groupRow(g, l)), rest.length > 0 && groupRow('all', base));
  return nav;
}

/** 첫 톡의 말만. 이어지는 톡에는 멤버마다 같은 말이 되풀이된다 */
const sayings = (v) => (v.pages?.[0]?.list ?? []).filter((c) => c.c === 'say' && !c.gone && c.text);
/** 제목과 같은 첫 줄은 건너뛰고 첫 말 몇 줄 */
function preview(v) {
  const l = sayings(v).slice(0, 4).map((c) => shown(c.text)), rest = l.filter((t, i) => i || t !== v.title);
  return (rest.length ? rest : (v.pages ?? []).flatMap((p) => p.list.flatMap((c) => (c.opts ?? []).map((o) => shown(o.label))))).slice(0, 3).join(' / ');
}
const face = (id) => h('img', { src: DATA.faces[id], alt: NAME[id] ?? '', draggable: false });
let drag = null;
const drops = () => document.querySelectorAll('.bd-col.over').forEach((x) => x.classList.remove('over'));
function cardOf(r, ids) {
  const v = r.v, on = ui.picks.has(r.id), marking = ui.multi || ui.picks.size, open = (ev) => choose(ev, r.id, ids);
  // 단추 요소는 끌 수 없는 브라우저가 있어 줄 요소에 단추 몫을 준다
  const el = h('div.bd-card' + (r.id === ui.sel && ui.panel ? '.on' : '') + (on ? '.picked' : ''), { role: 'button', tabIndex: 0, draggable: true, 'data-id': r.id, 'aria-pressed': marking ? String(on) : null, 'aria-current': r.id === ui.sel && ui.panel ? 'true' : null,
    onclick: open, onkeydown: (ev) => { if (ev.target === el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); open(ev); } },
    ondragstart: (ev) => { drag = on ? [...ui.picks] : [r.id]; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', r.id); el.classList.add('drag'); }, ondragend: () => { drag = null; el.classList.remove('drag'); drops(); } },
  h('b', {}, marking ? h('i.bd-tick', { 'aria-hidden': 'true' }, on ? '✓' : '') : null, v.title), h('p', {}, preview(v)),
  h('span.bd-foot', {}, r.who.length > 0 && h('span.stack', {}, r.who.slice(0, 4).map(face)), r.q?.stale && h('span.tag.k-지표', {}, '글이 바뀜'), h('small', {}, r.q ? r.q.kinds.map((k) => KINDS[k]).join(' · ') : v.when)));
  return el;
}
/** 펼친 칸. 고르기 전에는 손볼 칸(D · C · B)을 펴고, 거기 아무것도 없으면 있는 칸을 편다 */
const opened = (by) => { const want = ui.bcols ?? ['D', 'C', 'B'], full = ORDER.filter((g) => by.get(g).length); return want.some((g) => by.get(g).length) || !full.length ? want : [...want, ...full]; };
function column(g, rows, open) {
  const name = g === NONE ? '등급 없음' : GRADES[g], ids = rows.map((r) => r.id), at = ids.indexOf(ui.sel), n = Math.max(ui.bmore?.[g] ?? STEP, at + 1);
  const turn = () => { ui.bcols = open.includes(g) ? open.filter((x) => x !== g) : [...open, g]; paint(); }, isOpen = open.includes(g);
  const list = isOpen && h('div.bd-cards', { 'data-g': g, onscroll: () => { (ui.scroll.bc ??= {})[g] = list.scrollTop; } }, rows.slice(0, n).map((r) => cardOf(r, ids)),
    rows.length > n && h('button.btn.soft', { onclick: () => { (ui.bmore ??= {})[g] = n + STEP; paint(); } }, `${comma(rows.length - n)}편 더 보기`), !rows.length && h('p.none', {}, g === NONE ? '모두 등급이 있어요.' : '여기로 끌어다 놓으면 등급이 바뀌어요.'));
  const el = h('section.bd-col.lv-' + (g === NONE ? 'none' : g) + (isOpen ? '' : '.shut'), { 'aria-label': name,
    ondragover: (ev) => { if (!drag || g === NONE) return; ev.preventDefault(); if (!el.classList.contains('over')) { drops(); el.classList.add('over'); } },
    ondragleave: (ev) => { if (!el.contains(ev.relatedTarget)) el.classList.remove('over'); },
    ondrop: (ev) => { if (!drag || g === NONE) return; ev.preventDefault(); const l = drag; drag = null; rate(l, g); } },
  h('button.bd-head', { 'aria-expanded': String(isOpen), 'aria-label': `${g === NONE ? '' : g + ' '}${name} ${rows.length}편`, title: isOpen ? '칸 접기' : '칸 펼치기', onclick: turn }, g === NONE ? h('span.qg.q-none', {}, '–') : h('span.qg.q-' + g, {}, g), h('em', {}, name), h('b', {}, comma(rows.length))), list);
  return el;
}
/** base = 묶음 말고 다른 거르기를 지난 줄, rows = 지금 묶음의 줄 */
export function board(base, rows, wide) {
  const by = new Map(ORDER.map((g) => [g, []])); for (const r of rows) by.get(gradeOf(r)).push(r);
  cols = new Map([...by].map(([g, l]) => [g, l.map((r) => r.id)]));
  const open = opened(by), nav = wide && groupRail(base);
  const line = h('div.bd-cols', { onscroll: () => { ui.scroll.bx = line.scrollLeft; } }, rows.length ? ORDER.filter((g) => g !== NONE || by.get(g).length).map((g) => column(g, by.get(g), open))
    : h('div.bd-empty', {}, h('p', {}, '이 묶음에는 맞는 이벤트가 없어요.'), base.length > 0 && h('button.btn.soft', { onclick: () => pickGroup('all') }, `모든 이벤트에서 ${comma(base.length)}편 보기`)));
  const ul = h('div.items.bd' + (wide ? '' : '.norail'), {}, nav, line);
  return { ul, mount() {
    if (nav) nav.scrollTop = ui.scroll.bg ?? 0;
    line.scrollLeft = ui.scroll.bx ?? 0;
    for (const x of ul.querySelectorAll('.bd-cards')) x.scrollTop = ui.scroll.bc?.[x.dataset.g] ?? 0;
    const at = ui.panel && $('.bd-card.on', ul); if (at) at.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } };
}

/** 등급 바꾸기. 읽던 톡이면 같은 칸의 다음 톡으로 넘어간다 */
export function rate(ids, g) {
  const back = keepQuality(ids), was = ids.filter((id) => qualityOf(id)?.g !== g), reading = ids.length === 1 && ui.panel && ui.sel === ids[0] && !ui.picks.size, l = colOf(ids[0]), i = l.indexOf(ids[0]), next = reading && (l[i + 1] ?? (was.length ? l[i - 1] : null));
  if (!setQuality(ids, g)) return;
  if (was.length) { for (const [k, x] of cols) cols.set(k, x.filter((id) => !ids.includes(id))); cols.get(g).push(...ids); }
  const title = (EV.get(ids[0])?.title ?? '').slice(0, 24), first = ids[0];
  if (ui.picks.size) { ui.picks.clear(); ui.multi = false; openPane(null); paint(); } else if (next) openEvent(next); else { if (reading) openPane(null); paint(); }
  toast(was.length > 1 ? `${was.length}편을 ${g}로 바꿨어요.` : was.length ? `「${title}」 등급을 ${g}로 바꿨어요.` : `${g} 그대로예요.`, was.length ? '되돌리기' : null, () => { if (!back()) return; paint(); if (reading) openEvent(first); });
}

// ── 오른쪽 칸: 톡을 말풍선으로 읽고 아래에서 등급을 매긴다
/** 새로 만든 것과 톡이 아닌 것, 「글 고치기」를 누른 것은 고치는 칸으로 연다 */
export const reads = (v) => ui.page === '이벤트' && ui.view === 'list' && !ui.detail && boardOn() && !v.own && isTalk(v) && ui.bedit !== v.id;
export const editButton = (v) => ui.page === '이벤트' && ui.view === 'list' && !ui.detail && boardOn() && ui.bedit === v.id && !v.own && isTalk(v) && h('button.btn.soft', { onclick: () => { ui.bedit = null; panel(); } }, '읽기로');
const ID = new Map(Object.entries(NAME).map(([id, name]) => [name, id])), ME = new Set(['manager', 'me', '나']);
function chat(run) {
  let was = '';
  return h('div.bd-chat', {}, run.map((c) => {
    const who = ID.get(c.who) ?? c.who ?? '', me = ME.has(who), known = DATA.faces[who], only = c.only && h('small', {}, typeof c.only === 'string' ? c.only : textOf(c.only)); if (only) was = '';
    const same = was === who, text = shown(c.text), name = NAME[who] ?? nameOf(who); was = who;
    if (me) return [only, h('p.me', {}, h('span', {}, text))];
    if (!name || /^(알림|결과|사내 기록|상태 메시지)$/.test(name)) { was = ''; return [only, h('p.note', {}, text)]; }
    return [only, !same && h('b', {}, name), h('p', {}, !same && known ? face(who) : h('i'), h('span', {}, text))];
  }));
}
function talk(v, p) {
  const out = []; let run = [];
  const flush = () => { if (run.length) out.push(chat(run)); run = []; };
  for (const c of p.list) {
    if (c.c === 'say') { if (!c.gone && c.text) run.push(c); } else if (c.c === 'ask') { flush(); out.push(h('div.bd-asks', {}, c.opts.map((o) => h('div', {}, chat([{ who: 'manager', text: o.label }, ...(o.list ?? []).filter((x) => x.c === 'say' && !x.gone && x.text)]))))); }
  }
  flush(); return out;
}
const tabName = (v, p, i) => { const t = p.cond ? textOf(p.cond) : '', m = MEMBERS.find((x) => t.startsWith(NAME[x.id].slice(1) + '의') || t.startsWith(NAME[x.id] + '의')); return m ? [face(m.id), NAME[m.id].slice(1)] : i ? `이어지는 톡 ${i}` : '처음 톡'; };
const askFor = (v, q) => `이벤트: ${v.id} (${v.title})\n퀄리티: ${q ? `${q.g} · ${GRADES[q.g]}` : '없음'}\n까닭: ${q ? [q.kinds.map((k) => KINDS[k]).join(' · '), q.note].filter(Boolean).join('. ') || '없음' : '없음'}\n할 일: 이벤트 툴 규칙에 따라 이 톡의 글을 고쳐 주세요.`;
export function reader(v, tools, start) {
  const q = qualityOf(v.id), pages = v.pages.filter((p) => p.list.some((c) => (c.c === 'say' ? !c.gone && c.text : c.c === 'ask')));
  if (ui.btab?.[0] !== v.id) ui.btab = [v.id, null];
  const p = pages.find((x) => x.id === ui.btab[1]) ?? pages[0], who = (v.who ?? []).filter((x) => DATA.faces[x]);
  const copy = () => { const t = askFor(v, q); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('수정 요청을 복사했어요.'), () => toast('복사하지 못했어요. 브라우저의 복사 권한을 확인해 주세요.')); };
  return [h('article.bd-read', { 'aria-label': v.title }, h('div.bd-info', {}, h('h2', {}, v.title), h('div.bd-meta', {}, who.length > 0 && h('span.stack', {}, who.slice(0, 4).map(face)), h('span', {}, who.map((x) => NAME[x]).join(' · ')), h('span', {}, v.when), h('span', {}, codeOf(v.id))),
    h('div.bd-note.lv-' + (q?.g ?? 'none'), {}, h('b', {}, q ? `${q.g} · ${GRADES[q.g]}` : '아직 등급이 없어요.'), q?.stale && h('p', {}, '등급을 매긴 뒤 글이 바뀌었어요. 다시 읽고 정해 주세요.'), q?.kinds.length > 0 && h('div', {}, q.kinds.map((k) => h('span', {}, KINDS[k]))), q?.note && h('p', {}, q.note))),
    h('div.bd-body', {}, pages.length > 1 && h('div.bd-tabs', { role: 'group', 'aria-label': '톡 순서' }, pages.map((x, i) => h('button', { 'aria-pressed': String(x === p), onclick: () => { ui.btab = [v.id, x.id]; panel(); } }, tabName(v, x, i)))),
    p && [(p.wait || p.cond) && h('p.bd-cond', {}, [p.wait, p.cond && textOf(p.cond)].filter(Boolean).join(' · ')), talk(v, p)],
    h('div.bd-acts', {}, h('button.btn.main', { onclick: () => { ui.bedit = v.id; panel(); } }, '글 고치기'), tools, h('button.btn.soft', { onclick: copy }, '수정 요청 복사')), start)),
  h('div.bd-dock', { role: 'group', 'aria-label': '퀄리티 등급' }, Object.entries(GRADES).map(([g, t]) => h('button.lv-' + g, { 'aria-pressed': String(q?.g === g), 'aria-label': `${g} ${t}`, title: `${t} (${g} 글쇠)`, onclick: () => rate([v.id], g) }, h('span.qg.q-' + g, {}, g), h('em', {}, t))))];
}
/** 읽는 동안 S · A · B · C · D 글쇠. 한글 자판이어도 같은 자리 */
addEventListener('keydown', (ev) => {
  const g = /^Key([SABCD])$/.exec(ev.code)?.[1], v = g && ui.panel && ui.paneId === ui.sel && EV.get(ui.sel);
  if (!v || !reads(v) || ev.isComposing || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.('input,textarea,select,[contenteditable],dialog,[role=dialog]') || $('dialog[open]')) return;
  ev.preventDefault(); rate([v.id], g);
});
