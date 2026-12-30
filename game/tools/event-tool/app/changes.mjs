// 내 변경 · 검사 · 파일 · 저장 단추와 창 · 테스트 플레이.
import { check as checkDb } from '../check-db.mjs';
import { h, icon, iconBtn, isObj, toast } from './dom.mjs';
import { BASE, BOXES, DATA, NAME, VIEWS, lineAt, optsOf, textAt } from './data.mjs';
import { DB, drafts, edit, markSent, mine, saveSent, savedAt, sentNow, travelTo, ui, undo } from './state.mjs';
import { STAT, link, readable } from './text.mjs';
import { usersOf } from './patched.mjs';
import { EV, whenText } from './model.mjs';
import { mapName } from './seat.mjs';
import { toMap } from './map.mjs';
import { syncTop } from './frame.mjs';
import { dropMap } from './panel.mjs';
import { dropEvent, dropStat, isNew, openItem } from './database.mjs';
import { playAs } from './event-page.mjs';
import { blockProblems } from './blocks.mjs';
import { dropRow, edited, eventsAt, setValue as setSource } from './source.mjs';
import { fileTitle, openSource } from './db-source.mjs';
import { fieldAt, fieldTroubles } from './fields.mjs';
import { openField } from './db-set.mjs';
import { checkSent, sendLine, sendState } from './github.mjs';
import { getLocal } from './kept.mjs';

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
  for (const id in mine.tags) out.push({ kind:'분류', name:title(id), note:mine.tags[id] ? Object.values(mine.tags[id]).join(' · ') : '자동으로 복원', id, back:drop('tags',id) });
  for (const id in mine.stats) out.push({ kind: '지표', name: mine.stats[id]?.name ?? BASE.stats[id]?.name, note: word('stats', id), open: () => openItem('지표', id), back: BASE.stats[id] ? drop('stats', id) : () => dropStat(id) });
  for (const id in mine.patch) out.push({ kind: '수치', ...patchRow(id), back: drop('patch', id) });
  for (const id in mine.maps) out.push({ kind: '맵', name: mine.maps[id]?.name ?? BASE.maps[id]?.name, note: word('maps', id), open: () => DB.maps[id] && toMap(id), back: BASE.maps[id] ? drop('maps', id) : () => dropMap(id) });
  for (const id in mine.events) out.push({ kind: '이벤트', name: title(id), note: word('events', id), id, back: BASE.events[id] ? () => edit(() => { delete mine.events[id]; drafts.delete(id); }) : () => dropEvent(id) });
  for (const id in mine.days) { const r = DB.days[id], ev = isNew(id) ? id : 'TUT/' + id; if (!r && mine.events[id] === null) continue; out.push({ kind: '자리', name: title(ev), note: !r ? '맵에서 뺌' : r.map ? `${mapName(r.map)} ${r.lane} · ${whenText(r)}` : `${BASE.days[id] ? whenText(BASE.days[id]) + ' → ' : ''}${whenText(r)}`, id: ev, back: drop('days', id) }); }
  for (const id in mine.lines) out.push({ kind: '글', name: title('TUT/' + id), note: `${DB.lines[id]?.length ?? 0}줄 고침`, id: 'TUT/' + id, lost: mine.lines[id]?.some((x) => !lineAt.has('TUT/' + id + '\n' + x.at)), back: drop('lines', id) });
  for (const [f, list] of Object.entries(mine.texts)) for (const [a, b] of list) { const id = textAt.get(f + '\n' + a); out.push({ kind: '글', name: id ? title(id) : '못 찾은 글', note: b, id, lost: !id, back: () => edit(() => { mine.texts[f] = mine.texts[f].filter(([x]) => x !== a); }) }); }
  for (const x of edited()) if (x.state !== 'done') { const field = x.state === 'ok' && !x.row.key ? fieldAt(x.file, x.at) : undefined, id = x.state === 'ok' ? eventsAt(x.file, x.at)[0] : undefined, cut = (v) => String(v).replace(/\s+/g, ' ').slice(0, 40); out.push({ kind: field?.tab ?? '원본', name: field?.label ?? (id ? title(id) : fileTitle(x.file)), note: `${cut(x.was)} → ${cut(x.now)}`, open: x.state === 'ok' ? () => (field ? openField(field) : openSource(x.file, x.at)) : undefined, lost: x.state === 'lost', back: () => (x.state === 'ok' ? setSource(x.file, x.at, x.was) : dropRow(x.file, x.row)) }); }
  for (const key in mine.marks) { const id = key.slice(0, key.lastIndexOf('#')), m = DB.marks[key]; out.push({ kind: m?.at ? '자리' : '지표', name: title(id), note: !m ? '더했던 것을 뺌' : [m.at && EV.get(id)?.when, m.limits && '원래 지표 기준', m.if && '나오는 조건', Object.keys(m.fx ?? {}).some(Boolean) && '답의 지표', m.fx?.[''] && '다 보면 바뀌는 지표'].filter(Boolean).join(' · '), id, back: drop('marks', key) }); }
  for (const id in mine.start) out.push({ kind: '시작값', name: NAME[id] ?? id, note: Object.entries(DB.start[id] ?? {}).map(([k, v]) => `${STAT.get(k)?.name ?? '지운 지표'} ${v}`).join(', ') || '처음 값으로', open: () => openItem('멤버', id), back: drop('start', id) });
  return out;
}
/** 저장소가 받을 때 돌리는 것과 같은 검사(check-db.mjs). 원래 글이 사라진 고침도 여기서 알린다 */
function problems() {
  const { days, ...db } = DB, list = checkDb(db, days, Object.fromEntries(VIEWS.map((v) => [v.id, optsOf(v).map((o) => o.id)])), DATA.move, DATA.range);
  return [...list, ...fieldTroubles(), ...blockProblems().filter((b) => !list.some((x) => x.where === b.where && x.text === b.text)), ...changes().filter((c) => c.lost).map((c) => ({ where: '', text: `게임의 원래 글이 달라져서 넣을 수 없어요. 저장 창의 「바뀐 것」에서 “${c.name === '못 찾은 글' ? c.note.slice(0, 24) : c.name}” 줄을 되돌려 주세요.` }))];
}
const whereId = (w) => [w, 'TUT/' + w, String(w).split('#')[0]].find((x) => EV.has(x));
/** done = 열러 가기 전에 할 일(창 닫기) */
const changeRow = (c, done) => h('div.cut', {}, h('button', { onclick: () => { const to = c.open ?? (c.id && EV.has(c.id) ? () => openItem('이벤트', c.id) : null); if (!to) return; if (typeof done === 'function') done(); to(); } }, h('span.tag', {}, c.kind), h('span.two2', {}, h('b', {}, c.name), h('small', {}, c.note))), iconBtn('undo', `${c.name} 되돌리기`, c.back));
const stamp = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };
const fileName = () => `${stamp()}-${(changes()[0]?.name ?? '변경').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 24) || '변경'}.json`;
function saveFile() { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(mine, null, 1)], { type: 'application/json' })), download: fileName() }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('파일로 받았어요.'); }
async function loadFile(f) {
  let x; try { x = JSON.parse(await f.text()); } catch { /* 아래에서 알림 */ }
  if (!isObj(x) || ![...BOXES, 'texts', 'src'].some((b) => isObj(x[b]))) return toast('이 툴에서 받은 파일이 아니에요. 다른 파일을 골라 주세요.');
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
/** 됐는지를 돌려준다 */
async function copyText(t) {
  const old = () => { const a = h('textarea', { value: t, style: 'position:fixed;opacity:0' }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; };
  try { await navigator.clipboard.writeText(t); return true; } catch { return old(); }
}
// ── 저장 단추와 그 아래 창. 상태 · 바뀐 것 · 올리기를 한곳에서 본다
let btn = null, said = null, pop = null, found = [], counted = null, later = 0, from = '', ready = null;
const typing = () => !!document.activeElement?.matches?.('textarea,[contenteditable],input:not([type=button],[type=checkbox],[type=radio],[type=file])');
/** problems()는 무거워서 내 변경이 달라졌을 때만 다시 센다 */
function recount(key = JSON.stringify(mine)) { if (key !== counted) { found = problems(); counted = key; } return found; }
/** 지금 어디까지 갔나. full → 올린 것의 상태 → 고칠 것 → 안 올린 것 */
function saveAt(n) {
  const sent = sendState(n), bad = n ? found.filter((p) => !p.soft).length : 0;
  return { sent, bad, at: ui.full ? 'full' : sent === 'live' || sent === 'review' ? sent : bad ? 'bad' : sent || (n ? 'has' : 'none') };
}
const LABEL = { full: '저장 못 함', live: '게임에 들어갔어요', review: '검토 중', bad: '고칠 것', sent: '올리는 중', has: 'GitHub에 올리기', none: '변경 없음' };
/** 다시 그릴 때마다(syncTop). 글을 치는 동안에는 검사를 잠깐 미루고, 집필 화면에서는 닫거나 창을 열 때 센다(막 만든 빈 줄은 문제가 아니다) */
function drawSave(button, status) {
  btn = button; said = status;
  const n = changes().length, key = JSON.stringify(mine);
  clearTimeout(later);
  if (n && key !== counted && !(ui.writer && !pop)) { if (typing()) later = setTimeout(() => { recount(); syncTop(); }, 400); else recount(key); }
  const { sent, bad, at } = saveAt(n), when = savedAt(), time = when ? new Date(when).toLocaleTimeString('ko-KR', { hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }) : '';
  const git = !n || sent === 'live' || sent === 'review' ? '' : sentNow() ? 'GitHub 제출 화면을 열었어요 · PR 확인 전' : 'GitHub에는 아직 제출 안 했어요';
  const count = at === 'has' ? n : at === 'bad' ? bad : 0;
  btn.dataset.at = at;
  btn.title = at === 'full' ? LABEL.full : [LABEL[at], `이 기기에 저장됨${time && ` ${time}`}`, git].filter(Boolean).join(' · ');
  btn.replaceChildren(...[(at === 'review' || at === 'live') && h('i'), h('span', {}, LABEL[at]), !!count && h('b', {}, String(count))].filter(Boolean));
  const say = count ? `${LABEL[at]} ${count}` : LABEL[at]; if (said.textContent !== say) said.textContent = say;
  drawPop();
}
function drawPop() {
  if (!pop) return;
  const l = changes(), n = l.length, all = n ? recount() : [], bad = all.filter((p) => !p.soft), soft = all.filter((p) => p.soft), { at } = saveAt(n), json = JSON.stringify(mine);
  if (json !== from) { from = json; ready = null; if (n && !bad.length) sendLink().then((x) => { if (from === json) { ready = x; drawPop(); } }); }
  const go = (id) => () => { shut(false); openItem('이벤트', id); };
  const why = (list) => h('div.why.bad', {}, list.map((b) => { const id = whereId(b.where); return h(id ? 'button' : 'div', id ? { onclick: go(id) } : {}, h('span.two2', {}, id && h('b', {}, EV.get(id).title), h('small', {}, b.text)), id && icon('next')); }));
  const [title, text] = {
    full: ['이 기기에 저장하지 못했어요', '저장 칸이 꽉 찼어요. 아래에서 파일로 받아 두세요.'],
    live: ['게임에 들어갔어요', '플레이하는 사람에게도 보여요.'],
    review: [n ? `변경 ${n}개를 검토하고 있어요` : '변경을 검토하고 있어요', '검사가 통과하고 병합하면 게임에 들어가요.'],
    bad: [`${bad.length}개를 고쳐야 올릴 수 있어요`, '이 기기에는 저장됐어요.'],
    sent: ['올리는 중이에요', 'GitHub 화면을 열었어요. PR은 아직 확인 전이에요.'],
    has: [`게임에 안 올린 변경 ${n}개`, '이 기기에는 저장됐어요. 올려야 게임에 들어가요.'],
    none: ['바꾼 것이 없어요', '이벤트를 고치면 이 기기에 저절로 저장돼요.'],
  }[at];
  const done = at === 'review' || at === 'live', first = bad.map((b) => whereId(b.where)).find(Boolean);
  const send = !!n && !bad.length && h('a.btn.' + (done ? 'line' : 'main'), { href: ready?.url ?? null, target: '_blank', rel: 'noopener', 'data-way': ready?.way, 'aria-disabled': String(!ready), onclick: () => { if (!ready) return; markSent(new URL(ready.url).searchParams.get('filename')); setTimeout(syncTop); if (ready.text) { copyText(ready.text); toast('내용을 복사했어요. GitHub에 붙여 넣어 주세요.'); } } }, icon('out'), ready?.way === 'copy' ? '복사하고 GitHub 열기' : 'GitHub에서 열기');
  const big = at === 'live' ? h('button.btn.main', { onclick: () => { if (!n) saveSent(null); shut(); syncTop(); } }, '확인')
    : bad.length && !done ? first && h('button.btn.main', { onclick: go(first) }, '고칠 곳 보기') : !done && send;
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => loadFile(file.files[0]) });
  const had = pop.contains(document.activeElement) && document.activeElement !== pop ? document.activeElement : null, name = (x) => x.tagName + '|' + (x.getAttribute('aria-label') ?? x.textContent);
  const nth = had ? [...pop.querySelectorAll('a,button')].filter((x) => name(x) === name(had)).indexOf(had) : 0, y = pop.scrollTop, inside = pop.contains(document.activeElement);
  pop.replaceChildren(...[
    h('h2', {}, title), h('p.popsub', {}, text), sendLine(n),
    bad.length > 0 && why(bad),
    n > 0 && [h('h3', {}, `바뀐 것 ${n}`), h('div.why.mine', {}, l.map((c) => changeRow(c, () => shut(false))))],
    !!big && h('div.popgo', {}, big),
    !!send && !done && h('p.none.steps', {}, ready?.way === 'copy' ? '내용이 길어서 누르면 복사해 둬요. GitHub에 붙여 넣고 「Commit changes」 → 「Propose changes」 → 「Create pull request」를 눌러요. 검사가 통과하면 병합해 주세요.' : 'GitHub에서 「Commit changes」 → 「Propose changes」 → 「Create pull request」를 눌러요. 검사가 통과하면 병합해 주세요. 게임에 들어간 것은 바뀐 것에서 저절로 빠져요.'),
    soft.length > 0 && !bad.length && [h('h3', {}, `저장은 되지만 알려 드려요 ${soft.length}`), why(soft)],
    h('div.foot.wrap', {}, done && send, n > 0 && h('button.btn.line', { onclick: saveFile }, icon('down'), '파일로 받기'), h('button.btn.line', { onclick: () => file.click() }, icon('open'), '파일 불러오기'),
      n > 1 && h('button.btn.line', { onclick: () => { travelTo({}); toast('모두 되돌렸어요.', '되돌리기', undo); } }, icon('undo'), '모두 되돌리기'), file),
  ].flat().filter(Boolean));
  pop.scrollTop = y;
  if (inside && !pop.contains(document.activeElement)) (had && [...pop.querySelectorAll('a,button')].filter((x) => name(x) === name(had))[nth] || pop).focus({ preventScroll: true });
  placePop();
}
function placePop() {
  const r = btn.getBoundingClientRect();
  Object.assign(pop.style, { top: `${r.bottom + 6}px`, right: `${Math.max(12, innerWidth - r.right)}px`, maxHeight: `${innerHeight - r.bottom - 18}px` });
}
const onKey = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); shut(); } };
/** 바깥을 누르면 닫는다. 다른 것을 누른 것이 아니면 초점은 단추로 */
const onOut = (ev) => {
  if (ev.target.closest?.('.savepop,.savebtn,.toast')) return;
  shut(false);
  addEventListener('pointerup', () => setTimeout(() => { if (document.activeElement === document.body) btn.focus(); }), { once: true, capture: true });
};
function shut(focus = true) {
  if (!pop) return;
  pop.remove(); pop = null; btn.setAttribute('aria-expanded', 'false');
  removeEventListener('keydown', onKey, true); removeEventListener('pointerdown', onOut, true);
  if (focus) btn.focus();
}
function toggleSave() {
  if (pop) return shut();
  from = '';
  pop = h('dialog.savepop', { open: true, 'aria-label': '저장 상태', tabIndex: -1 }); document.body.append(pop); btn.setAttribute('aria-expanded', 'true');
  addEventListener('keydown', onKey, true); addEventListener('pointerdown', onOut, true);
  syncTop(); pop.focus({ preventScroll: true }); checkSent();
}
/** 지금 고른 이벤트 */
const current = () => (ui.page !== '이벤트' ? '' : (ui.view === 'list' ? ui.item : ui.sel) ?? '');

