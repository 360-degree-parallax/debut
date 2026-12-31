// 데이터베이스 「음악 · 의상 · 운영 · 결말」. 왼쪽 차례, 오른쪽에서 바로 고친다. 칸은 fields.mjs가 그린다.
import { compare } from '../../../studio/model.mjs';
import { h, icon, uniq } from './dom.mjs';
import { DATA, MEMBERS } from './data.mjs';
import { ui } from './state.mjs';
import { FIELDS, cell, changed, hotCount, hush, listen, reveal, valueOf } from './fields.mjs';
import { now, src } from './source.mjs';
import { openPane } from './panel.mjs';
import { paint } from './frame.mjs';
import { EV } from './model.mjs';
import { openItem } from './database.mjs';

const of = (tab, page) => FIELDS.filter((f) => f.tab === tab && (!page || f.page === page));
const cells = (l) => h('div.fdcells', {}, l.map((f) => cell(f)));
const section = (title, note, ...kids) => h('section.setsec', { 'data-sec': title }, h('div', {}, h('h3', {}, title), note && h('small', {}, note)), h('div', {}, kids));
const bySec = (l) => uniq(l.map((f) => f.sec)).map((s) => { const m = l.filter((f) => f.sec === s); return section(s, m[0].hint, cells(m)); });

function songs() {
  const list = src().json['data/songs.json'].songs, tracks = of('음악', '곡').filter((f) => !f.sec.startsWith('song:'));
  return [h('h2', {}, '데뷔곡 후보'), h('div.songs', {}, list.map((s, i) => {
    const [title, line, ...rest] = of('음악', '곡').filter((f) => f.sec === 'song:' + i);
    return h('article', {}, h('img', { src: s.art, alt: '' }), h('div', {}, cell(title), cell(line), h('details', { open: rest.some(changed) }, h('summary', {}, '회의에서 나오는 말', hotCount(rest)), rest.map((f) => cell(f)))));
  })), h('h2', {}, '콘셉트별 곡명'), h('div.trk', { role: 'table', 'aria-label': '콘셉트별 곡명' }, h('div.trh', { role: 'row' }, ['콘셉트', '타이틀', '수록곡 1', '수록곡 2'].map((t) => h('span', { role: 'columnheader' }, t))),
    uniq(tracks.map((f) => f.sec)).map((g) => h('div', { role: 'row' }, h('b', { role: 'rowheader' }, g), tracks.filter((f) => f.sec === g).map((f) => h('div', { role: 'cell' }, cell(f))))))];
}
function sounds() {
  const l = of('음악', '배경음'), moods = l.filter((f) => f.listen);
  return [h('h2', {}, '배경음'), bySec(l.filter((f) => !f.listen)), section('분위기마다 나오는 곡', '재생 단추로 바로 들어요.', h('div.fdcells', {}, moods.map((f) => { const c = cell(f), pick = c.querySelector('select'), row = h('span.fdsong', {}); pick.replaceWith(row); row.append(pick, listen(valueOf(f))); return c; })))];
}
const scenes = () => [h('h2', {}, '장면별 배경음'), h('p.setnote', {}, '장면마다 어떤 분위기의 곡이 나올지 골라요.'), bySec(of('음악', '장면별 배경음'))];
const WEAR = { base: '평소', practice: '연습', home: '숙소' };
function wears() {
  const l = of('의상', '옷');
  return [h('h2', {}, '옷'), now('data/wardrobe.json', ['open']) === false && h('p.setnote.warn', {}, '의상 화면은 지금 게임에서 닫아 두었어요. 고친 글은 다시 열 때 나와요.'),
    MEMBERS.map((m) => section(m.name, '', h('div.wears', {}, Object.keys(WEAR).map((k) => {
      const mine = l.filter((f) => f.sec === m.id), name = mine.find((f) => f.short === k), need = mine.find((f) => f.short === k + ':need'), a = m.about.art, pic = k === 'base' ? a.base : k === 'home' ? a.home[0]?.[1] : null;
      return name && h('article' + (pic ? '' : '.bare'), {}, pic && h('img', { src: pic, alt: '' }), h('div', {}, cell(name, WEAR[k]), need && cell(need, '받는 방법')));
    }))))];
}
const labels = () => [h('h2', {}, '옷장 화면의 글'), cells(of('의상', '화면 글'))];

