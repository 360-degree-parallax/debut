// node trace.mjs <game 폴더> <기록 폴더> <이벤트 id> [101:first,303:rand,…] : 옮긴 이벤트가 정한 날에 왜 안 왔는지, 보내려 한 때마다 막은 것을 적는다
// 옮긴 것은 moves.mjs 전부. ONLY=1이면 그 이벤트 하나만 옮긴다. KEEP=1이면 오래된 답 대기를 닫지 않는다
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bundle, MODULES } from '../long/bundle.mjs';
import { newGame, play } from '../long/play.mjs';
import MOVES from './moves.mjs';

const [game, out, id, specs = '101:first,303:rand,505:rand'] = process.argv.slice(2), at = MOVES.find((m) => m[0] === id);
if (!at) { console.error('node trace.mjs <game 폴더> <기록 폴더> <moves.mjs에 있는 id> [씨앗:방식,…]'); process.exit(2); }
Object.assign(MODULES, { STAT: 'core/stat', MARK: 'core/story-mark', DUE: 'core/moved-due' });
const file = await bundle(resolve(game), resolve(out) + '/trace.mjs'), code = readFileSync(file, 'utf8');
const hooked = code.replace(/(function settle(?:\$\d+)?\(s, ev, r\) \{)/, '$1 globalThis.__moved?.(s, ev, r);');
if (hooked === code) throw new Error('settle을 찾지 못했어요');
writeFileSync(file, hooked);
const M = await import(file), when = (t) => `${Math.floor(t / 1440)}일 ${String(Math.floor(t % 1440 / 60)).padStart(2, 0)}:${String(t % 60).padStart(2, 0)}`;
for (const spec of specs.split(',')) {
  const [seed, style] = spec.split(':'), marks = M.STAT.DB.marks;
  for (const k of Object.keys(marks)) delete marks[k];
  for (const [ev, day, until] of process.env.ONLY ? [at] : MOVES) marks[ev + '#main'] = { at: { day, until } };
  console.log(`\n== ${spec} · ${id} · 정한 날 ${at[1]}`);
  let last, sent;
  globalThis.__moved = (s, ev, r) => {
    if (ev !== id || sent) return;
    const held = [s.pendingScene && '장면 ' + s.pendingScene, M.INC.hasBlocking(s) && '급한 일 ' + s.incidents.filter((i) => i.status === 'open' || i.status === 'wait').map((i) => i.id + '@' + i.day),
      ['ring', 'live', 'later'].includes(s.chat.call?.status) && `전화 ${s.chat.call.status} ${s.chat.call.script} (${when(s.chat.call.at)})`,
      ...s.chat.threads.filter((t) => t.status === 'wait').map((t) => `답 대기 ${t.room} ${t.life ?? t.tpl} (${when(t.at)})`)].filter(Boolean).join(' · ');
    const text = `${r === false ? '자격 없음' : r === 'wait' ? '기다림' : '보냄'} · ${s.phase} · ${held || '막은 것 없음'}`;
    if (text !== last) console.log(when(s.day * 1440 + s.minute), text);
    last = text; sent = r === 'sent';
  };
  const r = newGame(M, +seed, style);
  for (let day = 1; day <= at[2] + 40 && !sent; day++) {
    play(M, r, day);
    if (!process.env.KEEP) for (const t of r.s.chat?.threads ?? []) if (t.status === 'wait' && Math.floor(t.at / 1440) < r.s.day - 1) t.status = 'done';
  }
  if (!sent) console.log('끝까지 안 옴');
}
