// 이벤트를 적은 글로 찾고 확인한다(AI 에이전트 · 사람). 큰 자료나 툴 화면을 읽지 않아도 된다. 쓰는 법: 04-scenario/event-inbox/README.md
//   node tools/event-find.mjs <찾을 말>          id · 제목 · 갈래 · 맵 · 나오는 때를 한 줄씩(20줄까지)
//   node tools/event-find.mjs --id <이벤트 id>    그 이벤트의 글 · 답 · 조건 · 지표 · 고칠 수 있는 줄
//   node tools/event-find.mjs --stats             지표 id와 이름
//   … --lane 메인|기간|조건  --who T01(또는 이름)  거르기
//   node tools/event-find.mjs --try <파일>        넣지 않고 검사만. 저장소의 파일은 바뀌지 않는다
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { apply, open } from './event-apply.mjs';
import { DATA, events } from './event-tool/build.mjs';
import { GAME } from './event-tool/load.mjs';

const { db, days, members, files } = DATA, WEEK = '월화수목금토일', SPOTS = { morning: '아침', start: '연습 전', noon: '점심', end: '연습 끝', night: '밤', side: '외부 이야기' };
const NAME = Object.fromEntries(members.map((m) => [m.id, m.name])), ROLE = { ...NAME, manager: '나', ceo: '대표' };
const STATS = [...DATA.stats, ...Object.entries(db.stats).map(([id, d]) => ({ id, ...d }))];
const sceneOf = (id) => (id.startsWith('TUT/') ? id.slice(4) : '');
// 조건을 더할 수 있는 이벤트. 목록의 값은 id이거나 id의 앞부분(CHAT/arcs)
const gated = (id) => !DATA.lock[id] && DATA.gate.some((g) => id === g || id.startsWith(g + '/'));
const asks = (e) => e.beats.flatMap((b) => b.ask ?? []);
const dayText = (d) => `${Math.floor(d / 7) + 1}주 ${WEEK[d % 7]}`;

// ── 새 이벤트(event-db)도 있던 것과 같은 모양으로
const whenOf = (r) => `${r.day === undefined ? '조건이 맞는 날' : dayText(r.day) + (r.until > r.day ? '~' + dayText(r.until) : '')} ${r.time ?? SPOTS[r.spot] ?? '밤'}`;
const own = Object.entries(db.events).map(([id, e]) => {
  const r = days[id];
  return { id, own: e, title: e.title, kind: e.kind, who: e.who ?? [], cond: e.cond, area: r ? db.maps[r.map]?.name ?? r.map ?? '본편' : '', lane: r?.lane, sub: r?.sub,
    when: r ? whenOf(r) : '앞 이벤트에서 이어서', beats: [{ id: 'main', lines: e.cmds.filter((c) => c.c === 'say').map((c) => [ROLE[c.who] ?? c.who, c.text]), ask: e.cmds.flatMap((c) => c.opts ?? []).map((o) => ({ ...o, lines: (o.list ?? []).map((c) => [ROLE[c.who] ?? c.who, c.text]) })) }] };
});
const ALL = [...events, ...own], byId = new Map(ALL.map((e) => [e.id, e]));

/** 세 갈래. 툴(app/model.mjs의 branchOf)과 같은 규칙 */
function laneOf(e) {
  const r = days[e.own ? e.id : sceneOf(e.id)];
  if (r) return r.day === undefined ? '조건' : r.until > r.day ? '기간' : '메인';
  if (e.own || e.old) return '';
  const [from, to] = e.day ?? [];
  return to > from ? '기간' : from !== undefined && from === to && !e.cond ? '메인' : '조건';
}
const row = (e) => [e.id, e.title, laneOf(e), [e.area, e.lane, e.sub].filter(Boolean).join('›'), e.when].filter(Boolean).join(' | ');

function find(words, lane, who) {
  const name = who && (Object.keys(NAME).find((id) => id === who || NAME[id].includes(who)) ?? who);
  const q = words.map((w) => w.toLowerCase()), has = (t) => { const s = t.toLowerCase(); return q.every((w) => s.includes(w)); };
  const head = (e) => `${e.id} ${e.title}`, body = (e) => `${head(e)} ${e.beats.flatMap((b) => [...b.lines, ...(b.ask ?? []).flatMap((o) => [['', o.label], ...(o.lines ?? [])]), ...(b.after ?? [])]).map((l) => l[1]).join('\n')}`;
  const list = ALL.filter((e) => (!lane || laneOf(e) === lane) && (!name || e.who.includes(name)));
  // 제목 · id에 있는 것이 먼저, 글에만 있는 것이 뒤
  const top = list.filter((e) => has(head(e))), got = q.length ? [...top, ...list.filter((e) => !has(head(e)) && has(body(e)))] : top;
  if (!got.length) return '찾은 이벤트가 없어요. 다른 말로 찾아 주세요.';
  return [...got.slice(0, 20).map(row), ...(got.length > 20 ? [`… 외 ${got.length - 20}개. 말을 더 적거나 --lane · --who로 줄여 주세요.`] : [])].join('\n');
}

