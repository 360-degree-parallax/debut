// 데이터베이스 「지표」: 왼쪽 묶음 목록 + 오른쪽 상세(처음 값 · 보는 조건 · 바꾸는 곳). 세는 것은 db-count.mjs.
import { chName } from './time.mjs';
import { $, comma, h, icon, iconBtn, uniq } from './dom.mjs';
import { BASE, DATA, MEMBERS, NAME, optsOf } from './data.mjs';
import { DB, drafts, edit, own, ui } from './state.mjs';
import { STAT, atoms, readable, startOf } from './text.mjs';
import { EV, REV, statRefs } from './model.mjs';
import { face, numIn, sel, seg } from './form.mjs';
import { entry } from './entries.mjs';
import { placeBadge } from './badge.mjs';
import { TYPES } from './place.mjs';
import { weeksOf } from './stats.mjs';
import { paint } from './frame.mjs';
import { openPane } from './panel.mjs';
import { dropStat, limit, openItem, putStart } from './database.mjs';
import { editForm, formPanel } from './db-new.mjs';
import { GROUPS, LEVEL, MADE, gap, groupOf, scan, tone, totals } from './db-count.mjs';

// ── 셈(이벤트가 바뀔 때만 다시)
/** 툴로 넣은 것의 자리: statRefs()가 넘기는 조건 · 효과 객체 → 그 이벤트의 어디인가 */
function places() {
  const at = new Map(), mark = (c, place) => { for (const a of atoms(c)) { at.set(a, place); if (a.to) at.set(a.to, place); } };
  for (const id of Object.keys(DB.events)) {
    const e = drafts.get(id) ?? DB.events[id];
    mark(e.cond, { kind: 'cond' });
    const walk = (list, pre, answer) => list.forEach((c, i) => {
      const key = pre + i;
      mark(c.only, { ...answer, kind: 'line', at: key });
      if (c.c === 'set') { at.set(c, { kind: 'set', at: key }); if (c.a?.stat) at.set(c.a, { kind: 'set', at: key }); }
      if (c.c === 'if') at.set(c, { kind: 'branch', at: key });
      for (const a of c.arms ?? []) mark(a.if, { kind: 'branch', at: key });
      (c.opts ?? []).forEach((o, n) => {
        const here = { kind: 'answer', at: `${key}.${n}`, ans: o.id, label: o.label };
        mark(o.if, here);
        for (const f of o.fx ?? []) { at.set(f, here); if (f.a?.stat) at.set(f.a, here); }
        walk(o.list ?? [], `${key}.${n}.`, { label: o.label });
      });
    });
    walk(e.cmds ?? [], '');
  }
  for (const [key, m] of Object.entries(DB.marks)) {
    const id = key.slice(0, key.lastIndexOf('#')), beat = key.slice(id.length + 1), v = EV.get(id);
    mark(m.if, { kind: 'cond' });
    for (const [ans, list] of Object.entries(m.fx ?? {})) {
      const opts = v ? optsOf(v).filter((o) => o.id === ans) : [], o = opts.find((x) => x.beat === beat) ?? opts[0];
      for (const f of list) at.set(f, ans ? { kind: 'answer', beat: o?.beat, ans, label: o?.label ?? '답' } : { kind: 'end' });
    }
  }
  return (ref) => at.get(ref);
}
let cache = { rev: -1 };
function counts() {
  if (cache.rev !== REV) {
    const stats = [...STAT.values()];
    cache = { rev: REV, map: scan({ views: [...EV.values()].filter((v) => !v.own), refs: statRefs(), stats, members: MEMBERS, forOf: (id) => EV.get(id)?.for, where: places(), vals: DATA.vals }) };
  }
  return cache.map;
}

