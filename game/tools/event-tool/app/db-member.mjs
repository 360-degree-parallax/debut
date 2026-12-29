import { reachTable } from './reach.mjs';
// 데이터베이스 「멤버」: 큰 처음 옷 그림 + 「설정」(보기만) / 「이벤트와 이어진 값」(바로 고침).
// 설정 글은 build가 원본에서 읽어 온 것(member-data.mjs). 셈 · 돌아오기는 지표 화면(db-stat.mjs)의 것을 그대로 쓴다.
import { chName } from './time.mjs';
import { $, comma, h, icon, toast, uniq } from './dom.mjs';
import { DATA, MEMBERS, optsOf } from './data.mjs';
import { editable, resetValue, setValue } from './edit.mjs';
import { DB, ui } from './state.mjs';
import { lf } from './list-data.mjs';
import { STAT, readable, startOf } from './text.mjs';
import { EV } from './model.mjs';
import { numIn, sel } from './form.mjs';
import { entries, entry, passes } from './entries.mjs';
import { placeBadge } from './badge.mjs';
import { gap, tone } from './db-count.mjs';
import { weeksOf } from './stats.mjs';
import { counts, jump, needText } from './db-stat.mjs';
import { limit, openItem, putStart } from './database.mjs';
import { paint } from './frame.mjs';
import { CAST, castList, portrait, relScreen, typePick, typesOn } from './db-rel.mjs';

/** 필요한 값 · 바뀌는 양의 글(보기만) */
function valueText(r, how) {
  if (how === 'see') return !r.need ? '' : r.need.n === null || r.need.n === undefined ? `${r.need.op}음` : `${r.need.n} ${r.need.op}`;
  return r.delta === null || r.delta === undefined ? (r.dir === 'down' ? '↓' : r.dir === 'up' ? '↑' : '') : r.delta ? plus(r.delta) : '±0';
}
const BARS = ['chemi', 'rapport', 'guard', 'vocal', 'dance', 'rap', 'stage'];
const PAGE = 30;
const plus = (n) => (n > 0 ? `+${n}` : `−${-n}`);
const go = (more) => { Object.assign(ui, more); paint(); };
const eventCount = (id) => entries().filter((e) => passes(e, { who: id }, '')).length;
const memberStats = () => [...STAT.values()].filter((s) => s.who === 'member' && !s.cond);
/** 조건에서만 읽는 레벨과 경험치 */
const levelStats = () => [...STAT.values()].filter((s) => s.who === 'member' && s.cond);

/** 탭 줄 오른쪽의 네 얼굴. 탭 줄은 그릴 때마다 새로 만들어진다 */
function faces(tabs, m) {
  const to = (id) => go({ dbItem: id, mbStat: null, mbDraft: null, mbEx: 0 });
  tabs?.append(h('div.items.mbfaces', { role: 'group', 'aria-label': '멤버' }, MEMBERS.map((x) => h('button' + (x.id === m.id ? '.on' : ''), { 'aria-pressed': String(x.id === m.id), 'aria-label': x.name, onclick: () => to(x.id) },
    x.about.art.face && h('img', { src: x.about.art.face, alt: '' }), h('b', {}, x.name)))),
    h('div.mbwho', {}, sel('멤버 고르기', m.id, [{ group: '첫 팀', list: CAST.filter((x) => x.first).map((x) => [x.id, x.name]) }, { group: '그 밖의 플레이어블', list: CAST.filter((x) => !x.first).map((x) => [x.id, x.name]) }], to)));
}

/** 그림. 고른 것 하나만 불러온다 */
function art(m) {
  const a = m.about.art, wears = [['base', DATA.outfits.base, a.base], a.home.length && ['home', `${DATA.outfits.home} · 표정 ${a.home.length}`, a.home], a.first && ['first', '첫 원화', a.first]].filter(Boolean);
  const wear = wears.some(([k]) => k === ui.mbWear) ? ui.mbWear : 'base', ex = a.home[ui.mbEx] ? ui.mbEx : 0;
  const file = wear === 'home' ? a.home[ex][1] : wear === 'first' ? a.first : a.base;
  return h('aside.mbart', {},
    h('div.seg', { role: 'group', 'aria-label': '그림' }, wears.map(([k, t]) => h('button' + (k === wear ? '.on' : ''), { 'aria-pressed': String(k === wear), onclick: () => go({ mbWear: k }) }, t))),
    wear === 'home' && h('div.mbex', { role: 'group', 'aria-label': '표정' }, a.home.map(([name], i) => h('button' + (i === ex ? '.on' : ''), { 'aria-pressed': String(i === ex), onclick: () => go({ mbEx: i }) }, name))),
    h('img.mbstand' + (wear === 'base' ? '' : '.pix'), { src: file, alt: `${m.name} ${wears.find(([k]) => k === wear)[1]}`, draggable: false }));
}

