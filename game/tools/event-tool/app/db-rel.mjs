// 「멤버」의 관계: 매니저와(인물마다 단계별로 직접 만든다) · 팀원과(성격 조합마다 같이 쓴다) · 호칭과 그림 · 관계 기준(24명 공통)
import { h, icon, uniq } from './dom.mjs';
import { DATA, codeOf } from './data.mjs';
import { DB, editEvent, ui } from './state.mjs';
import { putRow } from './seat.mjs';
import { openWriter } from './writer.mjs';
import { EV } from './model.mjs';
import { seg, sel } from './form.mjs';
import { FIELDS, cell, change, control, fieldAt, hotCount, ready, reveal, textCell } from './fields.mjs';
import { now, src } from './source.mjs';
import { newEvent, openItem } from './database.mjs';
import { paint } from './frame.mjs';

export const CAST = DATA.cast.all;
const nameOf = (id) => CAST.find((m) => m.id === id)?.name ?? id, short = (id) => nameOf(id).slice(1);
export const portrait = (id) => h('img', { src: `roster/pixel/portrait/${id}.webp`, alt: '', loading: 'lazy' });
const go = (more) => { Object.assign(ui, more); paint(); };
/** 성격 종류가 정해지기 전(member-types.json이 「초안」)에는 성격 고르기와 「팀원과」를 보이지 않는다 */
export const typesOn = () => DATA.cast.types;
const TYPES = 'data/member-types.json', BOND = 'data/bond-scenes.json', DUO = 'data/duo.json', PAIR = 'data/pair-common.json', HOME = 'data/home-lines.json', RULES = 'config/rules.json';
const typeField = (id) => fieldAt(TYPES, ['members', id]);
export const typeOf = (id) => now(TYPES, ['members', id]);
const types = () => src().json[TYPES].types.map((t, i) => ({ id: t.id, i, name: now(TYPES, ['types', i, 'name']), who: CAST.filter((m) => typeOf(m.id) === t.id) }));
/** 「관찰형 · OBSERVER」에서 앞의 한글 이름만 */
const ko = (name) => name.split(' · ')[0];
const typeName = (id) => ko(types().find((t) => t.id === id)?.name ?? id);
const RELS = ['골든 듀오', '소울메이트', '라이벌', '비즈니스'];

/** 왼쪽의 24명 */
export function castList(m) {
  const row = (x) => h('button' + (x.id === m.id ? '.on' : ''), { 'aria-current': x.id === m.id ? 'true' : null, onclick: () => go({ dbItem: x.id, relOpen: null, mbStat: null, mbDraft: null, mbEx: 0 }) }, portrait(x.id), h('b', {}, x.name), typesOn() && h('small', {}, typeName(typeOf(x.id))));
  const first = CAST.filter((x) => x.first), rest = CAST.filter((x) => !x.first);
  const box = h('nav.cast', { 'aria-label': '플레이어블', onscroll: () => { ui.scroll.cast = box.scrollTop; } }, h('p', {}, '첫 팀'), first.map(row), h('p', {}, `그 밖의 플레이어블 ${rest.length}`), rest.map(row));
  return box;
}

