// 이벤트 툴에서 고친 수치를 자료 파일 위에 덮는다(data/event-db.json의 patch 칸). 자료 파일은 그대로 둔다.
// 한 줄 = 「파일#칸|칸|…」: { v: 새 값, was: 고치기 전 값 }. 그사이 자료가 달라졌으면 덮지 않는다. 고친 것이 없으면 산출물이 같다.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const parts = (id) => { const [file, path] = id.split('#'); return { file, path: (path ?? '').split('|') }; };

/** obj(파일 하나를 읽은 것)를 제자리에서 고치고 덮은 줄 수를 돌려준다. 톡 보상 덮어쓰기(overrides)만 없는 칸을 새로 만든다 */
export function applyPatch(file, obj, patch = {}) {
  let n = 0;
  for (const [id, row] of Object.entries(patch)) {
    const p = parts(id);
    if (p.file !== file || !row) continue;
    const make = file === 'talk-rewards.json' && p.path[0] === 'overrides';
    let at = obj;
    for (const k of p.path.slice(0, -1)) at = at && (at[k] ?? (make ? (at[k] = {}) : undefined));
    const k = p.path.at(-1);
    if (!at || (at[k] === undefined ? !make : JSON.stringify(at[k]) !== JSON.stringify(row.was))) continue;
    at[k] = row.v; n++;
  }
  return n;
}

const DB = resolve(import.meta.dirname, '../data/event-db.json');
export default function dataPatch(read = () => JSON.parse(readFileSync(DB, 'utf8')).patch) {
  return {
    name: 'data-patch', enforce: 'pre',
    transform(code, id) {
      const file = /[\\/]data[\\/]([\w-]+\.json)$/.exec(id)?.[1], patch = file && read();
      if (!patch || !Object.keys(patch).some((k) => parts(k).file === file)) return null;
      const obj = JSON.parse(code);
      return applyPatch(file, obj, patch) ? { code: JSON.stringify(obj), map: null } : null;
    },
  };
}
