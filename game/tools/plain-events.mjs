// 화면 검사 전용(verify.mjs가 PLAIN_EVENTS=1로 켬): 사람이 만든 관계 이벤트는 날짜가 없어 어느 밤에든 끼어든다. 정해진 날의 흐름을 재는 검사에서는 뺀다.
// 배포 빌드(build-play · build-release)는 이 값을 켜지 않는다. 단위 시험은 tests/setup-bond.ts가 같은 일을 한다.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DB = resolve(import.meta.dirname, '../data/event-db.json');
export default function plainEvents() {
  const ids = Object.entries(JSON.parse(readFileSync(DB, 'utf8')).events).filter(([, e]) => e.bond).map(([id]) => id);
  return {
    name: 'plain-events', enforce: 'pre',
    transform(code, id) {
      const key = { 'event-db.json': 'events', 'event-days.json': 'scenes' }[/[\\/]data[\\/]([\w-]+\.json)$/.exec(id)?.[1]];
      if (!key || !ids.length) return null;
      const json = JSON.parse(code);
      for (const x of ids) delete json[key][x];
      return { code: JSON.stringify(json), map: null };
    },
  };
}