/** 비슷한 id: 겹치는 두 글자 묶음이 많은 차례 */
function near(id) {
  const two = (t) => new Set([...t.toLowerCase()].slice(1).map((c, i) => t.toLowerCase()[i] + c)), a = two(id);
  return ALL.map((e) => { const b = two(e.id), n = [...a].filter((x) => b.has(x)).length; return [(2 * n) / (a.size + b.size || 1), e]; })
    .sort((x, y) => y[0] - x[0]).slice(0, 5).map(([, e]) => `${e.id} | ${e.title}`);
}

const statName = (s) => `${NAME[s.who] ?? ({ manager: '나', all: '모든 멤버', me: '이 멤버' }[s.who] ?? '')} ${STATS.find((x) => x.id === s.stat)?.name ?? s.stat}`.trim();
function condText(c) {
  if (!c) return '';
  if (c.t !== undefined) return c.t;
  if (c.all ?? c.any) return (c.all ?? c.any).map(condText).join(c.all ? ' · ' : ' 또는 ');
  if (c.in) return `${NAME[c.in] ?? c.in} 팀에 ${c.not ? '없음' : '있음'}`;
  if (c.cmp) return `${statName(c)} ${c.cmp} ${statName(c.to)}`;
  if (c.stat) return `${statName(c)} ${c.min !== undefined && c.min === c.max ? c.min : `${c.min ?? ''}~${c.max ?? ''}`}${c.not ? ' 아님' : ''}`;
  return `${c.ev}${c.ans === undefined ? (c.not ? ' 안 봄' : ' 봄') : ` 답 ${c.ans} ${c.not ? '안 고름' : '고름'}`}`;
}
const fxText = (l) => l.map((f) => (typeof f === 'string' ? f : `${statName(f)} ${f.op}${JSON.stringify(f.a)}`)).join(', ');

