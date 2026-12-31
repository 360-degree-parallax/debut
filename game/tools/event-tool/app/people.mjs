// 데이터베이스 「인물 명부」: 24명을 찾고, 프로필 · 이름 · 능력을 고쳐 반영 파일을 만든다.
// 왼쪽 명부 · 가운데 편집 · 오른쪽 변경 전후(좁은 가로 화면에서는 펼침). 값의 규칙은 character/fields.mjs를 반영기와 같이 쓴다.
import { LANGUAGES, MEMBER, SEEDS, SEEDS_OF, same, show } from '../../character/fields.mjs';
import { $, comma, h, icon, iconBtn, isObj, toast } from './dom.mjs';
import { DATA } from './data.mjs';
import { ui } from './state.mjs';
import { openItem } from './database.mjs';
import { paint } from './frame.mjs';
import { P, ROW, bundle, drop, finished, follow, forget, isFull, item, keyOf, list, made, past, put, rebase, source, undo, undoDone, valueOf } from './people-draft.mjs';

const REPO = 'https://github.com/360-degree-parallax/debut', LIMIT = 7500;
const GROUPS = { '': ['전체', () => true], first: ['첫 팀', (r) => r.first], rest: ['그 외 등록 멤버', (r) => !r.first] };
/** 예전 말로 찾아도 어디를 보면 되는지 */
const OLD = [[/주연|주인공/, '「주연」은 작품마다 정하는 서사 비중의 「중심인물」이에요. 네 사람을 찾는다면 「첫 팀」을 골라 주세요.'], [/조연/, '「조연」은 서사 비중의 「주요 인물」이에요. 스무 명을 찾는다면 「그 외 등록 멤버」를 골라 주세요.'], [/npc/i, 'NPC는 분류로 쓰지 않아요. 「그 외 등록 멤버」에서 찾아 주세요.']];
const st = () => (ui.pp ??= { q: '', group: '', id: null, side: false, bad: {} });
const go = (more) => { Object.assign(st(), more); paint(); };
const undoSoon = (text) => toast(text, '되돌리기', () => { undo(); paint(); });
const face = (r) => (r.art ? h('img', { src: r.art, alt: '', loading: 'lazy' }) : h('i', {}, r.name[0]));

// ── 왼쪽: 명부
const words = (r) => [r.name, valueOf(r.id, 'stageName'), r.id].filter(Boolean).join(' ').toLowerCase();
const hits = () => { const q = st().q.trim().toLowerCase(); return P.rows.filter((r) => GROUPS[st().group][1](r) && (!q || words(r).includes(q))); };
function roster() {
  const box = h('div.items'), count = h('small'), touched = new Set(list().map((c) => c.id));
  const draw = () => {
    const l = hits(), tip = OLD.find(([re]) => re.test(st().q))?.[1];
    count.textContent = l.length < P.rows.length ? `${l.length} / ${P.rows.length}` : String(l.length);
    box.replaceChildren(...(tip ? [h('p.pptip', {}, tip)] : []), ...l.map((r) => h('button' + (r.id === st().id ? '.on' : ''), { 'data-id': r.id, 'aria-current': r.id === st().id ? 'true' : null, onclick: () => go({ id: r.id, open: true, bad: {} }) },
      h('span.ppface', {}, face(r)), h('span', {}, h('b', {}, r.name), h('small', {}, [r.id, r.first ? '첫 팀' : '', valueOf(r.id, 'stageName')].filter(Boolean).join(' · '))), touched.has(r.id) && h('em', {}, '고침'))),
    ...(l.length || tip ? [] : [h('p.none', {}, '찾는 사람이 없어요.')]));
  };
  const q = h('input', { type: 'search', placeholder: '이름 · 활동명 · ID', 'aria-label': '인물 찾기', value: st().q, oninput: () => { st().q = q.value; ui.scroll.pp = 0; box.scrollTop = 0; draw(); } });
  box.addEventListener('scroll', () => { ui.scroll.pp = box.scrollTop; });
  draw();
  return [h('div.list', {}, h('div.shead', {}, h('div.find', {}, icon('find'), q),
    h('div.ppgroups', { role: 'group', 'aria-label': '명부 거르기' }, Object.entries(GROUPS).map(([k, [t, ok]]) => h('button' + (st().group === k ? '.on' : ''), { 'aria-pressed': String(st().group === k), onclick: () => { ui.scroll.pp = 0; go({ group: k }); } }, t, h('small', {}, String(P.rows.filter(ok).length)))))),
  h('h2.sr', {}, '인물 ', count), box), box];
}