// ── 목록
const hit = (s) => !ui.dbq.trim() || (s.name + (s.desc ?? '')).toLowerCase().includes(ui.dbq.trim().toLowerCase());
const ordered = () => [...GROUPS, LEVEL, MADE].map((g) => [g, [...STAT.values()].filter((s) => groupOf(s) === g && (!ui.dbf.own || s.own) && hit(s))]).filter(([, l]) => l.length);
function list() {
  const map = counts(), own_ = [...STAT.values()].filter((s) => s.own).length;
  const items = h('div.items', { onscroll: () => { ui.scroll.dbList = items.scrollTop; } });
  const fill = () => items.replaceChildren(...ordered().flatMap(([g, l]) => [h('div.gh', { 'data-group': g }, h('span', {}, g), h('span', {}, String(l.length))),
    ...l.map((s) => { const t = totals(map.get(s.id)); return h('button' + (s.id === ui.dbItem ? '.on' : ''), { 'data-id': s.id, 'aria-current': s.id === ui.dbItem ? 'true' : null, onclick: () => pick(s.id) }, h('b', {}, s.name), h('small', {}, s.cond ? `조건 ${comma(t.see)} · 읽기만` : `조건 ${comma(t.see)} · 변경 ${comma(t.up)}`)); })]),
    ...(ordered().length ? [] : [h('p.none', {}, ui.dbf.own && !own_ ? '직접 만든 지표가 아직 없어요.' : '찾는 것이 없어요.')]));
  const q = h('input', { type: 'search', placeholder: '지표 찾기', 'aria-label': '지표 찾기', value: ui.dbq, oninput: () => { ui.dbq = q.value; items.scrollTop = ui.scroll.dbList = 0; fill(); } });
  const chip = (own__, text) => h('button' + (!!ui.dbf.own === own__ ? '.on' : ''), { 'aria-pressed': String(!!ui.dbf.own === own__), onclick: () => { ui.dbf.own = own__; ui.scroll.dbList = 0; paint(); } }, text);
  fill();
  return [h('div.list', {}, h('div.shead', {}, h('div.schips', { role: 'group', 'aria-label': '지표 거르기' }, chip(false, `모두 ${STAT.size}`), chip(true, `직접 만든 것 ${own_}`)), h('div.find', {}, icon('find'), q)), items), items];
}
/** 고른 지표를 바꾼다. 값마다 다른 거르기는 푼다 */
function pick(id) {
  if (ui.dbItem !== id) Object.assign(ui.dbf, { amount: '', need: '', more: 0 });
  Object.assign(ui, { dbItem: id, dbShow: true, focusItem: true }); paint();
}

// ── 처음 값
function starts(s) {
  if (s.cond) return h('div.starts', {}, h('div.st1', {}, h('b', {}, '새 게임'), h('span.fixed', {}, `${s.init} · 읽기만`)));
  const flag = s.type === 'flag', step = s.id === 'balance' ? {} : { min: s.min, max: s.max };
  if (s.who === 'member') return h('div.starts', { role: 'group', 'aria-label': '멤버마다 처음 값' }, MEMBERS.map((m) => {
    const now = startOf(s.id, m.id), was = BASE.start[m.id]?.[s.id] ?? m.start?.[s.id] ?? s.init ?? 0, label = `${m.name} 처음 값`;
    return h('div.st1' + (now !== was ? '.chg' : ''), {}, h('span.av', {}, face(m.id)), h('b', {}, m.name),
      flag ? sel(label, now ? '1' : '0', [['0', '꺼짐'], ['1', '켜짐']], (x) => putStart(m.id, s.id, +x)) : numIn(label, now, (x) => putStart(m.id, s.id, limit(s, x)), step),
      now !== was && h('button.dbundo', { 'aria-label': `${m.name} 처음 값 ${was}(으)로 되돌리기`, onclick: () => putStart(m.id, s.id, was) }, icon('undo'), `이전 ${flag ? (was ? '켜짐' : '꺼짐') : was}`));
  }));
  const put = (v) => edit(() => { const x = own('stats', s.id); x.init = limit(x, v); });
  return h('div.starts', {}, h('div.st1', {}, h('b', {}, '처음 값 (공통)'),
    !s.own ? h('span.fixed', {}, flag ? (s.init ? '켜짐' : '꺼짐') : comma(s.init ?? 0))
      : flag ? seg(s.init ? 1 : 0, [[0, '꺼짐'], [1, '켜짐']], put, { 'aria-label': '처음 값' }) : numIn('처음 값', s.init ?? 0, put, step)));
}

