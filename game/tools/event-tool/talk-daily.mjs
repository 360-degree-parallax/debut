// LINK: 평소 톡. 내가 먼저 건 말(link-daily) · 먼저 온 안부(link-casual)
import { vn, whoId } from './val.mjs';
import { data, core } from './load.mjs';
import { NAME, given, at, T, N, all, any } from './names.mjs';
import { put, who, txt, cut, task, waitKo } from './talk-lib.mjs';

const D = core.link_daily, bank = data('link-daily'), later = data('link-daily-later');
const casual = data('link-casual'), ends = data('link-casual-end'), tt = (l) => l.map((t) => t === 'act_live' ? '생방송' : task(t)).join(' · ');
const say = (w, s) => s.split('\n').filter((x) => x.trim()).map((x) => [w, txt(x)]);
// ── 이어지는 원고: 부모 → 자식
const kids = {}, child = new Set(), add = (p, i, d, id, how) => { (kids[p] ??= []).push({ i, d, id, how }); child.add(id); };
for (const [p, [id, d]] of Object.entries(D.$follow)) add(p, 0, d, id, d === 1 ? 'once' : 'me'); // 하루 뒤인 것은 그날만(link-daily.ts dailyOptions: delay!==1||age===1)
for (const m of ['T02', 'T03', 'T20']) for (const [a, i, d, b] of D.$continuations) if (bank[`${m}-${a}`] && bank[`${m}-${b}`]) add(`${m}-${a}`, i, d, `${m}-${b}`, 'me');
for (const [p, [i, d, id]] of Object.entries(D.$incoming)) if (bank[id]) add(p, i, d, id, 'they');
// ── 언제 말을 걸 수 있나
const cond = {}, sub = {}, setC = (id, c, s) => { if (!bank[id]) return; if (cond[id] || c) cond[id] = any([cond[id], c]); sub[id] ??= s; };
const DAY = '그날 한 일로', STATE = '지쳐 보일 때', CLOSE = '가까워진 뒤', ANY = '아무 날에나';
const inv = {}; for (const [t, ids] of Object.entries(D.$jobs)) for (const id of ids) (inv[id] ??= []).push(t);
for (const [id, ts] of Object.entries(inv)) setC(id, T(`그날 승재 ${tt([...new Set(ts)])}`), DAY);
setC('check', T('승재 체력 30 이하'), STATE); setC('quiet', T('승재 멘탈 40 이하'), STATE);
setC('last', T('승재 신뢰도 48 이상, DAY 14부터'), CLOSE); setC('close', T('승재 호감도 43 이상'), CLOSE); setC('secret', T('승재 신뢰도 52 이상'), CLOSE);
for (const id of [...D.$everyday, ...D.$questions, ...D.$spare]) sub[id] ??= ANY;
sub.E1 ??= ANY;
for (const [m, p] of Object.entries(D.$profiles)) {
  const v = {}; for (const [t, id] of Object.entries(p.tasks)) (v[id] ??= []).push(t);
  const nn = given(m);
  for (const [id, ts] of Object.entries(v)) setC(id, T(`그날 ${nn} ${tt([...new Set(ts)])}`), DAY);
  const sc = {}; for (const [t, n] of Object.entries(D.$schedules)) (sc[n] ??= []).push(t);
  for (const [n, ts] of Object.entries(sc)) setC(`${m}-${n}`, T(`그날 ${nn} ${tt(ts)}`), DAY);
  if (p.tired) setC(p.tired, T(`${nn} 체력 30 이하`), STATE); if (p.quiet) setC(p.quiet, T(`${nn} 멘탈 40 이하`), STATE);
  setC(`${m}-19`, T(`${nn} 체력 30 이하`), STATE); setC(`${m}-20`, T(`${nn} 멘탈 40 이하`), STATE);
  for (let n = 41; n <= 45; n++) setC(`${m}-${n}`, T(`${nn} 신뢰도 48 이상이거나 호감도 43 이상`), CLOSE);
  for (const id of p.everyday) sub[id] ??= ANY;
  for (let n = 21; n <= 40; n++) sub[`${m}-${n}`] ??= ANY;
}
const own = (id) => D.$owner(id), home = {};
const roots = Object.keys(bank).filter((id) => !child.has(id));
for (const r of roots) {
  const m = own(r), M = NAME[m], ev = 'DAILY/' + r, beats = [];
  const node = (id, how, wait, c) => {
    const b = bank[id]; home[id] = ev;
    const mine = how !== 'they', fx = (i) => mine ? [vn(`${M} ${i ? '호감도' : '신뢰도'} +1`, whoId(M), i ? 'chemi' : 'rapport', 1)] : undefined;
    beats.push({ id, wait, cond: c, lines: [...(mine && b.open ? [['나', txt(b.open)]] : []), ...say(M, b.answer)], ask: b.options.map((o, i) => ({ id: 'daily-' + i, label: txt(o[0]), fx: fx(i), lines: say(M, o[1]) })) });
    const l = later[id];
    if (!mine && l) {
      beats.push({ id: id + '-again', wait: '하루 뒤', cond: T('하루가 지나도록 답하지 않음', at(ev, null, id)), lines: say(M, l.again), ask: l.options.map((o, i) => ({ id: 'again-' + i, label: txt(o[0]), lines: say(M, o[1]) })) });
      beats.push({ id: id + '-end', wait: '하루 뒤', cond: l.seenEnd ? all([T('이번에도 답하지 않음', at(ev, null, id + '-again')), N('톡을 안 읽음')]) : T('이번에도 답하지 않음', at(ev, null, id + '-again')), lines: say(M, l.end) });
      if (l.seenEnd) beats.push({ id: id + '-seen', wait: '하루 뒤', cond: all([T('이번에도 답하지 않음', at(ev, null, id + '-again')), T('톡을 읽기는 함')]), lines: say(M, l.seenEnd) });
    }
    for (const k of kids[id] ?? []) node(k.id, k.how, k.how === 'they' ? `${waitKo(k.d)}부터${k.id === 'joke' ? '' : ' 7일 안'}, 먼저 연락이 옴` : k.how === 'once' ? `${waitKo(k.d)}, 그날만 내가 물을 수 있음` : `${waitKo(k.d)}부터 내가 물음`, T(`“${cut(b.options[k.i][0])}” 고름`, at(ev, 'daily-' + k.i, id)));
  };
  node(r, 'me');
  if (!sub[r]) throw Error('평소 톡에서 부르는 곳을 못 찾음: ' + r);
  const e = put({ id: ev, area: 'LINK', lane: M, sub: `내가 먼저 건 말 · ${sub[r] ?? ANY}`, order: roots.indexOf(r), title: cut(bank[r].open || bank[r].answer, 30), kind: 'LINK', when: '아무 날에나 내가 먼저', day: undefined, who: [m], cond: cond[r], beats, src: 'game/data/link-daily.json' });
  if (sub[r] === DAY) e.when = '그날 일이 끝난 뒤 내가 먼저';
}
// ── 먼저 온 안부 · 단톡 잡담
const C = Object.fromEntries(casual.map((r) => [r.id, r])), under = (r) => r.aside ?? r.after, rootOf = (r) => { const p = under(r); return p && C[p] ? rootOf(C[p]) : r; };
const evC = {}, HOUR = '10시', BEFORE = new Set(['p08', 'p20']); // 게임(link-casual.ts)의 before와 같다
for (const r of casual) if (rootOf(r) === r) {
  const ev = 'CASUAL/' + r.id, g = r.room === 'group';
  const people = [...new Set(r.lines.map((l) => l[0]))].filter((x) => NAME[x]).sort();
  const c = [];
  if (r.tasks) c.push(T(`그날 ${people.map((p) => given(p)).join(' · ')} ${tt(r.tasks)}`));
  if (r.close) c.push(T(`${given(r.room)} 신뢰도 48 이상`));
  if (r.after) { if (!home[r.after]) throw Error('안부 앞 이야기를 못 찾음: ' + r.after); else c.push(T(`“${cut(bank[r.after].options[0][0])}” 고른 지 ${r.days ?? 2}일 지남`, at(home[r.after], 'daily-0', r.after)), r.after.endsWith('-08') && home[r.room + '-09'] && N('그 뒷이야기를 아직 내가 먼저 안 물음', at(home[r.room + '-09'], null, r.room + '-09'))); }
  if (BEFORE.has(r.id)) c.push(T('데뷔 전'));
  const kind = r.tasks ? (g ? '일한 날 단톡' : '일한 날 먼저 온 톡') : r.after ? '앞 이야기의 뒷말' : g ? '단톡 잡담' : r.close ? '먼저 온 안부 · 가까워진 뒤' : '먼저 온 안부';
  const e = put({ id: ev, area: 'LINK', lane: g ? '단톡' : NAME[r.room], sub: kind, order: casual.indexOf(r), title: cut(r.lines[0][1], 28), kind: g ? '단톡' : 'LINK', when: r.tasks ? 'DAY 3부터 일한 날 오후 1시쯤' : r.after ? 'DAY 3부터 저녁 7시쯤' : g ? 'DAY 3부터 아침 8시쯤이나 오후 5시쯤' : `DAY 3부터 ${BEFORE.has(r.id) ? '데뷔 전까지 ' : ''}아침 ${HOUR}쯤`, day: [2, null], who: people, cond: all(c), beats: [], src: 'game/data/link-casual.json' });
  evC[r.id] = e; e._add = (x, wait, cond) => {
    const M = who(x.room);
    e.beats.push({ id: x.id, kind: x.room === 'group' ? '단톡' : 'LINK', wait, cond, lines: x.lines.map((l) => [who(l[0]), txt(l[1])]), ask: x.options?.map((o, i) => ({ id: String(i), label: txt(o[0]), lines: say(M, o[1]) })) });
    for (const p of x.lines) if (NAME[p[0]] && !e.who.includes(p[0])) e.who.push(p[0]);
    if (ends[x.id]) e.beats.push({ id: x.id + '-end', wait: '하루 뒤', cond: T('답하지 않고 하루가 지남', at(ev, null, x.id)), lines: say(M, ends[x.id]) });
    for (const k of casual) if (under(k) === x.id) e._add(k, k.aside ? '같은 날 오후 3시쯤' : `${k.days ?? 2}일 뒤 저녁`, k.aside ? undefined : T(`“${cut(x.options[0][0])}” 고름`, at(ev, '0', x.id)));
  };
  e._add(r);
  delete e._add;
}