// ── 가운데: 고치는 칸
/** 넣어 보고, 못 넣으면 칸 아래에 까닭을 남긴다. 적던 글은 그대로 둔다 */
function set(id, field, value) {
  const why = put(id, field, value);
  if (why) st().bad[field] = { text: why, value }; else delete st().bad[field];
  if (!why && isFull()) toast('이 브라우저의 저장 칸이 꽉 찼어요. 파일로 받아 두세요.');
  paint();
}
const typed = (id, field, more = {}) => {
  const bad = st().bad[field], i = h('input', { type: 'text', 'aria-label': MEMBER[field].label, 'aria-invalid': bad ? 'true' : null, value: (bad ? bad.value : valueOf(id, field)) ?? '', maxLength: 60, autocomplete: 'off', ...more,
    onkeydown: (ev) => { if (ev.key === 'Enter' && !ev.isComposing) i.blur(); }, onchange: () => set(id, field, (more.read ?? String)(i.value.trim())) });
  return i;
};
const move = (l, a, b) => { const x = [...l], [v] = x.splice(a, 1); x.splice(b, 0, v); return x; };
/** 순서가 있는 목록: 앞으로 · 뒤로 · 빼기 · 더하기 */
function rows(id, field) {
  const l = valueOf(id, field), name = MEMBER[field].label, more = (st().bad[field]?.add ?? '');
  const add = h('input', { type: 'text', 'aria-label': `${name} 더하기`, placeholder: '더할 말', value: more, maxLength: 60, onkeydown: (ev) => { if (ev.key === 'Enter' && !ev.isComposing) push(); } });
  const push = () => { const v = add.value.trim(); if (!v) return add.focus(); set(id, field, [...l, v]); if (st().bad[field]) st().bad[field].add = v; };
  return h('div.pplist', {}, h('ol', {}, l.map((v, i) => h('li', {}, h('span', {}, v),
    iconBtn('up', `${v} 앞으로`, () => set(id, field, move(l, i, i - 1)), 'ib', { disabled: !i }), iconBtn('dn', `${v} 뒤로`, () => set(id, field, move(l, i, i + 1)), 'ib', { disabled: i === l.length - 1 }),
    iconBtn('x', `${v} 빼기`, () => (l.length > 1 ? set(id, field, l.filter((_, j) => j !== i)) : toast('하나는 있어야 해요. 다른 말을 먼저 더해 주세요.')), 'ib')))),
  h('div.ppadd', {}, add, h('button.btn.soft', { onclick: push }, icon('plus'), '더하기')));
}
/** 정해진 낱말에서 고르는 목록. 더하기만 고르기로 바뀐다 */
function tags(id, field) {
  const l = valueOf(id, field), other = valueOf(id, field === 'likes' ? 'dislikes' : 'likes') ?? [], name = MEMBER[field].label, left = P.words.filter((w) => !l.includes(w) && !other.includes(w));
  const box = rows(id, field), pick = h('select', { 'aria-label': `${name} 더하기`, onchange: () => pick.value && set(id, field, [...l, pick.value]) }, h('option', { value: '' }, '낱말 더하기'), left.map((w) => h('option', { value: w }, w)));
  $('.ppadd', box).replaceChildren(pick);
  return box;
}
/** 정해진 값에서 고르기 */
const choose = (label, now, words, pick) => { const s = h('select', { 'aria-label': label, onchange: () => pick(s.value) }, words.map(([v, t]) => h('option', { value: v, selected: v === String(now) }, t))); return s; };
/** 할 줄 아는 말: 순서가 있고, 하나도 없으면 「적지 않음」 */
function langs(id, field) {
  const l = valueOf(id, field) ?? [], left = Object.entries(LANGUAGES).filter(([k]) => !l.includes(k)), save = (x) => set(id, field, x.length ? x : null);
  return h('div.pplist', {}, h('ol', {}, l.map((v, i) => h('li', {}, h('span', {}, LANGUAGES[v]), iconBtn('up', `${LANGUAGES[v]} 앞으로`, () => save(move(l, i, i - 1)), 'ib', { disabled: !i }), iconBtn('x', `${LANGUAGES[v]} 빼기`, () => save(l.filter((x) => x !== v)), 'ib')))),
    left.length > 0 && h('div.ppadd', {}, choose('할 줄 아는 말 더하기', '', [['', l.length ? '말 더하기' : '적지 않음 · 말 더하기'], ...left], (v) => v && save([...l, v]))));
}
/** 두 칸짜리 콘셉트. 한 칸을 고치면 다른 칸은 그대로 둔다 */
function duo(id, field) {
  const bad = st().bad[field], l = bad?.value ?? valueOf(id, field) ?? ['', ''];
  return h('div.pppair', {}, ['방송 이미지', '회사 포지션'].map((t, i) => { const x = h('input', { type: 'text', 'aria-label': `콘셉트 · ${t}`, value: l[i] ?? '', maxLength: 20, onkeydown: (ev) => { if (ev.key === 'Enter' && !ev.isComposing) x.blur(); }, onchange: () => set(id, field, l.map((v, j) => (j === i ? x.value.trim() : v))) }); return h('label', {}, h('small', {}, t), x); }));
}
const ability = (id, field) => { const v = valueOf(id, field); return h('div.pppair', {}, Object.entries(SEEDS_OF).map(([k, t]) => h('label', {}, h('small', {}, t), choose(`잠재력 · ${t}`, v[k], [1, 2, 3, 4, 5].map((n) => [String(n), String(n)]), (n) => set(id, field, { ...v, [k]: +n }))))); };
function control(id, field) {
  const t = MEMBER[field].type;
  if (t === 'number') return h('div.ppname', {}, typed(id, field, { inputMode: 'numeric', maxLength: 3, placeholder: '정하지 않음', read: (v) => (v === '' ? null : /^\d+$/.test(v) ? +v : v) }), h('span.muted', {}, MEMBER[field].unit));
  if (t === 'none') return typed(id, field, { placeholder: '정하지 않음', read: (v) => v || null });
  if (t === 'code') return typed(id, field, { maxLength: 2, read: (v) => v.toUpperCase() });
  if (t === 'pick') return choose(MEMBER[field].label, valueOf(id, field), MEMBER[field].words.map((w) => [w, w]), (v) => set(id, field, v));
  if (t === 'langs') return langs(id, field);
  if (t === 'pair') return duo(id, field);
  if (t === 'seed') return ability(id, field);
  if (t === 'list') return rows(id, field);
  if (t === 'words') return tags(id, field);
  if (t === 'day') return typed(id, field, { placeholder: 'MM-DD', inputMode: 'numeric', maxLength: 5 });
  if (t !== 'name') return typed(id, field);
  const none = valueOf(id, field) === null && !st().naming;
  return h('div.ppname', {}, none ? h('span.muted', {}, '정하지 않음 · 본명으로 활동') : typed(id, field),
    none ? h('button.btn.soft', { onclick: () => { go({ naming: true }); $(`[data-field=${field}] input`)?.focus(); } }, '활동명 정하기') : h('button.btn.soft', { onclick: () => { st().naming = false; set(id, field, null); } }, '활동명 없애기'));
}
function field(r, k) {
  const f = MEMBER[k], c = item(r.id, k), bad = st().bad[k];
  if (!(k in r.values)) return h('div.ppfield', { 'data-field': k }, h('label', {}, f.label), h('div', {}, h('p.muted', {}, '원본에 이 칸이 없어서 고칠 수 없어요.')));
  const lock = r.locks[k];
  if (lock) return h('div.ppfield.lock', { 'data-field': k, role: 'group', 'aria-label': f.label }, h('label', {}, f.label), h('div', {}, h('p.ppfix', {}, show(valueOf(r.id, k))),
    'only' in lock && !same(valueOf(r.id, k), lock.only) && h('button.btn.soft', { onclick: () => set(r.id, k, lock.only) }, `바이블 값 ${show(lock.only)} 쓰기`),
    c && h('button.btn.soft', { onclick: () => { drop([keyOf(r.id, k)]); paint(); } }, '원래대로'), h('p.ppuse', {}, lock.text)));
  return h('div.ppfield' + (c ? '.chg' : '') + (bad ? '.bad' : ''), { 'data-field': k, role: 'group', 'aria-label': f.label }, h('label', {}, f.label, c && h('small', {}, '고침')),
    h('div', {}, control(r.id, k),
      bad && h('p.pperr', { role: 'alert' }, bad.text, h('button', { onclick: () => { delete st().bad[k]; paint(); } }, '적던 것 지우기')),
      c && h('p.ppwas', {}, `원래 ${show(c.before)}`, h('button', { 'aria-label': `${f.label} 원래대로`, onclick: () => { delete st().bad[k]; drop([keyOf(r.id, k)]); paint(); } }, '원래대로')),
      r.bible?.[k] && h('p.ppbible', {}, `캐릭터 바이블에는 「${show(r.bible[k])}」로 적혀 있어요. 게임은 이 화면의 값을 써요.`),
      h('p.ppuse', {}, f.used)));
}
const keysOf = (seeds) => Object.keys(MEMBER).filter((k) => (MEMBER[k].file === SEEDS) === seeds);
function editor(r) {
  const n = list().filter((c) => c.id === r.id).length;
  return h('section.ppmain', { tabIndex: -1 }, h('div.pphead', {}, h('button.btn.soft.ppback', { onclick: () => go({ open: false }) }, icon('back'), '명부'),
    h('span.ppface.big', {}, face(r)), h('div', {}, h('h2', {}, r.name), h('small', {}, [r.id, r.first ? '첫 팀' : '그 외 등록 멤버', n && `고친 칸 ${n}`].filter(Boolean).join(' · '))),
    r.first && h('button.btn.line', { onclick: () => openItem('멤버', r.id) }, '설정과 이벤트 보기', icon('next'))),
  h('div.ppscroll', {}, h('h3', {}, '공통 프로필', h('small', {}, `원본 game/data/roster-profile.json · ${r.id}`)), keysOf(false).map((k) => field(r, k)),
    h('h3', {}, '이름과 능력', h('small', {}, `원본 game/data/roster-seeds.json · ${r.id}`)), keysOf(true).map((k) => field(r, k))));
}