// ── 레벨
const won = (n) => comma(n) + '원';
/** 고유 경력 보정: 영입할 때 시작 레벨에만 쓰는 그 사람의 고정 값. 판마다 달라지는 레벨과 따로 적는다 */
function careerRows(id) {
  const c = DATA.career[id]; if (!c) return [['경력 보정', '0%']];
  return [['경력 보정', `${c.pct ? plus(c.pct) : 0}% · 영입할 때 시작 레벨에만 더해요`], ['계약금', c.fee.map(won).join(' 또는 ')]];
}
const levelRows = (m) => [...(m ? [['새 게임', levelStats().map((s) => `${s.name} ${s.init}`).join(' · ')]] : []), ['플레이 중', '판마다 달라요. 이벤트 조건에서 읽기만 하고 여기서는 못 바꿔요.']];

// ── 설정(보기만)
const block = (title, from, rows, cls = '') => h('section' + cls, {}, h('h4', {}, title, h('small', {}, from)), h('dl', {}, rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])));
function settings(m) {
  const a = m.about, join = (l) => l?.join(' · ');
  return [h('p.mbone', {}, a.one), h('div.mbcols', {},
    h('div', {},
      block('기본', '게임 프로필', [['좋아함', join(a.likes)], ['싫어함', join(a.dislikes)], ['취미', join(a.hobbies)], ['특기', a.specialty]]),
      block('이력', '캐릭터 바이블', [['가족', a.family], ['연습', a.training], ['합류', a.path], ['경연', a.survival]]),
      block('경력', '영입 규칙', careerRows(m.id)), block('레벨', '판마다 달라요', levelRows(m)),
      a.dream && h('section', {}, h('h4', {}, '첫 꿈과 지금', h('small', {}, '캐릭터 바이블')), h('p', {}, a.dream))),
    h('div', {},
      block('말투 · 호칭', '말투 · 캐릭터 바이블', [['버릇', a.habit], ['LINK', a.link], ['칭찬 받으면', a.praise],
        ['매니저를', `처음 ${a.manager?.first} → 가까우면 ${a.manager?.close}`], ...(a.calls ?? []).map(([who, say]) => [`${who}에게`, say]), ['남에게', `매니저 = ${a.manager?.others}`]], '.mbwide'),
      block('성격', '캐릭터 바이블', (a.traits ?? []).map(([k, v]) => [k.replace('적 매력', '').replace(' 매력', '').replace('핵심 ', ''), v])),
      block('관계', '캐릭터 바이블', a.pairs ?? [])))];
}