const cuts = () => src().json[RULES].chat.relStage.value.cuts.map((_, i) => now(RULES, ['chat', 'relStage', 'value', 'cuts', i]));
function bonds() {
  const root = src().json[BOND], key = Array.isArray(root) ? [] : [Object.keys(root).find((k) => Array.isArray(root[k]))], list = key.length ? root[key[0]] : root;
  return list.map((b, i) => ({ id: b.id, member: b.member, at: [...key, i], stage: b.when?.stage === undefined ? 0 : now(BOND, [...key, i, 'when', 'stage']) }));
}
/** 새 관계 이벤트: 이 인물이 이 단계가 되면 나온다. 바로 글 쓰는 화면을 연다 */
function addBond(m, stage) {
  const id = newEvent({ title: '새 이벤트', who: [m.id], bond: { who: m.id, stage }, cmds: [{ c: 'say', who: m.id, text: '' }] }, (x) => putRow(x, { spot: 'night', map: '관계', lane: '관계 장면', sub: m.name }));
  openWriter({ id, made: true, back: `${m.name}의 관계` });
}
function manager(m) {
  const c = cuts(), scenes = [...bonds().filter((b) => b.member === m.id).map((b) => ({ ...b, id: 'BOND/' + b.id, move: (v) => change(BOND, [...b.at, 'when', 'stage'], v) })),
    ...Object.entries(DB.events).filter(([, e]) => e.bond?.who === m.id).map(([id, e]) => ({ id, own: true, stage: e.bond.stage, move: (v) => editEvent(id, (x) => { x.bond = { ...x.bond, stage: v }; }) }))];
  const say = (n) => {
    if (m.first && n < 3) return textCell(DATA.cast.home, DATA.cast.say[m.id][n], `${m.name} ${n}단계 홈에서 하는 말`);
    return [textCell(HOME, [m.id, n], m.first ? '비우면 2단계와 같은 말' : '하는 말 쓰기', { blank: true, name: `${m.name} ${n}단계 홈에서 하는 말` })];
  };
  const event = (b) => { const title = EV.get(b.id)?.title ?? b.id; return h('div.relev', { 'data-event': b.id }, h('button', { onclick: () => (b.own ? openWriter({ id: b.id, back: `${m.name}의 관계` }) : openItem('이벤트', b.id)) }, h('small', {}, codeOf(b.id) || '저장하면 번호가 붙어요'), h('b', {}, title)), h('label', {}, '열리는 단계', sel(`${title} 열리는 단계`, String(b.stage), ['0', '1', '2', '3', '4'].map((x) => [x, `${x}단계`]), (v) => b.move(+v)))); };
  return [h('div.ladder', {}, [0, 1, 2, 3, 4].map((n) => { const l = scenes.filter((b) => b.stage === n); return h('section', { 'data-stage': String(n) }, h('header', {}, h('b', {}, `${n}단계`), h('span', {}, n ? `${c[n - 1]}점부터` : '처음')), h('h4', {}, '홈에서 하는 말'), say(n), h('h4', {}, `이벤트 ${l.length || ''}`), l.map(event), h('button.relnew', { 'aria-label': `${m.name} ${n}단계 이벤트 만들기`, onclick: () => addBond(m, n) }, icon('plus'), '이벤트 만들기')); })),
    h('p.relnote', {}, '관계 이벤트는 2주차 화요일부터 나오고, 하나 나오면 닷새를 쉬어요.'),
    !m.first && h('p.relnote', {}, `여기서 만든 이벤트는 ${m.name}${josaI(m.name)} 팀에 있을 때 나와요.`)];
}
const josaI = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가');