// ── 오른쪽: 변경 전후
const STATE = { git: 'GitHub 제출 화면을 열었어요', file: '파일 생성됨' };
function side() {
  const l = list(), fin = finished(), who = (id) => ROW.get(id).name;
  const row = (c) => h('div.ppchange' + (c.clash ? '.clash' : ''), { 'data-key': c.key }, h('button.ppto', { onclick: () => go({ id: c.id, open: true, side: false, bad: {} }) }, h('b', {}, `${who(c.id)} · ${MEMBER[c.field].label}`), c.made && !c.clash && h('small', {}, STATE[c.made])),
    c.clash ? h('dl', {}, h('dt', {}, '원래 값'), h('dd', {}, show(c.before)), h('dt', {}, '지금 원본'), h('dd', {}, show(c.now)), h('dt', {}, '내 값'), h('dd', {}, show(c.after))) : h('p', {}, h('s', {}, show(c.before)), ' → ', h('b', {}, show(c.after))),
    c.clash && h('p.pperr', {}, '그사이 원본이 바뀌었어요. 어느 값을 쓸지 골라 주세요.'),
    h('div.acts', {}, c.clash && h('button.btn.soft', { onclick: () => { rebase(c.key); paint(); } }, '내 값 쓰기'), h('button.btn.soft', { onclick: () => { drop([c.key]); paint(); undoSoon('변경을 취소했어요.'); } }, c.clash ? '지금 원본 쓰기' : '이 변경 취소')));
  return h('aside.ppside', { 'aria-label': '변경 검토' }, h('div.ppsh', {}, h('h3', {}, `변경 ${l.length}`), h('button.ib.ppclose', { 'aria-label': '변경 검토 닫기', onclick: () => go({ side: false }) }, icon('x'))),
    h('div.ppscroll', {}, l.length ? l.map(row) : h('p.none', {}, '고친 것이 없어요. 칸을 고치면 이 기기에 저절로 저장돼요.'),
      l.length > 0 && h('p.ppuse', {}, '파일을 만들어도 게임은 아직 그대로예요. 저장소에 반영하고 다시 빌드한 이벤트 맵에서 같은 값이 읽히면 「반영 확인」으로 바뀌어요.'),
      fin.length > 0 && [h('h3', {}, `반영 확인 ${fin.length}`), fin.map((c) => h('div.ppchange.done', { 'data-key': c.key }, h('b', {}, `${who(c.id)} · ${MEMBER[c.field].label}`), h('p', {}, h('s', {}, show(c.before)), ' → ', h('b', {}, show(c.after))),
        h('div.acts', {}, h('button.btn.soft', { onclick: () => { const why = undoDone(c.key); if (why) toast(why); paint(); } }, '되돌리는 변경 만들기'), h('button.btn.soft', { onclick: () => { forget(c.key); paint(); } }, '확인했어요'))))]));
}

