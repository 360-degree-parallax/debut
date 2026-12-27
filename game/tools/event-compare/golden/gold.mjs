// node gold.mjs <묶은 파일> <나올 폴더> — 0~75일 × 저장 꼴 × 칸 × 답의 순서와 글을 적는다
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
const [file, dir] = [resolve(process.argv[2]), resolve(process.argv[3])];
const { G, T, B, SC, WP, AUTO, CHAT, D7, SAVE, CH, rival } = await import(file);
const { act, R, F, enterMain, newStoryGame, newTestGame } = G;
mkdirSync(dir, { recursive: true });
const here = dirname(new URL(import.meta.url).pathname);
const books = {}; // 해시 → 글. 같은 글은 한 번만
const put = (v) => { const t = JSON.stringify(v ?? null), h = createHash('sha1').update(t).digest('hex').slice(0, 12); books[h] ??= t; return h; };
const fl = (s) => s.opening.t4.flags;
const flag = (o) => (s) => { Object.assign(fl(s), o); };
const seen = (...ids) => flag(Object.fromEntries(ids.map((i) => ['s:' + i, '1'])));

/* ── 저장 꼴 ── */
function fresh(seed = 12345) {
  const s = newStoryGame(seed);
  act.tut.nameManager(s, '한결'); act.tut.gender(s, 'm'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  B.beginTutorialB(s, F); act.t4.next(s);
  return s;
}
function monday(name = true) {
  const s = fresh();
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  if (name) { act.t4.nameGroup(s, '여름'); act.tut.done(s, 'd1.name'); act.tut.done(s, 'd1.named'); }
  return enterMain(s);
}
function old() { const s = fresh(); act.t4.done(s, false); enterMain(s); act.nameGroup(s, '여름소년'); CHAT.ensureChat(s); return s; }
function oldPractice(a) { const s = old(); act.tut.choose(s, 'd1.first-practice', a); act.tut.done(s, 'd1.first-practice'); return s; }
/** 이름 화면에서 멈춘 옛 저장 */
function named(practice) {
  const s = fresh(); act.tut.done(s, 'd1.meet'); s.opening.t4.intro = 'name'; delete fl(s)['w1.day'];
  if (practice) { act.tut.choose(s, 'd1.first-practice', practice); act.tut.done(s, 'd1.first-practice'); s.opening.t4.intro = 'name'; }
  return enterMain(s);
}
/** 자유 편성을 안 붙인 옛 저장(첫 주 안내를 그대로 하던 판) */
function plain(more) { const s = fresh(); act.t4.done(s, false); act.nameGroup(s, '여름소년'); CHAT.ensureChat(s); s.opening.t4.intro = 'done'; s.opening.stage = 'play'; delete fl(s)['w1.day']; s.firstWeek08.practiceAnswer = 'yes'; more?.(s); return s; }
const FIRST = ['d1.first-practice', 'd1.leave', 'd1.dm', 'd1.group', 'd2.morning', 'd2.office'];
const bases = { new: () => monday(), oldYes: () => oldPractice('yes'), oldUnseen: () => old() };
const shapes = {
  ...bases, oldNo: () => oldPractice('no'), newNoName: () => monday(false),
  newNight: () => { const s = monday(); act.tut.done(s, 'd1.first-practice'); return s; },
  nameStop: () => named(), nameStopPractice: () => named('yes'),
  nameStopDone: () => { const s = named(); act.t4.nameGroup(s, '여름'); act.tut.done(s, 'd1.named'); return enterMain(s); },
  nameStopPracticeDone: () => { const s = named('no'); act.t4.nameGroup(s, '여름'); act.tut.done(s, 'd1.named'); return enterMain(s); },
  plain: () => plain(), plainFiles: () => plain((s) => { s.firstWeek08.day3 = 'files'; }), plainRequest: () => plain((s) => { s.firstWeek08.day3 = 'request'; fl(s)['junhee.ans'] = 'time'; }),
  plainNone: () => plain((s) => { s.firstWeek08.day3 = 'request'; }), plainPlan: () => plain((s) => { s.firstWeek08.day3 = 'plan'; Object.assign(fl(s), { 'c:d3.shoot.shoot': 'go', 'd3.shoot': 'go' }); }),
  plainJunhee: () => plain((s) => { s.firstWeek08.day2 = 'junhee'; }), plainDoha: () => plain(flag({ 'b.doha': 'yes' })),
  plainGreeted: () => plain((s) => { seen('d1.night', 'd3.files')(s); }), plainKept: () => plain((s) => { s.firstWeek08.decision = 'posted'; }),
  skipTips: () => plain((s) => { s.opening.skipTips = true; }),
  noWeek08: () => plain((s) => { delete s.firstWeek08; }), select: () => { const s = newStoryGame(12345, 'select'); return s; },
  test: () => newTestGame(12345, ['T01', 'T02', 'T03', 'T20']),
};
const mods = {
  lesson: seen('w02.lesson'), brow: seen('w2.brow'), browLesson: seen('w2.brow', 'w02.lesson'),
  files: seen('d3.files'), files1: seen('w3.files'), files2: seen('w3.files', 'd3.files'), files3: seen('w3.files', 'd3.files', 'w3.retake'),
  morning4: seen('d4.morning'), morning4doha: flag({ 's:d4.morning': '1', 'b.doha': 'yes' }), morning4new: flag({ 's:d4.morning': '1', 'w4.day': '1' }), doha: flag({ 'b.doha': 'yes' }), day4: flag({ 'w4.day': '1' }),
  w08: seen('w08'), w08new: flag({ 's:w08': '1', 'w8.day': '1' }), w8pay: seen('w8.pay'), w8payDone: flag({ 's:w8.pay': '1', 's:w08': '1', 'w8.day': '1' }),
  whole: flag({ 's:w02.lesson': '1', 's:d3.files': '1', 's:d4.morning': '1', 's:w08': '1', 'b.doha': 'yes' }),
  wrong: seen('w1.wrong'), first: seen(...FIRST),
  time: flag({ 'junhee.ans': 'time' }), timeDone: flag({ 'junhee.ans': 'time', 'junhee.done': '1', 'junhee.how': 'avail' }), front: flag({ 'junhee.ans': 'front' }), frontDone: flag({ 'junhee.ans': 'front', 'junhee.done': '1' }),
  side: flag({ 'side.train': '1', 'side.bill': '1' }), sideAsk: flag({ 's:w05.side-train': '1', 'c:w05.side-train.reply': 'ask', 'side.bill': '1' }),
  posted: (s) => { s.firstWeek08.decision = 'posted'; }, keep: (s) => { s.firstWeek08.decision = 'keep'; s.firstWeek08.draft = 'team'; },
  noScript: (s) => { delete s.opening.t4.script; delete s.firstWeek08.edition; }, edition: (s) => { delete s.opening.t4.script; },
  three: (s) => { s.members = s.members.filter((m) => m.id !== 'T02'); }, off: (s) => { s.mode = 'offseason'; }, debuted: (s) => { s.opening.stage = 'done'; },
};
for (const b of ['new', 'oldYes', 'oldUnseen']) for (const [k, f] of Object.entries(mods)) shapes[b + '+' + k] = () => { const s = bases[b](); f(s); return s; };

/* ── 장면 id: 고치기 전 코드에서 한 번 뽑아 두 쪽이 같은 목록을 쓴다 ── */
const idFile = here + '/ids.json';
if (!existsSync(idFile)) writeFileSync(idFile, JSON.stringify([...new Set([...T.TS.scenes.map((s) => s.id), ...rival.map((s) => s.id), 'd1.first-practice', 'w1.first', 'w1.fall', 'w1.wrong',
  'w02.lesson', 'w02.lyrics', 'w02.monitor', 'w02.office', 'w02.link', 'w04.open', 'w08', 'w08.link', 'w09', 'w09.link', 'w10', 'w10.link', 'w2.brow', 'w3.files', 'w3.retake', 'w4.intro', 'w8.pay', 'w8.again', 'b.age', 'b.handover', 'b.ticket', 'b.mirror', 'b.drama'])], null, 1));
// 날은 이제 표에 있으므로 원고의 날 칸은 견주지 않는다(표의 날은 orders가 본다)
const noDay = ({ day, dayMin, dayMax, ...rest }) => rest;
const ids = JSON.parse(readFileSync(idFile, 'utf8'));

const calm = (s, day, phase) => { s.day = day; s.phase = phase; s.incidents = []; s.queue = []; if (s.chat) delete s.chat.call; if (s.hand && !s.firstWeek08?.free) s.hand.day = day; };
const show = (v) => v && put(v);
const guard = (f) => { try { return f(); } catch (e) { return 'ERR ' + e.message.slice(0, 120); } };
const SLOTS = { morning: ['morning', (s) => T.tutPick(s, R, 'morning')], queue: ['queue', (s) => T.tutPick(s, R, 'morning')], start: ['night', (s) => T.beatView(s, R, 'start')], noon: ['night', (s) => T.beatView(s, R, 'noon')], end: ['night', (s) => T.beatView(s, R, 'end')], night: ['night', (s) => T.tutPick(s, R, 'night')], early: ['morning', (s) => T.tutPick(s, R, 'night')], report: ['night', (s) => T.tutPick(s, R, 'report')] };

/** 그 칸에서 차례로 나오는 것. 읽음 표시와 답의 칸만 적으며 넘긴다(보상 없음) */
function chain(s, pick, nth) {
  const row = [], keep = { ...fl(s) };
  for (let i = 0; i < 40; i++) {
    const v = pick(s); if (!v) break;
    const at = [v.id, show(v)];
    if (v.choice) {
      const before = { ...fl(s) }, answers = {};
      for (const o of v.choice.options) { fl(s)[`c:${v.id}.${v.choice.id}`] = o.id; answers[o.id] = show(pick(s)); s.opening.t4.flags = { ...before }; }
      at.push(answers);
      const o = v.choice.options[Math.min(nth, v.choice.options.length - 1)], raw = T.tutScene(v.id).choice.options.find((x) => x.id === o.id);
      fl(s)[`c:${v.id}.${v.choice.id}`] = o.id; Object.assign(fl(s), raw?.set ?? {});
    }
    fl(s)['s:' + v.id] = '1';
    row.push(at);
  }
  s.opening.t4.flags = keep;
  return row;
}
const only = process.argv[4]?.split(',');
const names = Object.keys(shapes).filter((k) => !only || only.includes(k));
const orders = {}, views = {}, plays = {}, starts = {};
const t0 = Date.now();
for (const k of names) {
  const s = guard(shapes[k]);
  if (typeof s === 'string') { orders[k] = s; continue; }
  starts[k] = { flags: put(fl({ opening: { t4: { flags: {} }, ...s.opening } })), intro: s.opening?.t4?.intro ?? null, free: !!s.firstWeek08?.free };
  if (!s.opening?.t4) { // 대본이 없는 판: 고르는 함수만
    orders[k] = Array.from({ length: 76 }, (_, d) => Object.fromEntries(Object.entries(SLOTS).map(([n, [p, f]]) => { calm(s, d, p); return [n, guard(() => show(f(s)))]; }).filter(([, v]) => v)));
    continue;
  }
  s.opening.t4.flags ??= {};
  // ① 칸마다 순서와 글
  orders[k] = {};
  for (let d = 0; d <= 75; d++) for (const [n, [phase, f]] of Object.entries(SLOTS)) {
    calm(s, d, phase);
    const all = [0, 1, 2, 3].map((i) => guard(() => chain(s, f, i)));
    if (all.some((x) => x.length)) orders[k][`${d} ${n}`] = all.map((x, i) => (i && JSON.stringify(x) === JSON.stringify(all[i - 1]) ? '〃' : x));
    if (n === 'night') { const b = [guard(() => T.beatStep(s)), guard(() => T.beatsLeft(s)), guard(() => T.tutPending(s, R)), guard(() => AUTO.needsChoice(s, R))]; orders[k][`${d} beat`] = b.join(); }
  }
  // ② 장면 하나씩 바로 열었을 때
  if (!k.includes('+') || /\+(lesson|files|files2|morning4|morning4new|w08|w08new|whole|wrong|timeDone|frontDone|posted)$/.test(k)) {
    views[k] = {};
    for (const d of [0, 1, 6, 7, 8, 14, 16, 21, 24, 32, 40, 48, 49, 56, 63]) { calm(s, d, 'night'); for (const id of ids) { const sc = T.tutScene(id); views[k][`${d} ${id}`] = sc ? guard(() => put([noDay(T.sceneScript(s, sc)), show(T.tutView(s, R, sc))])) : null; } }
  }
  // ③ 실제로 고르고 읽으며 0~75일을 지난다(보상 · 톡 · 메일까지)
  if (!k.startsWith('plain') || k === 'plain') for (const nth of [0, 1, 2, 3]) {
    const g = structuredClone(s), log = [];
    guard(() => { for (let d = 0; d <= 75; d++) for (const [phase, f] of [['morning', SLOTS.morning[1]], ['night', SLOTS.start[1]], ['night', SLOTS.noon[1]], ['night', SLOTS.end[1]], ['night', SLOTS.night[1]]]) {
      calm(g, d, phase); SC.deliverStory(g, R);
      for (let i = 0; i < 40; i++) {
        const v = f(g); if (!v) break;
        const row = [d, v.id, show(v)];
        if (v.choice && !v.choice.picked) { const o = v.choice.options[Math.min(nth, v.choice.options.length - 1)]; row.push(act.tut.choose(g, v.id, o.id), show(f(g))); }
        const ok = act.tut.done(g, v.id); row.push(ok, guard(() => T.beatStep(g)), guard(() => T.beatsLeft(g))); log.push(row);
        if (!ok) break;
      }
      SC.deliverStory(g, R);
    } }) ?? 0;
    plays[`${k} ${nth}`] = { log, flags: put(g.opening.t4.flags), chat: put(g.chat?.threads), inbox: put(g.inbox), todo: put([g.opening.t4.intro, g.firstWeek08, g.book]) };
  }
  if (process.stdout.isTTY) console.log(k, Date.now() - t0);
}
const misc = { episode: Object.fromEntries(ids.map((id) => [id, WP.episode(id)])), name: Object.fromEntries(ids.map((id) => [id, [CH.sceneName(id), CH.scenePlace(id)]])), scene: Object.fromEntries(ids.map((id) => { const c = T.tutScene(id); if (!c) return [id, null]; const { day, dayMin, dayMax, ...rest } = c; return [id, put(rest)]; })),
  ticket: names.includes('new') ? (() => { const s = monday(); const a = D7.ticketNarration(s); fl(s)['s:d7.exit'] = '1'; return [a.thought, a.after, D7.ticketNarration(s)]; })() : 0,
  named: Object.fromEntries(['nameStopDone', 'nameStopPracticeDone', 'newNoName'].filter((k) => names.includes(k)).map((k) => { const s = shapes[k](); return [k, [s.opening.t4.intro, s.opening.t4.flags]]; })) };
for (const [n, v] of Object.entries({ orders, views, plays, starts, misc, books })) writeFileSync(`${dir}/${n}.json`, JSON.stringify(v, null, n === 'views' || n === 'books' ? 0 : 1));
const count = (o) => Object.values(o).reduce((a, x) => a + (x && typeof x === 'object' ? Object.keys(x).length : 1), 0);
console.log(`저장 꼴 ${names.length} · 칸 ${count(orders)} · 바로 연 장면 ${count(views)} · 이어 읽기 ${Object.keys(plays).length}번(${Object.values(plays).reduce((a, p) => a + p.log.length, 0)}장면) · 서로 다른 글 ${Object.keys(books).length} · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
