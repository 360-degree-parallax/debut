// 반영한 뒤 다시 읽기: 만들어진 이벤트 맵(play/events.html)과 게임 코드의 profileOf() · ROSTER가 묶음의 새 값과 같은지 본다. 표준 입력 = 변경 묶음
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { core, GAME } from '../event-tool/load.mjs';
import { ENTITY, NEW, PEOPLE, SEEDS, same, show } from './fields.mjs';

const { changes } = JSON.parse(readFileSync(0, 'utf8'));
const page = readFileSync(join(GAME, '../play/events.html'), 'utf8'), data = JSON.parse(/<script type="application\/json" id="data">(.*?)<\/script>/s.exec(page)[1]);
const people = new Map(data.people.rows.map((p) => [p.id, p])), bad = [];
for (const c of changes) {
  const row = people.get(c.id), file = ENTITY[c.entity].fields[c.field].file;
  if (file === PEOPLE) { // 제작용 명부: 게임은 읽지 않으므로 이벤트 맵만 본다
    const map = c.field === NEW ? (row ? { id: c.id, ...row.values } : null) : row?.values[c.field];
    if (!same(map, c.after)) bad.push(`${c.id} ${c.field} 넣은 값 「${show(c.after)}」 · 이벤트 맵 「${show(map)}」`);
    continue;
  }
  const map = row?.values[c.field], game = (file === SEEDS ? core.setup.ROSTER.find((r) => r.id === c.id) : core.profile.profileOf(c.id))?.[c.field];
  if (!same(map, c.after) || !same(game, c.after)) bad.push(`${c.id} ${c.field} 넣은 값 「${show(c.after)}」 · 이벤트 맵 「${show(map)}」 · 게임 「${show(game)}」`);
}
if (bad.length) { console.error(bad.join('\n')); process.exitCode = 1; } else console.log(`다시 읽은 값 ${changes.length}개가 같아요.`);
