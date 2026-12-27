// DEBUT 이벤트 툴. 「데이터베이스」에서 멤버 · 지표 · 이벤트를 만들고, 「맵」(마인드맵)에 놓는다.
// build.mjs가 게임 자료와 함께 play/events.html 한 파일로 묶는다. 내가 바꾼 것은 mine 하나에만 담기고,
// 그 꼴이 그대로 브라우저 저장 · 테스트 플레이 · GitHub 저장에 쓰인다(칸마다 { id: 값 }, null = 지움).
(() => {
const DATA = JSON.parse(document.getElementById('data').textContent);

// ── 도우미
const $ = (s, r = document) => r.querySelector(s);
const uniq = (l) => [...new Set(l)];
const clone = (x) => (x === undefined ? undefined : structuredClone(x));
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
const comma = (n) => n.toLocaleString('ko');
/** 칸 순서가 달라도 같은 값이면 같은 글 */
const plain = (x) => JSON.stringify(x ?? null, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
/** 요소 만들기. 글은 언제나 글로만 넣는다 */
function h(tag, p = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== undefined && x !== null && x !== false && x !== ''));
  return e;
}
const P = {
  전체: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M9.7 10.6L5 6.5M14.3 10.6L19 6.5M9.7 13.4L5 17.5M14.3 13.4L19 17.5',
  본편: 'M4 5.5c3-1 5.5-.8 8 1 2.5-1.8 5-2 8-1V18.5c-3-1-5.5-.8-8 1-2.5-1.8-5-2-8-1zM12 6.5v13',
  LINK: 'M4 5h16v11H10l-4 4v-4H4z',
  돌발: 'M12 3l9.5 17h-19zM12 10v4.5M12 17.2v.1',
  관계: 'M12 20C5 15.5 3 12 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8C21 12 19 15.5 12 20z',
  PULSE: 'M3 12h4l2.5-7 5 14 2.5-7h4',
  활동: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  '데뷔 뒤': 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z',
  업무: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  결산: 'M5 20V11M12 20V4M19 20v-6',
  멤버: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 21c.5-4.5 3.5-7 7.5-7s7 2.5 7.5 7',
  지표: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M9 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  이벤트: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4',
  맵: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16.5 16.5L21 21',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7',
  edit: 'M4 20l1-4L16 5l3 3L8 19z', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  save: 'M12 15V4M8 8l4-4 4 4M5 14v6h14v-6', down: 'M12 4v11M8 11l4 4 4-4M5 20h14', open: 'M4 19V5h6l2 3h8v11z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  up: 'M12 19V6M6 11l6-6 6 6', dn: 'M12 5v13M6 13l6 6 6-6', grip: 'M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1',
};
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const icon = (n) => { const s = svg('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }); s.append(svg('path', { d: P[n] ?? P.이벤트 })); return s; };
/** 그림만 있는 단추. 이름은 화면 읽기와 풍선 도움말로 */
const iconBtn = (name, label, onclick, cls = 'x', p = {}) => h('button.' + cls, { onclick, title: label, 'aria-label': label, ...p }, icon(name));

// ── 내 변경: 바탕 자료 위에 덮는 것
const KEY = 'debut.tool.2';
const BOXES = ['stats', 'maps', 'events', 'start', 'marks', 'lines', 'days'];
const BASE = Object.fromEntries(BOXES.map((b) => [b, (b === 'days' ? DATA.days : DATA.db?.[b]) ?? {}]));
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const shape = (x) => Object.fromEntries([...BOXES, 'texts'].map((b) => [b, isObj(x?.[b]) ? x[b] : {}]));
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
let mine = shape(stored()), DB = {};
const past = [], next = [], drafts = new Map();
/** 고칠 칸. 저장소에 있던 값이면 사본을 만들어 고친다 */
function own(box, id, first = {}) { mine[box][id] ??= clone(BASE[box][id]) ?? first; return mine[box][id]; }
/** 고치는 중인 새 이벤트. 화면의 단추들이 이 사본을 바로 고친다 */
function draft(id) {
  if (!drafts.has(id)) { const e = mine.events[id] ?? clone(BASE.events[id]); e.cmds ??= []; drafts.set(id, Object.defineProperty(e, 'id', { value: id })); } // id는 저장할 때 안 나간다
  return drafts.get(id);
}
const bare = (v) => !v || (Array.isArray(v) ? !v.length : !Object.keys(v).length);
/** 비었거나 바탕과 같아진 것은 저절로 뺀다 */
function tidy() {
  for (const m of Object.values(mine.marks)) if (m) {
    for (const k in m.fx) if (!m.fx[k]?.length) delete m.fx[k];
    for (const k of ['if', 'fx']) if (bare(m[k])) delete m[k];
  }
  for (const box of BOXES) for (const [id, v] of Object.entries(mine[box])) {
    const was = BASE[box][id], now = bare(v) ? null : v;
    if (now === null ? was === undefined : plain(now) === plain(was)) delete mine[box][id]; else mine[box][id] = now;
  }
  for (const [f, list] of Object.entries(mine.texts)) {
    const left = list.filter(([a, b]) => a !== b && (textAt.has(f + '\n' + a) || !textAt.has(f + '\n' + b)));
    if (left.length) mine.texts[f] = left; else delete mine.texts[f];
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mine)); ui.full = false; }
  catch { if (!ui.full) toast('이 브라우저의 저장 칸이 꽉 찼어요. 「내 변경」에서 파일로 받아 두세요.'); ui.full = true; }
}
/** 고치기는 모두 여기로. soft = 화면을 다시 그리지 않음(글을 적는 중) */
function edit(fn, soft) {
  const was = JSON.stringify(mine);
  $('.toast')?.remove(); // 앞 알림의 「되돌리기」가 이번 것을 되돌리지 않게
  fn(); tidy();
  if (JSON.stringify(mine) !== was) { past.push(was); if (past.length > 100) past.shift(); next.length = 0; save(); }
  index(); soft ? syncTop() : repaint();
}
const editEvent = (id, fn, soft) => edit(() => { const e = draft(id); fn(e); mine.events[id] = e; }, soft);
function travel(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(mine)); load(JSON.parse(from.pop()));
}
function load(x) { mine = shape(x); drafts.clear(); tidy(); save(); index(); paint(); }
const undo = () => travel(past, next), redo = () => travel(next, past);

// ── 있던 이벤트를 보기 좋은 꼴로. 쪽(대목)마다 명령 목록 하나
const sceneOf = (id) => (id.startsWith('TUT/') ? id.slice(4) : '');
function baseView({ beats, ...e }) {
  const seen = new Map();
  const nth = (at) => { if (typeof at !== 'string') return; const n = seen.get(at) ?? 0; seen.set(at, n + 1); return n; };
  const say = ([who, text, only, at]) => ({ c: 'say', who, text, only: only || undefined, at: at ?? undefined, n: nth(at) });
  const pages = beats.map((b, i) => {
    const list = b.lines.map(say);
    if (b.ask?.length) list.push({ c: 'ask', opts: b.ask.map((o) => ({ id: o.id, label: o.label, fx: o.fx, cond: o.cond, at: o.at, n: nth(o.at), list: (o.lines ?? []).map(say) })) });
    list.push(...(b.after ?? []).map(say));
    return { id: b.id, kind: b.kind ?? e.kind, wait: b.wait, cond: b.cond, first: !i, list };
  });
  return { ...e, pages };
}
const VIEWS = DATA.events.map(baseView);
const deep = (list) => list.flatMap((x) => [x, ...(x.list ? deep(x.list) : []), ...(x.opts ?? []).flatMap((o) => deep(o.list ?? []))]);
const optsOf = (v) => v.pages.flatMap((p) => p.list.filter((c) => c.c === 'ask').flatMap((c) => c.opts.map((o) => ({ ...o, beat: p.id }))));
/** 파일에 한 번만 나와서 고칠 수 있는 글 → 이벤트 */
const textAt = new Map(), lineAt = new Set(); // lineAt = 본편 장면에 지금 있는 줄
for (const v of VIEWS) for (const p of v.pages) for (const c of [...deep(p.list), ...p.list.flatMap((c) => c.opts ?? [])]) {
  if (typeof c.at === 'number') textAt.set(DATA.files[c.at] + '\n' + (c.text ?? c.label), v.id);
  else if (c.at !== undefined) lineAt.add(v.id + '\n' + c.at);
}

// ── 이름과 글
const MEMBERS = DATA.members, NAME = Object.fromEntries(MEMBERS.map((m) => [m.id, m.name]));
const ROLE = { '': '', manager: '나', ceo: '대표', me: '이 멤버', all: '모든 멤버', ...NAME };
/** 고치는 중인 것이 「멤버마다 하나씩」 이벤트인가. 그 안의 멤버 칸은 맨 앞이 「이 멤버」다 */
const inFor = () => ui.page === '데이터베이스' && ui.db === '이벤트' && !!DB.events[ui.item]?.for;
const isMember = (who) => !!NAME[who] || who === 'me';
const firstWho = () => (inFor() ? 'me' : MEMBERS[0].id);
const memberOpts = () => [...(inFor() ? [['me', '이 멤버']] : []), ...MEMBERS.map((m) => [m.id, m.name])];
const nameOf = (who) => ROLE[who] ?? who;
const KINDS = ['답', '본 이벤트', '지표', '랜덤', '한 일', '날짜', '상황'];
const OPS = { '=': '넣기', '+': '더하기', '-': '빼기', '*': '곱하기', '/': '나누기', '%': '나머지' };
const SIGN = { '*': '×', '/': '÷' };
const WEEK = '월화수목금토일', SPOTS = { morning: '아침', start: '연습 전', noon: '점심', end: '연습 끝', night: '밤' };
const RANK = { ...Object.fromEntries(Object.keys(SPOTS).map((k, i) => [k, i])), side: 5 };
const CLOCK = { morning: '08:00', start: '10:00', noon: '12:00', end: '17:30', night: '19:00' };
let STAT = new Map();
const isFlag = (id) => STAT.get(id)?.type === 'flag';
const whoText = (who) => (isMember(who) || who === 'manager' || who === 'all' ? ROLE[who] + ' ' : '');
const statText = (c) => whoText(c.who) + (STAT.get(c.stat)?.name ?? '지운 지표');
const amount = (stat, n) => (stat === 'balance' && typeof n === 'number' ? comma(n) + '원' : n);
/** 「표승재가 · 태건이」 */
const josa = (word, yes, no) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? yes : no);
const subject = (name) => name + josa(name, '이', '가');
/** 지표에 맞는 「누구」. 멤버 지표면 고른 멤버, 아니면 그 지표의 자리 */
const whoFor = (stat, who) => { const w = STAT.get(stat)?.who ?? 'team'; return w === 'member' ? (isMember(who) || who === 'all' ? who : firstWho()) : w; };
const startOf = (stat, who) => DB.start[who]?.[stat] ?? MEMBERS.find((m) => m.id === who)?.start?.[stat] ?? STAT.get(stat)?.init ?? 0;
const valText = (a) => (typeof a === 'number' ? String(a) : a.rand ? `랜덤 ${a.rand[0]}~${a.rand[1]}` : statText(a));
function setText(c) {
  if (isFlag(c.stat)) return `${statText(c)} ${c.a ? '켜기' : '끄기'}`;
  return `${statText(c)} ${SIGN[c.op] ?? c.op}${typeof c.a === 'number' && '+-'.includes(c.op) ? '' : ' '}${typeof c.a === 'number' ? amount(c.stat, c.a) : valText(c.a)}`;
}
function rangeText(a) {
  if (isFlag(a.stat)) return a.min ? '켜짐' : '꺼짐';
  const [min, max] = [amount(a.stat, a.min), amount(a.stat, a.max)];
  return a.min === undefined ? `${max} 이하` : a.max === undefined ? `${min} 이상` : a.min === a.max ? String(min) : `${min}~${max}`;
}
const quote = (t) => `「${t}」`;
// ── 글 속 끼움 칸: 저장은 id({@rapport:T01}), 적는 사람에게는 이름({표승재 신뢰도}). 조사는 뒤에 「:은/는」
let TOKENS = new Map(), BACK = new Map(); // 저장 ↔ 보이는 이름
function tokenIndex() {
  TOKENS = new Map(); BACK = new Map();
  const add = (key, label) => { let name = label; for (let n = 1; BACK.has(name); n++) name = `${label} (지표${n > 1 ? ' ' + n : ''})`; TOKENS.set(key, name); BACK.set(name, key); };
  add('이름', '매니저 이름'); add('그룹', '그룹 이름'); add('@me', '이 멤버 이름');
  for (const m of MEMBERS) add('@' + m.id, m.name + ' 이름');
  for (const s of STAT.values()) if (s.type !== 'flag') for (const who of s.who === 'member' ? ['me', ...MEMBERS.map((m) => m.id)] : [s.who]) add(`@${s.id}:${who}`, statText({ stat: s.id, who }));
}
const swapTokens = (text, map) => (text ?? '').replace(/\{([^{}]*)\}/g, (all, inner) => { const [, base, pair = ''] = /^(.*?)(:[^:]*\/[^:]*)?$/.exec(inner); return map.has(base) ? `{${map.get(base)}${pair}}` : all; });
const readable = (text) => swapTokens(text, TOKENS), keepTokens = (text) => swapTokens(text, BACK);
/** 글이 값을 보여 주는 지표 */
const tokenStats = (text) => [...(text ?? '').matchAll(/\{@([^{}:]+):[^{}]*\}/g)].map((m) => m[1]).filter((x) => STAT.has(x));
/** 지표끼리: 「표승재 보컬이 남도하 보컬보다 높으면」 */
const CMP = { '>': '높음', '>=': '같거나 높음', '=': '같음', '!=': '같지 않음', '<=': '같거나 낮음', '<': '낮음' };
function cmpText(c) {
  const to = statText(c.to), than = `${to}보다 `, same = to + josa(to, '과', '와');
  return `${subject(statText(c))} ${{ '>': than + '높으면', '>=': than + '높거나 같으면', '=': same + ' 같으면', '!=': same + ' 다르면', '<=': than + '낮거나 같으면', '<': than + '낮으면' }[c.cmp]}`;
}
/** 조건 한 마디. 있던 이벤트의 조건은 자료에 글로 적혀 있다 */
function textOf(c) {
  if (c.any) return c.any.map((x) => textOf(x)).join(' 또는 ');
  if (c.all) return c.all.map(textOf).join(' · ');
  if (c.t !== undefined) return c.t;
  if (c.in !== undefined) return `${subject(isMember(c.in) ? ROLE[c.in] : '없는 멤버')} 팀에 ${c.not ? '없으면' : '있으면'}`;
  if (c.cmp) return cmpText(c);
  if (c.stat) { const v = rangeText(c); return c.not ? `${subject(statText(c))} ${v}${/[2459]$/.test(v) ? '가' : '이'} 아니면` : `${statText(c)} ${v}`; }
  const [id, m] = c.ev.split('@'), v = EV.get(id), title = (m ? `${NAME[m] ?? '없는 멤버'} ` : '') + quote(v?.title ?? '지운 이벤트');
  if (c.ans === undefined) return `${title} ${c.not ? '안 봄' : '봄'}`;
  const o = v && optsOf(v).find((x) => x.id === c.ans && (!c.beat || x.beat === c.beat));
  return `${title}에서 “${o ? readable(o.label) : '지운 답'}” ${c.not ? '안 고름' : '고름'}`;
}
const atoms = (c) => (!c ? [] : c.all ? c.all.flatMap(atoms) : c.any ? c.any.flatMap(atoms) : [c]);
/** 'e.x@T01'은 e.x를 가리키고 m이 그 멤버다 */
const link = (a) => a.from ?? (a.ev ? { ...a, ev: a.ev.split('@')[0], m: a.ev.split('@')[1] } : null);
/** 「멤버마다 하나씩」 이벤트를 고른 조건의 「누가」. '' = 이 멤버(그런 이벤트 안) · 아무나(보통 이벤트) */
const seenOpts = (v) => ['', '1'].flatMap((not) => [['|' + not, `${inFor() ? '이 멤버가' : not ? '아무도' : '아무나'} ${not ? '안 ' : ''}봤으면`], ...v.for.map((m) => [m + '|' + not, `${subject(NAME[m])} ${not ? '안 ' : ''}봤으면`])]);
/** 조건을 줄 목록으로. 같은 말이 겹치면 한 번만 */
function rows(c) {
  if (!c) return [];
  const l = c.all ? c.all.flatMap(rows) : [c], single = new Set(l.filter((x) => x.t).map((x) => x.t)), seen = new Set();
  return l.filter((x) => { const k = plain(x); return !seen.has(k) && seen.add(k) && !x.any?.some((y) => y.t && single.has(y.t)); });
}
const word = (names) => new RegExp(`(^|[\\s·])(${names.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=$|[\\s+-])`, 'g');
const statRe = word(DATA.stats.map((s) => s.name).sort((a, b) => b.length - a.length));
const statsIn = (t) => [...t.matchAll(statRe)].map((m) => DATA.stats.find((s) => s.name === m[2]).id);
function kindOf(c) {
  const a = atoms(c)[0], from = a && link(a);
  if (!a) return '상황';
  if (from) return from.ans === undefined ? '본 이벤트' : '답';
  if (a.stat) return '지표';
  if (a.in !== undefined) return '상황';
  if (/확률|무작위|랜덤/.test(a.t)) return '랜덤';
  if (statsIn(a.t).length && /\d|높|낮|보통|이상|이하|미만/.test(a.t)) return '지표';
  if (/DAY|주차|\d+일|되기 전|날부터|데뷔 전|데뷔함|데뷔 뒤|활동기|준비기|공백기|활동 중|요일|주말|시각|지남|밤$|아침$/.test(a.t)) return '날짜';
  if (/해 봄|번 이상|함$|마침|올림|섰음|촬영|연습|녹음/.test(a.t)) return '한 일';
  return '상황';
}
const kindTag = (k) => h('span.tag.k-' + k.replace(' ', ''), {}, k);

// ── 갈래. 자리 표의 행에서 읽고, 표에 없는 있던 이벤트는 날 범위와 조건으로 가른다
const BRANCH = { main: '메인', period: '기간', cond: '조건' };
function branchOf(v) {
  const r = DB.days[v.own ? v.id : sceneOf(v.id)];
  if (r) return r.day === undefined ? 'cond' : r.until > r.day ? 'period' : 'main';
  if (v.own || v.old) return null; // 안 놓은 것 · 이어지기만 하는 것 · 옛 저장
  const [a, b] = v.day ?? [];
  return b > a ? 'period' : a !== undefined && a === b && !v.cond ? 'main' : 'cond';
}
const branchTag = (v) => { const b = branchOf(v); return b && h('span.tag.br-' + b, {}, BRANCH[b]); };
/** 본편 시간표에 들어가는 것. 새 기간 · 조건 이벤트는 흐린 가지로만 보인다 */
const timed = (v) => v.area !== '본편' || !v.own || branchOf(v) === 'main';
const ANYTIME = '조건이 맞는 날';
const weekSpan = (lane) => { const w = /^(\d+)주$/.exec(lane)?.[1]; return w ? [(w - 1) * 7, w * 7 - 1] : lane === '9~12주' ? [56, 83] : null; };
/** 본편 맵의 흐린 가지가 걸리는 주. 기한 없는 것은 한 곳에 모은다 */
function faintLanes(v) {
  const r = DB.days[v.id], l = branchOf(v) === 'period' ? laneNames('본편').filter((x) => { const s = weekSpan(x); return s && r.day <= s[1] && r.until >= s[0]; }) : [];
  return l.length ? l : [ANYTIME];
}
const faints = () => [...EV.values()].filter((v) => v.own && ['period', 'cond'].includes(branchOf(v))).sort((a, b) => (DB.days[a.id].day ?? 1e6) - (DB.days[b.id].day ?? 1e6));

