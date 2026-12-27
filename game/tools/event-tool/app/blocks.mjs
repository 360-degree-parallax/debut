// 저장을 막는 부딪침: 지금 것에서 게임에 원래 있던 것을 뺀다. 타임라인 화면과 「GitHub에 저장」 앞 검사가 이 함수 하나를 쓴다.
import { BASE, NAME, sceneOf } from './data.mjs';
import { DB } from './state.mjs';
import { REV } from './model.mjs';
import { entries } from './entries.mjs';
import { lockText } from './seat.mjs';
import { blockers, blockText, markOld, timing } from './time.mjs';

const dated = (list) => list.filter((e) => e.t.how === 'main' && !e.v.old && e.place.type !== 'chain');
/** 바탕(내 변경을 뺀 것)의 시각. 새로 만든 것은 바탕이 없다 */
function baseItems(list) {
  const out = [];
  for (const e of list) {
    const key = sceneOf(e.v.id) || e.v.id, row = BASE.days[key], at = BASE.marks[e.v.id + '#main']?.at;
    if (e.v.own && !row && !BASE.events[e.v.id]) continue;
    const t = DB.days[key] === row && !at ? e.t : timing(e.v, row, lockText(e.v), at);
    out.push({ v: e.v, t });
  }
  return out;
}
let cache = { rev: -1 };
/** { now: 지금 있는 부딪침 모두(old: 원래 있던 것), fresh: 새로 생긴 것 } */
function blocks() {
  if (cache.rev !== REV) {
    const list = entries(), base = blockers(baseItems(list.filter((e) => e.place.type !== 'chain')));
    const now = markOld(blockers(dated(list), (id) => NAME[id] ?? id), base);
    cache = { rev: REV, now, fresh: now.filter((b) => !b.old) };
  }
  return cache;
}
/** changes.mjs의 problems() 꼴 */
const blockProblems = () => blocks().fresh.map((b) => ({ where: b.ids[1], text: blockText(b) }));

export { blockProblems, blocks };
