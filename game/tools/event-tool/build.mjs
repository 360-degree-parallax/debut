// 이벤트 툴(play/events.html)을 만든다. 이벤트의 글 · 조건 · 효과는 저장해 두지 않고 부를 때마다 게임 코드와 자료에서 뽑는다.
//   node tools/event-tool/build.mjs                 ../play/events.html을 만든다. build-play가 play/를 비우므로 그 뒤에 부른다
//   … --out 파일   --branch 이름(저장할 가지, 처음 값 main)
//   … --check      만들지 않고 검사만: 겹친 id, 끊어진 조건, 빈 글, 옛 목록에서 빠진 이벤트, 툴이 모르는 새 자료 파일
//   … --grade 파일  { id: [등급, [까닭], 메모] }를 quality.json에 적는다
//   … --index 파일  { id: 제목 }만 쓴다
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { rolldown } from 'rolldown'; // vite에 딸려 온다
import after from './after.mjs';
import { LEVELS, LOCK, DEAF } from './check-db.mjs';
import { KINDS, MOVE } from './move/index.mjs';
import * as linkMove from './move/link.mjs';
import * as pulseMove from './move/pulse.mjs';
import { RANGE } from './move/range.mjs';
import { places } from '../source-edit.mjs';
import { core, data, GAME, read, rules } from './load.mjs';
import { peelAll } from './val.mjs';
import main from './main.mjs';
import { memberSettings } from './member-data.mjs';
import { dash } from './dash-data.mjs';
import { people } from '../character/people.mjs';
import { base } from './main-lib.mjs';
import { APT, blank, IDS, leaves, NAME, SKILL, uniq } from './names.mjs';
import post from './post.mjs';
import { linesOf as saysOf } from './lines-of.mjs';
import { seatLines } from './seat-lines.mjs';
import { codeTexts, jsonFiles, pack, source, text } from './source.mjs';
import talk from './talk.mjs';
import { CODES, codeProblems, numbered } from './codes.mjs';
import { cast, commonProblems, fieldProblems, fields } from './fields.mjs';
import { endingLinks, endingProblems } from './endings.mjs';
import { workLinks, workProblems } from './work-log.mjs';
import { grade, graded, qualityProblems, shown, sumOf } from './quality.mjs';

export const events = [...main, ...talk, ...after, ...post];
/** 다듬기 전의 글. 원본 자리는 이것으로 정한다 */
const RAW = events.map((e) => ({ id: e.id, src: e.src, lines: saysOf(e).map(String) }));
const SUMS = new Map(events.map((e) => [e.id, sumOf(e)])), book = graded();
const byId = new Map(events.map((e) => [e.id, e])), mine = new Set(main), sceneOf = (id) => id.startsWith('TUT/');
const asks = (b) => b.ask ?? [], linesOf = (b) => [...b.lines, ...asks(b).flatMap((o) => o.lines ?? []), ...(b.after ?? [])];
const conds = (e) => [e.cond, ...e.beats.flatMap((b) => [b.cond, ...asks(b).map((o) => o.cond)])];

