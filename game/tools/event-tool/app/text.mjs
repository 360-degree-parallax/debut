// 이름 · 지표 · 조건을 글로. STAT(지표 목록)은 statIndex()가 다시 만든다.
import { comma, h, plain } from './dom.mjs';
import { DATA, MEMBERS, crew, NAME, WEEK, optsOf } from './data.mjs';
import { DB, ui } from './state.mjs';
import { EV } from './model.mjs';

const ROLE = { '': '', manager: '나', ceo: '대표', me: '이 멤버', all: '모든 멤버', actor: '일정 참여 멤버', ...NAME };
/** 고치는 중인 것이 「멤버마다 하나씩」 이벤트인가. 그 안의 멤버 칸은 맨 앞이 「이 멤버」다 */
const inFor = () => ui.page === '이벤트' && ui.view === 'list' && !!DB.events[ui.item]?.for;
const isMember = (who) => !!NAME[who] || who === 'me';
const firstWho = () => (inFor() ? 'me' : MEMBERS[0].id);
const memberOpts = () => [...(inFor() ? [['me', '이 멤버']] : []), ...crew(DB.events[ui.item]).map((m) => [m.id, m.name])];
const nameOf = (who) => ROLE[who] ?? who;
const KINDS = ['답', '본 이벤트', '지표', '랜덤', '한 일', '날짜', '상황'];
const OPS = { '=': '넣기', '+': '더하기', '-': '빼기', '*': '곱하기', '/': '나누기', '%': '나머지' };
const SIGN = { '*': '×', '/': '÷' };
let STAT = new Map();
/** 조건에서만 읽는 지표(레벨)인가 */
const onlyCond = (id) => !!STAT.get(id)?.cond;
const isFlag = (id) => STAT.get(id)?.type === 'flag';
const whoText = (who) => (isMember(who) || who === 'manager' || who === 'actor' || who === 'all' ? ROLE[who] + ' ' : '');
const statText = (c) => whoText(c.who) + (STAT.get(c.stat)?.name ?? '지운 지표');
const amount = (stat, n) => (stat === 'balance' && typeof n === 'number' ? comma(n) + '원' : n);
/** 「표승재가 · 태건이」 */
const josa = (word, yes, no) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? yes : no);
const subject = (name) => name + josa(name, '이', '가');
/** 지표에 맞는 「누구」. 멤버 지표면 고른 멤버, 아니면 그 지표의 자리 */
const whoFor = (stat, who) => { const w = STAT.get(stat)?.who ?? 'team'; return w === 'member' ? (isMember(who) || who === 'all' || who === 'actor' ? who : firstWho()) : w; };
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
  for (const s of STAT.values()) if (s.type !== 'flag' && !s.cond) for (const who of s.who === 'member' ? ['me', ...MEMBERS.map((m) => m.id)] : [s.who]) add(`@${s.id}:${who}`, statText({ stat: s.id, who }));
}
/** STAT과 끼움 칸 이름을 다시 만든다. index()가 부른다 */
function statIndex() {
  STAT = new Map([...DATA.stats.map((s) => [s.id, s.id === 'balance' ? { ...s, name: '가진 돈' } : s]), ...Object.entries(DB.stats).map(([id, s]) => [id, { ...s, id, own: true }])]);
  tokenIndex();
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
  if (c.during) {
    const day = (d) => `${Math.floor(d / 7) + 1}주 ${WEEK[d % 7]}`;
    const { day: from, until } = c.during;
    return from === until ? day(from) + '요일만' : day(from) + ' ~ ' + day(until);
  }
  if (c.all || c.any) return (c.all ?? c.any).map((x) => x.all || x.any ? '(' + textOf(x) + ')' : textOf(x)).join(c.all ? ' · ' : ' 또는 ');
  if (c.t !== undefined) return c.t;
  if (c.in !== undefined) return `${subject(isMember(c.in) ? ROLE[c.in] : '없는 멤버')} 팀에 ${c.not ? '없으면' : '있으면'}`;
  if (c.grade) return `${statText(c)} ${c.grade}등급 이상 · 기준이 없으면 ${c.fallback} 이상`;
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
  if (a.during) return '날짜';
  if (a.stat) return '지표';
  if (a.in !== undefined) return '상황';
  if (/확률|무작위|랜덤/.test(a.t)) return '랜덤';
  if (statsIn(a.t).length && /\d|높|낮|보통|이상|이하|미만/.test(a.t)) return '지표';
  if (/DAY|주차|\d+일|되기 전|날부터|데뷔 전|데뷔함|데뷔 뒤|활동기|준비기|공백기|활동 중|요일|주말|시각|지남|밤$|아침$/.test(a.t)) return '날짜';
  if (/해 봄|번 이상|함$|마침|올림|섰음|촬영|연습|녹음/.test(a.t)) return '한 일';
  return '상황';
}
const kindTag = (k) => h('span.tag.k-' + k.replace(' ', ''), {}, k);
const condLine = (c) => (c.any ? c.any.map(textOf).join(' 또는 ') : textOf(c));
function armText(c, a) {
  if (a.if) return condLine(a.if);
  const mixed = c.arms.some((x) => x.if);
  if (a.min === undefined) return !mixed && isFlag(c.stat) ? '꺼짐' : '그 밖';
  const value = isFlag(c.stat) ? '켜짐' : `${amount(c.stat, a.min)} 이상`;
  return mixed ? `${statText(c)} ${value}` : value;
}

export { CMP, KINDS, OPS, STAT, TOKENS, armText, atoms, firstWho, inFor, isFlag, isMember, keepTokens, kindOf, kindTag, link, memberOpts, nameOf, onlyCond, quote,
  readable, rows, seenOpts, setText, startOf, statIndex, statText, statsIn, textOf, tokenStats, whoFor };
