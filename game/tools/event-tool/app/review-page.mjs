// 검수 화면의 「내용 검수」: 왼쪽 목록, 오른쪽에 한 이벤트. 단위마다 승인한 때와 지금을 견주고 승인하거나 수정 요청을 적는다.
import { $, comma, h, iconBtn, toast } from './dom.mjs';
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { entries, entry } from './entries.mjs';
import { weeksOf } from './stats.mjs';
import { paint } from './frame.mjs';
import { openItem } from './database.mjs';
import { findings } from './check-page.mjs';
import { UKEYS, UNITS, diff, unitsOf } from './units.mjs';
import { approve, okOf, reload as reReview, reviewer, reviews, setReviewer, unapprove, unitState } from './review.mjs';
import { reload as reQuality } from './quality.mjs';
import { ackEvent, changed, reload as reBase, since } from './since.mjs';
import { reload as reIssues, request } from './dash-issues.mjs';
import { KEYS, allTexts, getText, putTexts } from './kept.mjs';

export const RTABS = { 'r:diff': '지난 확인과 다름', 'r:changed': '승인 뒤 달라짐', 'r:new': '새 원고', 'r:none': '아직 승인한 적 없음', 'r:ok': '승인됨' };
/** 이름 → 이벤트 id들. 주 차례 */
export function rlist(tab) {
  const r = reviews(), c = changed(), fresh = new Set(c?.added);
  const ids = tab === 'r:diff' ? [...(c?.changed ?? []).map((x) => x[0]), ...(c?.added ?? [])] : tab === 'r:new' ? r.none.filter((id) => fresh.has(id)) : r[tab.slice(2)] ?? [];
  const at = (id) => weeksOf(entry(id))[0] ?? 999;
  return tab === 'r:diff' ? ids : ids.map((id, i) => [id, at(id), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
}
const MARK = { ok: ['ok', '✓ 승인'], space: ['ok', '✓ 승인 · 띄어쓰기만 바뀜'], changed: ['P1', '▲ 달라짐'], none: ['', '– 기록 없음'], empty: ['', '내용 없음'] };
const when = (at) => new Date(at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const texts = new Map(); // 견줄 원문. 읽는 동안에는 undefined, 없으면 null
function before(key, pick) {
  if (!texts.has(key)) { texts.set(key, undefined); getText(key).then((t) => { texts.set(key, t ?? null); if (ui.page === '검수') paint(); }); }
  const t = texts.get(key); return t === undefined ? undefined : t && pick(t) || null;
}
const lines = (l) => l.map((t) => h('p', {}, t));
/** 한 단위의 내용: 견줄 원문이 있고 달라졌으면 다른 줄만 */
function body(e, u, from) {
  const now = unitsOf(e).lines[u], id = e.v.id, rec = okOf(id, u), old = from === 'base' ? since() && before('base', (t) => t[id]?.[u]) : rec && before('ok:' + id, (t) => t[u]);
  if (old && old.join('\n') !== now.join('\n') && !ui.rv.whole) return h('div.rv-body.diff', {}, diff(old, now).map(([m, t]) => (m === '…' ? h('p.gap', {}, '⋯') : h('p' + (m === '-' ? '.del' : m === '+' ? '.ins' : ''), {}, m !== ' ' && h('span.rv-sr', {}, m === '-' ? '이전' : '지금'), t))));
  return h('div.rv-body', {}, old === null && (rec || from === 'base') && h('p.rv-note', {}, '견줄 이전 원문이 이 기기에 없어요. 지금 내용만 보여요.'), now.length ? lines(now) : h('p.rv-note', {}, '이 단위에는 내용이 없어요.'));
}
function detail(ids) {
  const s = ui.rv, e = entry(s.id), i = ids.indexOf(s.id), id = s.id, go = (k) => { ui.rv = { id: ids[k], u: null, from: s.from }; ui.scroll.rv = 0; paint(); };
  const now = unitsOf(e), states = Object.fromEntries(UKEYS.map((u) => [u, unitState(e, u, now)])), need = UKEYS.filter((u) => states[u] === 'changed' || states[u] === 'none');
  s.u ??= UKEYS.find((u) => states[u] === 'changed') ?? 'text';
  const u = s.u, rec = okOf(id, u), errors = findings().filter((x) => x.group === 'error' && x.ids.includes(id)).length;
  const ok = (units) => { if (!approve(id, units, (s.why ?? '').trim())) return toast('이 브라우저의 저장 칸이 꽉 차서 승인을 남기지 못했어요.'); texts.delete('ok:' + id); if (since()) ackEvent(id); s.why = ''; toast(`${units.map((x) => UNITS[x]).join(' · ')} 승인을 남겼어요.`); const left = UKEYS.some((x) => ['changed', 'none'].includes(unitState(e, x))); if (!left && i >= 0 && i + 1 < ids.length) go(i + 1); else paint(); };
  const page = h('article.rv-one', { 'aria-label': '검수할 이벤트', onscroll: () => { ui.scroll.rv = page.scrollTop; } },
    h('header', {}, iconBtn('back', '목록으로', () => { ui.rv = null; paint(); }, 'btn.sq.rv-back'), h('div', {}, h('h2', {}, e.v.title), h('small', {}, [e.v.when, e.v.kind].filter(Boolean).join(' · '))), h('span.ds-tag' + (errors ? '.P0' : '.ok'), { title: '내용 승인과는 따로예요' }, errors ? `기술 검사 오류 ${errors}` : '✓ 기술 검사 통과')),
    h('div.rv-units', { role: 'group', 'aria-label': '검수 단위' }, UKEYS.map((k) => h('button' + (k === u ? '.on' : ''), { 'aria-pressed': String(k === u), onclick: () => { s.u = k; s.ask = false; paint(); } }, UNITS[k], h('span.ds-tag' + (MARK[states[k]][0] && '.' + MARK[states[k]][0]), {}, MARK[states[k]][1].split(' · ')[0])))),
    h('div.rv-sub', {}, h('span', {}, MARK[states[u]][1]), rec && h('small', {}, `${when(rec[1])}${rec[2] ? ` · ${rec[2]}` : ''}${rec[3] ? ` · ${rec[3]}` : ''}`), h('button.btn.soft.ds-s', { 'aria-pressed': String(!!s.whole), onclick: () => { s.whole = !s.whole; paint(); } }, s.whole ? '달라진 곳만' : '전체 보기'), rec && h('button.btn.soft.ds-s', { onclick: () => { unapprove(id, [u]); paint(); } }, '승인 취소')),
    body(e, u, s.from),
    s.ask && h('form.ds-why', { onsubmit: (ev) => { ev.preventDefault(); const t = (s.text ?? '').trim(); if (!t) return toast('고칠 내용을 적어 주세요.'); if (!request(id, u, t)) return toast('이 브라우저의 저장 칸이 꽉 차서 남기지 못했어요.'); s.ask = false; s.text = ''; toast('수정 요청을 대시보드의 고칠 일에 넣었어요.'); paint(); } }, h('input', { type: 'text', value: s.text ?? '', placeholder: `${UNITS[u]}에서 고칠 내용`, 'aria-label': '고칠 내용', maxLength: 300, oninput: (ev) => { s.text = ev.target.value; } }), h('button.btn.main', {}, '요청 남기기')),
    h('label.rv-why', {}, h('span', {}, '승인 근거'), h('input', { type: 'text', value: s.why ?? '', placeholder: '안 적어도 돼요', maxLength: 120, oninput: (ev) => { s.why = ev.target.value; } })));
  const foot = h('footer.rv-foot', {}, iconBtn('back', '이전 이벤트', () => go(i - 1), 'btn.line.sq'), h('span', {}, i < 0 ? '' : `${comma(i + 1)} / ${comma(ids.length)}`), iconBtn('next', '다음 이벤트', () => go(i + 1), 'btn.line.sq'),
    h('span.sp'), h('button.btn.line', { onclick: () => openItem('이벤트', id) }, '직접 고치기'), h('button.btn.line', { 'aria-expanded': String(!!s.ask), onclick: () => { s.ask = !s.ask; paint(); } }, '수정 요청'),
    ['changed', 'none'].includes(states[u]) && need.length > 1 && h('button.btn.line', { onclick: () => ok([u]) }, `${UNITS[u]}만 승인`), h('button.btn.main', { disabled: !need.length, onclick: () => ok(need) }, need.length ? `남은 ${need.length}개 승인` : '승인됨'));
  foot.children[0].disabled = i <= 0; foot.children[2].disabled = i < 0 || i + 1 >= ids.length;
  return h('div.rv-pane', {}, page, foot);
}
/** 기록 옮기기: 다른 기기에서 「가져오기」로 읽는다. 기존 계정 · 저장 경로에는 이 기록을 맞춰 주는 길이 없다 */
async function save() {
  const x = { kind: 'debut-manage', at: Date.now(), local: Object.fromEntries(KEYS.map((k) => [k, localStorage.getItem(k)])), text: await allTexts() };
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(x)], { type: 'application/json' })), download: 'debut-검수-기록.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function open(f) {
  let x; try { x = JSON.parse(await f.text()); } catch { /* 아래에서 알림 */ }
  if (x?.kind !== 'debut-manage' || !Array.isArray(x.text)) return toast('검수 기록 파일이 아니에요. 다른 파일을 골라 주세요.');
  const was = KEYS.map((k) => localStorage.getItem(k)), put = (l) => KEYS.forEach((k, i) => (l[i] === null || l[i] === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, l[i])));
  try { put(KEYS.map((k) => (typeof x.local?.[k] === 'string' ? x.local[k] : null))); } catch { put(was); return toast('이 브라우저의 저장 칸이 꽉 차서 가져오지 못했어요.'); }
  await putTexts(x.text); texts.clear(); reReview(); reQuality(); reBase(); reIssues(); paint();
  toast('기록을 가져왔어요. 이 기기에 있던 기록은 바뀌었어요.');
}
const FOLD = 100;
export function reviewPage() {
  const tab = ui.check, word = (ui.rq ?? '').trim().toLowerCase(), all = rlist(tab), ids = word ? all.filter((id) => (EV.get(id).title + ' ' + (EV.get(id).when ?? '')).toLowerCase().includes(word)) : all, s = ui.rv && entry(ui.rv.id) ? ui.rv : (ui.rv = null), cut = Math.max(ui.rfold ?? FOLD, s ? ids.indexOf(s.id) + 1 : 0);
  const why = tab === 'r:diff' && Object.fromEntries(changed()?.changed ?? []);
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => file.files[0] && open(file.files[0]) });
  const list = h('div.rv-list', { onscroll: () => { ui.scroll.rlist = list.scrollTop; } },
    h('div.rv-tools', {}, h('input', { type: 'search', value: ui.rq ?? '', placeholder: '제목 · 때', 'aria-label': '검수할 이벤트 찾기', onchange: (ev) => { ui.rq = ev.target.value; ui.rfold = FOLD; paint(); } }), h('input', { type: 'text', value: reviewer(), placeholder: '검수자', 'aria-label': '검수자', maxLength: 20, onchange: (ev) => setReviewer(ev.target.value.trim()) })),
    ids.slice(0, cut).map((id) => { const e = entry(id), now = unitsOf(e), off = tab === 'r:changed' ? UKEYS.filter((u) => unitState(e, u, now) === 'changed') : why?.[id]; return h('button.rv-row' + (s?.id === id ? '.on' : ''), { 'aria-current': s?.id === id ? 'true' : null, onclick: () => { ui.rv = { id, u: off?.[0] ?? null, from: tab === 'r:diff' && off ? 'base' : '' }; ui.scroll.rv = 0; paint(); } }, h('b', {}, e.v.title), h('small', {}, off ? off.map((u) => UNITS[u]).join(' · ') : e.v.when ?? '')); }),
    ids.length > cut && h('button.btn.line.ds-more', { onclick: () => { ui.rfold = cut + FOLD; paint(); } }, `더 보기 · ${comma(ids.length - cut)}개 남음`),
    !ids.length && h('p.fnone', {}, word ? '찾는 것이 없어요.' : tab === 'r:diff' && !since() ? '비교 기준이 없어요. 대시보드의 「오늘 확인」에서 기준을 삼아 주세요.' : '여기에는 없어요.'),
    h('div.rv-tools', {}, h('button.btn.line.ds-s', { onclick: save }, '기록 내보내기'), h('button.btn.line.ds-s', { onclick: () => file.click() }, '기록 가져오기'), file));
  const page = h('div.rv' + (s ? '.open' : ''), {}, list, s ? detail(ids) : h('p.fnone.rv-empty', {}, '왼쪽에서 이벤트를 고르면 바뀐 곳부터 보여요.'));
  requestAnimationFrame(() => { list.scrollTop = ui.scroll.rlist ?? 0; const one = $('.rv-one', page); if (one) one.scrollTop = ui.scroll.rv ?? 0; });
  return page;
}