// ── 조건과 바꾸는 곳
const weekText = (id) => { const w = entry(id) ? weeksOf(entry(id)) : []; return w.length ? `${w[0]}주${w.length > 1 ? '~' : ''}` : '주 없음'; };
const firstWeek = (id) => (entry(id) ? weeksOf(entry(id))[0] : undefined) ?? 999;
const chOf = (id) => entry(id)?.ch ?? '본편';
const tags = (id) => [h('span.dbtag', { 'data-ch': chOf(id) }, chName(chOf(id))), EV.has(id) && placeBadge(EV.get(id))];
const whoText = (r) => (r.day ? '그날의 멤버' : !r.who ? '' : r.who.length === MEMBERS.length ? '모두' : r.who.map((x) => NAME[x]).join(' · '));
const KIND = { beat: '대목 조건', answer: '답 조건', line: '글 조건', branch: '갈래 조건' };
const plus = (n) => (n > 0 ? `+${n}` : `−${-n}`);
/** 지금 처음 값에서 얼마나 필요한가. 누구의 값인지 분명할 때만 */
function needText(s, r, pickWho = ui.dbf?.who) {
  if (!r.need || r.day) return '';
  const who = s.who !== 'member' ? null : r.who?.includes(pickWho) ? pickWho : r.who?.length === 1 ? r.who[0] : undefined;
  if (who === undefined) return '';
  if (s.type === 'flag') return (who ? startOf(s.id, who) : s.init ?? 0) >= 1 === (r.need.n >= 1) ? '됨' : '지금은 아니에요';
  const n = gap(r.need, who ? startOf(s.id, who) : s.init ?? 0);
  return n === null ? '' : n === 0 ? '됨' : `${who && pickWho !== who ? NAME[who] + ' ' : ''}${plus(n)} 필요`;
}
function valueText(r) {
  if (r.delta !== null && r.delta !== undefined) return r.delta ? plus(r.delta) : '±0';
  return r.dir === 'up' ? '↑' : r.dir === 'down' ? '↓' : '';
}

/** 눌렀던 줄을 찾아 보여 준다. 못 찾으면 이벤트 처음에 그대로 */
function focusLine(place) {
  const box = $('.db.ev .detail'); if (!box) return;
  const by = (q, text) => [...box.querySelectorAll(q)].filter((x) => x.textContent.includes(text));
  let el = place.at !== undefined && (box.querySelector(`[data-at="${place.at}"]`) ?? box.querySelector(`.cmds > [data-row="${place.at.split('.')[0]}"]`));
  if (!el && place.kind === 'answer') el = by('.arm > .cmd b', readable(place.label ?? ''))[0]?.closest('.arm');
  if (!el && place.text) el = by('.why > *, i.when, .say i, .fxs .tag', place.text).at(0);
  if (!el && place.kind === 'end') el = by('h3', '다 보면')[0]?.nextElementSibling;
  if (!el && place.kind === 'cond') el = by('h3', '나오는 조건')[0]?.nextElementSibling;
  if (!el) return;
  el.classList.add('dbhit'); el.scrollIntoView({ block: 'center' });
}
/** from = 돌아올 곳을 바꿀 때(멤버 화면: { db: '멤버', member, label }). 없으면 「지표」로 */
function jump(s, r, from = {}) {
  const who = s.who === 'member' && NAME[ui.dbf?.who];
  ui.dbFrom = { stat: s.id, id: r.id, label: `${who ? who + ' ' : ''}${s.name}`, ...from };
  openItem('이벤트', r.id);
  focusLine(r.place);
}

