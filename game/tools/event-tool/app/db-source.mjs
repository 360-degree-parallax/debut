// 데이터베이스 「원본 자료」: 게임의 자료 파일 · 설정 · 코드에 적힌 글을 원본 자리 그대로 보여 주고, 어느 값이든 그 자리에서 고친다.
import { isCode } from '../../source-edit.mjs';
import { $, comma, h, icon, iconBtn } from './dom.mjs';
import { DATA } from './data.mjs';
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { numIn, seg, typed } from './form.mjs';
import { openItem } from './database.mjs';
import { openPane } from './panel.mjs';
import { paint } from './frame.mjs';
import { eventsAt, leaves, now, orig, src, twins } from './source.mjs';
import { change } from './fields.mjs';
import { fileName, keyName } from './source-names.mjs';

const GROUPS = [['data', '게임 자료'], ['config', '규칙과 설정'], ['src', '코드에 적힌 글']], groupOf = (f) => f.split('/')[0], PAGE = 120;
const idOf = (f) => f.replace(/^(data|config|src)\//, '').replace(/\.json$/, '');
/** 파일을 알아볼 이름: 한글 이름(없으면 파일 이름)과 그 파일이 스스로 적어 둔 설명 */
export const fileTitle = (f) => fileName(idOf(f))[0];
const fileId = (f) => fileName(idOf(f))[1];
const about = (f) => { const t = src().json[f]?._about; return typeof t === 'string' ? t.split(/[.\n]/)[0].slice(0, 80) : ''; };
let files;
const all = () => { if (!files) { files = new Map(); for (const x of leaves()) if (DATA.cast.types || !/member-types|pair-common/.test(x.file)) (files.get(x.file) ?? files.set(x.file, []).get(x.file)).push(x); } return files; };
/** 목록의 몇 번째 대신 그 줄의 제목 · 이름 · id */
function step(o, k) {
  if (!Array.isArray(o)) return String(k);
  const x = o[k], name = x && typeof x === 'object' && !Array.isArray(x) && ['title', 'name', 'label', 'id'].map((f) => x[f]).find((v) => typeof v === 'string' && v && v.length < 40);
  return name ? `${k + 1}. ${name}` : `${k + 1}번째`;
}
function pathOf({ file, at }) {
  if (isCode(file)) return ['', `${at + 1}번째 글`, ''];
  const out = []; let o = src().json[file];
  for (const k of at) { out.push(step(o, k)); o = o[k]; }
  const [name, id] = keyName(out.at(-1) ?? '');
  return [out.slice(0, -1).map((k) => keyName(k)[0]).join(' › '), name, id];
}
export function openSource(file, at) {
  Object.assign(ui, { page: '데이터베이스', db: '원본 자료', srFile: file, srAt: JSON.stringify(at), srq: '', detail: true, dbShow: true, dbForm: null });
  ui.picks.clear(); openPane(null); paint();
  $('.srrow.at')?.scrollIntoView({ block: 'center' });
}
function valueBox(x) {
  const v = now(x.file, x.at), label = pathOf(x).slice(0, 2).filter(Boolean).join(' › '), set = (n) => change(x.file, x.at, n);
  if (typeof v === 'number') return numIn(label, v, set, { step: 'any' });
  if (typeof v === 'boolean') return seg(v, [[true, '켬'], [false, '끔']], set, { 'aria-label': label });
  if (v === null) return h('span.srnull', {}, '비어 있음');
  return typed('p' + (/[가-힣\s]/.test(v) ? '' : '.code'), v, label, set);
}
function row(x) {
  const [, name, id] = pathOf(x), was = orig(x.file, x.at), changed = now(x.file, x.at) !== was, used = eventsAt(x.file, x.at), more = typeof was === 'string' ? twins(was).length - 1 : 0, on = x.file === ui.srFile && JSON.stringify(x.at) === ui.srAt;
  return h('div.srrow' + (changed ? '.now' : '') + (on ? '.at' : ''), {}, h('span.srk', {}, name, id && h('small', {}, id)), h('div.srv', {}, valueBox(x), changed && h('small', {}, `원래: ${was}`)),
    h('span.srn', {}, used.length > 0 && h('button.tag', { title: used.slice(0, 8).map((id) => EV.get(id)?.title ?? id).join('\n'), onclick: () => openItem('이벤트', used[0]) }, used.length > 1 ? `이벤트 ${used.length}` : EV.get(used[0])?.title ?? '이벤트'), more > 0 && h('button.tag', { title: '똑같은 글이 적힌 곳을 모두 봅니다', onclick: () => find(was) }, `같은 글 ${more + 1}`), changed && iconBtn('undo', '원래 값으로', () => setValue(x.file, x.at, was), 'x.del')));
}
const find = (q) => { Object.assign(ui, { srq: q, srFile: null, srAt: null, srMore: 0 }); paint(); };
/** 찾는 말이 있으면 모든 파일에서, 없으면 고른 파일에서 */
function hits() {
  const q = (ui.srq ?? '').trim().toLowerCase();
  if (!q) return all().get(ui.srFile) ?? [];
  return leaves().filter((x) => (!ui.srFile || x.file === ui.srFile) && (String(x.v).toLowerCase().includes(q) || String(now(x.file, x.at)).toLowerCase().includes(q) || x.file.toLowerCase().includes(q) || fileTitle(x.file).toLowerCase().includes(q) || (Array.isArray(x.at) && x.at.join(' ').toLowerCase().includes(q))));
}
export function sourceScreen(root) {
  const g = ui.srGroup ?? 'data', names = [...all().keys()];
  if (!ui.srq && !all().has(ui.srFile)) ui.srFile = names.find((f) => groupOf(f) === g);
  const group = ui.srFile ? groupOf(ui.srFile) : g, q = h('input', { type: 'search', placeholder: '모든 원본에서 값 찾기', 'aria-label': '모든 원본에서 값 찾기', value: ui.srq ?? '' });
  let wait; q.oninput = (ev) => { if (ev.isComposing) return; clearTimeout(wait); wait = setTimeout(() => { Object.assign(ui, { srq: q.value, srMore: 0, srAt: null, ...(q.value ? { srFile: null } : {}) }); draw(); }, 160); };
  q.addEventListener('compositionend', () => q.oninput({}));
  const body = h('div.detail', { tabIndex: -1 }), ul = h('div.items', {}, names.filter((f) => groupOf(f) === group).map((f) => h('button' + (f === ui.srFile ? '.on' : ''), { 'aria-current': f === ui.srFile ? 'true' : null, onclick: () => { Object.assign(ui, { srFile: f, srGroup: group, srAt: null, srMore: 0, srq: '', detail: true }); ui.scroll.sr = ul.scrollTop; paint(); } }, h('span', {}, h('b', {}, fileTitle(f)), h('small', { title: about(f) || null }, fileId(f) || about(f))), h('i', {}, comma(all().get(f).length)))));
  const draw = () => {
    const list = hits(), at = ui.srAt === null || ui.srAt === undefined ? -1 : list.findIndex((x) => x.file === ui.srFile && JSON.stringify(x.at) === ui.srAt), from = at > PAGE ? at - 20 : 0, to = from + PAGE + (ui.srMore ?? 0);
    const rows = []; let last;
    for (const x of list.slice(from, to)) { const [up] = pathOf(x), head = (ui.srFile ? '' : fileTitle(x.file) + (up && ' › ')) + up; if (head !== last) { rows.push(h('h4', {}, head || '이 파일')); last = head; } rows.push(row(x)); }
    body.replaceChildren(...[h('button.btn.soft.backto', { onclick: () => { ui.detail = false; paint(); } }, icon('back'), '파일 목록'),
      h('div.srhead', {}, h('h2', {}, ui.srFile ? fileTitle(ui.srFile) : `“${ui.srq}”`, h('small', {}, `${comma(list.length)}개`)), ui.srFile && h('p', {}, h('code', {}, 'game/' + ui.srFile), about(ui.srFile) && ' · ' + about(ui.srFile))),
      from > 0 && h('button.plus', { onclick: () => { ui.srAt = null; draw(); } }, `앞의 ${comma(from)}개 보기`), ...rows, ...(list.length ? [] : [h('p.none', {}, '찾는 값이 없어요.')]), list.length > to && h('button.plus', { onclick: () => { const y = body.scrollTop; ui.srMore = (ui.srMore ?? 0) + PAGE * 2; draw(); body.scrollTop = y; } }, `더 보기 · ${comma(list.length - to)}개 남음`)].filter(Boolean));
  };
  root.classList.toggle('show', !!ui.detail);
  root.replaceChildren(h('div.list', {}, h('div.find', {}, icon('find'), q), seg(group, GROUPS, (k) => { Object.assign(ui, { srGroup: k, srFile: names.find((f) => groupOf(f) === k), srq: '', srAt: null, srMore: 0 }); paint(); }, { 'aria-label': '원본 갈래' }), ul), body);
  const seen = ui.srAt + '|' + ui.srFile;
  draw(); ul.scrollTop = ui.scroll.sr ?? 0;
  if (ui.srKept?.[0] === seen) body.scrollTop = ui.srKept[1];
  body.onscroll = () => { ui.srKept = [seen, body.scrollTop]; };
}