function openTest(sent, data) {
  try { localStorage.setItem('debut-test', JSON.stringify({ id: sent, sha: DATA.dash?.sha, ...(data.mode === 'compare' && { prev: getLocal('compare')?.[sent] }), ...data, mine })); } catch { return toast('저장 칸이 꽉 차서 테스트 플레이를 못 열어요. 위의 저장 단추에서 파일로 받아 두고 줄여 주세요.'); }
  window.open('./?test=' + encodeURIComponent(sent), '_blank'); // 누른 자리에서 바로 열어야 팝업 차단에 안 걸린다
}
/** 발생 테스트: 조건과 앞의 답을 맞춰 주지 않는다. day는 놓인 날이 없을 때만 쓰인다. 새로 만든 이벤트만 된다 */
function playReal(id) {
  const v = EV.get(id);
  openTest(v.for ? `${id}@${playAs(v)}` : id, { answers: [], mode: 'real', day: (ui.week - 1) * 7 + ui.day });
}
/** 고른 이벤트가 나오려면 있어야 하는 답과 본 이벤트 */
function needs(c) { if (!c) return []; if (c.all) return c.all.flatMap(needs); if (c.any) return needs(c.any[0]); const f = link(c); return !f || c.not ? [] : [{ ev: f.ev, ...(f.m ? { m: f.m } : {}), ...(f.beat ? { beat: f.beat } : {}), ...(f.ans === undefined ? {} : { ans: f.ans }) }]; }
/** mode: 없으면 이벤트 직전, 'choice' = 고르기 앞, 'compare' = 답마다 비교 */
function play(id = current(), mode) {
  const  v = EV.get(id), as = v?.for && playAs(v), sent = as ? `${id}@${as}` : id;
  const answers = v ? [...needs(v.cond), ...needs(v.add)].map(({ ev, m, ...a }) => { const to = EV.get(ev)?.for; return { ...a, ev: to ? `${ev}@${m ?? (to.includes(as) ? as : to[0])}` : ev }; }) : [];
  openTest(sent, { answers, mode });
}

/** 플로우의 「이 답으로 테스트」: target을 열되 pick(이벤트 · 대목 · 답)은 고른 것으로 하고, 나머지 앞 조건은 play()처럼 맞춘다 */
function playPick(target, pick) {
  const v = EV.get(target), as = v?.for && playAs(v), rest = [...needs(v?.cond), ...needs(v?.add)].filter((x) => x.ev !== pick.ev).map(({ m, ...a }) => a);
  openTest(as ? `${target}@${as}` : target, { answers: [pick, ...rest] });
}

export { changeRow, changes, copyText, drawSave, openTest, play, playPick, playReal, problems, sendLink, toggleSave, whereId };