// ── 아래 줄
const stamp = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };
const fileName = (l) => `${stamp()}-인물-${ROW.get(l[0].id).name}${new Set(l.map((c) => c.id)).size > 1 ? '-외' : ''}.json`;
/** 만들기 전에 막을 것: 충돌, 아직 못 넣은 칸 */
function stop(l) {
  if (l.some((c) => c.clash)) { go({ side: true }); toast('원본이 바뀐 칸이 있어요. 어느 값을 쓸지 먼저 골라 주세요.'); return true; }
  const bad = Object.keys(st().bad)[0]; if (bad) { toast(`${MEMBER[bad].label} 칸을 먼저 고쳐 주세요.`); $(`[data-field=${bad}] :is(input,select)`)?.focus(); return true; }
  return false;
}
function download() {
  const l = list(); if (stop(l)) return;
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(bundle(), null, 2) + '\n'], { type: 'application/json' })), download: fileName(l) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  made('file'); paint(); toast('파일을 만들었어요. 저장소에 반영하기 전까지 게임은 그대로예요.');
}
/** GitHub의 새 파일 화면에 담아 연다. 길면 복사해 두고 붙여 넣는다 */
function submit() {
  const l = list(); if (stop(l)) return;
  const text = JSON.stringify(bundle()), head = `${REPO}/new/${DATA.branch ?? 'main'}/04-scenario/character-inbox?filename=${encodeURIComponent(fileName(l))}`, url = head + '&value=' + encodeURIComponent(text), long = url.length > LIMIT;
  if (long) navigator.clipboard?.writeText(text).catch(() => toast('복사하지 못했어요. 「파일 만들기」로 받아 주세요.'));
  window.open(long ? head : url, '_blank', 'noopener'); made('git'); paint();
  toast(long ? '내용을 복사했어요. 열린 화면에 붙여 넣고 새 가지로 PR을 만들어 주세요.' : '열린 화면에서 새 가지로 저장하고 PR을 만들어 주세요.');
}
function foot() {
  const l = list(), n = l.length, off = !n;
  return h('footer.ppfoot', {}, h('b', { role: 'status' }, n ? `변경 ${comma(n)}` : '변경 없음'), h('span.ppsaved', {}, isFull() ? '저장하지 못했어요' : n ? '이 기기에 저장됨' : ''),
    h('button.btn.line', { disabled: !past.length, onclick: () => { st().bad = {}; undo(); paint(); } }, icon('undo'), '되돌리기'),
    h('button.btn.line', { disabled: off, onclick: () => { const keys = l.map((c) => c.key); st().bad = {}; drop(keys); paint(); undoSoon('초안을 모두 지웠어요.'); } }, '모두 취소'),
    h('button.btn.line.ppreview', { 'aria-expanded': String(!!st().side), onclick: () => go({ side: !st().side }) }, '변경 검토'),
    h('button.btn.line', { disabled: off, onclick: download }, icon('down'), '파일 만들기'), h('button.btn.main', { disabled: off, onclick: submit }, 'GitHub에 올리기'));
}

