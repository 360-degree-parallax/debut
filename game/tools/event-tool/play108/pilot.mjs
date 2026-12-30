// 사람이 누르듯 도는 자동 플레이(tools/event-compare/long/play.mjs)에 플레이 방식과 접점 기록을 얹는다.
// 원본은 비교 시험이 그대로 쓰므로 고치지 않고, 여기서 쓰는 복사본의 몇 줄만 바꾼다. 바꿀 줄이 없거나 둘 이상이면 멈춘다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bundle, MODULES } from '../../event-compare/long/bundle.mjs';

const swap = (text, from, to) => { if (text.split(from).length !== 2) throw Error('자동 플레이에서 바꿀 줄을 찾지 못함: ' + from.slice(0, 60)); return text.replace(from, () => to); };
/** game 폴더의 게임과 자동 플레이를 dir에 묶는다. edit(path, text)로 격리된 실험본의 규칙을 바꿀 수 있다 */
export async function prepare(game, dir) {
  mkdirSync(dir, { recursive: true });
  Object.assign(MODULES, { SER: 'core/series', POST: 'core/post', CASUAL: 'core/link-casual', RUN: 'core/event-run', QUEUE: 'core/contact-queue', MARK: 'core/story-mark', EVN: 'core/evening', RHY: 'core/night-rhythm', LLF: 'core/link-life', SPOT: 'core/life/place', MDET: 'core/morning-detail', MCARD: 'core/morning-card', AFT: 'core/after-broadcast', SWAP: 'core/today-swap' });
  await bundle(game, dir + '/game.mjs');
  // 본 이벤트를 적는 한 곳(story-mark note)에 귀를 댄다. 읽기만 하고 게임 값은 건드리지 않는다
  let g = readFileSync(dir + '/game.mjs', 'utf8');
  const at = /function (note(?:\$\d+)?)\((\w+), (\w+), (\w+), (\w+), (\w+) = "main"(?:, [^)]*)?\) \{/g, hits = [...g.matchAll(at)].filter((m) => g.slice(m.index, m.index + 260).includes('storyOf('));
  if (hits.length !== 1) throw Error('본 이벤트를 적는 곳을 찾지 못함 ' + hits.length);
  g = g.replace(hits[0][0], () => `${hits[0][0]} globalThis.__noted?.(${hits[0][2]}, ${hits[0][4]}, ${hits[0][5]}, ${hits[0][6]});`);
  // 옮긴 이벤트 표는 도는 동안 바뀌지 않는다. 같은 것을 다시 찾지 않게 외워 둔다(결과는 같다)
  g = swap(g, 'function markOf(ev, beat) {', 'const MARKS = new Map();\nfunction markOf(ev, beat) { const k = ev + "#" + beat; if (!MARKS.has(k)) MARKS.set(k, findMark(ev, beat)); return MARKS.get(k); }\nfunction findMark(ev, beat) {');
  // 판이 길어질수록 저장을 통째로 베끼는 데 시간이 다 간다. 저장은 글 · 수 · 목록뿐이라 손으로 베껴도 결과가 같다(같은 시드의 끝 저장으로 확인)
  g = `const structuredClone = (x) => { if (x === null || typeof x !== 'object') return x; if (Array.isArray(x)) { const o = new Array(x.length); for (let i = 0; i < x.length; i++) o[i] = structuredClone(x[i]); return o; } if (Object.getPrototypeOf(x) !== Object.prototype) return globalThis.structuredClone(x); const o = {}; for (const k in x) o[k] = structuredClone(x[k]); return o; };\n` + g;
  writeFileSync(dir + '/game.mjs', g);
  let p = readFileSync(resolve(import.meta.dirname, '../../event-compare/long/play.mjs'), 'utf8');
  p = swap(p, 'cells: cells(M, s)', 'cells: {}');
  // 원본은 대화 하나에 답할지를 한 번만 정한다. 거른 대화도 다음 날 다시 볼 수 있게 날마다 정한다
  p = swap(p, "${must ? ':must' : ''}`;", "${must ? ':must' : ''}:${s.day}`;");
  p = swap(p, "d.style === 'lazy' && !must && chance(d, 0.6)", '!must && !M.WAY.reply(d, key)');
  p = swap(p, "const o = pick(d, opts), r = act.chat.reply(s, t.id, o.id);", "const o = opts[M.WAY.at(d, key, opts.length)], r = act.chat.reply(s, t.id, o.id);");
  p = swap(p, "const id = d.style === 'first' ? M.MIS.recommendMission(s, s.studio, R) : pick(d, ids);", 'const id = M.WAY.goal(M, s, d, ids);');
  p = swap(p, "if (d.style !== 'first') for (let i = 0; i < 4; i++) {", 'w = M.WAY.week(M, s, d, w); if (false) for (let i = 0; i < 4; i++) {');
  p = swap(p, 'if (s.day > 7 && chance(d, 0.3) && M.CHAT.linkOpen(s, R)) {', 'if (s.day > 7 && chance(d, M.WAY.of(d).first) && M.CHAT.linkOpen(s, R)) {');
  p = swap(p, 'if (s.day > 7 && chance(d, 0.4)) {', 'if (s.day > 7 && chance(d, M.WAY.of(d).life)) {');
  // 큰 예산이 거절되면 같은 날 콘셉트를 다시 고른다. 원본은 같은 단계를 하루 한 번만 눌러 거기서 멈춘다
  p = swap(p, "hit('concept', `${s.day}:${mt.step}`", "hit('concept', `${s.day}:${mt.step}:${+!!mt.extraNo}`");
  // 원본은 없는 예산 단계(lean)를 골라 두 번째 활동부터 멈춘다. 보류되면 사람처럼 한 단계 낮춘다
  p = swap(p, "return act.team.budget(s, pick(d, ['lean', 'basic', 'big']));", "{ const want = pick(d, ['basic', 'normal', 'big']); let e; for (const x of [want, 'normal', 'basic']) { e = act.team.budget(s, x); if (M.CONCEPT.conceptMeetingOpen(s)?.step !== 'budget') break; } return e; }");
  p = swap(p, 'const handlers = [call, incident, modal, scene, reply, pulse, evening];', 'const handlers = [call, incident, modal, scene, reply, M.WAY.casual, pulse, evening, M.WAY.series, M.WAY.night, M.WAY.morning];');
  // 아침마다 포토카드를 고르도록 화면과 같은 방식으로 멈춘다
  p = swap(p, 'const r = act.week.run(s);', 'const r = act.week.run(s, undefined, d.tried["bare:" + s.day] ? {} : { morning: true });');
  p = swap(p, 'const r = act.week.next(s, s.day);', 'const r = act.week.next(s, s.day, undefined, { morning: true });');
  // 이벤트 맵에서 만든 장면(e.)은 화면처럼 eventView로 읽고, 이어지는 답도 끝까지 고른다. 원본은 원고 장면만 안다
  p = swap(p, 'function readScene(M, s, d, v, log) {', "function readScene(M, s, d, v, log) {\n  if (v.fresh) { M.RUN.eventStart(s, M.G.R, v.id); v = M.RUN.eventView(s, M.G.R, v.id) ?? v; }");
  p = swap(p, 'const now = M.T.tutView(s, R, M.T.tutScene(v.id));', "const more = () => { const c = v.id.startsWith('e.') && M.RUN.eventView(s, R, v.id)?.choice; return c && !c.picked ? c.options : []; };\n  for (let i = 0, l; i < 9 && (l = more()).length; i++) { const at = l.indexOf(pick(d, l)); if (![...l.slice(at), ...l.slice(0, at)].some((o) => act.tut.choose(s, v.id, o.id))) break; }\n  const now = v.id.startsWith('e.') ? M.RUN.eventView(s, R, v.id) : M.T.tutView(s, R, M.T.tutScene(v.id));");
  writeFileSync(dir + '/pilot.mjs', p);
}