// ── 이벤트와 이어진 값
const rowsFor = (id, stat) => { const box = counts().get(stat) ?? { see: [], up: [] }; const own_ = (l) => l.filter((r) => r.who?.includes(id)); return { see: own_(box.see), up: own_(box.up), daySee: box.see.filter((r) => r.day), dayUp: box.up.filter((r) => r.day) }; };
/** 처음 값만으로 맞는 조건인가를 이벤트마다. 두 사람 합 · 숫자가 없는 것은 뺀다 */
function met(see, value) {
  const out = new Map();
  for (const r of see) { if (r.sum) continue; const n = gap(r.need, value); if (n !== null) out.set(r.id, (out.get(r.id) ?? true) && n === 0); }
  return out;
}
function effect(see, was, now) {
  const a = met(see, was), b = met(see, now); let open = 0, shut = 0;
  for (const [id, ok] of b) { if (ok && !a.get(id)) open++; if (!ok && a.get(id)) shut++; }
  return { open, shut };
}
const draftFor = (m, s) => (ui.mbDraft?.who === m.id && ui.mbDraft.stat === s.id && ui.mbDraft.v !== startOf(s.id, m.id) ? ui.mbDraft.v : null);
function startCell(m, s) {
  const now = startOf(s.id, m.id), v = draftFor(m, s) ?? now, label = `${m.name} ${s.name} 처음 값`;
  const set = (x) => go({ mbDraft: { who: m.id, stat: s.id, v: limit(s, Math.round(x)) }, mbStat: s.id });
  if (s.type === 'flag') return h('div.mbstep', {}, sel(label, v ? '1' : '0', [['0', '꺼짐'], ['1', '켜짐']], (x) => set(+x)));
  return h('div.mbstep' + (v !== now ? '.chg' : ''), {}, h('button', { 'aria-label': `${label} 1 내리기`, disabled: v <= (s.min ?? -Infinity), onclick: () => set(v - 1) }, '−'),
    numIn(label, v, set, { min: s.min, max: s.max }), h('button', { 'aria-label': `${label} 1 올리기`, disabled: v >= (s.max ?? Infinity), onclick: () => set(v + 1) }, '＋'));
}
/** 저장 전에 무엇이 달라지는지 */
function preview(m, s, see) {
  const v = draftFor(m, s); if (v === null) return false;
  const was = startOf(s.id, m.id), { open, shut } = effect(see, was, v);
  return h('div.mbpre', { role: 'status' }, h('span', {}, h('b', {}, `${was} → ${v}`), ` · 새로 열리는 이벤트 ${comma(open)} · 막히는 이벤트 ${comma(shut)}`,
    h('small', {}, '처음 값에서 이 지표 조건만 따진 수예요. 새로 시작하는 게임에만 적용되고, 하던 저장은 그대로예요. 변경을 반영해 배포할 때 96판을 다시 돌려 난이도 기준을 갱신해요.')),
    h('button.btn.soft', { onclick: () => go({ mbDraft: null }) }, '그만두기'), h('button.btn.main', { onclick: () => { ui.mbDraft = null; putStart(m.id, s.id, v); } }, '저장'));
}
const back = (m) => ({ db: '멤버', member: m.id, label: m.name });
const tags = (id) => [h('span.dbtag', { 'data-ch': entry(id)?.ch ?? '본편' }, chName(entry(id)?.ch ?? '본편')), EV.has(id) && placeBadge(EV.get(id))];
/** 이 줄의 값을 edit.mjs에 묻는다. 무엇을 고칠 수 있는지는 거기서만 정하고, 여기는 받은 칸(fields)을 그릴 뿐 */
function ask(s, r, how) {
  const beat = r.place.beat, ans = r.place.kind === 'answer' ? r.place.ans : '';
  const o = ans && EV.has(r.id) ? optsOf(EV.get(r.id)).find((x) => x.id === ans && (!beat || x.beat === beat)) : undefined;
  let i = how === 'see' ? 'cond' : o?.fx?.indexOf(r.text);
  // 툴에서 더한 값은 [...fx, ...more] 차례의 뒤쪽
  if (how === 'up' && !(i >= 0)) { const j = o?.more?.findIndex((f) => f.stat === s.id && typeof f.a === 'number' && (f.op === '-' ? -f.a : f.a) === r.delta) ?? -1; i = j >= 0 ? (o.fx?.length ?? 0) + j : undefined; }
  const e = editable(r.id, o?.beat ?? beat, ans, i);
  const mine = e.mode === 'edit' ? (e.fields ?? []).filter((f) => f.stat === s.id) : [];
  const same = mine.filter((f) => how === 'see' ? f.value === r.need?.n : f.value === r.delta);
  const who = (f) => (f.who === 'all' ? r.who?.length === MEMBERS.length : /^T\d+$/.test(f.who) ? r.who?.length === 1 && r.who[0] === f.who : true);
  return { why: e.why, field: same.find(who) ?? same[0] ?? (mine.length === 1 ? mine[0] : undefined) };
}
const signText = (n) => (n ? plus(n) : '±0');
const toneClass = (s, n) => { const t = tone(s.id, n < 0 ? 'down' : 'up'); return t > 0 ? '.good' : t < 0 ? '.bad' : ''; };
/** 고친 뒤 처음 값만으로 새로 맞거나 안 맞게 되는 이벤트 수 */
const needEffect = (s, see, r, n, start) => {
  const next = see.map((x) => (x === r ? { ...x, need: { ...x.need, n } } : x)), a = met(see, start), b = met(next, start); let open = 0, shut = 0;
  for (const [id, ok] of b) { if (ok && !a.get(id)) open++; if (!ok && a.get(id)) shut++; }
  return { open, shut };
};
/** 값 한 칸. edit.mjs가 칸을 주면 입력(원래 값 · 원래대로), 아니면 누르면 까닭이 나오는 글. 색은 지표 화면과 같은 좋아짐 · 나빠짐 */
function value(m, s, r, how, see) {
  const { why, field: f } = ask(s, r, how);
  if (!f) {
    const text = valueText(r, how), cls = how === 'up' ? toneClass(s, r.dir === 'down' ? -1 : 1) : '';
    return text ? h('button.mbfix' + cls, { 'aria-label': `${text}. 못 고치는 까닭`, onclick: () => toast(why || '이 값은 아직 여기서 못 고쳐요.') }, text) : null;
  }
  const title = EV.get(r.id)?.title ?? '', label = `${title} ${how === 'see' ? '필요한 값' : '바뀌는 양'}`, show = how === 'up' ? signText : String;
  const draft = how === 'see' && ui.mbNeed?.key === f.key && ui.mbNeed.v !== f.value ? ui.mbNeed.v : null;
  const save = (n) => { const bad = setValue(f.key, n); if (bad) toast(bad); return !bad; };
  const input = numIn(label, draft ?? f.value, (n) => {
    if (how === 'see') { if (n < (s.min ?? f.min) || n > (s.max ?? f.max)) { input.value = f.value; return toast(`${s.min ?? f.min}~${s.max ?? f.max} 안의 숫자로 적어 주세요.`); } return go({ mbNeed: { key: f.key, v: n } }); }
    if (!save(n)) input.value = f.value;
  });
  const fx = draft !== null && needEffect(s, see, r, draft, startOf(s.id, m.id));
  return h('div.mbamt' + (how === 'up' ? toneClass(s, f.value) : ''), {},
    h('label', {}, input, how === 'see' && h('span', {}, r.need.op)),
    f.value !== f.orig && h('div.mborig', {}, h('small', {}, `원래 ${show(f.orig)} → ${show(f.value)}`), h('button', { 'aria-label': `${label} 원래대로`, onclick: () => resetValue(f.key) }, '원래대로')),
    fx && h('div.mborig', { role: 'status' }, h('small', {}, `새로 열리는 ${comma(fx.open)} · 막히는 ${comma(fx.shut)}`),
      h('button', { onclick: () => go({ mbNeed: null }) }, '그만두기'), h('button.go', { onclick: () => { ui.mbNeed = null; if (!save(draft)) paint(); } }, '저장')));
}
const weekText = (id) => { const w = entry(id) ? weeksOf(entry(id)) : []; return w.length ? `${w[0]}주${w.length > 1 ? '~' : ''}` : '주 없음'; };
const whatText = (m, s, r, how, day) => (how === 'see' ? [r.need ? '' : r.text, day ? '' : needText(s, r, m.id)].filter(Boolean).join(' · ')
  : r.place.kind === 'set' ? '지표 바꾸기' : r.place.kind === 'end' ? '다 보면' : `“${readable(r.place.label ?? '') || '빈 답'}”`);