const placeOk = (r) => !ui.dbf.place || entry(r.id)?.place.type === ui.dbf.place;
const weekOk = (r) => { const w = ui.dbf.week; if (!w) return true; const l = entry(r.id) ? weeksOf(entry(r.id)) : []; return w === 'none' ? !l.length : l.includes(+w); };
const whoOk = (s, r) => s.who !== 'member' || !ui.dbf.who || (ui.dbf.who === 'day' ? r.day : !!r.who?.includes(ui.dbf.who));
const needKey = (r) => (r.need?.n === null || r.need?.n === undefined ? '' : `${r.need.n} ${r.need.op}`);
const short = (s, r) => { const t = needText(s, r); return !!t && t !== '됨'; };
const seeOk = (s, r) => !ui.dbf.need || (ui.dbf.need === 'short' ? short(s, r) : needKey(r) === ui.dbf.need);
const upOk = (r) => (!ui.dbf.dir || r.dir === ui.dbf.dir) && (!ui.dbf.amount || String(r.delta) === ui.dbf.amount);

function filters(s, box) {
  const f = ui.dbf, set = (k) => (v) => { f[k] = v; f.more = 0; paint(); };
  const all = [...box.see, ...box.up];
  const weeks = uniq(all.flatMap((r) => (entry(r.id) ? weeksOf(entry(r.id)) : []))).sort((a, b) => a - b);
  const amounts = uniq(box.up.map((r) => r.delta).filter((x) => x !== null && x !== undefined)).sort((a, b) => b - a);
  const needs = uniq(box.see.map(needKey).filter(Boolean)).sort((a, b) => parseFloat(b) - parseFloat(a));
  const pill = (label, key, opts) => h('span.dbpill' + (f[key] ? '.on' : ''), {}, sel(label, f[key], opts, set(key)), icon('chev'));
  return h('div.dbfil', { role: 'group', 'aria-label': '거르기' },
    seg(f.kind, [['see', `조건 ${comma(box.see.length)}`], ['up', `값 변경 ${comma(box.up.length)}`], ['', '둘 다']], set('kind'), { 'aria-label': '조건 · 값 변경' }),
    pill('올림 · 내림', 'dir', [['', '올림 · 내림'], ['up', '올림만'], ['down', '내림만']]),
    s.who === 'member' && pill('멤버', 'who', [['', '모든 멤버'], ...MEMBERS.map((m) => [m.id, m.name]), ['day', '그날의 멤버']]),
    pill('배치 유형', 'place', [['', '배치 유형'], ...Object.entries(TYPES)]),
    pill('주차', 'week', [['', '주차'], ['none', '주 없음'], ...weeks.map((w) => [String(w), `${w}주`])]),
    pill('변화량', 'amount', [['', '변화량'], ...amounts.map((n) => [String(n), n ? plus(n) : '±0'])]),
    pill('요구 기준', 'need', [['', '요구 기준'], ['short', '지금 처음 값으로 모자란 것'], ...needs.map((k) => [k, k])]),
    (f.dir || f.who || f.place || f.week || f.amount || f.need) && iconBtn('x', '거르기 모두 풀기', () => { Object.assign(f, { dir: '', who: '', place: '', week: '', amount: '', need: '', more: 0 }); paint(); }, 'ib'));
}