// ── 셈: 바탕 + 내 변경
const EV = new Map(), byAns = new Map(), bySeen = new Map(), statUse = new Map(), oldUse = new Map();
const put = (m, k, v) => { const l = m.get(k); if (!l) m.set(k, [v]); else if (!l.includes(v)) l.push(v); };
/** 게임이 적는 대목. 본편과 돌발은 쪽이 나뉘어 있어도 하나다 */
const beatOf = (id, beat) => (/^(TUT|INC)\//.test(id) ? 'main' : beat);
const markKey = (id, beat = 'main') => `${id}#${beatOf(id, beat)}`;
const gatePage = (v) => v.pages.find((p) => p.id === 'main') ?? v.pages[0];
/** 「이 답을 고름」 조건. 같은 답이 여러 대목에 있을 때만 대목을 적는다. CONTACT는 넘기기 단추도 답으로 적혀 늘 적는다 */
const picked = (v, o) => ({ ev: v.id, ...(v.id.startsWith('CONTACT/') || uniq(optsOf(v).filter((x) => x.id === o.id).map((x) => beatOf(v.id, x.beat))).length > 1 ? { beat: o.beat } : {}), ans: o.id });
/** 게임이 따로 적지 않는 것(check-db.mjs의 DEAF). 지표를 더하거나 조건으로 고를 수 없다 */
const DEAF = (DATA.deaf ?? []).map((r) => new RegExp(r));
const deafEnd = (id) => DEAF.some((r) => r.test(id + '#main'));
const deafAns = (id, beat, ans) => DEAF.some((r) => r.test(`${id}#${beatOf(id, beat)}=${ans}`));
const answersOf = (v) => optsOf(v).filter((o) => o.id !== 'line' && !deafAns(v.id, o.beat, o.id));
/** 고친 줄 · 더한 지표 · 옮긴 날을 입힌 이벤트. 바뀐 것이 없으면 바탕 그대로 */
function dress(v, touched) {
  const sc = sceneOf(v.id), lines = sc && DB.lines[sc], moved = sc && mine.days[sc];
  const marks = v.pages.map((p) => DB.marks[markKey(v.id, p.id)]), gate = DB.marks[markKey(v.id)];
  if (!lines && !moved && !touched.has(v.id) && !gate && !marks.some(Boolean)) return v;
  const swap = (at, text) => (typeof at === 'number' ? mine.texts[DATA.files[at]]?.find(([a]) => a === text)?.[1] : undefined);
  const say = (c) => {
    if (typeof c.at === 'string') return sceneRows(c, lines);
    const t = swap(c.at, c.text); return [t === undefined ? c : { ...c, text: t, was: c.text }];
  };
  const opt = (o, m) => {
    const st = typeof o.at === 'string' ? lineState(lines, o).first : undefined, label = st ? st.slice(2).replace(/\s*(\{[^{}]*\}\s*)+$/, '') : swap(o.at, o.label);
    return { ...o, ...(label === undefined ? {} : { label, was: o.label }), more: m?.fx?.[o.id], list: o.list.flatMap(say) };
  };
  const pages = v.pages.map((p, i) => ({ ...p, end: p === gatePage(v) ? gate?.fx?.[''] : undefined, list: p.list.flatMap((c) => (c.c === 'say' ? say(c) : [{ ...c, opts: c.opts.map((o) => opt(o, marks[i])) }])) }));
  return { ...v, pages, add: gate?.if, ...(moved ? { ...seatOf(moved.day, v), when: whenText(moved), day: [moved.day, moved.until ?? moved.day], moved: true } : {}) };
}
function ownView(id) {
  const e = DB.events[id], r = DB.days[id], kind = e.kind === 'LINK' && e.room === 'group' ? '단톡' : e.kind ?? '장면';
  const seat = r && (r.map ? { area: r.map, lane: r.lane, sub: r.sub } : seatOf(r.day, {}));
  return { id, own: true, title: e.title || '제목 없는 이벤트', kind, for: e.for, who: e.for ? uniq([...e.for, ...(e.who ?? []).filter((x) => x !== 'me')]) : e.who ?? [], cond: e.cond, order: r?.order ?? 0, ...seat, when: r ? whenText(r) : fed.has(id) ? '바로 이어서 나와요' : '아직 안 놓음', pages: [{ id: 'main', kind, first: true, list: e.cmds ?? [] }] };
}
let fed = new Set(); // 다른 이벤트에서 바로 넘어오는 이벤트
const weekOf = (d) => Math.floor(d / 7) + 1, dayText = (d) => `${weekOf(d)}주 ${WEEK[d % 7]}`;
const spanText = (r) => dayText(r.day) + (r.until > r.day ? '~' + (weekOf(r.until) === weekOf(r.day) ? WEEK[r.until % 7] : dayText(r.until)) : '');
const whenText = (r) => (r.day === undefined ? '조건이 맞는 날' : spanText(r)) + ' ' + (r.time ?? SPOTS[r.spot] ?? '밤');
/** 새 이벤트와 덧붙인 것 안에서 지표를 바꾸거나 보는 자리 모두 */
function statRefs() {
  const out = [];
  const see = (id, c) => atoms(c).forEach((a) => a.stat && [a, ...(a.to ? [a.to] : [])].forEach((ref) => out.push({ id, how: 'see', ref, text: textOf(a) })));
  const up = (id, c, pre = '') => { out.push({ id, how: 'up', ref: c, text: pre + setText(c) }); if (c.a?.stat) out.push({ id, how: 'see', ref: c.a, text: pre + setText(c) }); };
  for (const id of Object.keys(DB.events)) {
    const e = drafts.get(id) ?? DB.events[id]; see(id, e.cond);
    for (const c of deep(e.cmds ?? [])) {
      for (const text of [c, ...(c.opts ?? [])].flatMap((x) => [x.text, x.label, ...Object.values(x.by ?? {})])) for (const stat of tokenStats(text)) out.push({ id, how: 'see', ref: { stat }, text: readable(text) });
      see(id, c.only);
      if (c.c === 'set') up(id, c);
      if (c.c === 'if' && c.stat) out.push({ id, how: 'see', ref: c, text: `${statText(c)} 값에 따라 ${c.arms.length}갈래` });
      for (const a of c.arms ?? []) see(id, a.if);
      for (const o of c.opts ?? []) { see(id, o.if); (o.fx ?? []).forEach((f) => up(id, f, `${o.label || '답'} → `)); }
    }
  }
  for (const [key, m] of Object.entries(DB.marks)) {
    const id = key.slice(0, key.lastIndexOf('#')); see(id, m.if);
    for (const [ans, list] of Object.entries(m.fx ?? {})) for (const f of list) up(id, f, `${ans ? EV.has(id) ? optsOf(EV.get(id)).find((o) => o.id === ans)?.label ?? '답' : '답' : '다 보면'} → `);
  }
  return out;
}
/** 자료에 글로 적힌 지표는 바뀌지 않으니 한 번만 찾는다 */
for (const v of VIEWS) {
  const use = (s, how, text) => { const u = oldUse.get(s) ?? { up: [], see: [] }; u[how].push({ id: v.id, text }); oldUse.set(s, u); };
  for (const c of rows(v.cond)) if (atoms(c)[0]?.t && kindOf(c) === '지표') { const t = textOf(c); uniq(statsIn(t)).forEach((s) => use(s, 'see', t)); }
  for (const o of optsOf(v)) for (const f of o.fx ?? []) uniq(statsIn(f)).forEach((s) => use(s, 'up', `${o.label} → ${f}`));
}
function index() {
  const live = (box) => Object.fromEntries(Object.entries({ ...BASE[box], ...mine[box] }).filter(([, v]) => v));
  DB = Object.fromEntries(BOXES.map((b) => [b, live(b)]));
  STAT = new Map([...DATA.stats.map((s) => [s.id, s.id === 'balance' ? { ...s, name: '가진 돈' } : s]), ...Object.entries(DB.stats).map(([id, s]) => [id, { ...s, id, own: true }])]);
  tokenIndex();
  fed = new Set(Object.values(DB.events).flatMap((e) => deep(e.cmds ?? []).flatMap((c) => [...(c.opts ?? []), ...(c.arms ?? [])].map((o) => o.go))).filter(Boolean));
  const touched = new Set(Object.entries(mine.texts).flatMap(([f, l]) => l.map(([a]) => textAt.get(f + '\n' + a))));
  for (const m of [EV, byAns, bySeen, statUse]) m.clear();
  for (const v of VIEWS) EV.set(v.id, dress(v, touched));
  for (const id of Object.keys(DB.events)) EV.set(id, ownView(id));
  for (const v of EV.values()) {
    for (const a of [...atoms(v.cond), ...atoms(v.add)]) { const f = link(a); if (f && !a.not) f.ans === undefined ? put(bySeen, f.ev, v.id) : put(byAns, f.ev + '|' + f.ans, v.id); }
    if (v.own) for (const c of deep(v.pages[0].list)) for (const o of [...(c.opts ?? []), ...(c.arms ?? [])]) if (o.go) put(byAns, v.id + '|' + o.id, o.go);
  }
  for (const [s, u] of oldUse) statUse.set(s, { up: [...u.up], see: [...u.see] });
  for (const { id, how, ref, text } of statRefs()) { const u = statUse.get(ref.stat) ?? { up: [], see: [] }; u[how].push({ id, text, made: true }); statUse.set(ref.stat, u); }
}

/** 조건 분기 앞까지의 값이 나올 비율(처음 값 기준). 너무 넓으면 셈하지 않는다 */
function spread(list, until) {
  const now = new Map(), key = (c) => c.who + '.' + c.stat, get = (c) => now.get(key(c)) ?? new Map([[startOf(c.stat, c.who), 1]]);
  for (const c of list.flatMap((x) => (x === until ? [x] : x.who === 'all' && x.c === 'set' ? MEMBERS.map((m) => ({ ...x, who: m.id })) : [x]))) {
    if (c === until) break;
    if (c.c !== 'set') continue;
    const s = STAT.get(c.stat), cut = (v) => Math.min(s?.max ?? Infinity, Math.max(s?.min ?? -Infinity, v));
    const [lo, hi] = c.a.rand ? [Math.min(...c.a.rand), Math.max(...c.a.rand)] : [];
    if (hi - lo > 5000) return null;
    const b = c.a.rand ? new Map(Array.from({ length: hi - lo + 1 }, (_, i) => [lo + i, 1 / (hi - lo + 1)])) : c.a.stat ? get(c.a) : new Map([[c.a, 1]]);
    const a = c.op === '=' ? new Map([[0, 1]]) : get(c), out = new Map();
    if (a.size * b.size > 300000) return null;
    for (const [x, p] of a) for (const [y, q] of b) {
      const v = cut(c.op === '=' ? y : c.op === '+' ? x + y : c.op === '-' ? x - y : c.op === '*' ? x * y : !y ? x : c.op === '/' ? Math.trunc(x / y) : x % y);
      out.set(v, (out.get(v) ?? 0) + p * q);
    }
    now.set(key(c), out);
  }
  return get(until);
}
function oddsOf(list, c) {
  if (!c.stat || c.arms.some((a) => a.if) || inFor()) return null; // 확률은 지표 갈래만일 때. 멤버마다 처음 값이 다르면 셈하지 않는다
  const d = spread(list, c), out = c.arms.map(() => 0);
  if (!d) return null;
  for (const [v, p] of d) { const i = c.arms.findIndex((a) => a.min === undefined || Math.round(v) >= a.min); if (i >= 0) out[i] += p; }
  return out;
}
const pct = (p) => `${Math.round(p * 100)}%`;
const condLine = (c) => (c.any ? c.any.map(textOf).join(' 또는 ') : textOf(c));
function armText(c, a) {
  if (a.if) return condLine(a.if);
  const mixed = c.arms.some((x) => x.if);
  if (a.min === undefined) return !mixed && isFlag(c.stat) ? '꺼짐' : '그 밖';
  const value = isFlag(c.stat) ? '켜짐' : `${amount(c.stat, a.min)} 이상`;
  return mixed ? `${statText(c)} ${value}` : value;
}

// ── 본편 줄 고치기(event-db.json의 lines). 원래 줄 at의 n번째를 add로 바꾸거나(keep이면 뒤에 넣거나) 뺀다
/** first = 그 줄(undefined 그대로 · null 뺌), more = 뒤에 넣은 줄 */
function lineState(list, { at, n }) {
  const e = list?.find((x) => x.at === at && (x.n ?? 0) === n);
  return !e ? { more: [] } : e.keep ? { more: [...e.add] } : { first: e.add[0] ?? null, more: e.add.slice(1) };
}
const ROW = /^(〔.+?〕)?(?:([^　]{1,24})　)?([\s\S]*)$/;
const readRow = (t) => { const [, only, who = '', text] = ROW.exec(t); return { only: only?.slice(1, -1), who, text }; };
function sceneRows(c, lines) {
  const { first, more } = lineState(lines, c), key = { at: c.at, n: c.n }, out = [];
  if (first === undefined) out.push(c);
  else if (first === null) out.push({ ...c, gone: true });
  else { const now = readRow(first), was = readRow(c.at); out.push({ ...c, text: now.text, who: now.who === was.who ? c.who : now.who, was: c.text }); }
  return [...out, ...more.map((t, i) => ({ c: 'say', ...readRow(t), ...key, i }))];
}
/** 본편 줄 하나를 고친다. fn(state)가 first · more를 바꾼다 */
function editLine(id, c, fn, soft) {
  const sc = sceneOf(id);
  edit(() => {
    const st = lineState(DB.lines[sc], c); fn(st);
    const list = own('lines', sc, []).filter((x) => x.at !== c.at || (x.n ?? 0) !== c.n), first = st.first === c.at ? undefined : st.first;
    if (first !== undefined || st.more.length) list.push({ at: c.at, ...(c.n ? { n: c.n } : {}), ...(first === undefined ? { keep: true } : {}), add: [...(first == null ? [] : [first]), ...st.more] });
    mine.lines[sc] = list.sort((a, b) => (b.n ?? 0) - (a.n ?? 0)); // 같은 줄이 여럿이면 뒤에서부터 바꿔야 차례가 안 밀린다
  }, soft);
}
const rowText = (at, who, text) => { const was = readRow(at); return (was.only ? `〔${was.only}〕` : '') + (who ? who + '　' : '') + text; };
function editText(c, text) {
  const f = DATA.files[c.at], from = c.was ?? c.text ?? c.label;
  edit(() => { mine.texts[f] = [...(mine.texts[f] ?? []).filter(([a]) => a !== from), [from, text]]; }, true);
}

// ── 맵과 자리
const ORDER = ['본편', 'LINK', '관계', '돌발', 'PULSE', '활동', '데뷔 뒤', '업무', '결산'];
const OLDMAPS = uniq([...ORDER, ...VIEWS.map((v) => v.area)]).filter((a) => VIEWS.some((v) => v.area === a && !v.old));
const maps = () => [...OLDMAPS.map((name) => ({ id: name, name })), ...Object.entries(DB.maps).map(([id, m]) => ({ id, ...m, own: true }))];
const mapName = (id) => DB.maps[id]?.name ?? id;
const placed = (v) => !!v.area;
const inMap = (id) => [...EV.values()].filter((v) => v.area === id && !v.old);
const firstAt = new Map(); VIEWS.forEach((v, i) => { for (const k of [v.area + '|' + v.lane, v.area + '|' + v.lane + '|' + (v.sub ?? '')]) if (!firstAt.has(k)) firstAt.set(k, i); });
const byFirst = (key) => (a, b) => (firstAt.get(key(a)) ?? 1e6) - (firstAt.get(key(b)) ?? 1e6);
const laneNames = (id) => uniq([...(DB.maps[id]?.lanes ?? []), ...inMap(id).map((v) => v.lane)]).sort(DB.maps[id] ? () => 0 : byFirst((l) => id + '|' + l));
const weekday = (s) => (s === '주말' ? 5 : WEEK.indexOf(s));
const isWeekday = (s) => !!s && (s === '주말' || (s.length === 1 && WEEK.includes(s)));
function subNames(id, lane) {
  const l = uniq(inMap(id).filter((v) => v.lane === lane && timed(v)).map((v) => v.sub ?? ''));
  return l.sort((a, b) => (isWeekday(a) && isWeekday(b) ? weekday(a) - weekday(b) : byFirst((s) => `${id}|${lane}|${s}`)(a, b)));
}
/** 본편에서 그날의 가지 */
function seatOf(day, was) {
  const w = Math.floor(day / 7) + 1, d = WEEK[day % 7];
  if (w > 12) return { area: '본편', lane: was.lane ?? '9~12주', sub: was.sub };
  if (w > 8) return { area: '본편', lane: '9~12주', sub: w + '주' };
  return { area: '본편', lane: w + '주', sub: day % 7 > 4 && firstAt.has(`본편|${w}주|주말`) ? '주말' : d };
}
/** 가지가 뜻하는 날. 없으면 undefined = 조건이 맞는 첫날 */
function dayOf({ area, lane, sub }) {
  const w = area === '본편' && /^(\d+)주$/.exec(lane)?.[1];
  if (w && isWeekday(sub)) return (w - 1) * 7 + weekday(sub);
  const s = area === '본편' && lane === '9~12주' && /^(\d+)주$/.exec(sub ?? '')?.[1];
  return s ? (s - 1) * 7 : undefined;
}
const fileOrder = (id) => DB.days[id]?.order ?? Object.keys(DB.days).indexOf(id) * 10;
const rowOf = (v) => DB.days[sceneOf(v.id) || v.id];
/** 한 가지 안의 차례. 있던 것은 자료의 차례대로, 옮기거나 새로 놓은 것은 시간대와 order로 끼운다 */
function itemsOf(area, lane, sub) {
  const all = inMap(area).filter((v) => v.lane === lane && timed(v) && (sub === undefined || (v.sub ?? '') === sub));
  const out = all.filter((v) => !v.own && !v.moved).sort((a, b) => a.order - b.order);
  const key = (v) => { const r = rowOf(v); return r && r.day !== undefined ? [r.day, RANK[r.spot], fileOrder(sceneOf(v.id) || v.id)] : null; };
  const less = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
  const late = all.filter((v) => v.own || v.moved).sort((a, b) => { const x = key(a), y = key(b); return x && y ? (less(x, y) ? -1 : 1) : a.order - b.order; });
  for (const v of late) {
    const k = area === '본편' ? key(v) : null;
    let i = out.findIndex((o) => { const ok = key(o); return k ? ok && less(k, ok) : (rowOf(o)?.day === undefined || !o.own) && o.order > v.order; });
    if (i < 0) i = out.length;
    out.splice(i, 0, v);
  }
  return out;
}
const lockText = (v) => {
  const sc = sceneOf(v.id);
  return v.own ? '' : !sc || !DB.days[sc] ? '게임이 정한 때에 나와서 자리를 못 옮겨요.' : DATA.lock?.[sc] ?? '';
};
/** 이벤트를 그 가지에 놓는다. before = 이 이벤트 앞에(없으면 맨 뒤). 본편 시간표의 날에 놓으면 메인이 된다. keep = 나오는 때는 두고 자리만 */
function seat(id, at, before, keep) {
  const v = EV.get(id), key = sceneOf(id) || id, day = keep ? undefined : dayOf(at), was = DB.days[key];
  if (sceneOf(id) && day === undefined) { toast('본편 장면은 주와 요일이 있는 가지에만 놓을 수 있어요.'); return false; }
  const list = itemsOf(at.area, at.lane, at.sub ?? '').filter((x) => x.id !== id), i = before ? list.findIndex((x) => x.id === before) : list.length;
  const [a, b] = [list[i - 1], list[i]], row = { ...was };
  if (day === undefined) Object.assign(row, { spot: was?.spot ?? 'night', order: between(a?.order, b?.order) }); // 날을 정해 둔 것은 맵을 옮겨도 그날에 나온다
  else {
    const spot = pickSpot(was?.spot ?? 'night', a && rowOf(a)?.spot, b && rowOf(b)?.spot);
    if (row.time && spot !== was?.spot) row.time = CLOCK[spot];
    if (v.own) delete row.until; else if (was?.until !== undefined) row.until = day + was.until - was.day;
    Object.assign(row, { day, spot, order: orderIn(key, day, spot, a, b) });
  }
  if (v.own) Object.assign(row, { map: at.area, lane: at.lane, sub: at.sub || undefined });
  edit(() => putRow(key, row));
  return true;
}
const putRow = (key, row) => { mine.days[key] = JSON.parse(JSON.stringify(row)); }; // 빈 칸은 빠진다
const between = (a, b) => (a === undefined ? (b === undefined ? 10 : b - 1) : b === undefined ? a + 10 : (a + b) / 2);
/** 앞뒤 이벤트 사이에 들어갈 시간대. 지금 시간대가 그 사이면 그대로 */
function pickSpot(now, a, b) {
  const lo = RANK[a] ?? 0, hi = RANK[b] ?? 4;
  if (RANK[now] >= Math.min(lo, 4) && RANK[now] <= hi) return now;
  return [a, b].find((s) => SPOTS[s]) ?? 'night';
}
/** 같은 날 같은 시간대 안의 order */
function orderIn(key, day, spot, a, b) {
  const same = Object.keys(DB.days).filter((k) => k !== key && DB.days[k].day === day && DB.days[k].spot === spot).map((k) => [k, fileOrder(k)]).sort((x, y) => x[1] - y[1]);
  if (!same.length) return 10;
  const of = (v) => same.findIndex(([k]) => v && k === (sceneOf(v.id) || v.id)), ib = of(b), ia = of(a), i = ib >= 0 ? ib : ia >= 0 ? ia + 1 : b && RANK[rowOf(b)?.spot] >= RANK[spot] && !a ? 0 : same.length;
  return between(same[i - 1]?.[1], same[i]?.[1]);
}

// ── 화면 상태
const ui = { page: '맵', map: '전체', db: '이벤트', item: null, sel: null, path: null, pick: null, chip: '전체', open: new Set(), by: new Set(), playAs: '', cam: { x: 0, y: 0, z: 1 }, q: '', only: '', panel: null, want: null, full: false, detail: false };
const app = document.getElementById('app');
const face = (id) => h('img', { src: DATA.faces[id], alt: '', draggable: false });
const KINDICON = { LINK: 'LINK', 단톡: 'LINK', 전화: 'LINK', 메일: '이벤트', PULSE: 'PULSE', 업무: '업무', 결과: '결산', 알림: '돌발' };
function avatar(v) {
  const m = (v.who ?? []).filter((x) => DATA.faces[x]);
  return m.length === 1 ? h('span.av', {}, face(m[0])) : m.length ? h('span.av.two', {}, face(m[0]), face(m[1])) : h('span.av', {}, icon(KINDICON[v.kind] ?? '본편'));
}

// ── 마인드맵 나무
function evNode(id, key, trail, { ref, from } = {}) {
  const v = EV.get(id), k = key + '>' + id, open = ui.open.has(k), up = [...trail, id], kids = [];
  const isFrom = (c) => from && atoms(c).some((a) => { const f = link(a); return f && f.ev === from.ev && (!from.ans || f.ans === from.ans); });
  const cond = [...rows(v.cond), ...rows(v.add)].filter((c) => !isFrom(c));
  const later = (bySeen.get(id) ?? []).filter((x) => x !== id && !EV.get(x).old && !trail.includes(x));
  const more = v.pages.flatMap((p) => p.list).reduce((n, c) => n + (c.opts?.length ?? 0) + (c.arms?.length ?? 0) + (c.c === 'set' ? 1 : 0), 0)
    + v.pages.filter((p) => p.end || (!p.first && !p.list.some((c) => c.c === 'ask'))).length + later.length;
  if (open) {
    if (v.own) ownKids(v, k, up, kids);
    else for (const p of v.pages) {
      if (p.first) for (const c of p.list) for (const o of c.opts ?? []) kids.push(ansNode(v, o, k, up));
      else if (!pageFrom(v, p)) kids.push(pageNode(v, p, k, up));
      if (p.end) kids.push({ t: 'val', k: `${k}=${p.id}`, text: p.end.map((f) => setText(f)), kids: [] });
    }
    for (const x of later) kids.push(evNode(x, k, up, { ref: true, from: { ev: id } }));
  }
  const node = { t: 'ev', k, id, ref, more, open, kids };
  return cond.length ? { t: 'cond', k: k + '#c', rows: cond, more: 0, kids: [node] } : node;
}
/** 새 이벤트: 지표 바꾸기는 한 줄로 묶고 갈래를 그 뒤에 */
function ownKids(v, k, up, kids) {
  const list = v.pages[0].list, sets = list.filter((c) => c.c === 'set');
  const val = sets.length ? { t: 'val', k: k + '=v', text: sets.map(setText), kids: [] } : null;
  if (val) kids.push(val);
  for (const c of list) {
    if (c.c === 'ask') for (const o of c.opts) kids.push(ansNode(v, o, k, up));
    if (c.c !== 'if') continue;
    const od = oddsOf(list, c);
    for (const [i, a] of c.arms.entries()) (val?.kids ?? kids).push({ t: 'ans', k: `${k}?${a.id}`, label: armText(c, a), fx: od ? [pct(od[i])] : [], id: v.id, kids: a.go && EV.has(a.go) && !up.includes(a.go) ? [evNode(a.go, `${k}?${a.id}`, up, { ref: true })] : [] });
  }
}
/** 이 쪽이 앞쪽의 어느 답에서 이어지는가 */
const pageFrom = (v, p) => atoms(p.cond).map((a) => [link(a), a.not]).find(([f, not]) => f?.ev === v.id && f.ans !== undefined && !not)?.[0];
function pageNode(v, p, k, up) {
  const key = k + '/' + p.id;
  return { t: 'page', k: key, id: v.id, p, say: p.list.find((c) => c.c === 'say'), kids: up.includes(p) ? [] : p.list.flatMap((c) => c.opts ?? []).map((o) => ansNode(v, o, key, [...up, p])) };
}
function ansNode(v, o, k, up) {
  const key = k + '?' + o.id, kids = [];
  for (const p of v.pages) if (!p.first && !up.includes(p) && atoms(p.cond).some((a) => { const f = link(a); return f?.ev === v.id && f.ans === o.id && !a.not; })) kids.push(pageNode(v, p, key, up));
  for (const x of byAns.get(v.id + '|' + o.id) ?? []) if (EV.has(x) && !EV.get(x).old && !up.includes(x)) kids.push(evNode(x, key, up, { ref: true, from: { ev: v.id, ans: o.id } }));
  return { t: 'ans', k: key, label: readable(o.label) || '빈 답', fx: fxTexts(o), id: v.id, ans: o.id, kids };
}
/** 답에 걸린 지표. 자료에 글로 적힌 것과 툴로 더한 것 */
const fxTexts = (o) => [...(o.fx ?? []), ...(o.more ?? [])].map((f) => (typeof f === 'string' ? f : setText(f)));
/** 흐린 가지의 이벤트. 조건과 이어지는 것은 그 이벤트 자리에서 본다 */
const faintNode = (v, key) => ({ t: 'ev', k: key + '>' + v.id, id: v.id, ref: true, faint: true, more: 0, kids: [] });
function mapNode(id) {
  const soft = id === '본편' ? faints().map((v) => [v, faintLanes(v)]) : [], of = (lane) => soft.filter(([, l]) => l.includes(lane)).map(([v]) => v);
  const root = { t: 'root', k: id, label: mapName(id), open: true, count: inMap(id).length, more: 0, kids: laneNames(id).map((lane) => {
    const k = id + '|' + lane, all = itemsOf(id, lane), maybe = of(lane), subs = subNames(id, lane), open = ui.open.has(k), at = { area: id, lane };
    const list = (sub, key) => [...itemsOf(id, lane, sub).map((v) => evNode(v.id, key, [])), { t: 'add', k: key + '+', at: { ...at, sub }, more: 0, kids: [] }];
    const kids = !open ? [] : subs.length > 1 || subs[0] ? subs.map((s) => {
      const sk = k + '|' + s, so = !ui.open.has(sk + '!');
      return { t: 'sub', k: sk, label: s || '그 밖', more: itemsOf(id, lane, s).length, open: so, flip: true, at: { ...at, sub: s }, kids: so ? list(s, sk) : [] };
    }) : list('', k);
    if (open && id === '본편' && /^\d+주$/.test(lane) && subs.length) kids.push({ t: 'add', k: k + '+', at: { ...at, days: true }, label: '＋ 다른 요일', more: 0, kids: [] });
    if (open && maybe.length) {
      const sk = k + '|~', so = !ui.open.has(sk + '!');
      kids.push({ t: 'sub', k: sk, label: '이 주에 뜰 수 있어요', faint: true, flip: true, open: so, more: maybe.length, kids: so ? maybe.map((v) => faintNode(v, sk)) : [] });
    }
    return { t: 'lane', k, label: lane, more: all.length + maybe.length, open, at: { ...at, sub: '' }, kids };
  }) };
  const rest = of(ANYTIME), k = id + '|' + ANYTIME, open = ui.open.has(k);
  if (rest.length) root.kids.push({ t: 'lane', k, label: ANYTIME, faint: true, more: rest.length, open, kids: open ? rest.map((v) => faintNode(v, k)) : [] });
  return root;
}
function tree() {
  if (ui.map !== '전체') return mapNode(ui.map);
  const kids = maps().map(({ id, name, own }) => ({ t: 'lane', k: '*' + id, label: name, count: inMap(id).length, map: id, more: 0,
    kids: [{ t: 'cloud', k: `*${id}|`, map: id, lanes: laneNames(id).map((l) => [l, itemsOf(id, l).length]).filter(([, n]) => n || own), kids: [] }] }));
  return { t: 'root', k: '*', label: 'DEBUT', count: [...EV.values()].filter((v) => !v.old).length, open: true, more: 0, kids, both: true };
}

// ── 그리기
let W, stage, nodes = new Map();
function draw(n) {
  const tap = (ev) => { ev.stopPropagation(); toggle(n); };
  const more = n.more ? h('span.more', { role: 'button', tabIndex: 0, 'aria-expanded': String(!!n.open), 'aria-label': n.open ? '접기' : `${n.more}개 펼치기`, onclick: tap, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tap(ev); } } }, n.open ? '−' : String(n.more)) : null;
  switch (n.t) {
    case 'root': return h('button.n.root', { onclick: () => fit() }, n.label, h('small', {}, `이벤트 ${comma(n.count)}개`));
    case 'lane': return h('button.n.' + (n.map ? 'lane' : 'lane.small') + (n.faint ? '.faint' : ''), { onclick: () => (n.map ? toMap(n.map) : toggle(n)) }, n.label, n.map && h('small', {}, String(n.count)), more);
    case 'cloud': return h('div.n.cloud', {}, n.lanes.map(([l, c]) => h('button', { onclick: () => toMap(n.map, l) }, l, h('small', {}, String(c)))));
    case 'sub': return h('button.n.sub' + (n.faint ? '.faint' : ''), { onclick: () => toggle(n) }, n.label, more);
    case 'cond': return h('div.n.cond.k-' + kindOf(n.rows[0]).replace(' ', ''), {}, n.rows.map((c) => h('p', {}, textOf(c))));
    case 'val': return h('div.n.val', {}, n.text.map((t) => h('p', {}, t)));
    case 'ans': return h('button.n.ans', { onclick: () => select(n.id, n) }, h('span', {}, n.label), n.fx.length ? h('em', {}, n.fx.join(' · ')) : null);
    case 'add': return h('button.n.add', { onclick: () => place(n.at) }, n.label ?? '＋ 이벤트 놓기');
    case 'page': return h('button.n.ev', { onclick: () => select(n.id, n) }, h('span.av', {}, icon('LINK')), h('span', {}, h('b', {}, n.say ? readable(n.say.text) : n.p.kind), h('small', {}, [n.p.wait, n.p.kind].filter(Boolean).join(' · '))));
  }
  const v = EV.get(n.id), at = n.ref ? v.when : [v.lane, v.sub].reduce((w, x) => (x && w.startsWith(x + ' ') ? w.slice(x.length + 1).replace(/^· /, '') : w), v.when);
  const mark = branchOf(v) !== 'main' && branchTag(v), from = n.faint && v.area !== '본편' ? mapName(v.area) : v.kind;
  return h('button.n.ev' + (n.ref ? '.ref' : '') + (n.faint ? '.faint' : '') + (ui.sel === n.id ? '.sel' : ''), { onclick: () => (n.faint && v.area !== '본편' ? go(n.id) : select(n.id, n)) }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, mark, mark && ' ', v.for && h('span.tag.for', {}, `${v.for.length}명`), v.for && ' ', placed(v) ? `${at} · ${from}` : v.when)), more);
}
const GAPX = { root: 64, lane: 56, sub: 44, ev: 60, ans: 48, cond: 26, page: 48, val: 48 };
const gapY = (n) => (n.both ? 34 : n.t === 'root' ? 14 : n.t === 'lane' ? (n.map ? 8 : 20) : 12);
/** 화면 가운데에서 가까운 차례로. 다시 그린 뒤에도 보던 자리를 지킨다 */
const nearCenter = () => { const x = (stage.clientWidth / 2 - ui.cam.x) / ui.cam.z, y = (stage.clientHeight / 2 - ui.cam.y) / ui.cam.z; return [...nodes.values()].map((n) => ({ k: n.k, x: n.x, y: n.y, d: Math.hypot(n.x + n.w / 2 - x, n.y + n.h / 2 - y) })).sort((a, b) => a.d - b.d); };
function render(anchor) {
  if (ui.page !== '맵') return;
  const hot = document.activeElement?.closest?.('.n'), inner = hot === document.activeElement ? '' : '.more';
  const was = nodes.get(anchor), keep = was ? [{ k: anchor, x: was.x, y: was.y }] : nearCenter(), root = tree(), left = new Set();
  const wires = svg('svg', { class: 'wires' });
  nodes = new Map(); W.replaceChildren(wires);
  if (root.both) { // 왼쪽 오른쪽에 고르게
    const size = (n) => (n.kids.length ? n.kids.reduce((a, c) => a + size(c), 0) : 1 + (n.lanes?.length ?? 0) / 3);
    let a = 0, b = 0; for (const c of root.kids) if (a <= b) a += size(c) + .5; else { left.add(c); b += size(c) + .5; }
  }
  const mount = (n, up, l) => { Object.assign(n, { up, l, el: draw(n) }); if (l) n.el.classList.add('l'); n.el.dataset.k = n.k; W.append(n.el); nodes.set(n.k, n); for (const c of n.kids) mount(c, n, n.both ? left.has(c) : l); };
  mount(root, null, false);
  for (const n of nodes.values()) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; }
  layout(root, left);
  for (const n of nodes.values()) {
    n.el.style.left = n.x + 'px'; n.el.style.top = n.y + 'px';
    const u = n.up; if (!u) continue;
    const x1 = n.l ? u.x : u.x + u.w, x2 = n.l ? n.x + n.w : n.x, y1 = u.y + u.h / 2, y2 = n.y + n.h / 2, m = (x1 + x2) / 2;
    n.wire = svg('path', { d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, class: n.faint ? 'faint' : u.t === 'ans' || n.t === 'ans' ? 'ans' : '' }); wires.append(n.wire);
  }
  const hold = keep.find((n) => nodes.has(n.k));
  if (hold) { const n = nodes.get(hold.k); ui.cam.x += (hold.x - n.x) * ui.cam.z; ui.cam.y += (hold.y - n.y) * ui.cam.z; }
  light(); cam();
  const back = hot && nodes.get(hot.dataset.k)?.el; (inner && back ? $(inner, back) : back)?.focus({ preventScroll: true });
}
function layout(root, left) {
  const tall = (n, kids = n.kids) => (n.tall = Math.max(n.h, kids.reduce((s, c) => s + tall(c), 0) + Math.max(0, kids.length - 1) * gapY(n)));
  const lay = (n, x, y, dir, kids = n.kids) => {
    n.x = dir < 0 ? x - n.w : x; n.y = y - n.h / 2;
    let t = y - (kids.reduce((s, c) => s + c.tall, 0) + Math.max(0, kids.length - 1) * gapY(n)) / 2;
    for (const c of kids) { lay(c, dir < 0 ? n.x - GAPX[n.t] : n.x + n.w + GAPX[n.t], t + c.tall / 2, dir); t += c.tall + gapY(n); }
  };
  if (root.both) {
    const R = root.kids.filter((c) => !left.has(c)), L = root.kids.filter((c) => left.has(c));
    tall(root, L); lay(root, root.w, 0, -1, L); tall(root, R); lay(root, 0, 0, 1, R); return;
  }
  tall(root); lay(root, 0, 0, 1);
  const open = root.kids.filter((c) => c.open); if (open.length === 1) root.y = open[0].y + (open[0].h - root.h) / 2;
}
/** 고른 이벤트까지 오는 길과 걸러 본 조건을 밝힌다 */
function light() {
  W.classList.toggle('dim', ui.chip !== '전체');
  for (const n of nodes.values()) { n.el.classList.remove('on'); n.wire?.classList.remove('on'); }
  if (ui.chip !== '전체') for (const n of nodes.values()) if (n.t === 'cond' && n.rows.some((c) => kindOf(c) === ui.chip)) { n.el.classList.add('on'); n.kids[0].el.classList.add('on'); }
  if (ui.sel) for (let n = nodes.get(ui.path); n; n = n.up) { n.el.classList.add('on'); n.wire?.classList.add('on'); }
}
const cam = () => { W.style.transform = `translate(${ui.cam.x}px,${ui.cam.y}px) scale(${ui.cam.z})`; const t = $('.zoom .pct'); if (t) t.textContent = pct(ui.cam.z); };
function fit(max = 1, min = .3) {
  const l = [...nodes.values()]; if (!l.length) return;
  const x0 = Math.min(...l.map((n) => n.x)), y0 = Math.min(...l.map((n) => n.y)), x1 = Math.max(...l.map((n) => n.x + n.w)), y1 = Math.max(...l.map((n) => n.y + n.h));
  const w = stage.clientWidth, H = stage.clientHeight, top = H < 440 ? 16 : 60, foot = ui.map === '전체' ? 72 : 20, side = w < 900 ? 24 : 80, z = Math.max(min, Math.min(max, (w - side) / (x1 - x0), (H - top - foot - 20) / (y1 - y0)));
  ui.cam = { z, x: ui.map === '전체' || (x1 - x0) * z <= w - side ? (w - (x1 - x0) * z) / 2 - x0 * z : side / 2 - x0 * z, y: top + (H - top - foot) / 2 - ((y0 + y1) / 2) * z }; cam();
}
function look(k, z, at = .34) {
  const n = nodes.get(k); if (!n) return; if (z) ui.cam.z = z;
  ui.cam.x = stage.clientWidth * at - (n.x + n.w / 2) * ui.cam.z; ui.cam.y = stage.clientHeight / 2 - (n.y + n.h / 2) * ui.cam.z; cam();
}
function toggle(n) { const k = n.flip ? n.k + '!' : n.k; ui.open.has(k) ? ui.open.delete(k) : ui.open.add(k); render(n.k); }
function zoomAt(f, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  const z = Math.min(1.6, Math.max(.12, ui.cam.z * f)), r = z / ui.cam.z;
  ui.cam = { z, x: x - (x - ui.cam.x) * r, y: y - (y - ui.cam.y) * r }; cam();
}
function select(id, n) {
  Object.assign(ui, { sel: id, path: n?.k ?? ui.path, pick: n?.ans ?? null });
  if (n?.t === 'ev' && n.more && !n.open) ui.open.add(n.k);
  openPane(() => (EV.has(id) ? post(EV.get(id)) : null)); render(n?.k);
}
/** 어디에 있든 그 이벤트 자리로 */
function go(id) {
  const v = EV.get(id); if (!v) return;
  if (!placed(v) || v.old) return openItem('이벤트', id);
  const soft = !timed(v), name = soft ? faintLanes(v)[0] : v.lane, lane = v.area + '|' + name;
  const k = soft ? lane + (name === ANYTIME ? '' : '|~') : subNames(v.area, v.lane).some(Boolean) ? `${lane}|${v.sub ?? ''}` : lane;
  if (!ui.open.has(lane)) for (const l of laneNames(v.area)) ui.open.delete(v.area + '|' + l);
  ui.open.add(lane); ui.open.delete(k + '!'); ui.open.add(k + '>' + id);
  Object.assign(ui, { page: '맵', map: v.area, sel: id, path: k + '>' + id, pick: null });
  openPane(() => (EV.has(id) ? post(EV.get(id)) : null)); paint(); look(ui.path, .82, .27);
}
function openItem(db, id) { Object.assign(ui, { page: '데이터베이스', db, item: id, q: '', only: '', detail: true }); ui.sel = null; openPane(null); paint(); $('.items .on')?.scrollIntoView({ block: 'center' }); $('.detail').focus({ preventScroll: true }); }