/** 데이터베이스의 「인물 명부」. root = 탭 아래 칸 */
function peopleScreen(root) {
  const s = st(); if (!isObj(s.bad)) s.bad = {};
  if (ROW.has(ui.dbItem) && ui.dbReveal) Object.assign(s, { id: ui.dbItem, open: true });
  if (!ROW.has(s.id)) s.id = P.rows[0].id;
  if (s.id !== s.was) { s.was = s.id; s.naming = false; s.bad = {}; ui.scroll.ppm = 0; }
  ui.dbReveal = false; ui.dbItem = s.id;
  const [left, box] = roster(), y = ui.scroll.pps ?? 0;
  root.classList.remove('show');
  root.replaceChildren(h('div.ppcols' + (s.open ? '.pp-open' : '') + (s.side ? '.pp-side' : ''), {}, left, editor(ROW.get(s.id)), side()), foot());
  box.scrollTop = ui.scroll.pp ?? 0;
  const main = $('.ppmain .ppscroll', root), aside = $('.ppside .ppscroll', root);
  main.scrollTop = ui.scroll.ppm ?? 0; aside.scrollTop = y;
  main.addEventListener('scroll', () => { ui.scroll.ppm = main.scrollTop; }); aside.addEventListener('scroll', () => { ui.scroll.pps = aside.scrollTop; });
}
/** 이 화면에서 누른 Ctrl+Z는 인물 변경을 되돌린다. 처리했으면 true(이벤트 변경을 모르게 되돌리지 않는다) */
function undoKey(back) { if (ui.page !== '데이터베이스' || ui.db !== '인물 명부') return false; if (back && past.length) { st().bad = {}; undo(); paint(); } return true; }
follow(() => { if (ui.page === '데이터베이스' && ui.db === '인물 명부') paint(); });

export { bundle, list as peopleChanges, peopleScreen, source, undoKey };