function show(e) {
  const lane = laneOf(e), head = [`${e.id} | ${e.title} | ${e.kind}${lane ? ' · ' + lane : ''}`, [e.when, [e.area, e.lane, e.sub].filter(Boolean).join('›')].filter(Boolean).join(' | ')];
  if (e.who.length) head.push('나오는 멤버: ' + e.who.join(' '));
  // 새 이벤트는 id마다 통째로 덮으므로 지금 값을 그대로 보여 준다
  if (e.own) return [...head, `events["${e.id}"] = ${JSON.stringify(e.own)}`, ...(days[e.id] ? [`days["${e.id}"] = ${JSON.stringify(days[e.id])}`] : []), '바꿀 때는 이 값을 고쳐 통째로 보내요.'].join('\n');

  const sc = sceneOf(e.id), edits = db.lines[sc] ?? [], used = new Set();
  const beatKey = (b) => `${e.id}#${/^(TUT|INC)\//.test(e.id) ? 'main' : b}`;
  const line = ([who, text, only, at], pre = '') => {
    if (typeof at === 'string') {
      const x = edits.find((v) => v.at === at);
      return `${pre}* ${at}${x ? ` → 지금: ${x.add.join(' / ') || '(뺌)'}` : ''}`;
    }
    if (typeof at === 'number') used.add(files[at]);
    return `${pre}${typeof at === 'number' ? '*' : ' '} ${who ? who + '　' : ''}${text}${only ? `  [${only}]` : ''}`;
  };
  const body = [];
  for (const b of e.beats) {
    const key = beatKey(b.id), m = db.marks[key];
    if (e.beats.length > 1) body.push(`[${b.id}]${b.cond ? ' ' + condText(b.cond) : ''}`);
    body.push(...b.lines.map((l) => line(l)));
    for (const o of b.ask ?? []) {
      if (typeof o.at === 'number') used.add(files[o.at]);
      const fx = [fxText(o.fx ?? []), m?.fx?.[o.id] && '더함 ' + fxText(m.fx[o.id])].filter(Boolean).join(' / ');
      body.push(`답 ${o.id}${typeof o.at === 'number' ? '*' : ''} 「${o.label}」${o.cond ? ` [${condText(o.cond)}]` : ''}${fx ? ` (${fx})` : ''}`);
      if (typeof o.at === 'string') body.push(`  * ${o.at}`);
      body.push(...(o.lines ?? []).map((l) => line(l, '  ')));
    }
    body.push(...(b.after ?? []).map((l) => line(l)));
  }
  const marks = [...new Set(e.beats.map((b) => beatKey(b.id)))];
  for (const k of marks) if (db.marks[k]) head.push(`더한 것 marks["${k}"] = ${JSON.stringify(db.marks[k])}`);
  if (e.cond) head.push('조건: ' + condText(e.cond));
  const gate = sc ? !DATA.lock[sc] : gated(e.id);
  head.push(`답에 지표: marks["${marks[0]}"].fx["답 id"]${marks.length > 1 ? ` (대목마다 #${e.beats.map((b) => b.id).join(' #')})` : ''}. 조건 더하기: ${gate ? `marks["${marks[0]}"].if` : '안 돼요' + (DATA.lock[sc || e.id] ? ` — ${DATA.lock[sc || e.id]}` : '')}`);
  if (sc && days[sc]) head.push(`days["${sc}"] = ${JSON.stringify(days[sc])}`);
  const how = sc ? [`* = 고칠 수 있는 줄. lines["${sc}"]에 [{"at":"* 뒤 글 그대로","add":["새 줄"]}] (add가 []면 빼기)`]
    : used.size ? [`* = 고칠 수 있는 글. texts["${[...used].join('" 또는 "')}"]에 [["지금 글","새 글"]]`] : ['글은 여기서 고칠 수 없어요.'];
  return [...head, ...how, ...body].join('\n');
}

const stats = () => Object.entries(Object.groupBy(STATS, (s) => s.who)).map(([who, l]) => `${who}: ${l.map((s) => `${s.id} ${s.name}${s.type === 'flag' ? '(켜짐/꺼짐)' : ''}`).join(' · ')}`).join('\n');

/** 임시 폴더의 사본에 넣어 본다. 저장할 때의 검사에, 있던 이벤트의 대목 · 줄을 바르게 가리키는지를 더 본다 */
function tryFile(file) {
  const root = mkdtempSync(join(tmpdir(), 'event-try-'));
  try {
    const data = join(root, 'game/data'), copy = join(root, basename(file));
    cpSync(join(GAME, 'data'), data, { recursive: true });
    cpSync(resolve(file), copy, { dereference: true });
    const { done, failed } = apply(root, [copy], Object.fromEntries(events.map((e) => [e.id, asks(e).map((o) => o.id)])));
    const bad = [...done.flatMap((x) => x.soft), ...failed.flatMap((x) => x.bad)];
    // 넣기가 막혀도 남은 문제를 한 번에 알린다. 못 읽는 파일은 apply가 알렸다
    let part = {};
    try { part = open(readFileSync(copy, 'utf8')) ?? {}; } catch { /* 위에서 알림 */ }
    for (const [sc, l] of Object.entries(part.lines ?? {})) {
      const at = new Set(byId.get('TUT/' + sc)?.beats.flatMap((b) => [...b.lines, ...(b.ask ?? []).flatMap((o) => [[, , , o.at], ...(o.lines ?? [])]), ...(b.after ?? [])]).map((x) => x[3]));
      for (const x of l ?? []) if (!at.has(x.at)) bad.push({ where: 'TUT/' + sc, text: `원래 줄을 찾지 못했어요: ${x.at}` });
    }
    for (const [key, m] of Object.entries(part.marks ?? {})) {
      if (!m) continue;
      const [ev, beat] = key.split('#'), e = byId.get(ev);
      if (!e || e.own) continue; // 없는 id는 위 검사가 알린다
      if (!e.beats.some((b) => b.id === beat) && !(beat === 'main' && /^(TUT|INC)\//.test(ev))) bad.push({ where: key, text: `없는 대목이에요. 있는 대목: ${e.beats.map((b) => b.id).join(' ')}` });
      if (m.if && !sceneOf(ev) && !gated(ev)) bad.push({ where: key, text: '게임이 정한 때에 나와서 조건을 더할 수 없어요.' });
    }
    for (const id of Object.keys(part.events ?? {})) if (part.events[id] && db.events[id]) bad.push({ where: id, text: `이미 있는 이벤트를 덮어써요: ${db.events[id].title}`, soft: true });
    const hard = bad.filter((x) => !x.soft).length;
    process.exitCode = hard ? 1 : 0;
    return [...bad.map((x) => `${x.soft ? '알림' : '문제'} | ${x.where ? x.where + ' | ' : ''}${x.text}`), hard ? `고칠 것이 ${hard}개 있어요.` : `문제가 없어요. ${done.flatMap((x) => x.rows).join(' / ')}`].join('\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2), take = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : (args.splice(i, 2)[1] ?? ''); };
const id = take('--id'), file = take('--try'), lane = take('--lane'), who = take('--who');
if (file !== undefined) console.log(tryFile(file));
else if (id !== undefined) {
  const e = byId.get(id);
  console.log(e ? show(e) : [`없는 id예요: ${id}`, '비슷한 id:', ...near(id)].join('\n'));
  if (!e) process.exitCode = 1;
} else if (args.includes('--stats')) console.log(stats());
else if (args.length || lane || who) console.log(find(args, lane, who));
else console.log('쓰는 법: <찾을 말> | --id <id> | --stats | --try <파일>   거르기: --lane 메인|기간|조건 --who T01');