// ── 오른쪽 읽는 칸
function openPane(make) { ui.panel = make; ui.panelTop = true; panel(); }
function panel() {
  const kids = ui.panel?.(); let p = $('.pane');
  document.body.classList.toggle('open', !!kids);
  if (!kids) { ui.panel = null; p?.remove(); return; }
  if (!p) { p = h('aside.pane', { 'aria-label': '자세히', tabIndex: -1 }); app.append(p); }
  const first = ui.panelTop, y = first ? 0 : p.scrollTop; ui.panelTop = false; p.replaceChildren(...kids.flat(9).filter(Boolean)); p.scrollTop = y;
  if (first) p.focus({ preventScroll: true }); // 글쇠로 쓰면 연 칸에서 이어 간다
}
const close = () => { const k = ui.path; ui.sel = ui.path = null; openPane(null); render(); nodes.get(k)?.el.focus({ preventScroll: true }); };
const bar = (text, ...kids) => h('div.bar', {}, h('span', {}, text), kids, iconBtn('x', '닫기', close));
const sayRead = (c) => { const who = nameOf(c.who); return h('p' + (who ? '.d' : ''), {}, c.only && h('i', {}, typeof c.only === 'string' ? c.only : textOf(c.only)), who && h('b', {}, who), readable(c.text)); };
const whyOne = (c) => { const f = atoms(c).map(link).find(Boolean), src = f && EV.get(f.ev), k = kindOf(c); return h(src ? 'button' : 'div', src ? { onclick: () => go(f.ev) } : {}, kindTag(atoms(c)[0]?.in ? '팀' : k), h('span', {}, textOf(c)), src && icon('next')); };
const why = (c) => (c.any?.length > 1 ? [h('p.or', {}, '아래 가운데 하나'), ...c.any.map(whyOne)] : [whyOne(c)]);
const card = (id, note) => { const v = EV.get(id); return h('button.go', { onclick: () => go(id) }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, note ?? `${v.when} · ${v.kind}`))); };
const spotLine = (v) => [mapName(v.area), v.lane, v.sub].filter(Boolean).join(' · ');
function post(v) {
  const next = (bySeen.get(v.id) ?? []).filter((x) => x !== v.id && !EV.get(x).old);
  const cond = [...rows(v.cond), ...rows(v.add)];
  const mine = v.own || (sceneOf(v.id) && DB.days[sceneOf(v.id)]);
  return [bar(spotLine(v), h('button.btn.soft', { onclick: () => openItem('이벤트', v.id) }, icon('edit'), '고치기')),
    h('article.post', {}, h('h2', {}, v.title), h('div.by', {}, avatar(v), h('span', {}, h('b', {}, (v.who ?? []).map(nameOf).join(' · ') || v.kind), h('small', {}, branchTag(v), ' ', `${v.when} · ${v.kind}`))),
      v.own && placed(v) && [h('h3', {}, '나오는 때'), seatForm(v)],
      cond.length ? [h('h3', {}, '나오는 조건'), h('div.why', {}, cond.map(why))] : null,
      v.pages.map((p) => pageRead(v, p)),
      !v.own && mine && [h('h3', {}, '나오는 때'), seatForm(v)],
      next.length ? [h('h3', {}, '이 이벤트를 보면 이어지는 것'), next.map((x) => card(x))] : null)];
}
/** 한 쪽을 차례대로. 이어진 글은 한 덩어리로 묶고, 길면 앞을 접는다 */
function pageRead(v, p) {
  const out = [], says = p.list.filter((c) => c.c === 'say' && !c.gone), cut = says.length > 14 && !ui.whole?.has(v.id + p.id);
  if (!p.first) out.push(h('h3', {}, [p.wait, p.kind].filter(Boolean).join(' · ')), p.cond && h('div.why', {}, rows(p.cond).map(why)));
  let run = [], head = false;
  const flush = () => {
    if (!run.length) return;
    if (cut && run.length > 8) out.push(h('button.fold', { style: 'margin-top:20px', onclick: () => { (ui.whole ??= new Set()).add(v.id + p.id); panel(); } }, `앞 이야기 ${run.length - 8}줄 펼치기`));
    out.push(h('div.txt', {}, (cut ? run.slice(-8) : run).map(sayRead))); run = [];
  };
  for (const c of p.list) {
    if (c.c === 'say') { if (!c.gone) run.push(c); continue; }
    flush();
    if (c.c === 'ask') for (const o of c.opts) out.push(optRead(v, o));
    else { if (!head) out.push(h('h3', {}, '지표와 조건 분기')); head = true; out.push(h('div.cmds', {}, cmdRead(p.list, c))); }
  }
  flush();
  if (p.end) out.push(h('h3', {}, '다 보면'), h('div.fxs', {}, p.end.map((f) => h('span.tag.k-지표', {}, setText(f)))));
  return out;
}
function optRead(v, o) {
  const on = ui.pick === o.id, fx = fxTexts(o), to = (byAns.get(v.id + '|' + o.id) ?? []).filter((x) => x !== v.id && EV.has(x) && !EV.get(x).old);
  return [h('button.opt' + (on ? '.on' : ''), { 'aria-expanded': String(on), onclick: () => { ui.pick = on ? null : o.id; panel(); } }, readable(o.label) || '빈 답', fx.length ? h('span.fx', {}, fx.join(' · ')) : null),
    on && [h('div.txt', {}, (o.list ?? []).filter((c) => !c.gone).map(sayRead)), to.map((x) => card(x))]];
}
const COL = ['#246aff', '#8fb2ff', '#cdd4dc', '#f0c987'];
const oddsBar = (od) => h('div.barx', { title: '처음 값으로 셈한 비율' }, od.map((p, i) => p > 0 && h('i', { style: `flex:${p};background:${COL[i % 4]}` })));
function cmdRead(list, c) {
  if (c.c === 'set') return h('div.cmd', {}, kindTag('지표'), h('b', {}, setText(c)));
  const od = oddsOf(list, c);
  return h('div.branch', {}, h('div.cmd', {}, h('span.tag.k-답', {}, '조건 분기'), c.stat && [h('b', {}, statText(c)), h('span', {}, '값에 따라')]),
    c.arms.map((a, i) => h('div.arm', {}, h('div.cmd', {}, h('i', { style: `background:${COL[i % 4]}` }), h('span.min', {}, h('b', {}, armText(c, a))), od && h('span.pct', {}, pct(od[i])), icon('next'), h('span', {}, EV.get(a.go)?.title ?? '그대로 이어 가기')))),
    od && oddsBar(od));
}