/** 이벤트 하나. 같은 이벤트의 여러 줄(답 · 조건)은 이름 아래에 묶는다 */
function useGroup(m, s, id, l, how, day, see) {
  const many = l.length > 1;
  const head = h('button.mbgo', { onclick: () => jump(s, l[0], back(m)) }, h('b', {}, EV.get(id)?.title ?? '지운 이벤트'),
    h('small', {}, tags(id), h('span', {}, weekText(id)), day && h('span', {}, '그날의 멤버'), !many && h('span', {}, whatText(m, s, l[0], how, day))));
  return h('div.mbuse' + (many ? '.many' : ''), { 'data-id': id }, h('div.mbtop', {}, head, !many && value(m, s, l[0], how, see)),
    many && l.map((r) => h('div.mbsub', {}, h('button.mbgo', { onclick: () => jump(s, r, back(m)) }, h('small', {}, whatText(m, s, r, how, day) || r.text)), value(m, s, r, how, see))));
}
function useList(m, s, l, how, day) {
  const by = new Map(); for (const r of l) (by.get(r.id) ?? by.set(r.id, []).get(r.id)).push(r);
  const key = `${s.id}.${how}${day ? '.day' : ''}`, shown = PAGE * ((ui.mbMore?.[key] ?? 0) + 1);
  return [[...by].slice(0, shown).map(([id, rows]) => useGroup(m, s, id, rows, how, day, l)), by.size > shown && h('button.btn.soft.mbmore', { onclick: () => go({ mbMore: { ...ui.mbMore, [key]: (ui.mbMore?.[key] ?? 0) + 1 } }) }, `이벤트 ${comma(by.size - shown)}개 더 보기`), !l.length && !day && h('p.mbnone', {}, '없어요.')];
}
function opened(m, s, x) {
  const sorted = [...x.see].sort((a, b) => (b.need?.n ?? -1) - (a.need?.n ?? -1));
  return h('div.mbopen', {}, reachTable(m.id, s.id),
    h('div', {}, h('h5', {}, `보는 이벤트 · 필요한 값`), useList(m, s, sorted, 'see')),
    !s.cond && h('div', {}, h('h5', {}, `바꾸는 이벤트 · 어느 답에서 얼마`), useList(m, s, x.up, 'up')),
    (x.daySee.length > 0 || x.dayUp.length > 0) && h('details.mbday', { open: !!ui.mbDay, ontoggle: (ev) => { if (ev.target.open !== !!ui.mbDay) go({ mbDay: ev.target.open }); } },
      h('summary', {}, `그날의 멤버 · 보는 곳 ${comma(x.daySee.length)} · 바꾸는 곳 ${comma(x.dayUp.length)} (이름이 없어 위의 수에 넣지 않았어요)`),
      ui.mbDay && h('div.mbopen', {}, h('div', {}, useList(m, s, x.daySee, 'see', true)), h('div', {}, useList(m, s, x.dayUp, 'up', true)))));
}
function values(m) {
  const n = (l) => comma(uniq(l.map((r) => r.id)).length);
  const levels = levelStats().map((s) => {
    const x = rowsFor(m.id, s.id), on = ui.mbStat === s.id;
    return h('div.mbrow' + (on ? '.on' : ''), { 'data-stat': s.id }, h('div.mbline', {},
      h('button.mbname', { 'aria-expanded': String(on), onclick: () => go({ mbStat: on ? null : s.id, mbDay: false }) }, h('b', {}, s.name), h('span', {}, `보는 이벤트 ${n(x.see)}`), h('span', {}, '조건에서 읽기만'), icon(on ? 'chev' : 'next')),
      h('span.mbread', { 'aria-label': `${m.name} ${s.name} 새 게임 ${s.init}` }, h('small', {}, '새 게임'), h('b', {}, String(s.init)))), on && opened(m, s, x));
  });
  return [h('p.mbhint', {}, '처음 값은 새 게임부터 적용돼요.'),
    ...memberStats().map((s) => {
      const x = rowsFor(m.id, s.id), on = ui.mbStat === s.id;
      return h('div.mbrow' + (on ? '.on' : ''), { 'data-stat': s.id }, h('div.mbline', {},
        h('button.mbname', { 'aria-expanded': String(on), onclick: () => go({ mbStat: on ? null : s.id, mbDay: false }) }, h('b', {}, s.name), h('span', {}, `보는 이벤트 ${n(x.see)}`), h('span', {}, `바꾸는 이벤트 ${n(x.up)}`), icon(on ? 'chev' : 'next')),
        startCell(m, s)), preview(m, s, x.see), on && opened(m, s, x));
    }), levels];
}

