// 내 변경 · 검사 · 파일 · GitHub 저장 · 테스트 플레이.
import { check as checkDb } from '../check-db.mjs';
import { h, icon, iconBtn, isObj, toast } from './dom.mjs';
import { BASE, BOXES, DATA, NAME, VIEWS, lineAt, optsOf, textAt } from './data.mjs';
import { DB, drafts, edit, markSent, mine, travelTo, ui, undo } from './state.mjs';
import { STAT, link, readable } from './text.mjs';
import { usersOf } from './patched.mjs';
import { EV, whenText } from './model.mjs';
import { mapName } from './seat.mjs';
import { render, toMap } from './map.mjs';
import { syncTop } from './frame.mjs';
import { bar, dropMap, openPane, panel } from './panel.mjs';
import { dropEvent, dropStat, isNew, openItem } from './database.mjs';
import { playAs } from './event-page.mjs';
import { blockProblems } from './blocks.mjs';
import { checkSent, sendLine } from './github.mjs';

// ── 내 변경 · 파일 · GitHub · 테스트 플레이
/** 고친 원래 수치: 이벤트 이름과 답, 바뀌기 전 → 뒤 */
function patchRow(seat) {
  const users = usersOf(seat), { id, beat, ans } = users[0] ?? {}, find = (v) => v && optsOf(v).find((o) => o.id === ans && o.beat === beat);
  const was = find(VIEWS.find((v) => v.id === id)), now = find(EV.get(id));
  if (!was || !now) return { name: seat.split('#')[0].replace('.json', ''), note: '고친 값' };
  return { name: EV.get(id).title, id, note: `“${readable(now.label)}” ${users.filter((u) => u.id === id && u.beat === beat && u.ans === ans).map((u) => `${was.fx[u.i]} → ${now.fx[u.i]}`).join(' · ')}` };
}
/** 바뀐 것 하나가 한 줄. back = 되돌리기 */
function changes() {
  const out = [], word = (box, id) => (mine[box][id] === null ? '지움' : BASE[box][id] === undefined ? '만듦' : '고침'), drop = (box, id) => () => edit(() => { delete mine[box][id]; });
  const title = (id) => EV.get(id)?.title ?? BASE.events[id]?.title ?? id;
  for (const id in mine.stats) out.push({ kind: '지표', name: mine.stats[id]?.name ?? BASE.stats[id]?.name, note: word('stats', id), open: () => openItem('지표', id), back: BASE.stats[id] ? drop('stats', id) : () => dropStat(id) });
  for (const id in mine.patch) out.push({ kind: '수치', ...patchRow(id), back: drop('patch', id) });
  for (const id in mine.maps) out.push({ kind: '맵', name: mine.maps[id]?.name ?? BASE.maps[id]?.name, note: word('maps', id), open: () => DB.maps[id] && toMap(id), back: BASE.maps[id] ? drop('maps', id) : () => dropMap(id) });
  for (const id in mine.events) out.push({ kind: '이벤트', name: title(id), note: word('events', id), id, back: BASE.events[id] ? () => edit(() => { delete mine.events[id]; drafts.delete(id); }) : () => dropEvent(id) });
  for (const id in mine.days) { const r = DB.days[id], ev = isNew(id) ? id : 'TUT/' + id; if (!r && mine.events[id] === null) continue; out.push({ kind: '자리', name: title(ev), note: !r ? '맵에서 뺌' : r.map ? `${mapName(r.map)} ${r.lane} · ${whenText(r)}` : `${BASE.days[id] ? whenText(BASE.days[id]) + ' → ' : ''}${whenText(r)}`, id: ev, back: drop('days', id) }); }
  for (const id in mine.lines) out.push({ kind: '글', name: title('TUT/' + id), note: `${DB.lines[id]?.length ?? 0}줄 고침`, id: 'TUT/' + id, lost: mine.lines[id]?.some((x) => !lineAt.has('TUT/' + id + '\n' + x.at)), back: drop('lines', id) });
  for (const [f, list] of Object.entries(mine.texts)) for (const [a, b] of list) { const id = textAt.get(f + '\n' + a); out.push({ kind: '글', name: id ? title(id) : '못 찾은 글', note: b, id, lost: !id, back: () => edit(() => { mine.texts[f] = mine.texts[f].filter(([x]) => x !== a); }) }); }
  for (const key in mine.marks) { const id = key.slice(0, key.lastIndexOf('#')), m = DB.marks[key]; out.push({ kind: m?.at ? '자리' : '지표', name: title(id), note: !m ? '더했던 것을 뺌' : [m.at && EV.get(id)?.when, m.limits && '원래 지표 기준', m.if && '나오는 조건', Object.keys(m.fx ?? {}).some(Boolean) && '답의 지표', m.fx?.[''] && '다 보면 바뀌는 지표'].filter(Boolean).join(' · '), id, back: drop('marks', key) }); }
  for (const id in mine.start) out.push({ kind: '시작값', name: NAME[id] ?? id, note: Object.entries(DB.start[id] ?? {}).map(([k, v]) => `${STAT.get(k)?.name ?? '지운 지표'} ${v}`).join(', ') || '처음 값으로', open: () => openItem('멤버', id), back: drop('start', id) });
  return out;
}
/** 저장소가 받을 때 돌리는 것과 같은 검사(check-db.mjs). 원래 글이 사라진 고침도 여기서 알린다 */
function problems() {
  const { days, ...db } = DB, list = checkDb(db, days, Object.fromEntries(VIEWS.map((v) => [v.id, optsOf(v).map((o) => o.id)])), DATA.move, DATA.range);
  return [...list, ...blockProblems().filter((b) => !list.some((x) => x.where === b.where && x.text === b.text)), ...changes().filter((c) => c.lost).map((c) => ({ where: '', text: `게임의 원래 글이 달라져서 넣을 수 없어요. 「내 변경」에서 “${c.name === '못 찾은 글' ? c.note.slice(0, 24) : c.name}” 줄을 되돌려 주세요.` }))];
}
const whereId = (w) => [w, 'TUT/' + w, String(w).split('#')[0]].find((x) => EV.has(x));
const changeRow = (c) => h('div.cut', {}, h('button', { onclick: () => (c.open ? c.open() : c.id && EV.has(c.id) && openItem('이벤트', c.id)) }, h('span.tag', {}, c.kind), h('span.two2', {}, h('b', {}, c.name), h('small', {}, c.note))), iconBtn('undo', `${c.name} 되돌리기`, c.back));
function changesPane() {
  ui.sel = ui.path = null;
  openPane(() => { const l = changes(), file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => loadFile(file.files[0]) });
    return [bar('이 브라우저에 저장돼 있어요'), h('article.post', {}, h('h2', {}, `내 변경 ${l.length}`), sendLine(l.length), h('div.why.mine', {}, l.length ? l.map(changeRow) : h('p.none', {}, '아직 바꾼 것이 없어요.')),
      h('div.foot.wrap', {}, h('button.btn.main', { disabled: !l.length, onclick: savePane }, icon('save'), 'GitHub에 저장'),
        h('button.btn.line', { disabled: !l.length, onclick: saveFile }, icon('down'), '파일로 받기'), h('button.btn.line', { onclick: () => file.click() }, icon('open'), '파일 불러오기'),
        l.length > 1 && h('button.btn.line', { onclick: () => { travelTo({}); toast('모두 되돌렸어요.', '되돌리기', undo); } }, icon('undo'), '모두 되돌리기'), file))]; });
  render();
}
const stamp = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };
const fileName = () => `${stamp()}-${(changes()[0]?.name ?? '변경').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 24) || '변경'}.json`;
function saveFile() { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(mine, null, 1)], { type: 'application/json' })), download: fileName() }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('파일로 받았어요.'); }
async function loadFile(f) {
  let x; try { x = JSON.parse(await f.text()); } catch { /* 아래에서 알림 */ }
  if (!isObj(x) || ![...BOXES, 'texts'].some((b) => isObj(x[b]))) return toast('이 툴에서 받은 파일이 아니에요. 다른 파일을 골라 주세요.');
  travelTo(x); toast('파일을 불러왔어요.', '되돌리기', undo);
}
const LIMIT = 7500, REPO = 'https://github.com/360-degree-parallax/debut';
async function gzip(t) {
  const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
/** 주소에 담기: 그대로 → 줄여서 → 그래도 길면 복사해서 붙여 넣기 */
async function sendLink() {
  const json = JSON.stringify(mine), head = `${REPO}/new/${DATA.branch ?? 'main'}/04-scenario/event-inbox?filename=${encodeURIComponent(fileName())}`, whole = (t) => head + '&value=' + encodeURIComponent(t);
  if (whole(json).length <= LIMIT) return { way: 'text', url: whole(json) };
  const zip = await gzip(json);
  return whole(zip).length <= LIMIT ? { way: 'zip', url: whole(zip) } : { way: 'copy', url: head, text: json };
}
function copyText(t) {
  const old = () => { const a = h('textarea', { value: t, style: 'position:fixed;opacity:0' }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).catch(old); else old();
}
function savePane() {
  ui.sel = ui.path = null; let link = null, from = '';
  const make = () => {
    const l = changes(), all = problems(), bad = all.filter((p) => !p.soft), soft = all.filter((p) => p.soft), json = JSON.stringify(mine);
    const why = (list) => h('div.why.bad', {}, list.map((b) => { const id = whereId(b.where); return h(id ? 'button' : 'div', id ? { onclick: () => openItem('이벤트', id) } : {}, h('span.two2', {}, id && h('b', {}, EV.get(id).title), h('small', {}, b.text)), id && icon('next')); }));
    if (json !== from) { from = json; link = null; if (l.length && !bad.length) sendLink().then((x) => { if (from === json) { link = x; panel(); } }); }
    return [bar('GitHub에 저장'), h('article.post', {}, h('h2', {}, bad.length ? `고칠 것이 ${bad.length}개 있어요` : l.length ? `${l.length}가지를 저장해요` : '바꾼 것이 없어요'),
      sendLine(l.length),
      bad.length ? why(bad)
        : l.length ? [h('p.none', {}, link?.way === 'copy' ? '내용이 길어서 누르면 복사해 둬요. GitHub에 붙여 넣고 「Commit changes」 → 「Propose changes」 → 「Create pull request」를 눌러요. 검사가 통과하면 병합해 주세요.' : 'GitHub에서 「Commit changes」 → 「Propose changes」 → 「Create pull request」를 눌러요. 검사가 통과하면 병합해 주세요. 게임에 들어간 것은 내 변경에서 저절로 빠져요.'),
          h('div.foot', {}, h('a.btn.main', { href: link?.url ?? null, target: '_blank', rel: 'noopener', 'data-way': link?.way, 'aria-disabled': String(!link), onclick: () => { markSent(new URL(link.url).searchParams.get('filename')); syncTop(); if (link?.text) { copyText(link.text); toast('내용을 복사했어요. GitHub에 붙여 넣어 주세요.'); } } }, icon('out'), link?.way === 'copy' ? '복사하고 GitHub 열기' : 'GitHub에서 열기')),
          soft.length ? [h('h3', {}, `저장은 되지만 알려 드려요 ${soft.length}`), why(soft)] : null,
          h('div.why.mine', { style: 'margin-top:28px' }, l.map(changeRow))] : h('p.none', {}, '이벤트나 지표를 고치면 여기에서 저장할 수 있어요.'))];
  };
  openPane(make); render(); checkSent();
}
/** 지금 고른 이벤트 */
const current = () => (ui.page !== '이벤트' ? '' : (ui.view === 'list' ? ui.item : ui.sel) ?? '');
function openTest(sent, data) {
  try { localStorage.setItem('debut-test', JSON.stringify({ id: sent, ...data, mine })); } catch { return toast('저장 칸이 꽉 차서 테스트 플레이를 못 열어요. 내 변경을 파일로 받아 두고 줄여 주세요.'); }
  window.open('./?test=' + encodeURIComponent(sent), '_blank'); // 누른 자리에서 바로 열어야 팝업 차단에 안 걸린다
}
/** 발생 테스트: 조건과 앞의 답을 맞춰 주지 않는다. day는 놓인 날이 없을 때만 쓰인다. 새로 만든 이벤트만 된다 */
function playReal(id) {
  const v = EV.get(id);
  openTest(v.for ? `${id}@${playAs(v)}` : id, { answers: [], mode: 'real', day: (ui.week - 1) * 7 + ui.day });
}
/** 고른 이벤트가 나오려면 있어야 하는 답과 본 이벤트 */
function needs(c) { if (!c) return []; if (c.all) return c.all.flatMap(needs); if (c.any) return needs(c.any[0]); const f = link(c); return !f || c.not ? [] : [{ ev: f.ev, ...(f.m ? { m: f.m } : {}), ...(f.beat ? { beat: f.beat } : {}), ...(f.ans === undefined ? {} : { ans: f.ans }) }]; }
function play() {
  const id = current(), v = EV.get(id), as = v?.for && playAs(v), sent = as ? `${id}@${as}` : id;
  const answers = v ? [...needs(v.cond), ...needs(v.add)].map(({ ev, m, ...a }) => { const to = EV.get(ev)?.for; return { ...a, ev: to ? `${ev}@${m ?? (to.includes(as) ? as : to[0])}` : ev }; }) : [];
  openTest(sent, { answers });
}

/** 플로우의 「이 답으로 테스트」: target을 열되 pick(이벤트 · 대목 · 답)은 고른 것으로 하고, 나머지 앞 조건은 play()처럼 맞춘다 */
function playPick(target, pick) {
  const v = EV.get(target), as = v?.for && playAs(v), rest = [...needs(v?.cond), ...needs(v?.add)].filter((x) => x.ev !== pick.ev).map(({ m, ...a }) => a);
  openTest(as ? `${target}@${as}` : target, { answers: [pick, ...rest] });
}

export { changeRow, changes, changesPane, play, playPick, playReal, problems, savePane, sendLink, whereId };