// ── 고치는 칸의 조각
const optRow = (o) => (Array.isArray(o) ? o : [o, o]);
const sel = (label, v, opts, on) => { const s = h('select', { 'aria-label': label, onchange: () => on(s.value) }, opts.map((o) => (o.group ? h('optgroup', { label: o.group }, o.list.map((x) => h('option', { value: x[0], selected: x[0] === v }, x[1]))) : h('option', { value: optRow(o)[0], selected: optRow(o)[0] === v }, optRow(o)[1])))); return s; };
const numIn = (label, v, on, p = {}) => { const i = h('input', { type: 'number', 'aria-label': label, value: v, ...p, onchange: () => { const n = Number(i.value); if (i.value === '' || !Number.isFinite(n)) i.value = v; else on(n); } }); return i; };
const money = (stat) => (stat === 'balance' ? { className: 'money' } : {});
const seg = (v, opts, on, p = {}) => h('div.seg', { role: 'group', ...p }, opts.map((o) => { const [k, t] = optRow(o); return h('button' + (k === v ? '.on' : ''), { 'aria-pressed': String(k === v), onclick: () => k !== v && on(k) }, t); }));
const plus = (text, onclick, cls = 'plus') => h('button.' + cls, { onclick }, '＋ ' + text);
/** 그 자리에서 고치는 글. enter = 다음 줄로, erase = 빈 줄에서 지우기 */
function typed(tag, v, hint, on, { enter, erase, must } = {}) {
  const read = (el) => el.innerText.replace(/\n+$/, '').trim();
  const e = h(tag, { contentEditable: 'plaintext-only', spellcheck: false, 'data-hint': hint, role: 'textbox', 'aria-label': hint,
    onblur: () => { const x = read(e); if (x === v) return; if (!x && must) { e.textContent = v; return; } v = x; on(x); },
    onkeydown: (ev) => {
      if (ev.isComposing) return;
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); const x = read(e); e.blur(); if (x && enter) enter(); }
      if (ev.key === 'Backspace' && erase && !e.textContent) { ev.preventDefault(); erase(); }
      if (ev.key === 'Escape') { ev.stopPropagation(); e.textContent = v; e.blur(); }
    } }, v);
  if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true';
  return e;
}
/** 글 칸과 「값 · 이름 넣기」. save에는 id로 바꾼 글을 준다 */
function textBox(tag, raw, hint, save, opts) {
  const el = typed(tag, readable(raw), hint, (v) => save(keepTokens(v)), opts), slot = h('div.slot');
  let at = null;
  const caret = () => { const sel = getSelection(); if (!sel.rangeCount || !el.contains(sel.anchorNode)) return; const r = sel.getRangeAt(0).cloneRange(); r.setStart(el, 0); at = r.toString().length; };
  for (const on of ['keyup', 'pointerup', 'input']) el.addEventListener(on, caret);
  const insert = (token) => {
    const text = el.textContent, i = at ?? text.length, add = readable(token);
    el.focus(); el.textContent = text.slice(0, i) + add + text.slice(i); el.blur(); at = i + add.length; // 벗어날 때 저장한다
    slot.replaceChildren(); el.focus(); getSelection().collapse(el.firstChild, at);
  };
  const form = () => openForm(slot, miniForm({ what: '이름', who: firstWho(), pair: '' }, (c, change) => {
    const stat = STAT.get(c.what.slice(2));
    return [sel('넣을 것', c.what, [{ group: '이름', list: ['이름', '그룹', ...(inFor() ? ['@me'] : []), ...MEMBERS.map((m) => '@' + m.id)].map((k) => [k, TOKENS.get(k)]) },
      ...numOpts().map((g) => ({ group: g.group, list: g.list.map(([id, name]) => ['s:' + id, name]) }))], (v) => change(() => { c.what = v; })),
    c.what.startsWith('s:') && stat.who === 'member' && sel('누구', c.who, memberOpts(), (v) => { c.who = v; }),
    sel('조사', c.pair, [['', '조사 없이'], ...['이/가', '은/는', '을/를', '과/와', '으로/로'].map((x) => [x, x])], (v) => { c.pair = v; })];
  }, ({ what, who, pair }) => {
    const id = what.slice(2), base = what.startsWith('s:') ? `@${id}:${STAT.get(id).who === 'member' ? who : STAT.get(id).who}` : what;
    insert(`{${base}${pair ? ':' + pair : ''}}`);
  }));
  return h('div.textbox', {}, el, h('button.put', { onmousedown: (ev) => ev.preventDefault(), onclick: form }, '값 · 이름 넣기'), slot);
}
const WHOTEXT = { team: '게임 전체', company: '회사', manager: '나' };
function statOpts() {
  const by = new Map(); for (const s of STAT.values()) put(by, s.own ? '만든 지표' : s.group ?? WHOTEXT[s.who] ?? '멤버', [s.id, s.name]);
  return [...by].sort((a, b) => (b[0] === '만든 지표') - (a[0] === '만든 지표')).map(([group, list]) => ({ group, list }));
}
/** all = 바꾸는 줄에서만 「모든 멤버」를 고를 수 있다 */
const numOpts = () => statOpts().map((g) => ({ group: g.group, list: g.list.filter(([id]) => !isFlag(id)) })).filter((g) => g.list.length);
const statPick = (c, on, all, pre = '', list = statOpts()) => [STAT.get(c.stat)?.who === 'member' && sel(pre + '누구', c.who, [...(all ? [['all', '모든 멤버']] : []), ...memberOpts()], (w) => on(c.stat, w)), sel(pre + '지표', c.stat, list, (x) => on(x, whoFor(x, c.who)))];
/** 지표 바꾸기 한 줄. change(fn)로 c를 고친다 */
function setRow(c, change) {
  const pick = statPick(c, (stat, who) => change(() => { const was = isFlag(c.stat); Object.assign(c, { stat, who }); if (isFlag(stat)) Object.assign(c, { op: '=', a: 1 }); else if (was) c.a = 1; }), true);
  if (isFlag(c.stat)) return [pick, sel('바꿀 값', c.a ? '1' : '0', [['1', '켜기'], ['0', '끄기']], (v) => change(() => { c.a = +v; }))];
  const kind = typeof c.a === 'number' ? 'num' : c.a.rand ? 'rand' : 'stat', first = DATA.stats[0].id;
  return [pick, sel('계산', c.op, Object.entries(OPS), (v) => change(() => { c.op = v; })),
    sel('값의 종류', kind, [['num', '숫자'], ['rand', '랜덤'], ['stat', '다른 지표']], (v) => change(() => { c.a = v === 'rand' ? { rand: [1, 20] } : v === 'stat' ? { stat: STAT.has('vocal') ? 'vocal' : first, who: whoFor(STAT.has('vocal') ? 'vocal' : first) } : 1; })),
    kind === 'num' ? numIn('값', c.a, (v) => change(() => { c.a = v; }), money(c.stat))
      : kind === 'rand' ? [numIn('랜덤 가장 작은 값', c.a.rand[0], (v) => change(() => { c.a.rand = [v, Math.max(v, c.a.rand[1])]; })), h('span', {}, '~'), numIn('랜덤 가장 큰 값', c.a.rand[1], (v) => change(() => { c.a.rand = [Math.min(v, c.a.rand[0]), v]; }))]
        : statPick(c.a, (stat, who) => change(() => { Object.assign(c.a, { stat, who }); })),
    DIVIDE[c.op] && h('small.hint', {}, DIVIDE[c.op]), c.who === 'all' && kind === 'rand' && h('small.hint', {}, '멤버마다 따로 뽑아요.')];
}
const DIVIDE = { '/': '나머지는 버려요. 10 ÷ 6 = 1', '%': '나누고 남은 수예요. 10 ÷ 6이면 4' };
/** 아직 넣지 않은 것을 적는 작은 칸. 「넣기」를 누를 때 done */
function miniForm(value, fields, done) {
  const box = h('div.cmd.mini'), again = () => box.replaceChildren(...[fields(value, (fn) => { fn(); again(); }), h('button.btn.soft', { onclick: () => done(value) }, '넣기'), iconBtn('x', '그만두기', () => box.remove())].flat(9).filter(Boolean));
  again(); return box;
}
const openForm = (slot, form) => { slot.replaceChildren(form); $('select,input', slot)?.focus(); };
/** 지표 꼬리표들과 「＋ 지표」. fixed = 자료에 글로 적힌 것 */
function fxChips(fixed, list, change, who, rest = []) {
  who = inFor() ? 'me' : (who ?? []).find((x) => NAME[x]) ?? MEMBERS[0].id;
  const slot = h('div.slot');
  return [h('div.fxs', {}, (fixed ?? []).map((f) => h('span.tag.k-지표.set', {}, f)),
    (list ?? []).map((f, i) => h('span.tag.k-지표', {}, setText(f), h('button', { title: '빼기', 'aria-label': `${setText(f)} 빼기`, onclick: () => change((l) => l.splice(i, 1)) }, '×'))),
    plus('지표', () => openForm(slot, miniForm({ stat: 'rapport', who, op: '+', a: 1 }, setRow, (f) => change((l) => l.push(f))))), rest), slot];
}
/** 이벤트를 이름으로 찾아 고르는 칸 */
function eventPick(label, ok, on) {
  const ul = h('div.hits.in', { hidden: true }), q = h('input', { type: 'text', placeholder: '이벤트 제목', 'aria-label': label, oninput: () => fill() });
  const fill = () => { const l = []; for (const v of EV.values()) { if (l.length > 30) break; if (!v.old && v.title.includes(q.value.trim()) && ok(v)) l.push(v); } ul.hidden = false; ul.replaceChildren(...(l.length ? l.map((v) => h('button', { onclick: () => { q.value = v.title; ul.hidden = true; on(v); } }, v.title, h('small', {}, `${v.when} · ${v.kind}`))) : [h('p', {}, '찾는 이벤트가 없어요.')])); };
  q.addEventListener('focus', fill); q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) $('button', ul)?.click(); if (ev.key === 'Escape') { ev.stopPropagation(); ul.hidden = true; } });
  return h('div.pick', {}, q, ul);
}
/** 조건: 자료에 있던 것(fixed)은 보기만, 툴로 넣은 것(cond)은 넣고 뺀다. put(새 조건) */
function condBox(cond, putCond, fixed = [], none) {
  const any = !!cond?.any, list = !cond ? [] : cond.all ?? cond.any ?? [cond], slot = h('div.slot');
  const pack = (l, how = any) => putCond(!l.length ? undefined : l.length === 1 ? l[0] : how ? { any: l } : { all: l }), add = (a) => pack([...list, a]);
  /** 상대 지표의 처음 값: 멤버 지표면 다른 멤버의 같은 지표 */
  const other = (c) => (STAT.get(c.stat)?.who === 'member' ? { stat: c.stat, who: MEMBERS.find((m) => m.id !== c.who).id } : { stat: 'popularity', who: 'team' });
  const range = ({ how, n, m }) => (how === 'min' ? { min: n } : how === 'max' ? { max: n } : how === 'eq' ? { min: n, max: n } : how === 'ne' ? { min: n, max: n, not: true } : how === 'mid' ? { min: Math.min(n, m), max: Math.max(n, m) } : how === 'on' ? { min: 1 } : { max: 0 });
  const statForm = (first) => openForm(slot, miniForm({ how: 'min', cmp: '>', to: null, ...first }, (c, change) => [kindTag('지표'), statPick(c, (stat, who) => change(() => Object.assign(c, { stat, who, how: isFlag(stat) ? 'on' : c.how.startsWith('o') ? 'min' : c.how, to: isFlag(stat) ? null : c.to }))),
      isFlag(c.stat) ? sel('값', c.how, [['on', '켜짐'], ['off', '꺼짐']], (v) => { c.how = v; })
        : [sel('상대', c.to ? 'stat' : 'num', [['num', '숫자'], ['stat', '다른 지표']], (v) => change(() => { c.to = v === 'stat' ? other(c) : null; })),
          c.to ? [statPick(c.to, (stat, who) => change(() => { c.to = { stat, who }; }), false, '상대 ', numOpts()), sel('견주기', c.cmp, Object.entries(CMP), (v) => { c.cmp = v; })]
            : [numIn('값', c.n, (v) => { c.n = v; }, money(c.stat)), c.how === 'mid' && [h('span', {}, '~'), numIn('까지', c.m, (v) => { c.m = v; }, money(c.stat))], sel('견주기', c.how, [['min', '이상'], ['max', '이하'], ['eq', '같음'], ['ne', '같지 않음'], ['mid', '사이']], (v) => change(() => { c.how = v; }))]]],
    (c) => {
      const { stat, who, to } = c;
      if (to && to.stat === stat && to.who === who) return toast('같은 지표끼리는 견줄 수 없어요. 다른 지표를 골라 주세요.');
      add(to ? { stat, who, cmp: c.cmp, to: { ...to } } : { stat, who, ...range(c) });
    }));
  const forms = {
    지표: () => statForm({ stat: 'rapport', who: firstWho(), n: 50, m: 80 }),
    '가진 돈': () => { const n = startOf('balance', 'company'); statForm({ stat: 'balance', who: 'company', n, m: n }); },
    '팀에 있는지': () => openForm(slot, miniForm({ who: firstWho(), not: '' }, (c) => [kindTag('팀'), sel('누구', c.who, memberOpts(), (v) => { c.who = v; }), sel('있는지', c.not, [['', '팀에 있으면'], ['1', '팀에 없으면']], (v) => { c.not = v; })],
      ({ who, not }) => add({ in: who, ...(not ? { not: true } : {}) }))),
    답: () => { const row = h('div.cmd.mini', {}, kindTag('답'), eventPick('어느 이벤트의 답', (v) => answersOf(v).length > 0, (v) => {
      const os = answersOf(v), i = sel('어느 답', '', [['', '답 고르기'], ...os.map((o, n) => [String(n), readable(o.label) || '빈 답'])], () => {}), not = sel('골랐는지', '', [['', '고름'], ['1', '안 고름']], () => {});
      const by = v.for && sel('누가', '', [['', inFor() ? '이 멤버' : '아무나'], ...v.for.map((m) => [m, NAME[m]])], () => {});
      row.replaceChildren(...[kindTag('답'), h('b', {}, v.title), by, i, not, h('button.btn.soft', { onclick: () => { const o = os[i.value]; if (!i.value || !o) return i.focus(); add({ ...picked(v, o), ...(by?.value ? { ev: `${v.id}@${by.value}` } : {}), ...(not.value ? { not: true } : {}) }); } }, '넣기'), iconBtn('x', '그만두기', () => row.remove())].filter(Boolean)); i.focus();
    }), iconBtn('x', '그만두기', () => row.remove())); openForm(slot, row); },
    '본 이벤트': () => { const row = h('div.cmd.mini', {}, kindTag('본 이벤트'), eventPick('어느 이벤트', (v) => !deafEnd(v.id), (v) => {
      if (!v.for) return add({ ev: v.id, ...($('select', row).value ? { not: true } : {}) });
      const by = sel('누가 봤는지', '|' + $('select', row).value, seenOpts(v), () => {});
      row.replaceChildren(kindTag('본 이벤트'), h('b', {}, v.title), by, h('button.btn.soft', { onclick: () => { const [m, not] = by.value.split('|'); add({ ev: m ? `${v.id}@${m}` : v.id, ...(not ? { not: true } : {}) }); } }, '넣기'), iconBtn('x', '그만두기', () => row.remove())); by.focus();
    }), sel('봤는지', '', [['', '봄'], ['1', '안 봄']], () => {}), iconBtn('x', '그만두기', () => row.remove())); openForm(slot, row); $('input', row).focus(); },
  };
  return [list.length > 1 && seg(any ? 'any' : 'all', [['all', '모두 맞을 때'], ['any', '하나라도 맞을 때']], (v) => pack(list, v === 'any'), { 'aria-label': '조건을 묶는 방법', class: 'seg over-why' }),
    h('div.why', {}, fixed.map(why), list.map((c, i) => h('div.cut', {}, whyOne(c), iconBtn('x', '조건 빼기', () => pack(list.filter((_, j) => j !== i))))), !fixed.length && !list.length && none && h('p.none', {}, none)),
  h('div.adds.small', {}, Object.entries(forms).map(([k, f]) => plus(k, f, 'add'))), slot];
}

