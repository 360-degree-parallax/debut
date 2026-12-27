// 새 지표 · 직접 만든 지표 고치기: 오른쪽 한 칸에서 다 적는다. 「만들기」 전에는 mine에 아무것도 넣지 않는다(ui.dbForm에만).
import { h, icon, iconBtn, isObj, toast, uid } from './dom.mjs';
import { MEMBERS } from './data.mjs';
import { DB, draft, edit, mine, own, ui, undo } from './state.mjs';
import { STAT, isMember } from './text.mjs';
import { statRefs, statUse } from './model.mjs';
import { face, seg, sel } from './form.mjs';
import { flagArms } from './event-page.mjs';
import { paint } from './frame.mjs';
import { isNew, newEvent, openItem } from './database.mjs';
import { GROUPS, formErrors } from './db-count.mjs';

const blank = () => ({ mode: 'new', name: '', desc: '', group: '', type: 'num', who: 'team', min: '0', max: '100', init: '0', starts: {}, touched: {} });
/** 고칠 때는 지금 값으로 채운다. 멤버 값은 따로 적혀 있는 것만 */
function fill(id) {
  const s = STAT.get(id);
  return { mode: 'edit', id, name: s.name, desc: s.desc ?? '', group: s.group ?? '', type: s.type, who: s.who === 'member' ? 'member' : 'team', min: String(s.min ?? 0), max: String(s.max ?? 100), init: String(s.init ?? 0),
    starts: Object.fromEntries(MEMBERS.filter((m) => DB.start[m.id]?.[id] !== undefined).map((m) => [m.id, String(DB.start[m.id][id])])), touched: {} };
}
const openForm = (f) => { ui.dbForm = f; ui.scroll.dbForm = 0; paint(); document.querySelector('.dbpanel input')?.focus(); };
const newForm = () => openForm(blank());
const editForm = (id) => openForm(fill(id));
const closeForm = () => { ui.dbForm = null; paint(); };
const taken = (id) => [...STAT.values()].filter((s) => s.id !== id).map((s) => s.name).concat('돈');

/** 지표의 모양이 바뀌면 이미 쓴 자리도 맞춘다 */
function refit(id, fn) {
  for (const r of statRefs()) if (r.ref.stat === id && isNew(r.id)) mine.events[r.id] = draft(r.id);
  for (const k in DB.marks) own('marks', k);
  const walk = (x) => { if (!isObj(x) && !Array.isArray(x)) return; if (x.stat === id) fn(x); Object.values(x).forEach(walk); };
  walk(mine.events); walk(mine.marks);
}
const toFlag = (id) => refit(id, (c) => { if (c.op) Object.assign(c, { op: '=', a: 1 }); else if (c.arms) c.arms = flagArms(c.arms); else if (c.min !== undefined) { c.min = 1; delete c.max; } else if (c.max !== undefined) c.max = 0; });

/** 되돌리기 한 번으로 만들거나 고친다 */
function save(f) {
  const flag = f.type === 'flag', id = f.id ?? 'v.' + uid(), was = f.id ? STAT.get(f.id) : null;
  const min = flag ? 0 : Number(f.min), max = flag ? 1 : Number(f.max), init = flag ? +!!Number(f.init) : Number(f.init);
  const cut = (v) => (flag ? +!!v : Math.min(max, Math.max(min, v)));
  edit(() => {
    if (was && was.who !== f.who) refit(id, (x) => { x.who = f.who === 'member' ? (isMember(x.who) || x.who === 'all' ? x.who : MEMBERS[0].id) : f.who; });
    if (was && was.type !== f.type && flag) toFlag(id);
    const row = own('stats', id);
    Object.assign(row, { name: f.name.trim(), who: f.who, type: f.type, init, min, max });
    for (const [k, v] of [['desc', f.desc.trim()], ['group', f.group]]) if (v) row[k] = v; else delete row[k];
    for (const m of MEMBERS) {
      const t = f.who === 'member' ? f.starts[m.id] : undefined, v = t === undefined ? init : cut(Number(t));
      if (v !== init) own('start', m.id)[id] = v;
      else if (DB.start[m.id]?.[id] !== undefined) delete own('start', m.id)[id];
    }
  });
  return id;
}