// ── 아래 줄
function bars(m, val) {
  const events = () => { ui.q = ''; lf().old = true; /* 단추의 수는 옛 저장까지 센 것 */ Object.assign(ui, { page: '이벤트', view: 'list', f: { how: '', place: '', ch: '', who: m.id, edit: false }, peek: null, detail: false }); ui.picks.clear(); paint(); };
  const all = () => { const stat = ui.mbStat ?? 'rapport'; ui.dbSel = { ...ui.dbSel, 멤버: m.id }; ui.dbf = { ...ui.dbf, who: m.id, dir: '', place: '', week: '', amount: '', need: '' }; openItem('지표', stat); };
  return h('footer.mbfoot', {}, !val && BARS.filter((id) => STAT.has(id)).map((id) => {
    const s = STAT.get(id), v = startOf(id, m.id);
    return h('button.mbbar', { 'data-stat': id, 'aria-label': `${s.name} ${v}. 이어진 이벤트 펼치기`, onclick: () => { ui.scroll.mbTo = id; go({ mbView: 'val', mbStat: id }); } },
      h('span', {}, s.name, h('b', {}, String(v))), h('i', {}, h('u', { style: `width:${(100 * (v - s.min)) / Math.max(1, s.max - s.min)}%` })));
  }), h('button.btn.line.mball', { onclick: all }, '지표에서 모두 보기'), h('button.btn.main', { onclick: events }, `${m.name} 이벤트 ${comma(eventCount(m.id))}`, icon('next')));
}