// ── 나오는 때와 자리
const WHENS = [['main', '정한 날 · 시간대에 나와요.'], ['period', '기간 안에 조건이 맞는 첫날에 나와요. 지나면 안 나와요.'], ['cond', '조건이 맞는 첫날에 나와요. 기한은 없어요.']];
const warnCond = () => h('p.warn', {}, '조건이 안 맞으면 이 이벤트는 안 나와요.');
function seatForm(v) {
  const key = sceneOf(v.id) || v.id, r = DB.days[key], lock = lockText(v);
  if (lock) return h('p.none.lock', {}, lock);
  const put = (more) => edit(() => putRow(key, { ...r, ...more }));
  /** 날이나 시간대가 바뀌면 그날의 맨 뒤로. 본편 맵이면 가지도 따라간다. 기간은 길이를 지킨다(until null = 하루) */
  const setDay = (day, spot = r.spot, until = r.until === undefined ? null : day + r.until - r.day) => put({ day, spot, until: until ?? undefined, ...(r.time && spot !== r.spot ? { time: CLOCK[spot] } : {}), order: orderIn(key, day, spot), ...(v.own && v.area === '본편' && day < 84 ? { lane: seatOf(day, {}).lane, sub: seatOf(day, {}).sub } : {}) });
  const fixed = r.day !== undefined, branch = branchOf(v);
  const time = h('input', { type: 'time', 'aria-label': '시각', value: r.time ?? '', onchange: () => put({ time: time.value || undefined }) });
  const list = itemsOf(v.area, v.lane, v.sub ?? ''), i = list.findIndex((x) => x.id === v.id), at = { area: v.area, lane: v.lane, sub: v.sub };
  const field = (name, ...kids) => [h('span.k', {}, name), h('div.v', {}, kids)];
  const subs = v.own ? subNames(v.area, v.lane).filter(Boolean) : [], keep = branch !== 'main';
  const pick = (b) => {
    if (b === branch) return;
    if (b === 'cond') return put({ day: undefined, until: undefined, order: between(list.at(-1)?.order) });
    const day = r.day ?? dayOf(at) ?? 7;
    setDay(day, r.spot, b === 'period' ? day + 6 : null);
  };
  const weekIn = (pre, day, on) => h('label.in', {}, numIn(pre + '몇 주', weekOf(day), (n) => on(Math.max(0, Math.round(n) - 1) * 7 + day % 7), { min: 1, max: 200 }), '주차');
  const dayIn = (pre, day, on) => sel(pre + '요일', String(day % 7), [...WEEK].map((d, n) => [String(n), d + '요일']), (d) => on(day - day % 7 + +d));
  const no = (text) => { toast(text); repaint(); }; // 적은 값을 되돌려 그린다
  const from = (day) => (day < r.until ? setDay(day, r.spot, r.until) : no('끝이 시작보다 빨라져요. 끝을 먼저 뒤로 잡아 주세요.'));
  const to = (day) => (day > r.day ? put({ until: day }) : no(day < r.day ? '끝이 시작보다 빨라요. 시작 뒤의 날을 골라 주세요.' : '끝은 시작 다음 날부터예요. 하루만이면 「메인」을 골라 주세요.'));
  return h('div.seat', {},
    v.own && h('div.whens', { role: 'group', 'aria-label': '나오는 때' }, WHENS.map(([b, note]) => h('button.opt' + (b === branch ? '.on' : ''), { 'aria-label': BRANCH[b], 'aria-pressed': String(b === branch), title: note, onclick: () => pick(b) }, h('b', {}, BRANCH[b]), h('small', {}, note)))),
    h('div.fields', {},
      branch === 'period' ? [field('시작', weekIn('시작 ', r.day, from), dayIn('시작 ', r.day, from)), field('끝', weekIn('끝 ', r.until, to), dayIn('끝 ', r.until, to))]
        : fixed && [field('주', weekIn('', r.day, setDay)), field('요일', dayIn('', r.day, setDay))],
      field('칸', sel('시간대', r.spot, Object.entries(SPOTS), (s) => (fixed ? setDay(r.day, s) : put({ spot: s })))),
      field('시각', time)),
    v.own && branch !== 'main' && v.kind === '장면' && h('p.none', {}, '같은 멤버의 장면이 겹치면 다음 날 나와요.'),
    h('h3', {}, '맵 자리'),
    h('div.fields', {},
      v.own && [field('맵', sel('맵', v.area, maps().map((m) => [m.id, m.name]), (m) => seat(v.id, m === '본편' && fixed && r.day < 84 ? seatOf(r.day, {}) : { area: m, lane: laneNames(m)[0] ?? '첫째', sub: subNames(m, laneNames(m)[0])[0] }, undefined, keep))),
        field('가지', sel('가지', v.lane, laneNames(v.area), (l) => seat(v.id, { area: v.area, lane: l, sub: subNames(v.area, l)[0] }, undefined, keep))),
        subs.length > 1 && field(isWeekday(v.sub) ? '요일' : '작은 가지', sel('작은 가지', v.sub ?? '', subNames(v.area, v.lane).map((s) => [s, s || '그 밖']), (s) => seat(v.id, { ...at, sub: s }, undefined, keep)))],
      field('순서', iconBtn('up', '앞으로 옮기기', () => seat(v.id, at, list[i - 1].id, keep), 'x', { disabled: i < 1 }), iconBtn('dn', '뒤로 옮기기', () => seat(v.id, at, list[i + 2]?.id, keep), 'x', { disabled: i < 0 || i > list.length - 2 }),
        v.own && h('button.btn.soft', { onclick: () => { edit(() => { mine.days[key] = null; }); } }, '맵에서 빼기'))));
}
function place(at) {
  ui.sel = ui.path = null;
  openPane(() => {
    const free = [...EV.values()].filter((v) => v.own && !placed(v)), ready = !at.days || at.sub, drop = (id) => { if (seat(id, at)) go(id); };
    return [bar(spotLine({ ...at, area: at.area })), h('article.post', {}, h('h2', {}, '이벤트 놓기'),
      at.days && [h('h3', {}, '요일'), seg(at.sub, [...WEEK], (d) => { at.sub = d; panel(); }, { 'aria-label': '요일' })],
      ready && [h('h3', {}, `아직 안 놓은 이벤트 ${free.length}`), free.length ? free.map((v) => h('button.go', { onclick: () => drop(v.id) }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, '누르면 이 자리에 놓여요')))) : h('p.none', {}, '데이터베이스에서 이벤트를 만들면 여기에 떠요.'),
        h('div.foot', {}, h('button.btn.main', { onclick: () => { const id = newEvent(); if (seat(id, at)) openItem('이벤트', id); } }, icon('plus'), '새 이벤트 만들기'))])];
  });
  render();
}
/** 맵 더하기와 고치기 */
function mapForm(id) {
  ui.sel = ui.path = null;
  const m = id ? DB.maps[id] : { name: '', lanes: ['첫째 주', '둘째 주'] }, used = id ? inMap(id) : [];
  const name = h('input', { type: 'text', placeholder: '일본 활동', maxLength: 20, value: m.name }), box = h('div');
  const lane = (l, old) => { const n = old ? used.filter((v) => v.lane === old).length : 0, i = h('input', { type: 'text', value: l, maxLength: 20, 'aria-label': '가지 이름' }), row = h('div.row', {}, i, n ? h('small.none', {}, `이벤트 ${n}개`) : iconBtn('x', '가지 빼기', () => row.remove())); row.lane = () => [i.value.trim(), old]; return row; };
  box.append(...m.lanes.map((l) => lane(l, id && l)));
  const done = () => {
    const n = name.value.trim(), list = [...box.children].map((r) => r.lane()).filter(([l]) => l);
    if (!n || maps().some((x) => x.name === n && x.id !== id)) { toast(n ? '같은 이름의 맵이 있어요.' : '맵 이름을 적어 주세요.'); return name.focus(); }
    if (!list.length || uniq(list.map(([l]) => l)).length !== list.length) return toast(list.length ? '이름이 같은 가지가 있어요.' : '가지를 하나는 적어 주세요.');
    const key = id ?? 'm.' + uid();
    edit(() => { mine.maps[key] = { name: n, lanes: list.map(([l]) => l) }; for (const v of used) { const to = list.find(([, old]) => old === v.lane)?.[0]; if (to && to !== v.lane) own('days', v.id).lane = to; } });
    for (const [l] of list) ui.open.add(key + '|' + l);
    toMap(key); fit();
  };
  const pane = [bar('맵'), h('article.post.form', {}, h('h2', {}, id ? '맵 고치기' : '맵 추가'), h('label', {}, '맵 이름', name), h('label', {}, '가지'), box, h('button.btn.soft', { style: 'margin-top:8px', onclick: () => { box.append(lane('')); $('input', box.lastChild).focus(); } }, icon('plus'), '가지 추가'),
    h('div.foot', {}, h('button.btn.main', { onclick: done }, id ? '고치기' : '만들기'), id && h('button.btn.line', { onclick: () => dropMap(id) }, icon('trash'), '맵 지우기')))];
  let shown = false; // 적던 글을 지키려고 한 번만 만든다. 자료가 바뀌면 닫는다
  openPane(() => (shown ? null : ((shown = true), pane)));
  render(); name.focus();
}
function dropMap(id) {
  const n = inMap(id).length; if (n) return toast(`이 맵에 이벤트가 ${n}개 있어요. 먼저 다른 맵으로 옮겨 주세요.`);
  if (ui.map === id) ui.map = '전체';
  edit(() => { mine.maps[id] = null; }); openPane(null); if (ui.page === '맵' && ui.map === '전체') home(); toast('맵을 지웠어요.', '되돌리기', undo);
}

