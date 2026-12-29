// 이벤트 목록 시안(mock.html)이 읽는 자료를 만든다. 결과는 커밋하지 않는다.
// 실행(game/에서): node docs/event-tool/list/data.mjs 나올폴더
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA } from '../../../tools/event-tool/build.mjs';

const out = process.argv[2]; mkdirSync(out, { recursive: true });
const name = { T01: '승재', T02: '태건', T03: '도하', T20: '준희' }, full = Object.fromEntries(DATA.members.map((m) => [m.name, m.id]));
const GROUP = { DAILY: '내가 먼저 건 말', LINKLIFE: '생활 이야기', FREETALK: '생활 이야기', SERIES: '이어지는 사건', TALK: '연습 · 촬영한 날', URGENT: '급한 부탁', INC: '돌발 사건', REPLY: '앞 일의 뒷말', HISTORY: '앞 일의 뒷말', PP: '앞 일의 뒷말', WORK: '개인 연습 부탁', FOLLOW: '일 결과 뒤 톡' };
const groupOf = (e) => { const p = e.id.split('/')[0]; return p === 'CASUAL' ? (e.kind === '단톡' ? '단톡 잡담' : '먼저 온 안부') : GROUP[p] ?? '그 밖의 톡'; };
const line = ([who, text, only]) => [full[who] in name ? full[who] : who, text, ...(only ? [only] : [])];
const rows = DATA.events.filter((e) => DATA.quality[e.id]).map((e) => {
  const [g, k, n] = DATA.quality[e.id];
  return { id: e.id, no: DATA.codes[e.id] ?? '', t: e.title, s: groupOf(e), w: e.when ?? '', m: (e.who ?? []).filter((x) => x in name), r: e.kind === '단톡' ? 1 : 0, g, k, n,
    b: e.beats.filter((b) => b.lines.length || b.ask?.length).map((b) => ({ c: b.cond?.t ?? '', l: b.lines.map(line), a: (b.ask ?? []).map((o) => [o.label, (o.lines ?? []).map(line)]), z: (b.after ?? []).map(line) })) };
});
writeFileSync(join(out, 'events.json'), '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(rows.length, 'events');
for (const id in name) copyFileSync(join('public', DATA.faces[id]), join(out, id + '.webp'));