// ── 1년 돌려 보기: 자동 플레이 결과 두 개를 견준다
const runs = [null, null];
const oneRun = (r) => (r ? `${r.debutDay === null ? '데뷔 못 함' : `${r.debutDay + 1}일째 데뷔`} · 잔액 ${r.endBalance.toLocaleString('ko')}원 · ${r.lastDay}일까지` : '없음');
function yearly() {
  const pickRun = (i) => { const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; try { const rows = JSON.parse(await f.text()); compare(rows, rows); runs[i] = { rows, name: f.name }; } catch { runs[i] = { bad: '자동 플레이 결과 파일이 아니에요.' }; } paint(); } });
    return h('div', {}, h('button.btn.line', { onclick: () => file.click() }, icon('open'), ['고치기 전', '고친 뒤'][i] + ' 결과 열기'), h('small', {}, runs[i]?.bad ?? runs[i]?.name ?? ''), file); };
  let table = null;
  if (runs.every((r) => r?.rows)) { const rows = compare(runs[0].rows, runs[1].rows), ok = rows.filter((r) => !r.warning), n = (k) => ok.filter((r) => r[k].debutDay !== null).length;
    table = [h('p.setnote', {}, `견준 판 ${ok.length} · 뺀 판 ${rows.length - ok.length} · 데뷔 ${n('before')} → ${n('after')}`), h('div.runs', {}, rows.map((r) => h('div', {}, h('b', {}, r.id), h('span', {}, oneRun(r.before)), h('span', {}, oneRun(r.after)), r.warning && h('em', {}, r.warning))))]; }
  return section('1년 돌려 보기', '고치기 전과 뒤의 자동 플레이 결과를 견줘요.', h('div.runpick', {}, pickRun(0), pickRun(1)), table, h('p.setnote', {}, '결과 파일은 개발용 컴퓨터에서 studio/run.mjs로 만들어요.'));
}
// ── 결말: 결말 ↔ 기록 ↔ 이벤트를 양쪽으로 오간다
const toEvent = (id) => h('button.btn.soft', { 'data-ev': id, onclick: () => openItem('이벤트', id) }, EV.get(id)?.title ?? '없는 이벤트');
/** 데이터베이스 〉 운영 〉 사건 기록의 그 칸으로 */
export const toWork = (k, name) => h('button.btn.soft', { 'data-work': k, onclick: () => openField(FIELDS.find((f) => f.file === 'data/work-log.json' && f.at[1] === k)) }, name);
/** 이 기록들을 조건으로 쓰는 결말. 누르면 결말 탭의 그 결말로 */
export const toEnds = (works) => src().json['data/endings.json'].results.filter((r) => DATA.endings[r.id].some((x) => works.includes(x.work))).map((r) => h('button.btn.soft', { 'data-end': r.id, onclick: () => { ui.setEnd = r.id; openField(FIELDS.find((f) => f.tab === '결말' && f.sec === `${r.id} ${r.title}`)); } }, `${r.id} ${r.title}`));
function ends() {
  const t = src().json['data/endings.json'], works = src().json['data/work-log.json'].works;
  return [h('h2', {}, '결말', h('small', {}, `${t.results.length}개`)), h('p.setnote', {}, '제목과 글, 필요한 기록과 횟수를 고쳐요. 조건을 모두 갖춘 결말만 마지막 질문에 나와요.'), t.results.map((r, i) => {
    const l = of('결말', '결말').filter((f) => f.at[1] === i), need = l.filter((f) => f.at[2] === 'need'), text = l.filter((f) => ['lines', 'four'].includes(f.at[2])), rest = l.filter((f) => !need.includes(f) && !text.includes(f));
    return h('details.setsec.endrow', { 'data-end': r.id, open: l.some(changed) || ui.setEnd === r.id || l.some((f) => f.id === ui.setAt), ontoggle: (e) => { if (e.currentTarget.open) ui.setEnd = r.id; } }, h('summary', {}, h('b', {}, r.id), h('span', {}, r.title), hotCount(l)),
      cells(rest), h('h4', {}, '필요한 것'), cells(need), h('h4', {}, '근거가 되는 기록과 이벤트'),
      h('ul.endlinks', {}, DATA.endings[r.id].map((x) => h('li', {}, toWork(x.work, works[x.work].name), h('span', { 'aria-hidden': 'true' }, '←'), x.events.map(toEvent)))), h('h4', {}, '나오는 글'), cells(text));
  })];
}
const plain = (page, note) => () => [h('h2', {}, page), h('p.setnote', {}, note), bySec(of('결말', page))];
const PAGES = { 음악: { 곡: songs, 배경음: sounds, '장면별 배경음': scenes }, 의상: { 옷: wears, '화면 글': labels }, 운영: null, 결말: { 결말: ends, '나의 후일담': plain('나의 후일담', '결말을 정한 날 가장 가까운 한 사람의 글이 나와요. 팀 밖의 사람과 만나는 중이면 그 사람의 글이 먼저예요.'), '화면 글': plain('화면 글', '마지막 질문과 결과 화면, 결말 도감에 나오는 말이에요.') } };
export const SETS = Object.keys(PAGES);