// ── 데이터베이스
const DBS = ['멤버', '지표', '이벤트'];
const isNew = (id) => id.startsWith('e.');
function newEvent(more = {}) { const id = 'e.' + uid(); edit(() => { mine.events[id] = { title: '새 이벤트', kind: '장면', who: [], ...(DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cmds: [], ...more }; }); return id; }
function newStat() {
  const id = 'v.' + uid(); let i = 1; while ([...STAT.values()].some((s) => s.name === '새 지표 ' + i)) i++;
  edit(() => { mine.stats[id] = { name: '새 지표 ' + i, who: 'team', type: 'num', init: 0, min: 0, max: 100 }; }); return id;
}
function dbItems() {
  if (ui.db === '멤버') return MEMBERS.map((m) => ({ id: m.id, name: m.name, note: `${m.age}살`, av: h('span.av', {}, face(m.id)) }));
  if (ui.db === '지표') return [...STAT.values()].sort((a, b) => !!b.own - !!a.own).map((s) => ({ id: s.id, name: s.name, note: s.who === 'member' ? '멤버마다 다름' : `${WHOTEXT[s.who]}${s.type === 'flag' ? '' : ` · 처음 ${comma(s.init ?? 0)}`}`, mark: s.own && '만든 것' }));
  return [...EV.values()].sort((a, b) => !!b.own - !!a.own).map((v) => ({ id: v.id, name: v.title, note: `${v.when} · ${v.kind}`, who: v, branch: branchOf(v), mark: v.old ? '옛 저장' : !placed(v) && !fed.has(v.id) && '안 놓음' }));
}
function database() {
  let box = $('.db'); const key = ui.db + ui.item, keepList = box?.db === ui.db ? $('.items').scrollTop : 0, keepDetail = box?.key === key ? $('.detail').scrollTop : 0;
  if (!box) { box = h('main.db'); app.append(box); }
  const items = dbItems(); if (!items.some((x) => x.id === ui.item)) ui.item = items[0]?.id;
  const q = h('input', { type: 'search', placeholder: `${ui.db} 찾기`, 'aria-label': `${ui.db} 찾기`, value: ui.q, oninput: () => { ui.q = q.value; fill(); } }), ul = h('div.items');
  const fill = () => {
    const hit = items.map((x, i) => [x, i]).filter(([x]) => (!ui.q || (x.name + x.note).includes(ui.q)) && (ui.db !== '이벤트' || !ui.only || x.branch === ui.only)), at = hit.findIndex(([x]) => x.id === ui.item), from = at > 280 && !ui.q ? at - 40 : 0;
    const row = ([x, i]) => h('button' + (x.id === ui.item ? '.on' : ''), { 'aria-current': x.id === ui.item ? 'true' : null, onclick: () => { Object.assign(ui, { item: x.id, detail: true, focusItem: true }); paint(); } },
      h('i', {}, String(i + 1).padStart(4, '0')), x.who ? avatar(x.who) : x.av, h('span', {}, h('b', {}, x.name), h('small', {}, x.note)), EV.get(x.id)?.for && h('span.tag.for', {}, `${EV.get(x.id).for.length}명`), x.branch && h('span.tag.br-' + x.branch, {}, BRANCH[x.branch]), x.mark && h('span.tag' + (x.mark === '옛 저장' ? '' : '.k-지표'), {}, x.mark));
    ul.replaceChildren(...hit.slice(from, from + 300).map(row),
      hit.length > 300 ? h('p.none', { style: 'padding:12px' }, `${comma(hit.length - 300)}개 더 있어요. 이름으로 찾아 주세요.`) : '');
  };
  const only = ui.db === '이벤트' && h('div.chips.only', { role: 'group', 'aria-label': '갈래' }, [['', '모두'], ...Object.entries(BRANCH)].map(([k, t]) => h('button' + (ui.only === k ? '.on' : ''), { 'aria-pressed': String(ui.only === k), onclick: () => { ui.only = k; paint(); $('.items').scrollTop = 0; } }, t)));
  const add = () => { const id = ui.db === '이벤트' ? newEvent() : newStat(); openItem(ui.db, id); $('.form input[type=text]')?.select(); };
  const body = ui.db === '멤버' ? memberPage(ui.item) : ui.db === '지표' ? statPage(ui.item) : eventPage(ui.item);
  const detail = h('div.detail', { tabIndex: -1 }, h('button.btn.soft.backto', { onclick: () => { ui.detail = false; paint(); } }, icon('back'), `${ui.db} 목록`), body);
  box.replaceChildren(h('div.list', {}, h('div.lhead', {}, h('h2', {}, ui.db, h('small', {}, comma(items.length))), ui.db !== '멤버' && h('button.btn.main', { onclick: add }, icon('plus'), `새 ${ui.db}`)), h('div.find', {}, icon('find'), q), only || '', ul), detail);
  box.classList.toggle('show', ui.detail); fill();
  if (box.db !== ui.db) $('.on', ul)?.scrollIntoView({ block: 'center' }); else ul.scrollTop = keepList;
  detail.scrollTop = keepDetail; Object.assign(box, { db: ui.db, key });
}
/** 시작값 한 칸을 고친다. 게임에 있던 값과 같아지면 저절로 빠진다 */
function putStart(who, stat, v) { edit(() => { const m = own('start', who), was = MEMBERS.find((x) => x.id === who)?.start?.[stat] ?? STAT.get(stat).init ?? 0; if (v === was) delete m[stat]; else m[stat] = v; }); }
const limit = (s, v) => Math.min(s.max ?? Infinity, Math.max(s.min ?? -Infinity, v));
function memberPage(id) {
  const m = MEMBERS.find((x) => x.id === id), all = [...STAT.values()].filter((s) => s.who === 'member'), list = [...EV.values()].filter((v) => v.who?.includes(id) && !v.old);
  return h('article.post.form.wide', {}, h('div.who', {}, h('img', { src: DATA.faces[id], alt: '' }), h('div', {}, h('h2', {}, m.name), h('p.none', {}, `${m.age}살 · ${m.home} · ${m.tall}cm · ${m.like}`))),
    h('h3', {}, '게임을 시작할 때 값'), h('p.none', {}, '새로 시작하는 게임부터 바뀌어요. 하던 게임은 그대로예요.'),
    h('div.stats', {}, all.map((s) => { const v = startOf(s.id, id); return h('label', {}, h('span', {}, s.name), s.type === 'flag' ? sel(s.name, v ? '1' : '0', [['0', '꺼짐'], ['1', '켜짐']], (x) => putStart(id, s.id, +x)) : [h('em', {}, h('i', { style: `width:${100 * (v - s.min) / Math.max(1, s.max - s.min)}%` })), numIn(s.name, v, (x) => putStart(id, s.id, limit(s, x)), { min: s.min, max: s.max })]); })),
    h('h3', {}, `나오는 이벤트 ${comma(list.length)}`), h('div.two', {}, [...list].sort((a, b) => !!b.own - !!a.own || a.who.length - b.who.length).slice(0, 6).map((v) => card(v.id))));
}
/** 지표의 모양이 바뀌면 이미 쓴 자리도 맞춘다 */
function refit(id, fn) {
  for (const r of statRefs()) if (r.ref.stat === id && isNew(r.id)) mine.events[r.id] = draft(r.id);
  for (const k in DB.marks) own('marks', k);
  const walk = (x) => { if (!isObj(x) && !Array.isArray(x)) return; if (x.stat === id) fn(x); Object.values(x).forEach(walk); };
  walk(mine.events); walk(mine.marks);
}
const dropStart = (id) => { for (const m of MEMBERS) if (DB.start[m.id]?.[id] !== undefined) delete own('start', m.id)[id]; };
const usedBy = (id) => (statUse.get(id) ?? { up: [], see: [] });
function statPage(id) {
  const s = STAT.get(id), u = usedBy(id), ed = !!s.own, flag = s.type === 'flag';
  const put = (fn) => edit(() => fn(own('stats', id)));
  const name = h('input', { type: 'text', value: s.name, disabled: !ed, maxLength: 16, onchange: () => { const v = name.value.trim(); if (!v || [...STAT.values()].some((x) => x.id !== id && x.name === v)) { toast(v ? '같은 이름의 지표가 있어요.' : '이름을 적어 주세요.'); name.value = s.name; return; } put((x) => { x.name = v; }); } });
  const setWho = (who) => edit(() => { own('stats', id).who = who; refit(id, (x) => { x.who = who === 'member' ? (isMember(x.who) || x.who === 'all' ? x.who : MEMBERS[0].id) : who; }); if (who !== 'member') dropStart(id); });
  const setType = (t) => edit(() => {
    const x = own('stats', id), on = t === 'flag'; Object.assign(x, { type: t, min: 0, max: on ? 1 : 100, init: on ? +!!x.init : x.init }); if (!on) return;
    refit(id, (c) => { if (c.op) Object.assign(c, { op: '=', a: 1 }); else if (c.arms) c.arms = flagArms(c.arms); else if (c.min !== undefined) { c.min = 1; delete c.max; } else if (c.max !== undefined) c.max = 0; });
    for (const m of MEMBERS) if (DB.start[m.id]?.[id]) own('start', m.id)[id] = 1;
  });
  const num = (label, k) => h('label', {}, label, numIn(label, s[k] ?? 0, (v) => put((x) => { x[k] = v; if (k === 'min') x.max = Math.max(x.max, v); if (k === 'max') x.min = Math.min(x.min, v); x.init = limit(x, x.init); for (const m of MEMBERS) { const b = DB.start[m.id]?.[id]; if (b !== undefined) own('start', m.id)[id] = limit(x, b); } }), { disabled: !ed }));
  const uses = (t, l) => h('div', {}, h('h3', {}, `${t} ${uniq(l.map((x) => x.id)).length}`), l.length ? l.slice(0, 30).map((x) => h('button.go', { onclick: () => (isNew(x.id) ? openItem('이벤트', x.id) : go(x.id)) }, EV.has(x.id) && avatar(EV.get(x.id)), h('span', {}, h('b', {}, EV.get(x.id)?.title ?? '지운 이벤트'), h('small', {}, x.text)))) : h('p.none', {}, '아직 없어요.'));
  return h('article.post.form.wide', {}, h('div.ehead', {}, h('h2', {}, s.name), ed && h('button.btn.soft', { onclick: () => dropStat(id) }, icon('trash'), '지우기')), !ed && h('p.none', {}, '게임에 있던 지표라 이름과 범위는 바꿀 수 없어요.'),
    h('div.cols', {}, h('label', {}, '이름', name),
      h('label', {}, '누구 값', h('br'), ed ? seg(s.who, [['team', '게임 전체'], ['member', '멤버마다']], setWho, { 'aria-label': '누구 값' }) : h('b.fixed', {}, WHOTEXT[s.who] ?? '멤버마다')),
      h('label', {}, '종류', h('br'), ed ? seg(s.type, [['num', '숫자'], ['flag', '켜짐 · 꺼짐']], setType, { 'aria-label': '종류' }) : h('b.fixed', {}, flag ? '켜짐 · 꺼짐' : '숫자'))),
    ed && !flag && h('div.cols', {}, num('처음 값', 'init'), num('가장 작은 값', 'min'), num('가장 큰 값', 'max')),
    ed && flag && h('label', {}, '처음', h('br'), seg(s.init ? 1 : 0, [[0, '꺼짐'], [1, '켜짐']], (v) => put((x) => { x.init = v; }), { 'aria-label': '처음' })),
    s.who === 'member' && h('div', {}, h('h3', {}, '멤버마다 처음 값'), h('p.none', {}, '새로 시작하는 게임부터 바뀌어요.'),
      h('div.four', {}, MEMBERS.map((m) => h('label', {}, h('span.av', {}, face(m.id)), m.name, flag ? sel(m.name, startOf(id, m.id) ? '1' : '0', [['0', '꺼짐'], ['1', '켜짐']], (x) => putStart(m.id, id, +x)) : numIn(m.name, startOf(id, m.id), (x) => putStart(m.id, id, limit(s, x))))))),
    h('div.two.top0', {}, uses('값을 바꾸는 곳', u.up), uses('값을 보는 조건', u.see)));
}
const whereText = (l) => uniq(l.map((x) => quote(EV.get(x)?.title ?? '이벤트'))).slice(0, 3).join(', ') + (uniq(l).length > 3 ? ` 말고도 ${uniq(l).length - 3}곳` : '');
function dropStat(id) {
  const l = [...usedBy(id).up, ...usedBy(id).see].map((x) => x.id);
  if (l.length) return toast(`${whereText(l)}에서 쓰고 있어요. 거기서 먼저 빼 주세요.`);
  edit(() => { mine.stats[id] = null; dropStart(id); });
  toast('지표를 지웠어요.', '되돌리기', undo);
}
/** 이 이벤트로 이어지거나 이것을 조건으로 보는 다른 이벤트 */
function leansOn(id) {
  const out = [];
  for (const v of EV.values()) if (v.id !== id) {
    const conds = [v.cond, v.add, ...(v.own ? deep(v.pages[0].list).flatMap((c) => [c.only, ...[...(c.opts ?? []), ...(c.arms ?? [])].map((o) => o.if)]) : [])];
    if (conds.some((c) => c && typeof c === 'object' && atoms(c).some((a) => link(a)?.ev === id)) || (v.own && deep(v.pages[0].list).some((c) => [...(c.opts ?? []), ...(c.arms ?? [])].some((o) => o.go === id)))) out.push(v.id);
  }
  return out;
}
function dropEvent(id) {
  const l = leansOn(id); if (l.length) { toast(`${whereText(l)}에서 쓰고 있어요. 거기서 먼저 빼 주세요.`); return false; }
  if (ui.sel === id) close();
  edit(() => { mine.events[id] = null; mine.days[id] = null; drafts.delete(id); }); toast('이벤트를 지웠어요.', '되돌리기', undo); return true;
}
/** 사본. 안의 답과 갈래에는 새 이름표를 붙인다 */
function copyEvent(id) {
  const e = clone(draft(id)); for (const c of deep(e.cmds)) for (const o of [...(c.opts ?? []), ...(c.arms ?? [])]) o.id = uid();
  openItem('이벤트', newEvent({ ...e, title: `${e.title} 사본` })); toast('사본을 만들었어요. 아직 맵에 놓지 않았어요.');
}

// ── 이벤트 하나 고치기
const KINDSEL = ['장면', 'LINK', '단톡', 'PULSE', '메일'];
const canAsk = (kind) => kind !== 'PULSE' && kind !== '메일';
/** 줄의 단추: 끌기 · 위로 · 아래로 · 빼기. to(i)는 그 자리로 옮긴다 */
const tools = (i, n, to, drop, what) => h('span.tools', {},
  n > 1 && h('button.x.grip', { title: '끌어서 옮기기', 'aria-hidden': 'true', tabIndex: -1, onpointerdown: (ev) => dragRow(ev, to) }, icon('grip')),
  n > 1 && [iconBtn('up', `${what} 위로`, () => to(i - 1), 'x', { disabled: !i }), iconBtn('dn', `${what} 아래로`, () => to(i + 1), 'x', { disabled: i === n - 1 })],
  drop && iconBtn('x', `${what} 빼기`, drop, 'x.del'));
function dragRow(ev, to) {
  const row = ev.currentTarget.closest('[data-row]'), box = row.parentElement, all = [...box.children].filter((x) => x.dataset.row !== undefined), from = all.indexOf(row), grip = ev.currentTarget;
  ev.preventDefault(); grip.setPointerCapture(ev.pointerId); row.classList.add('lift');
  let at = from;
  const move = (e) => {
    at = all.filter((x) => { const r = x.getBoundingClientRect(); return x !== row && e.clientY > r.top + r.height / 2; }).length;
    const rest = all.filter((x) => x !== row); all.forEach((x) => x.classList.remove('over', 'under'));
    if (at !== from) (rest[at] ?? rest.at(-1)).classList.add(rest[at] ? 'over' : 'under');
  };
  const end = (e) => { grip.removeEventListener('pointermove', move); all.forEach((x) => x.classList.remove('over', 'under', 'lift')); if (e.type === 'pointerup' && at !== from) to(at); };
  grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', end, { once: true }); grip.addEventListener('pointercancel', end, { once: true });
}
const mover = (list, i, change) => (to) => change(() => { const [c] = list.splice(i, 1); list.splice(to, 0, c); });
/** 말하는 사람. 목록에 없는 사람은 이름을 바로 적는다 */
function whoPick(who, ids, on) {
  const other = !ids.includes(who);
  return h('span.whos' + (other ? '.other' : ''), {}, other && typed('b', nameOf(who), '이름', on, { must: true }), sel('말하는 사람', who, [...ids.map((x) => [x, nameOf(x) || '지문']), ...(other ? [[who, who]] : []), ['+', '다른 사람']], (v) => on(v === '+' ? '새 사람' : v)));
}
const TALKERS = ['', 'manager', 'ceo', ...MEMBERS.map((m) => m.id)];
/** 새 이벤트의 명령 목록 */
function commands(e, list, path, only) {
  const kind = ownKind(e), change = (fn, soft) => editEvent(e.id, () => fn(), soft);
  const one = (c, i) => {
    const at = path + i, tool = (what) => tools(i, list.length, mover(list, i, change), () => change(() => list.splice(i, 1)), what);
    if (c.c === 'say') return sayRow(e, c, i, list, at, change, tool('글'), kind, !only && list.findIndex((x) => x.c === 'say') === i);
    if (c.c === 'set') return h('div.cmd', { 'data-row': i }, kindTag('지표'), setRow(c, change), tool('지표 바꾸기'));
    if (c.c === 'if') return ifBox(e, c, i, list, change, tool('조건 분기'));
    return h('div.branch', { 'data-row': i }, h('div.cmd', {}, h('span.tag.k-답', {}, '답 고르기'), tool('답 고르기')), c.opts.map((o, n) => optBox(e, c, o, n, at, change)), c.opts.length < 4 && plus('답', () => { ui.want = `${at}.${c.opts.length}`; change(() => c.opts.push({ id: uid(), label: '' })); }));
  };
  return h('div.cmds', {}, list.map(one));
}
function sayRow(e, c, i, list, at, change, tool, kind, lead) {
  const first = kind === 'PULSE' ? (lead ? '글' : '댓글') : kind === '메일' ? (lead ? '제목' : '본문') : '', ids = [...(e.for ? ['me'] : []), ...(kind === 'PULSE' && lead ? MEMBERS.map((m) => m.id) : TALKERS)];
  const nextLine = () => { ui.want = at.replace(/\d+$/, i + 1); change(() => list.splice(i + 1, 0, { c: 'say', who: kind === 'PULSE' && lead ? '팬' : c.who, text: '' })); };
  return h('div.say' + (c.who ? '' : '.note'), { 'data-row': i, 'data-at': at }, kind === '메일' ? h('b.lab', {}, first) : whoPick(c.who, ids, (v) => change(() => { c.who = v; if (!isMember(v)) delete c.mood; })),
    h('div', {}, c.only && h('i', {}, textOf(c.only)), textBox('p', c.text, `${first || '글'}을 적어 주세요`, (v) => change(() => { c.text = v; }, true), { enter: nextLine, erase: () => { if (i) ui.want = at.replace(/\d+$/, i - 1); change(() => list.splice(i, 1)); } }), e.for && byText(e, c, at, change)),
    h('span.side', {}, kind === '장면' && isMember(c.who) && DATA.moods?.length ? h('span.mood' + (c.mood ? '.on' : ''), {}, sel('표정', c.mood ?? '', DATA.moods, (v) => change(() => { if (v) c.mood = v; else delete c.mood; }))) : null, tool));
}
/** 「멤버별로 다르게」. 비워 둔 멤버는 기본 글이 나온다 */
function byText(e, x, at, change) {
  const key = `${e.id} ${at}`;
  if (!x.by && !ui.by.has(key)) return h('button.byopen', { onclick: () => { ui.by.add(key); repaint(); } }, '멤버별로 다르게');
  return h('div.byrows', {}, e.for.map((m) => h('div', {}, h('b', {}, NAME[m]), textBox('p', x.by?.[m], `${NAME[m]} 글, 비우면 기본 글`, (v) => change(() => {
    x.by ??= {}; if (v) x.by[m] = v; else delete x.by[m]; if (!Object.keys(x.by).length) delete x.by;
  }, true)))));
}
/** 답의 멤버별 글. 답 글(label)과 같은 꼴로 by에 담는다 */
const answerBy = (e, o, at, change) => h('div.optby', {}, byText(e, o, at, change));
/** 「이 멤버」를 쓰는 곳 */
function meSpots(e) {
  const out = new Set(), see = (name, ...c) => c.some((x) => atoms(x).some((a) => a.who === 'me' || a.in === 'me' || a.to?.who === 'me')) && out.add(name), name = (t) => /\{@me[}:]|:me[}:]/.test(t ?? '') && out.add('글 속 이름');
  if (e.who?.includes('me')) out.add('나오는 멤버');
  if (e.room === 'me') out.add('LINK 방');
  see('나오는 조건', e.cond);
  for (const c of deep(e.cmds)) {
    if (c.c === 'say') { if (c.who === 'me') out.add('말하는 사람'); name(c.text); see('글의 조건', c.only); }
    if (c.c === 'set' && (c.who === 'me' || c.a?.who === 'me')) out.add('지표 바꾸기');
    if (c.c === 'if') { if (c.who === 'me') out.add('조건 분기'); see('조건 분기', ...c.arms.map((a) => a.if)); }
    for (const o of c.opts ?? []) { see('답의 조건', o.if); name(o.label); if (o.fx?.some((f) => f.who === 'me' || f.a?.who === 'me')) out.add('답의 지표'); }
  }
  return [...out];
}
/** 「이 이벤트의 멤버」 */
function forBox(e, change) {
  const setFor = (on) => {
    if (on) return change(() => { e.for = MEMBERS.map((m) => m.id); });
    const spots = meSpots(e);
    if (spots.length) { toast(`「이 멤버」를 쓰는 곳이 있어요: ${spots.join(' · ')}. 먼저 다른 멤버로 바꿔 주세요.`); return repaint(); }
    const lost = deep(e.cmds).some((c) => c.by || c.opts?.some((o) => o.by));
    change(() => { delete e.for; for (const c of deep(e.cmds)) { delete c.by; for (const o of c.opts ?? []) delete o.by; } });
    if (lost) toast('멤버별로 쓴 글도 지웠어요.', '되돌리기', undo);
  };
  const toggle = (m) => {
    const on = e.for.includes(m);
    if (on && e.for.length === 1) return toast('멤버를 한 명은 남겨 주세요.');
    const lost = on && deep(e.cmds).some((c) => c.by?.[m] || c.opts?.some((o) => o.by?.[m]));
    change(() => {
      e.for = MEMBERS.map((x) => x.id).filter((x) => (x === m ? !on : e.for.includes(x)));
      if (on) for (const x of deep(e.cmds).flatMap((c) => [c, ...(c.opts ?? [])])) if (x.by) { delete x.by[m]; if (!Object.keys(x.by).length) delete x.by; }
    });
    if (lost) toast(`${NAME[m]} 글도 지웠어요.`, '되돌리기', undo);
  };
  return h('div.cols.pair', {}, h('div', {}, h('label', {}, '이 이벤트의 멤버'), seg(e.for ? 'each' : 'one', [['one', '한 번만'], ['each', '멤버마다 하나씩']], (v) => setFor(v === 'each'), { 'aria-label': '이 이벤트의 멤버' })),
    e.for ? h('div', {}, h('label', {}, '만들 멤버'), h('div.chips.wrap', { role: 'group', 'aria-label': '만들 멤버' }, MEMBERS.map((m) => { const on = e.for.includes(m.id); return h('button' + (on ? '.on' : ''), { 'aria-pressed': String(on), onclick: () => toggle(m.id) }, m.name); })),
      h('label', {}, '테스트 플레이로 볼 멤버', sel('테스트 플레이로 볼 멤버', playAs(e), e.for.map((m) => [m, NAME[m]]), (m) => { ui.playAs = m; }))) : h('span'));
}
const playAs = (v) => (v.for.includes(ui.playAs) ? ui.playAs : v.for[0]);
const goTo = (e, o, change, name) => sel('이어지는 이벤트', o.go ?? '', [['', '그대로 이어 가기'], ...Object.keys(DB.events).filter((x) => x !== e.id && (x === o.go || !DB.events[x].for || e.for?.every((m) => DB.events[x].for.includes(m)))).map((x) => [x, EV.get(x).title]), ['+', '＋ 새 이벤트 만들기']], (v) => {
  if (v !== '+') return change(() => { if (v) o.go = v; else delete o.go; });
  const id = 'e.' + uid(); change(() => { mine.events[id] = { title: (name || readable(o.label) || '새 이벤트').slice(0, 40), kind: e.kind, who: [...e.who], ...(e.for ? { for: [...e.for] } : {}), ...(e.art ? { art: e.art } : {}), ...(e.room ? { room: e.room } : {}), cmds: [] }; o.go = id; });
  toast('이어지는 이벤트를 만들었어요.', '열기', () => openItem('이벤트', id));
});
function optBox(e, c, o, n, at, change) {
  const slot = h('div.slot'), listOf = () => (o.list ??= []), key = `${at}.${n}.`;
  const also = (byAns.get(e.id + '|' + o.id) ?? []).filter((x) => x !== o.go).map((x) => EV.get(x)?.title).filter(Boolean);
  const extra = [plus('나오는 조건', () => slot.replaceChildren(...[condBox(o.if, (x) => change(() => { if (x) o.if = x; else delete o.if; }))].flat(9))), plus('고른 뒤 글', () => { ui.want = key + listOf().length; change(() => listOf().push({ c: 'say', who: MEMBERS.some((m) => m.id === e.who?.[0]) ? e.who[0] : '', text: '' })); })];
  return h('div.arm', { 'data-row': n, 'data-at': `${at}.${n}` }, h('div.cmd', {}, textBox('b', o.label, '답', (v) => change(() => { o.label = v; }, true)), goTo(e, o, change), tools(n, c.opts.length, mover(c.opts, n, change), c.opts.length > 1 && (() => change(() => c.opts.splice(n, 1))), '답')),
    e.for && answerBy(e, o, `${at}.${n}`, change),
    o.if && h('div.fxs', {}, h('small', {}, '이럴 때만 보여요'), (o.if.all ?? o.if.any ?? [o.if]).map((x, i, l) => h('span.tag', {}, textOf(x), h('button', { title: '빼기', 'aria-label': `${textOf(x)} 빼기`, onclick: () => change(() => { const left = l.filter((_, j) => j !== i); if (!left.length) delete o.if; else o.if = left.length === 1 ? left[0] : { [o.if.any ? 'any' : 'all']: left }; }) }, '×')))),
    fxChips([], o.fx, (fn) => change(() => { fn(o.fx ??= []); if (!o.fx.length) delete o.fx; }), e.who, extra), slot,
    also.length ? h('small.none', {}, '이어짐: ' + also.join(', ')) : null, o.list?.length ? commands(e, o.list, key, true) : null);
}
/** 켜짐 · 꺼짐 지표는 값 갈래가 하나뿐이다. 조건 갈래와 「그 밖」은 그대로 */
const flagArms = (arms) => { const first = arms.find((a) => !a.if && a.min !== undefined); return arms.filter((a) => a.if || a.min === undefined || a === first).map((a) => (a === first ? { ...a, min: 1 } : a)); };
/** 값 갈래는 큰 값부터. 조건 갈래와 「그 밖」의 자리는 그대로 */
function sortArms(arms) {
  const is = (a) => !a.if && a.min !== undefined, sorted = arms.filter(is).sort((x, y) => y.min - x.min);
  arms.forEach((a, i) => { if (is(a)) arms[i] = sorted.shift(); });
}
/** 값을 보는 갈래가 없으면 지표도 지운다 */
const shed = (c) => { if (!c.arms.some((a) => !a.if && a.min !== undefined)) { delete c.stat; delete c.who; } };
function ifBox(e, c, i, list, change, tool) {
  const od = oddsOf(list, c), flag = isFlag(c.stat), tops = c.arms.filter((a) => !a.if && a.min !== undefined).map((a) => a.min);
  const swap = (stat, who) => change(() => { Object.assign(c, { stat, who }); if (isFlag(stat)) c.arms = flagArms(c.arms); });
  const before = () => { const n = c.arms.findIndex((a) => !a.if && a.min === undefined); return n < 0 ? c.arms.length : n; }; // 「그 밖」 앞
  const setIf = (a, x) => change(() => {
    if (x) { a.if = x; delete a.min; } else {
      delete a.if;
      if (c.arms.indexOf(a) < c.arms.length - 1) c.arms.splice(c.arms.indexOf(a), 1); // 빈 갈래는 남기지 않는다
    }
    shed(c);
  });
  const arm = (a, n) => {
    const slot = h('div.slot'), rest = !a.if && a.min === undefined, last = rest && n === c.arms.length - 1;
    const removable = !last && c.arms.length > 1 && (a.if || rest ? c.arms.length > 2 : tops.length > 1 || c.arms.length > 2);
    return h('div.arm', {}, h('div.cmd', {}, h('i', { style: `background:${COL[n % 4]}` }),
      h('span.min', {}, a.if ? h('b', {}, '이 조건이면') : flag || a.min === undefined ? h('b', {}, armText(c, a)) : [numIn('이 값부터', a.min, (v) => change(() => { a.min = v; sortArms(c.arms); }), money(c.stat)), h('b', {}, '이상')]),
      h('span.pct', {}, od ? pct(od[n]) : ''), icon('next'), goTo(e, a, change, `${e.title} · ${armText(c, a)}`),
      !a.if && !rest && plus('조건', () => slot.replaceChildren(...[condBox(undefined, (x) => x && setIf(a, x))].flat(9).filter(Boolean)), 'plus'),
      removable && iconBtn('x', '갈래 빼기', () => change(() => { c.arms.splice(n, 1); shed(c); }))),
    a.if ? h('div.ifs', {}, condBox(a.if, (x) => setIf(a, x))) : slot);
  };
  const more = h('div.slot');
  return h('div.branch', { 'data-row': i }, h('div.cmd', {}, h('span.tag.k-답', {}, '조건 분기'), c.stat && [statPick(c, swap), h('span', {}, '값에 따라')], tool),
    c.arms.map(arm),
    od && oddsBar(od),
    c.stat && !flag && tops.length > 0 && plus('갈래', () => change(() => c.arms.splice(before(), 0, { id: uid(), min: Math.min(...tops) - 20 }))),
    plus('조건 갈래', () => more.replaceChildren(...[condBox(undefined, (x) => x && change(() => c.arms.splice(before(), 0, { id: uid(), if: x })))].flat(9).filter(Boolean))), more);
}
const ownKind = (e) => (e.kind === 'LINK' && e.room === 'group' ? '단톡' : e.kind);
function eventPage(id) { const v = EV.get(id); return v.own ? ownPage(v) : oldPage(v); }
function ownPage(v) {
  const e = draft(v.id), kind = ownKind(e), change = (fn) => editEvent(v.id, fn), hasAsk = e.cmds.some((c) => c.c === 'ask');
  const title = h('input', { type: 'text', value: e.title, maxLength: 40, onchange: () => change(() => { e.title = title.value.trim() || '새 이벤트'; }) });
  const setKind = (k) => {
    if (hasAsk && !canAsk(k)) { toast(`${k}에는 답 고르기를 넣을 수 없어요. 내용에서 답 고르기를 먼저 빼 주세요.`); return paint(); }
    change(() => {
      const lead = MEMBERS.find((m) => e.who?.includes(m.id)) ?? MEMBERS[0], first = e.cmds.find((c) => c.c === 'say');
      e.kind = k === '단톡' ? 'LINK' : k; delete e.room; delete e.art;
      if (e.kind === 'LINK') e.room = k === '단톡' ? 'group' : e.for ? 'me' : lead.id;
      if (k === '장면') e.art = DATA.arts?.[0]?.[0];
      if (k === 'PULSE' && first && !isMember(first.who)) first.who = e.for ? 'me' : lead.id; // 첫 글은 멤버가 쓴다
    });
  };
  const add = (c) => { ui.want = String(e.cmds.length); change(() => e.cmds.push(c)); };
  const lastStat = () => e.cmds.filter((c) => c.c === 'set').at(-1), stat = () => [...STAT.values()].findLast((s) => s.own)?.id ?? 'rapport';
  return h('article.post.form.wide', {}, h('div.ehead', {}, h('h2', {}, v.title),
    placed(v) ? h('button.btn.soft', { onclick: () => go(v.id) }, icon('맵'), '맵에서 보기') : h('button.btn.soft', { onclick: () => { toMap(OLDMAPS[0]); toast('놓을 가지에서 「이벤트 놓기」를 눌러 주세요.'); } }, icon('맵'), '맵에 놓기'),
    iconBtn('copy', '이벤트 복사', () => copyEvent(v.id), 'btn.soft.sq'), iconBtn('trash', '이벤트 지우기', () => dropEvent(v.id), 'btn.soft.sq')),
    h('div.cols.pair', {}, h('label', {}, '제목', title), h('div', {}, h('label', {}, '나오는 멤버'), h('div.chips.wrap', {}, MEMBERS.map((m) => { const on = e.who?.includes(m.id); return h('button' + (on ? '.on' : ''), { 'aria-pressed': String(!!on), onclick: () => change(() => { e.who = on ? e.who.filter((x) => x !== m.id) : [...(e.who ?? []), m.id]; }) }, m.name); })))),
    forBox(e, change),
    h('div.cols.pair', {}, h('label', {}, '종류', h('br'), seg(kind, KINDSEL, setKind, { 'aria-label': '종류' })),
      kind === '장면' && DATA.arts?.length ? h('label', {}, '장소', sel('장소', e.art ?? '', [...(DATA.arts.some(([k]) => k === e.art) ? [] : [[e.art ?? '', e.art ?? '고르지 않음']]), ...DATA.arts], (a) => change(() => { e.art = a; })))
        : kind === 'LINK' ? h('label', {}, '방', sel('방', e.room, memberOpts().map(([id, name]) => [id, `${name}의 LINK`]), (r) => change(() => { e.room = r; }))) : h('span')),
    placed(v) && [h('h3', {}, '나오는 때'), seatForm(v)],
    h('h3', {}, '나오는 조건'), condBox(e.cond, (c) => change(() => { if (c) e.cond = c; else delete e.cond; }), [], fed.has(v.id) ? '앞 이벤트에서 바로 이어서 나와요.' : !placed(v) ? '맵에 놓으면 그 자리에서 나와요.' : branchOf(v) === 'cond' ? '조건이 없으면 첫날에 바로 나와요.' : branchOf(v) === 'period' ? '조건이 없으면 기간 첫날에 나와요.' : `${v.when}에 언제나 나와요.`),
    e.cond && branchOf(v) === 'main' && warnCond(),
    h('h3', {}, '내용'), commands(e, e.cmds, ''),
    h('div.adds', {}, plus('글', () => add({ c: 'say', who: kind === 'PULSE' && !e.cmds.length ? (e.for ? 'me' : e.who?.[0] ?? MEMBERS[0].id) : kind === 'PULSE' ? '팬' : '', text: '' }), 'add'),
      canAsk(kind) && plus('답 고르기', () => add({ c: 'ask', opts: [{ id: uid(), label: '' }, { id: uid(), label: '' }] }), 'add'),
      plus('지표 바꾸기', () => { const s = stat(); add({ c: 'set', stat: s, who: whoFor(s), ...(isFlag(s) ? { op: '=', a: 1 } : { op: '=', a: { rand: [1, 100] } }) }); }, 'add'),
      plus('조건 분기', () => { const last = lastStat(), s = last?.stat ?? stat(); add({ c: 'if', stat: s, who: last && last.who !== 'all' ? last.who : whoFor(s), arms: [{ id: uid(), min: isFlag(s) ? 1 : 60 }, { id: uid() }] }); }, 'add')));
}
/** 게임에 있던 이벤트: 되는 것만 단추로 */
const gateLock = (v) => DATA.lock?.[sceneOf(v.id) || v.id];
const canGate = (v) => !gateLock(v) && (!!sceneOf(v.id) || (DATA.gate ?? []).some((g) => v.id === g || v.id.startsWith(g + '/')));
const editMark = (key, fn) => edit(() => fn(own('marks', key)));
const editFx = (key, ans) => (fn) => editMark(key, (m) => { m.fx ??= {}; fn((m.fx[ans] ??= [])); });
function oldPage(v) {
  const gate = markKey(v.id), fixed = rows(v.cond);
  return h('article.post.form.wide', {}, h('div.ehead', {}, h('h2', {}, v.title), v.old ? h('span.tag', {}, '옛 저장에서만 나와요') : h('button.btn.soft', { onclick: () => go(v.id) }, icon('맵'), '맵에서 보기')),
    h('p.none', {}, branchTag(v), ' ', [`${v.when} · ${v.kind}`, (v.who ?? []).map(nameOf).join(', ')].filter(Boolean).join(' · ')),
    !v.old && sceneOf(v.id) && DB.days[sceneOf(v.id)] && [h('h3', {}, '나오는 때'), seatForm(v)],
    h('h3', {}, '나오는 조건'), v.old || !canGate(v) ? [h('div.why', {}, fixed.map(why)), !v.old && h('p.none', {}, gateLock(v) || (sceneOf(v.id) ? '자리가 정해진 장면이라 조건을 더할 수 없어요.' : '게임이 정한 때에 나와서 조건을 더할 수 없어요.'))]
      : condBox(v.add, (c) => editMark(gate, (m) => { if (c) m.if = c; else delete m.if; }), fixed, `${v.when}에 언제나 나와요.`),
    v.add && branchOf(v) === 'main' && warnCond(),
    h('h3', {}, '내용'), h('div.cmds', {}, v.pages.map((p) => h('div.page', {}, !p.first && [h('h3', {}, [p.wait, p.kind].filter(Boolean).join(' · ')), p.cond && h('div.why', {}, rows(p.cond).map(why))],
      p.list.map((c, i) => (c.c === 'say' ? oldSay(v, c, `${p.id}:${i}`, i) : h('div.branch', {}, h('div.cmd', {}, h('span.tag.k-답', {}, '답 고르기')), c.opts.map((o) => oldOpt(v, p, o)))))))),
    !v.old && [h('h3', {}, '다 보면'), deafEnd(v.id) && !gatePage(v).end?.length ? h('p.none', {}, '게임이 이 이벤트를 다 본 것을 따로 적지 않아서 지표를 더할 수 없어요.') : fxChips([], gatePage(v).end, editFx(gate, ''), v.who)]);
}
function oldSay(v, c, at, i) {
  const only = c.only && h('i', {}, c.only);
  if (typeof c.at === 'number') return h('div.say', { 'data-at': at }, h('b.lab', {}, c.who), h('div', {}, only, typed('p', c.text, '글', (t) => editText(c, t), { must: true })), h('span.side', {}, h('span.tools', {}, c.was !== undefined && iconBtn('undo', '처음 글로', () => { editText(c, c.was); repaint(); }, 'x.del'))));
  if (typeof c.at !== 'string') return h('div.say.fix', {}, h('b.lab', {}, c.who), h('div', {}, only, h('p', {}, c.text)));
  if (c.gone) return h('div.say.gone', {}, h('b.lab', {}, c.who), h('div', {}, h('p', {}, c.text)), h('span.side', {}, h('span.tools', {}, iconBtn('undo', '뺀 줄 되살리기', () => editLine(v.id, c, (s) => { s.first = undefined; }), 'x.del'))));
  const added = c.i !== undefined, fix = (who, text, soft) => editLine(v.id, c, (s) => { const t = rowText(added ? '' : c.at, who, text); if (added) s.more[c.i] = t; else s.first = t; }, soft);
  const NAMES = ['', '나', '대표', ...Object.values(NAME)], nameIn = added ? c.who : readRow(c.at).who, back = (w) => (!added && w === c.who ? nameIn : w);
  const insert = () => { const to = at.split(':'); ui.want = `${to[0]}:${to.slice(1, -1).map((x) => x + ':').join('')}${i + 1}`; editLine(v.id, c, (s) => s.more.splice(added ? c.i + 1 : 0, 0, (c.who ? c.who + '　' : '') + '')); };
  return h('div.say' + (c.who ? '' : '.note') + (added ? '.new' : ''), { 'data-at': at }, whoPick(c.who, NAMES, (w) => { fix(w, c.text); }), h('div', {}, only, typed('p', c.text, '글을 적어 주세요', (t) => { c.text = t; fix(back(c.who), t, true); }, { must: !added, enter: insert })),
    h('span.side', {}, h('span.tools', {}, c.was !== undefined && iconBtn('undo', '처음 글로', () => editLine(v.id, c, (s) => { s.first = undefined; })), iconBtn('plus', '아래에 줄 넣기', insert), iconBtn('x', '줄 빼기', () => editLine(v.id, c, (s) => { if (added) s.more.splice(c.i, 1); else s.first = null; }), 'x.del'))));
}
function oldOpt(v, p, o) {
  const key = markKey(v.id, p.id), to = (byAns.get(v.id + '|' + o.id) ?? []).filter((x) => EV.has(x) && !EV.get(x).old), fold = `${key}=${o.id}`;
  const rename = (t) => (typeof o.at === 'number' ? editText({ ...o, text: undefined }, t) : editLine(v.id, o, (s) => { s.first = '▸ ' + t; }, true));
  return h('div.arm', {}, h('div.cmd', {}, o.at === undefined ? h('b', {}, o.label) : typed('b', o.label, '답', rename, { must: true })), rows(o.cond).map((c) => h('i.when', {}, textOf(c))),
    v.old || o.id === 'line' || (deafAns(v.id, p.id, o.id) && !o.more?.length) ? [h('div.fxs', {}, (o.fx ?? []).map((f) => h('span.tag.k-지표.set', {}, f))), !v.old && o.id !== 'line' && h('p.none', {}, '게임이 이 답을 따로 적지 않아서 지표를 더할 수 없어요.')] : fxChips(o.fx, o.more, editFx(key, o.id), v.who, plus('이어지는 이벤트', () => follow(v, p, o))),
    to.length ? h('small.none', {}, '이어짐: ' + to.map((x) => EV.get(x).title).join(', ')) : null,
    o.list.length ? h('details', { open: ui.open.has(fold), ontoggle: (ev) => (ev.target.open ? ui.open.add(fold) : ui.open.delete(fold)) }, h('summary', {}, `고른 뒤 ${o.list.length}줄`), o.list.map((c, i) => oldSay(v, c, `${p.id}:${o.id}:${i}`, i))) : null);
}
/** 답 뒤에 나오는 새 이벤트. 그 답을 조건으로 갖고 같은 가지에 놓인다 */
function follow(v, p, o) {
  const id = 'e.' + uid(), list = placed(v) ? itemsOf(v.area, v.lane, v.sub ?? '') : [], i = list.findIndex((x) => x.id === v.id);
  edit(() => {
    mine.events[id] = { title: `${o.label} 그 뒤`.slice(0, 40), kind: '장면', who: (v.who ?? []).filter((x) => NAME[x]), ...(DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cond: picked(v, { ...o, beat: p.id }), cmds: [] };
    if (placed(v) && !v.old) putRow(id, { map: v.area, lane: v.lane, sub: v.sub, spot: SPOTS[rowOf(v)?.spot] ? rowOf(v).spot : 'night', order: between(list[i]?.order, list[i + 1]?.order) });
  });
  openItem('이벤트', id); toast('새 이벤트를 만들었어요. 이 답을 고르면 나와요.');
}

// ── 내 변경 · 파일 · GitHub · 테스트 플레이
/** 바뀐 것 하나가 한 줄. back = 되돌리기 */
function changes() {
  const out = [], word = (box, id) => (mine[box][id] === null ? '지움' : BASE[box][id] === undefined ? '만듦' : '고침'), drop = (box, id) => () => edit(() => { delete mine[box][id]; });
  const title = (id) => EV.get(id)?.title ?? BASE.events[id]?.title ?? id;
  for (const id in mine.stats) out.push({ kind: '지표', name: mine.stats[id]?.name ?? BASE.stats[id]?.name, note: word('stats', id), open: () => openItem('지표', id), back: BASE.stats[id] ? drop('stats', id) : () => dropStat(id) });
  for (const id in mine.maps) out.push({ kind: '맵', name: mine.maps[id]?.name ?? BASE.maps[id]?.name, note: word('maps', id), open: () => DB.maps[id] && toMap(id), back: BASE.maps[id] ? drop('maps', id) : () => dropMap(id) });
  for (const id in mine.events) out.push({ kind: '이벤트', name: title(id), note: word('events', id), id, back: BASE.events[id] ? () => edit(() => { delete mine.events[id]; drafts.delete(id); }) : () => dropEvent(id) });
  for (const id in mine.days) { const r = DB.days[id], ev = isNew(id) ? id : 'TUT/' + id; if (!r && mine.events[id] === null) continue; out.push({ kind: '자리', name: title(ev), note: !r ? '맵에서 뺌' : r.map ? `${mapName(r.map)} ${r.lane} · ${whenText(r)}` : `${BASE.days[id] ? whenText(BASE.days[id]) + ' → ' : ''}${whenText(r)}`, id: ev, back: drop('days', id) }); }
  for (const id in mine.lines) out.push({ kind: '글', name: title('TUT/' + id), note: `${DB.lines[id]?.length ?? 0}줄 고침`, id: 'TUT/' + id, lost: mine.lines[id]?.some((x) => !lineAt.has('TUT/' + id + '\n' + x.at)), back: drop('lines', id) });
  for (const [f, list] of Object.entries(mine.texts)) for (const [a, b] of list) { const id = textAt.get(f + '\n' + a); out.push({ kind: '글', name: id ? title(id) : '못 찾은 글', note: b, id, lost: !id, back: () => edit(() => { mine.texts[f] = mine.texts[f].filter(([x]) => x !== a); }) }); }
  for (const key in mine.marks) { const id = key.slice(0, key.lastIndexOf('#')), m = DB.marks[key]; out.push({ kind: '지표', name: title(id), note: !m ? '더했던 것을 뺌' : [m.if && '나오는 조건', Object.keys(m.fx ?? {}).some(Boolean) && '답의 지표', m.fx?.[''] && '다 보면 바뀌는 지표'].filter(Boolean).join(' · '), id, back: drop('marks', key) }); }
  for (const id in mine.start) out.push({ kind: '시작값', name: NAME[id] ?? id, note: Object.entries(DB.start[id] ?? {}).map(([k, v]) => `${STAT.get(k)?.name ?? '지운 지표'} ${v}`).join(', ') || '처음 값으로', open: () => openItem('멤버', id), back: drop('start', id) });
  return out;
}
/** 저장소가 받을 때 돌리는 것과 같은 검사(check-db.mjs). 원래 글이 사라진 고침도 여기서 알린다 */
function problems() {
  const { days, ...db } = DB, list = typeof checkDb === 'function' ? checkDb(db, days, Object.fromEntries(VIEWS.map((v) => [v.id, optsOf(v).map((o) => o.id)]))) : [];
  return [...list, ...changes().filter((c) => c.lost).map((c) => ({ where: '', text: `게임의 원래 글이 달라져서 넣을 수 없어요. 「내 변경」에서 “${c.name === '못 찾은 글' ? c.note.slice(0, 24) : c.name}” 줄을 되돌려 주세요.` }))];
}
const whereId = (w) => [w, 'TUT/' + w, String(w).split('#')[0]].find((x) => EV.has(x));
const changeRow = (c) => h('div.cut', {}, h('button', { onclick: () => (c.open ? c.open() : c.id && EV.has(c.id) && openItem('이벤트', c.id)) }, h('span.tag', {}, c.kind), h('span.two2', {}, h('b', {}, c.name), h('small', {}, c.note))), iconBtn('undo', `${c.name} 되돌리기`, c.back));
function changesPane() {
  ui.sel = ui.path = null;
  openPane(() => { const l = changes(), file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => loadFile(file.files[0]) });
    return [bar('이 브라우저에 저장돼 있어요'), h('article.post', {}, h('h2', {}, `내 변경 ${l.length}`), h('div.why.mine', {}, l.length ? l.map(changeRow) : h('p.none', {}, '아직 바꾼 것이 없어요.')),
      h('div.foot.wrap', {}, h('button.btn.main', { disabled: !l.length, onclick: savePane }, icon('save'), 'GitHub에 저장'),
        h('button.btn.line', { disabled: !l.length, onclick: saveFile }, icon('down'), '파일로 받기'), h('button.btn.line', { onclick: () => file.click() }, icon('open'), '파일 불러오기'),
        l.length > 1 && h('button.btn.line', { onclick: () => { travelTo({}); toast('모두 되돌렸어요.', '되돌리기', undo); } }, icon('undo'), '모두 되돌리기'), file))]; });
  render();
}
/** 내 변경을 통째로 바꾼다. 되돌리기로 돌아올 수 있다 */
function travelTo(x) { past.push(JSON.stringify(mine)); next.length = 0; load(x); }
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
      bad.length ? why(bad)
        : l.length ? [h('p.none', {}, link?.way === 'copy' ? '내용이 길어서 누르면 복사해 둬요. GitHub에 붙여 넣고 「Commit changes」 → 「Propose changes」 → 「Create pull request」를 눌러요. 검사가 통과하면 병합해 주세요.' : 'GitHub에서 「Commit changes」 → 「Propose changes」 → 「Create pull request」를 눌러요. 검사가 통과하면 병합해 주세요. 게임에 들어간 것은 내 변경에서 저절로 빠져요.'),
          h('div.foot', {}, h('a.btn.main', { href: link?.url ?? null, target: '_blank', rel: 'noopener', 'data-way': link?.way, 'aria-disabled': String(!link), onclick: () => { if (link?.text) { copyText(link.text); toast('내용을 복사했어요. GitHub에 붙여 넣어 주세요.'); } } }, icon('out'), link?.way === 'copy' ? '복사하고 GitHub 열기' : 'GitHub에서 열기')),
          soft.length ? [h('h3', {}, `저장은 되지만 알려 드려요 ${soft.length}`), why(soft)] : null,
          h('div.why.mine', { style: 'margin-top:28px' }, l.map(changeRow))] : h('p.none', {}, '이벤트나 지표를 고치면 여기에서 저장할 수 있어요.'))];
  };
  openPane(make); render();
}
/** 고른 이벤트가 나오려면 있어야 하는 답과 본 이벤트 */
function needs(c) { if (!c) return []; if (c.all) return c.all.flatMap(needs); if (c.any) return needs(c.any[0]); const f = link(c); return !f || c.not ? [] : [{ ev: f.ev, ...(f.m ? { m: f.m } : {}), ...(f.beat ? { beat: f.beat } : {}), ...(f.ans === undefined ? {} : { ans: f.ans }) }]; }
function play() {
  const id = (ui.page === '맵' ? ui.sel : ui.db === '이벤트' ? ui.item : null) ?? '', v = EV.get(id), as = v?.for && playAs(v), sent = as ? `${id}@${as}` : id;
  const answers = v ? [...needs(v.cond), ...needs(v.add)].map(({ ev, m, ...a }) => { const to = EV.get(ev)?.for; return { ...a, ev: to ? `${ev}@${m ?? (to.includes(as) ? as : to[0])}` : ev }; }) : [];
  try { localStorage.setItem('debut-test', JSON.stringify({ id: sent, answers, mine })); } catch { return toast('저장 칸이 꽉 차서 테스트 플레이를 못 열어요. 내 변경을 파일로 받아 두고 줄여 주세요.'); }
  window.open('./?test=' + encodeURIComponent(sent), '_blank'); // 누른 자리에서 바로 열어야 팝업 차단에 안 걸린다
}