function seeRow(s, r) {
  const v = EV.get(r.id), need = needText(s, r);
  return h('button.dbuse', { 'data-id': r.id, onclick: () => jump(s, r) }, h('span.t', {}, h('b', {}, v?.title ?? '지운 이벤트'),
    h('small', {}, tags(r.id), h('span', {}, [r.day && '그날의 멤버', KIND[r.place.kind], r.text, weekText(r.id)].filter(Boolean).join(' · ')))), h('em', {}, need), icon('next'));
}
function seeCol(s, rows) {
  const sorted = [...rows].sort((a, b) => (b.need?.n ?? -1) - (a.need?.n ?? -1) || firstWeek(a.id) - firstWeek(b.id));
  const who = s.who === 'member' && ui.dbf.who;
  return h('section.col.see', { 'aria-label': '보는 조건' }, h('h3.colh', {}, `보는 조건 ${comma(rows.length)}`, h('small', {}, `${who ? (who === 'day' ? '그날의 멤버' : NAME[who]) + '에게 걸리는 것 · ' : ''}기준 높은 순`)),
    sorted.length ? sorted.map((r) => seeRow(s, r)) : h('p.none', {}, '조건이 없어요.'));
}
const PRE = /^(.*?(?:하면|때)) /;
function upRow(s, r) {
  const label = r.place.kind === 'set' ? '지표 바꾸기' : r.place.kind === 'end' ? '다 보면' : `“${readable(r.place.label ?? '') || '빈 답'}”`;
  const pre = PRE.exec(r.text)?.[1], t = tone(s.id, r.dir), value = valueText(r);
  return h('button.dbans', { 'data-id': r.id, title: r.text, onclick: () => jump(s, r) }, h('span.t', {}, label, pre && h('small', {}, pre)),
    h('em' + (t > 0 ? '.good' : t < 0 ? '.bad' : ''), {}, value ? [whoText(r), ' ', value] : r.text.slice(r.text.lastIndexOf('→') + 1).trim()), icon('next'));
}
const PAGE = 100;
function upCol(s, rows) {
  const by = new Map(); for (const r of rows) (by.get(r.id) ?? by.set(r.id, []).get(r.id)).push(r);
  const groups = [...by].sort((a, b) => firstWeek(a[0]) - firstWeek(b[0])), shown = PAGE * ((ui.dbf.more ?? 0) + 1);
  return h('section.col.up', { 'aria-label': '바꾸는 곳' }, h('h3.colh', {}, `바꾸는 곳 ${comma(rows.length)}`, h('small', {}, `이벤트 ${comma(by.size)} · 제목 아래 답`)),
    groups.slice(0, shown).map(([id, l]) => h('div.grp', { 'data-id': id }, h('p', {}, tags(id), h('b', {}, EV.get(id)?.title ?? '지운 이벤트'), h('small', {}, `${weekText(id)} · ${l.length}곳`)), l.map((r) => upRow(s, r)))),
    !groups.length && h('p.none', {}, '바꾸는 곳이 없어요.'),
    groups.length > shown && h('button.btn.soft.more', { onclick: () => { ui.dbf.more = (ui.dbf.more ?? 0) + 1; paint(); } }, `이벤트 ${comma(groups.length - shown)}개 더 보기`));
}