/** 쓰고 있는 곳의 수 */
const uses = (id) => { const u = statUse.get(id); return u ? u.up.length + u.see.length : 0; };
const head = (title) => h('div.dbph', {}, h('h2', {}, title), iconBtn('x', '닫기', closeForm, 'ib'));

function done(f) {
  const s = STAT.get(f.id);
  /** 이 지표를 바로 쓰는 새 이벤트 */
  const start = (more) => { ui.dbForm = null; openItem('이벤트', newEvent(more)); };
  const flag = s.type === 'flag', ref = { stat: s.id, who: s.who === 'member' ? MEMBERS[0].id : s.who };
  const next = (title, note, ic, on) => h('button.dbnext', { onclick: on }, h('span', {}, h('b', {}, title), h('small', {}, note)), icon(ic));
  return [head(s.name), h('div.dbbody', {}, h('div.dbok', { role: 'status' }, h('b', {}, '지표를 만들었어요'), h('small', {}, '목록에 더했어요. 조건 · 수치 고르기에서 바로 쓸 수 있어요.')),
    h('h3', {}, '이어서 할 일'),
    next('조건 만들기', '이 지표를 보고 나오는 새 이벤트', 'next', () => start({ cond: { ...ref, min: flag ? 1 : Math.round((s.min + s.max) / 2) } })),
    next('선택지 효과 추가', '답을 고르면 값이 바뀌는 새 이벤트', 'next', () => start({ cmds: [{ c: 'say', who: '', text: '' }, { c: 'ask', opts: [{ id: uid(), label: '', fx: [{ ...ref, op: flag ? '=' : '+', a: 1 }] }, { id: uid(), label: '' }] }] })),
    next('비슷한 지표 복제', '같은 분류 · 범위로 하나 더', 'copy', () => openForm({ ...fill(s.id), mode: 'new', id: undefined, name: '' }))),
  h('div.dbfoot', {}, h('small', {}, uses(s.id) ? '' : '쓰는 곳이 없어 지울 수 있어요'),
    h('button.btn.soft', { onclick: () => { ui.dbForm = null; undo(); } }, '되돌리기'), h('button.btn.main', { onclick: closeForm }, '닫기'))];
}