const WHO = { A: 0, B: 1 };
function pairScene(p, i, a, b) {
  const who = (l) => (l.who in WHO ? [a, b][WHO[l.who]] : l.who === '나' ? '나' : '');
  return h('article', {}, h('header', {}, textCell(PAIR, [i, 'title'], '장면 제목'), h('small', {}, p.place ?? ''), p.status !== undefined && ready(PAIR, [i, 'status'], p.id)), p.lines.map((l, k) => h('div.pl', {}, h('b', {}, who(l)), l.who in WHO ? h('div', {}, ['casual', 'polite'].map((f) => h('label', {}, h('small', {}, f === 'casual' ? '동생·동갑에게' : '형에게'), textCell(PAIR, [i, 'lines', k, f], `${who(l)} ${f === 'casual' ? '반말' : '해요체'}`)))) : textCell(PAIR, [i, 'lines', k, 'text'], l.who === '나' ? '내 말' : '지문'))));
}
function team(m) {
  const all = types(), me = all.find((t) => t.id === typeOf(m.id)), pairs = src().json[PAIR], duo = src().json[DUO];
  const card = (t) => {
    const [a, b] = me.i <= t.i ? [me, t] : [t, me], list = pairs.map((p, i) => ({ p, i })).filter(({ p }) => p.types[0] === a.id && p.types[1] === b.id);
    const own = duo.filter((d) => d.pair.includes(m.id) && d.pair.some((x) => x !== m.id && typeOf(x) === t.id)), tags = uniq(own.map((d) => d.tag)).filter((x) => x !== '일상'), open = ui.relOpen?.startsWith(t.id + '|') ? ui.relOpen.split('|')[1] : null;
    return h('section' + (open ? '.open' : ''), { 'data-type': t.id }, h('header', {}, h('b', {}, `${ko(t.name)}과`), own.length > 0 && h('small', {}, `전용 장면 ${own.length}`), h('span.heads', {}, t.who.filter((x) => x.id !== m.id).map((x) => { const p = portrait(x.id); p.title = x.name; return p; }))),
      tags.length > 0 && h('div.tags', {}, tags.map((x) => h('i', {}, x))),
      h('div.rels', {}, RELS.map((r) => { const n = list.filter(({ p }) => p.rel === r).length, on = open === r; return h('button' + (on ? '.on' : ''), { disabled: !n, 'aria-expanded': n ? String(on) : null, onclick: () => go({ relOpen: on ? null : `${t.id}|${r}` }) }, r, h('small', {}, n ? `${n}편` : '없음')); })),
      open && h('div.scenes', {}, list.filter(({ p }) => p.rel === open).map(({ p, i }) => pairScene(p, i, ko(a.name), a.id === b.id ? `${ko(b.name)} (동생)` : ko(b.name)))));
  };
  return [h('div.typerow', {}, all.map((t) => h('div' + (t === me ? '.on' : ''), {}, control(fieldAt(TYPES, ['types', t.i, 'name'])), control(fieldAt(TYPES, ['types', t.i, 'does']))))), h('p.relnote', {}, `「${ko(me.name)}」 ${me.who.length}명이 같이 쓰는 글이에요. 첫 팀끼리는 전용 장면이 나와요. 다른 짝은 관계와 일정이 맞으면 확정된 공통 장면이 나와요.`), h('div.pairs', {}, all.map(card))];
}
function calls(m) {
  const f = (p) => FIELDS.filter(p), others = CAST.filter((x) => x.first && x.id !== m.id);
  const way = (a, b) => h('div.way', {}, h('header', {}, portrait(a), `${short(a)} → ${short(b)}`), f((x) => x.page === '호칭' && x.sec === `${a}>${b}`).map((x) => cell(x)));
  const mgr = f((x) => x.page === '호칭' && x.sec === m.id);
  return [h('section.setsec', {}, h('div', {}, h('h3', {}, '매니저를 부를 때'), h('small', {}, '평소 비중을 모두 더해 100%가 되어야 해요.')), h('div.fdcells', {}, mgr.map((x) => cell(x)))),
    others.map((o) => { const pic = f((x) => x.page === '두 사람 그림' && [`${m.id}|${o.id}`, `${o.id}|${m.id}`].includes(x.sec)); return h('section.setsec', {}, h('div', {}, h('h3', {}, `${short(m.id)} · ${short(o.id)}`), h('small', {}, '빈칸은 나이에 따라 자동으로 불러요.')), h('div', {}, h('div.relways', {}, way(m.id, o.id), way(o.id, m.id)), h('div.fdcells', {}, pic.map((x) => cell(x))))); })];
}
const rule = () => { const l = FIELDS.filter((x) => x.page === '관계 기준'); return [h('p.relnote', {}, '플레이어블 24명에게 똑같이 적용돼요.'), uniq(['매니저와의 단계', ...l.map((x) => x.sec)]).map((s) => h('section.setsec', {}, h('div', {}, h('h3', {}, s)), h('div.fdcells', {}, l.filter((x) => x.sec === s).map((x) => cell(x)))))]; };

/** 관계 화면의 속. 머리의 성격 고르기는 typePick */
export const typePick = (m) => h('label.typepick', {}, h('span', {}, '성격'), control(typeField(m.id)));
export function relScreen(m) {
  const views = [['mgr', '매니저와'], ...(typesOn() ? [['team', '팀원과']] : []), ...(m.first ? [['call', '호칭과 그림']] : [])], v = ui.relView === 'rule' || views.some(([k]) => k === ui.relView) ? ui.relView : 'mgr';
  const l = FIELDS.filter((x) => x.page === '관계 기준'), body = h('div.relbody', {}, { mgr: () => manager(m), team: () => team(m), call: () => calls(m), rule }[v]());
  if (ui.setAt) setTimeout(() => { reveal(body, ui.setAt); ui.setAt = null; });
  return h('div.rel', {}, h('div.relbar', {}, seg(v, views, (k) => go({ relView: k, relOpen: null }), { 'aria-label': '관계' }), h('button.btn.line' + (v === 'rule' ? '.on' : ''), { 'aria-pressed': String(v === 'rule'), onclick: () => go({ relView: v === 'rule' ? 'mgr' : 'rule' }) }, '관계 기준 · 24명 공통', hotCount(l))), body);
}