// ── 고칠 자리: 자료 파일에 딱 한 번 나오는 글(event-apply.mjs와 mine.ts가 찾는 방법대로). 여러 줄이 한 값에 붙은 글은 줄마다, 「이름　글」은 글만 찾는다
const files = readdirSync(join(GAME, 'data')).filter((f) => /^[\w-]+\.json$/.test(f) && !/^event-(db|days)\./.test(f)), found = new Map(), names = new Set(), alone = [];
for (const f of files) {
  const add = (t) => {
    const from = [0], to = [];
    for (const { 0: c, index: i } of t.matchAll(/[\n|\u3000]/g)) { from.push(i + 1); if (c !== '\u3000') to.push(i); }
    for (const a of from) for (const b of [...to, t.length]) if (b > a) { const k = t.slice(a, b), n = found.get(k) ?? found.set(k, {}).get(k); n[f] = (n[f] ?? 0) + 1; }
  };
  const walk = (v) => { if (typeof v === 'string') { add(v); alone.push(v); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (!Array.isArray(v)) names.add(k); walk(x); } };
  walk(data(f.slice(0, -5)));
}
/** 다른 곳에도 똑같이 적힌 글: 게임 코드 · 설정 · 추출기, 「이름:글」로 붙어 있어 못 고치는 자료. 그쪽이 화면에 나오거나 견주는 말이라 고치지 못하게 한다 */
const under = (dir, ok) => readdirSync(join(GAME, dir), { recursive: true }).filter((f) => ok.test(f)).flatMap((f) => read(`${dir}/${f}`).split(/['"`\n|\u3000]|\\n/));
const written = new Set([...under('src', /\.tsx?$/), ...under('config', /\.json$/), ...under('tools/event-tool', /^(main|talk|after|post).*\.mjs$/), ...alone.flatMap((t) => t.split('\n')).filter((t) => /^[^\s:]{1,12}:/.test(t)).map((t) => t.replace(/^[^:]+:/, ''))].flatMap((t) => [t.trim(), t.trim().replace(/^(\d+:)?(_|[가-힣]) /, '')]));
/** 글 → 그 글이 있는 파일. sure = 이 이벤트의 글이 있는 것이 확실한 파일 */
const placeOf = (t, sure) => {
  const at = Object.entries(found.get(t) ?? {}), own = at.filter(([f]) => sure.has(f)), [f, n] = own.length === 1 ? own[0] : at.length === 1 && !own.length && t.length > 7 ? at[0] : [];
  return n === 1 && !names.has(t) && !written.has(t) ? f : undefined;
};

// ── 툴이 읽는 모양으로
const used = [];
for (const e of events) {
  const say = mine.has(e) ? (t) => t : blank, texts = e.beats.flatMap((b) => [...linesOf(b).map((l) => l[1]), ...asks(b).map((o) => o.label)]);
  const sure = new Set([/^game\/data\/(.+)$/.exec(e.src)?.[1], ...texts.map((t) => placeOf(t, new Set()))]);
  const mark = (t) => { const f = placeOf(t, sure); if (!f) return; if (!used.includes(f)) used.push(f); return used.indexOf(f); };
  const line = ([who, t, only, at]) => {
    if (!sceneOf(e.id)) at = mark(t);
    const l = [who, at === undefined ? say(t) : t, only ? say(only) : '', at];
    while (l.at(-1) === undefined || l.at(-1) === '') l.pop();
    return l;
  };
  for (const c of conds(e)) leaves(c, (a) => { a.t = say(a.t); });
  e.title = say(e.title); e.when = say(e.when);
  if (!e.cond) delete e.cond;
  if (!e.sub) delete e.sub;
  for (const b of e.beats) {
    b.lines = b.lines.map(line);
    if (b.after) b.after = b.after.map(line);
    if (b.ask) b.ask = b.ask.map(({ id, label, fx, cond, lines, at }) => {
      if (!sceneOf(e.id)) at = mark(label);
      return { id: String(id), label: at === undefined ? say(label) : label, at, fx: fx?.length ? fx.map(say) : undefined, cond: cond || undefined, lines: lines?.length ? lines.map(line) : undefined };
    });
    for (const k of ['cond', 'wait', 'kind', 'ask', 'after']) if (!b[k] || b[k].length === 0) delete b[k];
  }
}

// ── 나머지 자료
const { labels, stat } = core, init = (who, id) => stat.read(base, who, id), db = data('event-db'), days = data('event-days').scenes;
const list = (group, who, names, more) => Object.entries(names).map(([id, name]) => ({ id, name, who, type: 'num', min: 0, max: 100, init: who === 'member' ? null : init(who, id), group, ...more }));
const LEVEL_DESC = {
  memberLevel: '하루를 마칠 때, 실력 합이 지금까지의 최고보다 오른 만큼 올라요.',
  memberXp: '다음 레벨까지 쌓인 값이에요. 100이 차면 레벨이 오르고, 최고 레벨에서는 늘 0이에요.',
  teamLevel: '레벨이 높은 네 명의 평균이에요. 네 명이 안 되면 모두의 평균이에요. 소수까지 그대로 견줘서 39.75는 「40 이상」에 맞지 않아요.',
};
const stats = [
  ...list('관계', 'member', labels.REL_LABEL), ...list('컨디션', 'member', labels.STATE_LABEL), ...list('실력', 'member', labels.SKILL_LABEL), ...list('그룹', 'team', { popularity: '인기', fandom: '팬덤', opinion: '여론' }),
  ...list('매니저 기술', 'manager', SKILL, { max: null }), ...list('매니저 자질', 'manager', APT), ...list('회사', 'company', { balance: '돈' }, { min: null, max: null }),
  // 조건에서만 읽는 값(cond). 처음 값은 새 게임의 값
  ...Object.entries(LEVELS).map(([id, d]) => ({ id, ...d, type: 'num', init: init(d.who === 'team' ? 'team' : IDS[0], id), group: '레벨', cond: true, desc: LEVEL_DESC[id] })),
];
const members = IDS.map((id) => {
  return { id, name: NAME[id], start: Object.fromEntries(stats.filter((s) => s.who === 'member' && !s.cond).map((s) => [s.id, init(id, s.id)])) };
});
// 화면에는 그림만 싣는다. 고칠 수 없는 프로필 · 바이블 글은 원본 검사에만 쓴다(member-data.mjs)
const about = memberSettings();
for (const m of members) m.about = { art: about.members[m.id].art };
/** 배경마다 하나씩: [장면 그림의 열쇠, 배경 이름] */
const { backgrounds } = data('dialogue-art'), arts = Object.entries(data('vn-art').scenes).sort(([a], [b]) => b.startsWith('tut/') - a.startsWith('tut/')).filter(([, v], i, all) => backgrounds[v.bg] && all.findIndex(([, x]) => x.bg === v.bg) === i).map(([k, v]) => [k, backgrounds[v.bg].name]);
/** 장소 → 게임이 쓰는 배경 그림. 밤 그림이 따로 있으면 둘째 칸 */
const pics = Object.fromEntries(arts.map(([k]) => { const day = backgrounds[data('vn-art').scenes[k].bg].asset, night = day.replace('.webp', '-night.webp'), has = existsSync(new URL('../../public/' + night, import.meta.url)); return [k, has ? [day, night] : [day]]; }));
/** vn-expression.ts의 표정 칸마다 하나씩 */
const moods = [['', '기본'], ['smile', '미소'], ['laugh', '웃음'], ['shy', '쑥스러움'], ['surprise', '놀람'], ['serious', '진지함'], ['angry', '화남'], ['down', '가라앉음'], ['moved', '울컥함']];
/** 게임이 뽑을 때 조건을 보는 종류(story-mark.ts의 open을 부르는 곳). 숙소 저녁(W01)과 둘의 장면(승01)은 id가 곧 종류다 */
const gate = ['LINK', 'CALL', 'CHAT/arcs', 'CHAT/calls', 'TALK', 'WEEK2', 'DAILY', 'CASUAL', 'LINKLIFE', 'FREETALK', 'CONTACT', 'CARE', 'DREAM', 'MEMO', 'VOW', 'MEET', 'SPOT', 'MEMORY', 'FOLLOW', 'INC', 'FIELD', 'CLIP', 'BOND', 'PAIR', 'SEEN', 'SERIES', 'PP', 'DRAFT', 'OFFER', 'GROW', ...events.map((e) => e.id).filter((id) => /^[승태도준A-Z]\d\d$/.test(id))];
/** 그 가운데 정해진 때에 나와서 조건을 못 거는 것 */
const FIXED = { 'LINK/d2-first': '첫날 밤에 이어서 와요.', 'CALL/cards': '전화를 걸 때마다 나와요.', 'SEEN/promise': '준희와 약속한 날 아침에 나와요.', 'SEEN/photo-talk': '첫 단체 사진을 찍은 날에 나와요.', 'INC/birthday': '생일에 맞춰 나와요.', 'INC/shoot_two_left': '단체 촬영을 하는 중에 나와요.', 'INC/sports_injury': '체육 대회에서 다친 날에 나와요.', 'INC/exit_after': '멤버가 떠난 날에 나와요.', 'OFFER/ext_meeting': '첫 주에 정해진 날에 나와요.', 'CHAT/calls/mgr_call': '내가 먼저 거는 전화예요.', ...Object.fromEntries(['T01-T02', 'T01-T20', 'T02-T03', 'T02-T20', 'T03-T20'].map((p) => ['CLIP/' + p, '둘이 찍기로 한 날의 영상이라 그날 꼭 나와요.'])), ...Object.fromEntries([...core.personal_pulse.waiting].map((id) => ['PP/' + id, '게임에 아직 올라오지 않는 글이에요.'])) }, lock = { ...LOCK, ...FIXED };
// 꼬리표를 걷고 수치 표를 만든다
const { vals, src } = peelAll(events, new Set([...stats.map((s) => s.id), 'boss', 'combi', 'crack', 'cash']));
const codes = JSON.parse(read(CODES)), everyId = [...events.map((e) => e.id), ...Object.keys(db.events)];
export const DATA = { people: people(), backgroundLibrary: data('backgrounds'), tags: JSON.parse(readFileSync(join(import.meta.dirname, 'content-overrides.json'), 'utf8')), codes, quality: shown(book, SUMS), fields: fields(), workLinks: workLinks(), endings: endingLinks(), cast: cast(), outfits: about.outfits, events, vals, src, files: used, stats, members, faces: Object.fromEntries([...cast().all.filter((m) => !m.first).map((m) => [m.id, `roster/pixel/portrait/${m.id}.webp`]), ...IDS.map((id) => [id, `art/link-team/${id}.webp`])]), arts, pics, moods, db, days, lock, gate, move: MOVE, range: RANGE, notes: [linkMove, pulseMove].flatMap(({ NOTES, ASK = [] }) => Object.entries(NOTES).map(([k, text]) => [KINDS[k] ?? [k], text, ASK.includes(k)])), deaf: DEAF, branch: 'main', road: { checks: rules.opening.checkpoints.value.map(({ day, name, debut }) => ({ day, name, debut: !!debut })), freeThroughDay: rules.release.freeThroughDay.value } };

/** 글이 툴에 하나도 안 나오는 자료: 화면 글 · 설정 · 그림과 소리의 이름. 새 자료 파일은 추출기가 읽게 하거나, 이벤트가 아니면 여기에 적는다 */
const OTHER = new Set(`backgrounds work-log endings outside activity-art album-board ambience bank-art bgm costume-products day-running day-title desk dialogue-art empty-preview eval-art exit-art exit-watch-ui expression-alias fan-archive feed-ui first-cast fx-ui goal-art hints home-a home-day home-dial home-lines home-night home-sun link-voice me-room meeting-scene member-art member-colors member-types name-phone naming notebook-notes notebook-pages notebook-ui offer-card oneliners open-up pair-common poster practice-live practice-notes pulse-aliases pulse-bonus pulse-follows pulse-ids record-shop rel-fx-ui relmap roster-profile roster-seeds scene-map scene-stand sfx sound-ui start-ui studio-map week-swap-ui week-goals-ui week-lead-art studio-week-ui talk-rewards talk-ui team-record today track-names turn-ui vn-art voice-clips wardrobe week-art week-extra win-art`.split(' ').map((f) => f + '.json'));

let kept;
/** 원본(파일의 모든 값 · 코드의 글)과 이벤트 줄마다의 원본 자리. 추출을 한 번 더 돌려 십몇 초 걸리므로 만들 때만 부른다 */
export function origin() {
  if (kept) return kept;
  const src = source(), { segs, seats, count, left } = seatLines(RAW, src), names = [], rows = [], no = new Map();
  const put = (n) => { if (!no.has(n)) { const { file, at, part } = segs[n]; if (!names.includes(file)) names.push(file); no.set(n, rows.push([names.indexOf(file), at, part]) - 1); } return no.get(n); };
  const seat = Object.fromEntries(Object.entries(seats).map(([id, l]) => [id, l.map((s) => (s === 'say' ? -1 : s === 'num' ? -2 : s === null ? -3 : s.length === 1 ? put(s[0]) : s.map(put)))]));
  return (kept = { src, count, left, data: { files: names, rows, seat } });
}
/** 원본이 이벤트 맵에 빠짐없이, 똑같이 들어갔는가 */
export function mismatches() {
  const { src, left, data } = origin(), out = left.map((x) => `${x.id}　원본 자리를 찾지 못한 글: “${x.text.slice(0, 60)}”`), kitJson = JSON.parse(JSON.stringify(pack(src)));
  for (const f of jsonFiles()) if (JSON.stringify(kitJson.json[f]) !== JSON.stringify(JSON.parse(text(f)))) out.push(`game/${f}　이벤트 맵의 값이 원본과 다름`);
  for (const [f, list] of Object.entries(kitJson.code)) {
    const now = text(f), at = codeTexts(f, now);
    if (at.length !== list.length || list.some(([raw, nth, of], i) => { const p = places(now, raw); return p.length !== of || p[nth] !== at[i].start; })) out.push(`game/${f}　이벤트 맵의 글이 원본과 다름`);
  }
  for (const e of events) if (data.seat[e.id]?.length !== saysOf(e).length) out.push(`${e.id}　글의 수와 원본 자리의 수가 다름`);
  return out;
}

export function problems() {
  const out = [], seen = new Set(), texts = new Set(), bad = (id, why) => out.push(`${id}　${why}`);
  for (const e of events) {
    if (seen.has(e.id)) bad(e.id, '겹친 id'); else seen.add(e.id);
    const twice = (l, what) => { if (new Set(l).size < l.length) bad(e.id, '겹친 ' + what); };
    twice(e.beats.map((b) => b.id), '대목');
    if (!e.beats.length || !e.title?.trim() || !e.when?.trim() || !e.area || !e.lane) bad(e.id, '빈 칸');
    for (const b of e.beats) {
      twice(asks(b).map((o) => o.id), `답(${b.id})`);
      if (!b.lines.length && !b.ask && !b.after) bad(e.id, `글이 없는 대목(${b.id})`);
      for (const t of [...linesOf(b).map((l) => l[1]), ...asks(b).map((o) => o.label)]) if (typeof t !== 'string' || !t.trim()) bad(e.id, `빈 글(${b.id})`); else texts.add(t);
    }
    for (const c of conds(e)) leaves(c, ({ t, from }) => {
      if (!t?.trim()) bad(e.id, '빈 조건');
      if (!from) return;
      const to = byId.get(from.ev), beats = to?.beats.filter((b) => !from.beat || b.id === from.beat) ?? [];
      if (!beats.length || (from.ans !== undefined && !beats.some((b) => asks(b).some((o) => o.id === from.ans)))) bad(e.id, `없는 곳을 가리키는 조건: ${Object.values(from).join(' ')}`);
    });
  }
  for (const id of Object.keys(JSON.parse(readFileSync(join(GAME, '../04-scenario/event-types.json'), 'utf8')).byId)) if (!seen.has(id)) bad(id, '옛 이벤트 목록에 있었는데 빠짐');
  for (const id of Object.keys(FIXED)) if (!seen.has(id)) bad(id, '잠근 이벤트가 없음');
  const shown = new Set(); for (const [t, at] of found) if (t.length > 7 && texts.has(t)) for (const f of Object.keys(at)) shown.add(f);
  out.push(...about.problems, ...DATA.people.problems, ...codeProblems(codes, everyId), ...qualityProblems(book, (id) => SUMS.has(id)));
  for (const f of files) if (!shown.has(f) && !OTHER.has(f)) bad('game/data/' + f, '툴이 모르는 자료. 이벤트 글이면 추출기에서 읽고, 아니면 build.mjs의 OTHER에 적기');
  out.push(...fieldProblems(DATA.fields), ...commonProblems(), ...workProblems(), ...endingProblems());
  return out;
}

/** 화면 코드(app/*.mjs)를 app/main.mjs부터 하나로 묶은 글. 읽을 수 있게 줄이지 않는다 */
export const SCRIPT = await (async () => {
  const bundle = await rolldown({ input: 'app/main.mjs', cwd: import.meta.dirname, platform: 'browser' });
  const code = (await bundle.generate({ format: 'iife' })).output[0].code;
  if (/<\/script|<!--/i.test(code)) throw new Error('화면 코드에 </script나 <!--가 있으면 events.html이 끊겨요.');
  return code;
})();
/** app.css 뒤에 app/의 css를 이름 차례로 붙인다 */
export const STYLES = ['app.css', ...readdirSync(join(import.meta.dirname, 'app')).filter((f) => f.endsWith('.css')).sort().map((f) => 'app/' + f)];

export function page() {
  const own = (f) => read('tools/event-tool/' + f), safe = (o) => JSON.stringify(o).replaceAll('<', '\\u003c'), { src, data: seats } = origin(), json = safe({ ...DATA, seats, dash: dash() });
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>DEBUT 이벤트 툴</title>
<style>@font-face{font-family:"Pretendard Variable";font-weight:45 920;font-display:swap;src:url(PretendardVariable.woff2) format("woff2")}
${STYLES.map(own).join('\n')}</style></head>
<body><div id="app"></div>
<script type="application/json" id="data">${json}</script>
<script type="application/json" id="source">${safe(pack(src))}</script>
<script>${SCRIPT}</script></body></html>
`;
}

async function run(args) {
  const arg = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
  const write = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); return file; };
  if (args.includes('--codes')) { const was = read(CODES), now = numbered(was, everyId); if (now !== was) writeFileSync(join(GAME, CODES), now); return console.log(`새 번호 ${Object.keys(JSON.parse(now)).length - Object.keys(JSON.parse(was)).length}개`); }
  if (args.includes('--grade')) return console.log(`퀄리티 ${grade(JSON.parse(readFileSync(resolve(arg('--grade')), 'utf8')), SUMS)}편`);
  if (args.includes('--check')) {
    const bad = [...problems(), ...mismatches()], { src, count } = origin();
    const leaves = (v) => (v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + leaves(x), 0) : 1);
    console.log(`원본 대조　자료 ${Object.keys(src.json).length}개 파일의 값 ${Object.values(src.json).reduce((n, o) => n + leaves(o), 0)}개 · 코드 ${Object.keys(src.code).length}개 파일의 글 ${Object.values(src.code).flat().length}개 · 이벤트 글 ${count.전체}줄(이벤트 맵이 지은 설명 ${count.설명 + count.수치}줄)`);
    [...about.notes, ...DATA.people.notes].forEach((x) => console.log('알림　' + x));
    bad.forEach((x) => console.log(x));
    console.log(bad.length ? `고칠 것이 ${bad.length}개 있어요.` : `이벤트 ${events.length}개에 문제가 없어요.`);
    process.exitCode = bad.length ? 1 : 0;
    if (bad.length || !args.includes('--write')) return; // --check --write = 문제가 없을 때만 이어서 만든다
  }
  if (arg('--index')) return void write(resolve(arg('--index')), JSON.stringify(Object.fromEntries(events.map((e) => [e.id, e.title]))));
  DATA.branch = arg('--branch') ?? 'main';
  const file = write(resolve(arg('--out') ?? join(GAME, '../play/events.html')), page());
  // 이벤트 도구 단독 빌드도 게임 빌드와 동일한 상대 경로로 원화를 연다.
  const source = resolve(GAME, 'public/backgrounds'), target = resolve(dirname(file), 'backgrounds');
  if (source !== target) {
    mkdirSync(target, { recursive: true });
    for (const id of Object.keys(DATA.backgroundLibrary.cuts)) {
      copyFileSync(join(source, id + '.webp'), join(target, id + '.webp'));
    }
  }
  copyFileSync(join(GAME, 'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2'), join(dirname(file), 'PretendardVariable.woff2'));
  console.log(`${file}　이벤트 ${events.length}개`);
}
if (import.meta.main ?? process.argv[1]?.endsWith('build.mjs')) await run(process.argv.slice(2));
