// node run.mjs <game 폴더> <기록 폴더> [101:first,303:rand,…] : 옮기지 않은 판과 옮긴 판을 168일 돌려 이벤트가 처음 · 몇 번 나왔는지 견준다
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { bundle, MODULES } from '../long/bundle.mjs';
import { newGame, play } from '../long/play.mjs';
import MOVES from './moves.mjs';
if (!process.argv[3]) { console.error('node run.mjs <game 폴더> <기록 폴더> [씨앗:방식,…]'); process.exit(2); }
const game = resolve(process.argv[2]), out_ = resolve(process.argv[3]);
Object.assign(MODULES, { STAT: 'core/stat', MARK: 'core/story-mark', SERIES: 'core/series' });
const { check } = await import(game + '/tools/event-tool/check-db.mjs');
const { MOVE } = await import(game + '/tools/event-tool/move/index.mjs');
const { RANGE } = await import(game + '/tools/event-tool/move/range.mjs');
const wide = Number(process.env.WIDE ?? 0);
const marks = Object.fromEntries(MOVES.map(([id, day, until]) => [id + '#main', { at: { day, until: Math.max(until, day + wide) } }]));
for (const p of check({ marks }, {}, undefined, MOVE, RANGE)) console.log('검사', p.where, p.soft ? '(알림)' : '', p.text);
const file = await bundle(game, out_ + '/code.mjs');
const M = await import(file);
function run(moved, seed, style) {
  for (const k of Object.keys(M.STAT.DB.marks)) delete M.STAT.DB.marks[k];
  if (moved) Object.assign(M.STAT.DB.marks, structuredClone(marks));
  const r = newGame(M, seed, style), got = new Map(); // id → Map(낱낱 → {day, at, room})
  const add = (ev, key, day, more = {}) => { const m = got.get(ev) ?? got.set(ev, new Map()).get(ev); if (!m.has(key)) m.set(key, { day, ...more }); };
  // 화면을 다시 그릴 때처럼 잠깐 열린 시리즈도 남긴다(App.tsx의 redraw).
  // 카드를 쓴 날과 구별하려고 다음 행동 전에 보이는 섭외 카드의 발급일을 기록한다.
  const observe = (s) => {
    M.SERIES.retainSeries(s);
    for (const c of s.hand?.cards ?? []) {
      if (c.kind === 'chance') add('OFFER/' + c.task, c.uid, c.day, { source: 'hand', uid: c.uid });
    }
  };
  for (let day = 1; day <= 168; day++) {
    const res = play(M, r, day, { observe }), s = r.s;
    // 진행기가 첫 소개 글을 못 올리는 날이 있어 두 판 모두 올려 준다(안 올리면 개인 PULSE가 데뷔 뒤에야 돈다)
    if (s.day >= 32 && s.firstWeek08 && !s.firstWeek08.decision) s.firstWeek08.decision = 'posted';
    // 이 진행기는 HOME 카드의 급한 말에 답하지 못해 전화가 몇 주씩 안 울린다. 이틀 지난 답 대기는 두 판 모두 닫는다
    for (const t of s.chat?.threads ?? []) if (t.status === 'wait' && Math.floor(t.at / 1440) < s.day - 1) t.status = 'done';
    for (const [k, d] of Object.entries(s.story?.seen ?? {})) add('seen:' + k.replace(/[#=].*/, ''), 'seen', d);
    for (const t of s.chat?.threads ?? []) { const k = M.MARK.threadKey(t); if (k) add(k[0], 't:' + t.id, Math.floor(t.at / 1440), { at: t.at, room: t.room }); }
    for (const i of s.incidents ?? []) add('INC/' + i.id, i.uid, s.day - 1);
    for (const row of res.rows) for (const a of row.acts) { const m = /^(scene|incident) (\S+)/.exec(a); if (m) add((m[1] === 'scene' ? 'scene:' : 'INC/') + m[2], m[1] + ':' + (m[1] === 'scene' ? m[2] : row.day), row.day); }
    const p = s.feed?.personal;
    for (const [id, x] of Object.entries(p?.public ?? {})) add((/^P(P80|2)-/.test(id) ? 'SERIES/' : 'PP/') + id, 'pub', Math.floor(x.at / 1440));
    for (const [id, x] of Object.entries(p?.private ?? {})) add((/^P(P80|2)-/.test(id) ? 'SERIES/' : 'PP/') + id, 'priv', x.day);
    for (const [id, x] of Object.entries(s.series ?? {})) add('SERIES/' + id, 'series', x.unlocked ?? x.day, { source: 'library' });
    for (const t of s.feed?.tasks ?? []) if (!t.cutId) add((t.kind === 'draft' ? 'DRAFT/' : 'TROLL/') + t.item, t.uid, t.day - 1);
    for (const [k, v] of Object.entries(s.feed?.storyLog ?? {})) { let m; if ((m = /^early:(.+)/.exec(k))) add('EARLY/' + m[1], 'e', s.day - 1); if ((m = /^fan-life:(\d+):1/.exec(k))) add('FANLIFE/' + m[1], 'f', Math.floor(Number(v) / 1440)); }
    for (const x of s.inbox ?? []) add('inbox:' + x.id, x.id, x.day, { at: x.day * 1440 + x.minute });
    if (res.problems.length) { console.log('멈춤', res.problems[0]); break; }
  }
  return { got, s: r.s };
}
const out = [];
for (const spec of (process.argv[4] ?? '101:first,303:rand,505:rand').split(',')) {
  const [seed, style] = spec.split(':');
  const a = run(false, +seed, style), b = run(true, +seed, style);
  const plain = (g) => Object.fromEntries([...g].map(([k, v]) => [k, [...v.values()]]));
  out.push({ spec, base: plain(a.got), moved: plain(b.got), end: [a.s.day, b.s.day] });
  console.log('돌림', spec, a.s.day, b.s.day);
}
writeFileSync(out_ + '/result' + (wide ? '-wide' : '') + '.json', JSON.stringify(out));