export function setScreen(root, tab) {
  hush();
  const pages = PAGES[tab], names = pages ? Object.keys(pages) : [...uniq(of(tab).map((f) => f.page)), '1년 돌려 보기'], want = ui.setAt && FIELDS.find((f) => f.id === ui.setAt);
  if (want?.tab === tab) ui.setPage = { ...ui.setPage, [tab]: want.page };
  const on = names.includes(ui.setPage?.[tab]) ? ui.setPage[tab] : names[0], key = pages ? `${tab}.${on}` : tab;
  const body = h('div.detail.setbody', { tabIndex: -1, onscroll: () => { ui.scroll.set = { ...ui.scroll.set, [key]: body.scrollTop }; } }, pages ? pages[on]() : [h('h2', {}, tab), names.slice(0, -1).map((p) => h('div.setgroup', { 'data-page': p }, bySec(of(tab, p)))), h('div.setgroup', { 'data-page': '1년 돌려 보기' }, yearly())]);
  const go = (n) => { ui.setPage = { ...ui.setPage, [tab]: n }; ui.setAt = null; if (pages) return paint(); for (const b of menu.children) b.classList.toggle('on', b.dataset.name === n); body.querySelector(`[data-page="${n}"]`).scrollIntoView({ block: 'start' }); };
  const menu = h('nav.setmenu', { 'aria-label': tab }, names.map((n) => h('button' + (n === on ? '.on' : ''), { 'data-name': n, 'aria-current': n === on ? 'true' : null, onclick: () => go(n) }, n, hotCount(of(tab, n)))));
  root.classList.add('show'); root.replaceChildren(menu, body);
  body.scrollTop = ui.scroll.set?.[key] ?? 0;
  if (want?.tab === tab) { reveal(body, want.id); ui.setAt = null; }
}
/** 그 칸이 있는 화면으로 */
export function openField(f) {
  const spot = f.tab === '멤버' ? relSpot(f) : {};
  Object.assign(ui, { page: '데이터베이스', db: f.tab, setAt: f.id, detail: true, dbForm: null, ...spot }); ui.picks.clear(); openPane(null); paint();
}
function relSpot(f) {
  const who = /T\d\d/.exec(f.sec + ' ' + f.at.join(' '))?.[0];
  const relView = f.page === '관계 기준' ? 'rule' : f.page === '성격' ? 'team' : 'call';
  return { mbView: 'rel', relView, dbItem: who && DATA.cast.all.some((m) => m.id === who) ? who : ui.dbItem };
}