/** 첫 팀이 아닌 인물의 설정: 게임 프로필에 있는 것만 */
const brief = (m) => h('div.mbcols', {}, h('div', {}, block('기본', '게임 프로필', [['고향', m.hometown], ['나이', m.age ? `${m.age}세` : '아직 정하지 않았어요'], ['좋아함', m.likes?.join(' · ')], ['싫어함', m.dislikes?.join(' · ')], ['취미', m.hobbies?.join(' · ')], ['특기', m.specialty]].filter(([, v]) => v))),
  h('div', {}, block('경력', '영입 규칙', careerRows(m.id)), block('레벨', '판마다 달라요', levelRows())));
/** 24명 목록과 그 사람의 관계. 첫 팀이 아니면 설정도 여기서 본다 */
function relation(root, m) {
  faces($(':scope > .dbtabs', root.parentElement), m);
  const rel = m.first || ui.mbView !== 'set', key = `${m.id}.rel.${rel ? ui.relView ?? '' : 'set'}`, at = $('.cast', root)?.scrollTop ?? ui.scroll.cast ?? 0;
  const view = (k, t) => h('button' + ((rel ? 'rel' : 'set') === k ? '.on' : ''), { 'aria-pressed': String((rel ? 'rel' : 'set') === k), onclick: () => go({ mbView: k }) }, t);
  const scroll = h('div.mbscroll', { onscroll: () => { ui.scroll.mb = { ...ui.scroll.mb, [key]: scroll.scrollTop }; } }, rel ? relScreen(m) : brief(m)), list = castList(m);
  root.classList.remove('show');
  root.replaceChildren(list, h('section.mbmain', {}, h('div.mbhead', {}, portrait(m.id), h('h2', {}, m.name), typesOn() && typePick(m), h('div.seg', { role: 'group', 'aria-label': '보기' }, view('set', '설정'), m.first && view('val', '이벤트와 이어진 값'), view('rel', '관계'))), scroll));
  list.scrollTop = at; scroll.scrollTop = ui.scroll.mb?.[key] ?? 0;
}

/** 데이터베이스의 「멤버」. root = 탭 아래 칸 */
function memberScreen(root) {
  const someone = CAST.find((x) => x.id === ui.dbItem) ?? CAST.find((x) => x.id === MEMBERS[0].id); ui.dbItem = someone.id;
  root.classList.toggle('rlx', !someone.first || ui.mbView === 'rel');
  if (!someone.first || ui.mbView === 'rel') return relation(root, someone);
  const m = MEMBERS.find((x) => x.id === ui.dbItem), a = m.about, val = ui.mbView === 'val', key = `${m.id}.${val ? 'val' : 'set'}`;
  faces($(':scope > .dbtabs', root.parentElement), m);
  const view = (k, t) => h('button' + ((val ? 'val' : 'set') === k ? '.on' : ''), { 'aria-pressed': String((val ? 'val' : 'set') === k), onclick: () => go({ mbView: k }) }, t);
  const [month, day] = (a.birthday ?? '-').split('-');
  const scroll = h('div.mbscroll', { onscroll: () => { ui.scroll.mb = { ...ui.scroll.mb, [key]: scroll.scrollTop }; } }, val ? values(m) : settings(m));
  root.classList.remove('show');
  root.replaceChildren(art(m), h('section.mbmain' + (val ? '.val' : ''), {},
    h('div.mbhead', {}, h('h2', {}, m.name), h('span', {}, `${m.age}세 · ${+month}월 ${+day}일 · ${a.hometown} · ${a.height}cm`), (a.concept ?? []).map((c) => h('em', {}, c)),
      h('div.seg', { role: 'group', 'aria-label': '보기' }, view('set', '설정'), view('val', '이벤트와 이어진 값'), view('rel', '관계'))),
    scroll, bars(m, val)));
  scroll.scrollTop = ui.scroll.mb?.[key] ?? 0;
  // 아래 막대에서 온 것은 그 줄로
  if (ui.scroll.mbTo) { const row = scroll.querySelector(`.mbrow[data-stat="${ui.scroll.mbTo}"]`); delete ui.scroll.mbTo; if (row) scroll.scrollTop = row.offsetTop - scroll.offsetTop; }
}

export { effect, memberScreen };