function detail(s) {
  if (!s) return h('p.none.sd', {}, '왼쪽에서 지표를 골라 주세요.');
  const box = counts().get(s.id), t = totals(box), f = ui.dbf, flag = s.type === 'flag';
  const see = box.see.filter((r) => whoOk(s, r) && placeOk(r) && weekOk(r) && seeOk(s, r));
  const up = box.up.filter((r) => whoOk(s, r) && placeOk(r) && weekOk(r) && upOk(r));
  const member = s.who === 'member' && f.who && f.who !== 'day';
  const dsee = member ? box.see.filter((r) => r.day && placeOk(r) && weekOk(r) && seeOk(s, r)) : [];
  const dup = member ? box.up.filter((r) => r.day && placeOk(r) && weekOk(r) && upOk(r)) : [];
  const days = s.who === 'member' ? [...box.see, ...box.up].filter((r) => r.day).length : 0;
  return h('article.sd', {},
    h('div.sdh', {}, h('div.sname', {}, h('h2', {}, s.name), h('small', {}, [s.who === 'member' ? '멤버별' : '게임 전체', flag ? '켜짐 · 꺼짐' : s.id === 'balance' ? '숫자' : `숫자 ${s.min ?? 0}~${s.max ?? '끝 없음'}`, s.own ? s.group || '직접 만든 것' : '이름 · 범위 고정'].filter(Boolean).join(' · ')),
      s.desc && h('p', {}, s.desc),
      s.own && h('div.acts', {}, h('button.btn.soft', { onclick: () => editForm(s.id) }, icon('edit'), '고치기'), h('button.btn.soft', { onclick: () => dropStat(s.id) }, icon('trash'), '지우기'))), starts(s)),
    h('div.sum', {}, h('span', {}, '값 변경 ', h('b', {}, `${comma(t.up)}곳`), ` (이벤트 ${comma(t.upEvents)})`), h('span', {}, '발생 조건 ', h('b', {}, `${comma(t.see)}개`), ` (이벤트 ${comma(t.seeEvents)})`),
      days > 0 && h('span', {}, `그날의 멤버 ${comma(days)}`), h('span.end', {}, s.cond ? '조건에서만 써요' : '새 게임부터 적용')),
    h('p.note', {}, '게임 자료에 적힌 조건과 숫자 효과만 셌어요.'),
    filters(s, box),
    h('div.cols2' + (f.kind ? '.one' : ''), {}, f.kind !== 'up' && seeCol(s, see), f.kind !== 'see' && upCol(s, up)),
    (dsee.length > 0 || dup.length > 0) && h('section.dayrows', { 'aria-label': '그날의 멤버' }, h('h3', {}, '그날의 멤버'), h('p.none', {}, `이름이 정해지지 않았거나 두 사람 합으로 보는 것이에요. ${NAME[f.who]} 수에는 넣지 않았어요.`),
      h('div.cols2' + (f.kind ? '.one' : ''), {}, f.kind !== 'up' && h('div.col', {}, dsee.map((r) => seeRow(s, r))), f.kind !== 'see' && h('div.col', {}, dup.slice(0, PAGE).map((r) => h('div.grp', {}, h('p', {}, tags(r.id), h('b', {}, EV.get(r.id)?.title ?? '지운 이벤트')), upRow(s, r)))))),
    box.read.length > 0 && h('section.reads', { 'aria-label': '값을 읽는 곳' }, h('h3', {}, `값을 읽는 곳 ${comma(box.read.length)}`), box.read.filter((r) => placeOk(r) && weekOk(r)).map((r) => seeRow(s, r))));
}

/** 데이터베이스의 「지표」. root = 탭 아래 칸 */
function statScreen(root) {
  ui.dbf = { kind: '', dir: '', who: '', place: '', week: '', amount: '', need: '', own: false, more: 0, ...ui.dbf };
  const all = ordered().flatMap(([, l]) => l);
  if (!STAT.has(ui.dbItem)) ui.dbItem = (all.find((s) => s.id === 'rapport') ?? all[0])?.id ?? [...STAT.keys()][0];
  openPaneOff();
  const [left, items] = list(), s = STAT.get(ui.dbItem), id = ui.dbItem;
  const right = h('div.detail', { tabIndex: -1, onscroll: () => { ui.scroll.dbDetail = [id, right.scrollTop]; } }, h('button.btn.soft.backto', { onclick: () => { ui.dbShow = false; paint(); } }, icon('back'), '지표 목록'), detail(s));
  const panel = formPanel();
  root.replaceChildren(left, right, ...(panel ? [panel] : []));
  root.classList.toggle('show', !!ui.dbShow);
  items.scrollTop = ui.scroll.dbList ?? 0;
  if (ui.dbReveal) { ui.dbReveal = false; items.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }
  right.scrollTop = ui.scroll.dbDetail?.[0] === id ? ui.scroll.dbDetail[1] : 0;
  const body = panel?.querySelector('.dbbody'); if (body) body.scrollTop = ui.scroll.dbForm ?? 0;
}
/** 이벤트의 오른쪽 칸이 남아 있으면 닫는다(id 없이 연 칸은 그대로) */
function openPaneOff() { if (ui.paneId) openPane(null); }

export { counts, jump, needText, statScreen };