/** 적는 동안에는 잘못 표시와 단추만 바꾼다(칸의 초점을 지킨다) */
function formPanel() {
  const f = ui.dbForm;
  if (!f) return null;
  if (f.mode !== 'new' && !STAT.get(f.id)) { ui.dbForm = null; return null; }
  if (f.mode === 'done') return h('aside.dbpanel', { 'aria-label': '새 지표' }, done(f));
  const flag = f.type === 'flag', member = f.who === 'member', fields = new Map();
  const go = h('button.btn.main', { onclick: () => {
    if (Object.keys(formErrors(f, taken(f.id))).length) return;
    const fresh = f.mode === 'new', id = save(f);
    if (ui.full) return;
    Object.assign(ui, { dbItem: id, dbShow: true, dbReveal: true, dbq: '', dbForm: fresh ? { mode: 'done', id } : null });
    ui.dbf.own = false; paint(); toast(fresh ? '지표를 만들었어요.' : '지표를 고쳤어요.', '되돌리기', undo);
  } }, f.mode === 'new' ? '만들기' : '저장');
  const check = () => {
    const bad = formErrors(f, taken(f.id));
    for (const [k, [input, msg]] of fields) {
      const show = k in bad && (k !== 'name' || !!f.touched.name);
      input.classList.toggle('bad', show); input.setAttribute('aria-invalid', String(show));
      msg.textContent = show ? bad[k] : ''; msg.hidden = !msg.textContent;
    }
    go.disabled = !!Object.keys(bad).length;
  };
  /** 적는 칸 하나와 그 바로 아래의 잘못 */
  const field = (key, label, input) => { const msg = h('small.err', { role: 'alert', 'data-for': key, hidden: true }); fields.set(key, [input, msg]); return h('div.dbfl', {}, h('span', {}, label), input, msg); };
  const text = (key, max, hint, label) => h('input', { type: 'text', value: f[key], maxLength: max, placeholder: hint, 'aria-label': label, oninput: (ev) => { f[key] = ev.target.value; f.touched[key] = true; check(); } });
  const num = (key, label) => h('input', { type: 'number', value: f[key], 'aria-label': label, oninput: (ev) => {
    f[key] = ev.target.value;
    if (key === 'init') for (const m of MEMBERS) if (f.starts[m.id] === undefined) { const x = fields.get(m.id)?.[0]; if (x) x.value = f.init; }
    check();
  } });
  const set = (k, v) => { f[k] = v; paint(); };
  const used = f.mode === 'edit' ? uses(f.id) : 0, was = used ? STAT.get(f.id) : null;
  const panel = h('aside.dbpanel', { 'aria-label': f.mode === 'new' ? '새 지표' : '지표 고치기' }, head(f.mode === 'new' ? '새 지표' : '지표 고치기'),
    h('div.dbbody', { onscroll: (ev) => { ui.scroll.dbForm = ev.target.scrollTop; } },
      field('name', '이름', text('name', 16, '무엇을 재는지 짧게', '이름')),
      h('div.dbfl', {}, h('span', {}, '설명'), text('desc', 60, '적지 않아도 돼요', '설명')),
      h('div.g2', {}, h('div.dbfl', {}, h('span', {}, '분류'), sel('분류', f.group, [['', '정하지 않음'], ...GROUPS], (v) => { f.group = v; })),
        h('div.dbfl', {}, h('span', {}, '종류'), seg(f.type, [['num', '숫자'], ['flag', '켜짐 · 꺼짐']], (v) => { f.type = v; if (v === 'flag') f.init = String(+!!Number(f.init)); f.starts = {}; paint(); }, { 'aria-label': '종류' }))),
      h('div.dbfl', {}, h('span', {}, '적용 대상'), seg(f.who, [['team', '게임 전체'], ['member', '멤버마다']], (v) => set('who', v), { 'aria-label': '적용 대상' })),
      flag ? h('div.dbfl', {}, h('span', {}, '처음 값'), seg(Number(f.init) ? '1' : '0', [['0', '꺼짐'], ['1', '켜짐']], (v) => set('init', v), { 'aria-label': '처음 값' }))
        : h('div.g3', {}, field('min', '가장 작은 값', num('min', '가장 작은 값')), field('max', '가장 큰 값', num('max', '가장 큰 값')), field('init', '처음 값', num('init', '처음 값'))),
      member && h('div.dbfl', {}, h('span', {}, '멤버마다 처음 값'), h('div.g4', {}, MEMBERS.map((m) => {
        const label = `${m.name} 처음 값`;
        const input = flag ? sel(label, String(f.starts[m.id] ?? f.init), [['0', '꺼짐'], ['1', '켜짐']], (v) => { f.starts[m.id] = v; })
          : h('input', { type: 'number', 'aria-label': label, value: f.starts[m.id] ?? f.init, oninput: (ev) => { f.starts[m.id] = ev.target.value; check(); } });
        return field(m.id, [h('span.av', {}, face(m.id)), m.name], input);
      }))),
      was && (was.who !== f.who || was.type !== f.type) && h('p.warn', {}, `쓰고 있는 ${used}곳도 새 모양에 맞춰 함께 바꿔요.`)),
    h('div.dbfoot', {}, h('small', {}, f.mode === 'new' ? '만들기 전에는 목록 · 내 변경에 안 들어가요' : '새로 시작하는 게임부터 바뀌어요'), h('button.btn.soft', { onclick: closeForm }, '취소'), go));
  check();
  return panel;
}

export { closeForm, editForm, formPanel, newForm };