// ── 틀
function toast(text, action, on) {
  $('.toast')?.remove(); const t = h('div.toast', { role: 'status' }, h('span', {}, text), action && h('button', { onclick: () => { t.remove(); on(); } }, action));
  document.body.append(t); setTimeout(() => t.remove(), action ? 9000 : 6000);
}
const top = {};
function frame() {
  const q = h('input', { type: 'search', placeholder: '이벤트를 찾아 보세요', 'aria-label': '이벤트 찾기' }), hits = h('div.hits', { hidden: true }), find = h('div.find', {}, icon('find'), q, hits);
  const shut = () => { q.value = ''; hits.hidden = true; head.classList.remove('finding'); };
  const search = () => {
    const v = q.value.trim(), l = []; hits.hidden = !v; if (!v) return;
    for (const e of EV.values()) { if (l.length > 30) break; const line = e.title.includes(v) ? '' : e.pages.flatMap((p) => deep(p.list)).find((c) => c.text?.includes(v))?.text; if (e.title.includes(v) || line) l.push([e, line]); }
    l.sort((a, b) => !!a[1] - !!b[1]);
    hits.replaceChildren(...(l.length ? l.map(([e, line]) => h('button', { onclick: () => { shut(); go(e.id); } }, e.title, h('small', {}, line ? line.slice(0, 60) : `${e.when} · ${e.kind}`))) : [h('p', {}, '찾는 이벤트가 없어요.')]));
  };
  q.addEventListener('input', search);
  q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) $('button', hits)?.click(); if (ev.key === 'Escape') { ev.stopPropagation(); shut(); top.find.focus(); } });
  find.addEventListener('focusout', (ev) => { if (!find.contains(ev.relatedTarget)) setTimeout(() => { if (!find.contains(document.activeElement)) { hits.hidden = true; head.classList.remove('finding'); } }, 150); });
  q.addEventListener('focus', search);
  Object.assign(top, {
    tabs: ['맵', '데이터베이스'].map((p) => h('button', { onclick: () => show(p) }, p)), find: iconBtn('find', '이벤트 찾기', () => { head.classList.add('finding'); q.focus(); }, 'btn.sq.tofind'),
    undo: iconBtn('undo', '되돌리기', undo, 'btn.sq'), redo: iconBtn('redo', '다시 하기', redo, 'btn.sq'), count: h('b'),
    mine: h('button.btn.soft.mine', { onclick: changesPane }, h('span.long', {}, '내 변경')), save: h('button.btn.line.tosave', { onclick: savePane, 'aria-label': 'GitHub에 저장', title: 'GitHub에 저장' }, icon('save'), h('span.long', {}, 'GitHub에 저장')),
  });
  top.mine.append(top.count);
  const head = h('header.top', {}, h('h1', {}, 'DEBUT'), h('nav.tabs', { 'aria-label': '페이지' }, top.tabs), h('span.sp'), find, top.find, top.undo, top.redo, top.mine, top.save, h('button.btn.main.play', { onclick: play }, h('span', {}, '테스트 플레이'), icon('out')));
  app.replaceChildren(head, h('nav.rail'));
}
function syncTop() {
  top.tabs.forEach((b) => { const on = b.textContent === ui.page; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const n = changes().length; top.undo.disabled = !past.length; top.redo.disabled = !next.length; top.count.textContent = String(n); top.mine.classList.toggle('has', !!n); top.mine.setAttribute('aria-label', `내 변경 ${n}개`);
}
function rail() {
  const item = (name, on, f, ic = name) => h('button' + (on ? '.on' : ''), { onclick: f, title: name, 'aria-current': on ? 'true' : null }, icon(ic), h('span', {}, name)), r = $('.rail'), y = r.scrollTop; r.setAttribute('aria-label', ui.page);
  r.replaceChildren(...(ui.page === '맵' ? [item('전체', ui.map === '전체', () => toMap('전체')), ...maps().map((m) => item(m.name, ui.map === m.id, () => toMap(m.id), P[m.name] ? m.name : '맵')), h('hr'), item('맵 추가', false, () => mapForm(), 'plus')]
    : DBS.map((n) => item(n, ui.db === n, () => { Object.assign(ui, { db: n, item: null, q: '', detail: false }); paint(); })))); r.scrollTop = y;
}
function makeStage() {
  const zoom = h('div.zoom', {}, h('button', { onclick: () => zoomAt(1 / 1.25), 'aria-label': '줄이기' }, '−'), h('button.pct', { onclick: () => zoomAt(1 / ui.cam.z), title: '원래 크기' }, '100%'), h('button', { onclick: () => zoomAt(1.25), 'aria-label': '키우기' }, '＋'),
    h('button.t.all', { onclick: () => { const ks = laneNames(ui.map).map((l) => ui.map + '|' + l), all = ks.every((k) => ui.open.has(k)); for (const k of ks) all ? ui.open.delete(k) : ui.open.add(k); render(); fit(1, .1); } }, '모두 펼치기'), h('button.t', { onclick: () => fit(1.15, .1) }, '한눈에'));
  W = h('div.world'); stage = h('main.stage', { 'aria-label': '맵' }, h('div.head'), W, zoom); app.append(stage); nodes = new Map(); wireStage();
}
function stageHead() {
  $('.head').replaceChildren(h('div.chips', { role: 'group', 'aria-label': '조건 종류' }, ['전체', ...KINDS].map((k) => h('button' + (ui.chip === k ? '.on' : ''), { 'aria-pressed': String(ui.chip === k), onclick: () => { ui.chip = k; stageHead(); light(); } }, k === '전체' ? '모든 조건' : k))),
    DB.maps[ui.map] ? h('button.btn.line.fixmap', { onclick: () => mapForm(ui.map) }, icon('edit'), '맵 고치기') : '');
  $('.zoom .all').hidden = ui.map === '전체';
}
/** 화면을 지금 상태로 다시 그린다. 초점과 보던 자리는 지킨다 */
function paint() {
  const back = holdFocus(); syncTop(); rail();
  if (ui.map !== '전체' && !maps().some((m) => m.id === ui.map)) ui.map = '전체';
  if (ui.page === '맵') { $('.db')?.remove(); if (!stage?.isConnected) makeStage(); stageHead(); render(); }
  else { stage?.remove(); database(); }
  panel(); back();
}
function holdFocus() {
  const el = document.activeElement, box = el?.closest?.('.detail,.pane,.stage,.items,.rail'), name = (x) => x.tagName + '|' + (x.getAttribute('aria-label') ?? x.textContent);
  const cls = box && '.' + box.classList[0], n = box ? [...box.querySelectorAll(el.tagName)].filter((x) => name(x) === name(el)).indexOf(el) : 0, key = box && name(el);
  return () => {
    const want = ui.want !== null && $(`[data-at="${CSS.escape(ui.want)}"] :is(p,.cmd b)[contenteditable]`); ui.want = null;
    if (want) { want.focus(); want.scrollIntoView({ block: 'nearest' }); return; }
    if (ui.focusItem) { ui.focusItem = false; return $(matchMedia('(max-width:1000px)').matches ? '.backto' : '.items .on')?.focus({ preventScroll: true }); }
    if (box && document.activeElement === document.body) [...($(cls)?.querySelectorAll(el.tagName) ?? [])].filter((x) => name(x) === key)[n]?.focus({ preventScroll: true });
  };
}
/** 누르고 있는 동안에는 다시 그리기를 미룬다. 적던 칸을 떠나며 화면이 바뀌면 누른 단추가 사라지기 때문 */
let held = false, waiting = false;
const repaint = () => { if (held) waiting = true; else paint(); };
const letGo = (ev) => setTimeout(() => { held = false; if (waiting) { waiting = false; paint(); } }, ev.pointerType === 'mouse' ? 0 : 80);
addEventListener('pointerdown', () => { held = true; }, true);
addEventListener('click', () => { held = false; }, true); // 누른 단추가 일을 시작하면 바로 그린다
addEventListener('pointerup', letGo, true); addEventListener('pointercancel', letGo, true);
function show(page) { if (ui.page === page) return; ui.page = page; ui.sel = ui.path = null; if (page !== '맵') ui.detail = false; openPane(null); paint(); if (page === '맵') home(); }
function home() {
  if (ui.map === '전체') return fit(1.15, innerHeight < 480 ? .62 : .3); // 폰에서는 글이 읽히는 크기로 가운데부터
  const o = [...nodes.values()].find((n) => n.t === 'lane' && n.open); if (o) look(o.k, .9, .16); else fit(1, .55);
}
function toMap(m, lane) {
  Object.assign(ui, { page: '맵', map: m, sel: null, path: null }); openPane(null);
  if (lane) for (const l of laneNames(m)) ui.open.delete(m + '|' + l);
  if (m !== '전체' && (lane || ![...ui.open].some((k) => k.startsWith(m + '|')))) { const l = lane ?? laneNames(m)[0]; if (l) ui.open.add(m + '|' + l); }
  nodes = new Map(); paint(); home();
}

// ── 맵 움직이기와 이벤트 끌어 옮기기
function wireStage() {
  const pts = new Map(); let moved = 0, grab = null;
  const at = (ev) => { const b = stage.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  const drop = () => { clearTimeout(grab?.timer); grab?.ghost?.remove(); $('.n.gap')?.remove(); cancelAnimationFrame(grab?.raf); stage.classList.remove('moving'); const g = grab; grab = null; return g; };
  stage.addEventListener('wheel', (ev) => { ev.preventDefault(); if (ev.ctrlKey || ev.metaKey) zoomAt(Math.exp(-ev.deltaY * .01), ...at(ev)); else { ui.cam.x -= ev.deltaX; ui.cam.y -= ev.deltaY; cam(); } }, { passive: false });
  stage.addEventListener('scroll', () => { stage.scrollTop = stage.scrollLeft = 0; });
  stage.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.zoom,.head') || ev.button > 0) return;
    pts.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0; if (pts.size > 1) { drop(); return; }
    const n = nodes.get(ev.target.closest('.n.ev')?.dataset.k), v = n?.t === 'ev' && (!n.ref || n.faint) && EV.get(n.id);
    if (!v || (!v.own && !sceneOf(v.id)) || !rowOf(v)) return;
    grab = { n, v, id: ev.pointerId, pos: at(ev) };
    if (ev.pointerType !== 'mouse') grab.timer = setTimeout(() => { if (grab && moved <= 6) lift(ev); }, 350); // 손가락은 길게 눌러야 끌린다
  });
  const lift = (ev) => {
    const lock = lockText(grab.v); if (lock) { drop(); return toast(lock); }
    const e = grab.n.el, ghost = e.cloneNode(true); ghost.classList.add('ghost'); ghost.style.cssText = `width:${e.offsetWidth}px;transform-origin:0 0;transform:scale(${ui.cam.z})`; stage.append(ghost);
    Object.assign(grab, { ghost, on: true }); stage.classList.add('moving'); stage.setPointerCapture(ev.pointerId); moved = 99; hover();
  };
  /** 끄는 동안 가장 가까운 틈을 찾고, 가장자리에서는 맵을 민다 */
  const hover = () => {
    if (!grab?.on) return; const [x, y] = grab.pos, w = stage.clientWidth, H = stage.clientHeight, edge = 44;
    const dx = x < edge ? 8 : x > w - edge ? -8 : 0, dy = y < edge + 20 ? 8 : y > H - edge ? -8 : 0; if (dx || dy) { ui.cam.x += dx; ui.cam.y += dy; cam(); }
    grab.ghost.style.left = x + 8 + 'px'; grab.ghost.style.top = y + 8 + 'px';
    const wx = (x - ui.cam.x) / ui.cam.z, wy = (y - ui.cam.y) / ui.cam.z, inside = [...nodes.values()].find((n) => (n.t === 'lane' || n.t === 'sub') && !n.open && n.at && wx >= n.x && wx <= n.x + n.w && wy >= n.y && wy <= n.y + n.h);
    if (inside?.k !== grab.over?.k) grab.over = inside && { k: inside.k, since: performance.now() };
    if (inside && performance.now() - grab.over.since > 500) { toggle(inside); grab.over = null; } // 접힌 가지 위에 잠깐 있으면 펼친다
    grab.to = nearest(wx, wy); let line = $('.n.gap'); if (!grab.to) line?.remove(); else { if (!line) { line = h('div.n.gap'); W.append(line); } line.style.left = grab.to.x + 'px'; line.style.top = grab.to.y + 'px'; }
    grab.raf = requestAnimationFrame(hover);
  };
  const nearest = (x, y) => {
    let best = null;
    for (const add of nodes.values()) {
      if (add.t !== 'add' || add.at.days) continue;
      const items = add.up.kids.filter((k) => k !== add && !k.faint);
      for (let i = 0; i <= items.length; i++) {
        const a = items[i - 1], b = items[i], gx = (b ?? a ?? add).x, gy = !b ? add.y - 6 : a ? (a.y + a.h + b.y) / 2 : b.y - 8, d = Math.abs(gy - y) + Math.max(0, gx - x - 40, x - gx - 300) * .6;
        if (!best || d < best.d) best = { d, x: gx, y: gy, at: add.at, before: b && (b.t === 'cond' ? b.kids[0].id : b.id) };
      }
    }
    return best && best.d < 260 ? best : null;
  };
  stage.addEventListener('pointermove', (ev) => {
    const a = pts.get(ev.pointerId); if (!a) return;
    const dx = ev.clientX - a[0], dy = ev.clientY - a[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (grab) grab.pos = at(ev);
    if (grab && !grab.on && moved > 6) { if (ev.pointerType === 'mouse') lift(ev); else drop(); }
    if (moved > 6 && !stage.classList.contains('drag')) { stage.classList.add('drag'); if (!grab?.on) stage.setPointerCapture(ev.pointerId); }
    if (grab?.on) { /* 맵은 가만히 */ }
    else if (pts.size === 2) {
      const now = [...pts].map(([id, v]) => (id === ev.pointerId ? [ev.clientX, ev.clientY] : v)), was = [...pts.values()], b = stage.getBoundingClientRect(), far = ([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      zoomAt(far(now) / Math.max(1, far(was)), (now[0][0] + now[1][0]) / 2 - b.left, (now[0][1] + now[1][1]) / 2 - b.top);
    } else if (moved > 6) { ui.cam.x += dx; ui.cam.y += dy; cam(); }
    pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  });
  const up = (ev) => {
    pts.delete(ev.pointerId); setTimeout(() => stage.classList.remove('drag'), 0); const g = drop(); if (!g?.on || ev.type !== 'pointerup' || !g.to) return;
    if (g.to.before === g.v.id) return;
    const same = g.to.at.area === g.v.area && g.to.at.lane === g.v.lane && (g.to.at.sub ?? '') === (g.v.sub ?? ''), list = itemsOf(g.v.area, g.v.lane, g.v.sub ?? ''), i = list.findIndex((x) => x.id === g.v.id);
    if (same && i >= 0 && (g.to.before ?? null) === (list[i + 1]?.id ?? null)) return;
    const had = new Set(problems().map((p) => p.text)), was = branchOf(g.v); if (!seat(g.v.id, g.to.at, g.to.before)) return;
    const bad = problems().find((p) => !p.soft && !had.has(p.text)), now = EV.get(g.v.id); toast(bad ? bad.text : `${was !== 'main' && branchOf(now) === 'main' ? '메인으로 바꿨어요.' : '옮겼어요.'} ${now.when}에 나와요.`, '되돌리기', undo);
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('click', (ev) => { if (stage.classList.contains('drag')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  stage.addEventListener('contextmenu', (ev) => { if (grab) ev.preventDefault(); });
  W.addEventListener('focusin', (ev) => { const n = nodes.get(ev.target.closest('.n')?.dataset.k); if (!n || !ev.target.matches(':focus-visible')) return; const x = n.x * ui.cam.z + ui.cam.x, y = n.y * ui.cam.z + ui.cam.y; if (x < 8 || y < 8 || x + n.w * ui.cam.z > stage.clientWidth || y + n.h * ui.cam.z > stage.clientHeight - 60) look(n.k, 0, .4); });
}

addEventListener('keydown', (ev) => {
  const write = ev.target.closest?.('input:not([type=button]),textarea,[contenteditable]');
  if ((ev.ctrlKey || ev.metaKey) && !write && !ev.altKey && 'zy'.includes(ev.key.toLowerCase())) { ev.preventDefault(); (ev.shiftKey || ev.key.toLowerCase() === 'y' ? redo : undo)(); }
  if (ev.key === 'Escape' && ui.panel) close();
});
addEventListener('storage', (ev) => { if (ev.key === KEY && ev.newValue !== JSON.stringify(mine)) { past.length = next.length = 0; mine = shape(stored()); drafts.clear(); index(); paint(); } }); // 다른 탭에서 고치면 따라간다
addEventListener('resize', () => ui.page === '맵' && ui.map === '전체' && !ui.sel && home());
tidy(); index(); frame(); toMap('전체');
document.fonts?.ready.then(() => { if (ui.page === '맵' && !ui.sel) { render(); if (ui.map === '전체') home(); } });
window.TOOL = { ui, go, toMap, show, openItem, fit, EV, lockText, sendLink, problems, undo, redo, get mine() { return mine; }, get DB() { return DB; }, get nodes() { return nodes; } }; // 화면 시험용
})();
