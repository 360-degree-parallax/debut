// 지금 이 이벤트에서 고칠 수 있는 것. 원래 값을 고치는 통로가 붙으면 여기만 바꾼다.
import { DATA, sceneOf } from './data.mjs';

export function editable(v) {
  const own = !!v.own, locked = !!DATA.lock?.[sceneOf(v.id) || v.id];
  return {
    addAnswer: own, removeAnswer: own, orderAnswer: own,
    addCond: own || !v.old && !locked && (!!sceneOf(v.id) || (DATA.gate ?? []).some((g) => v.id === g || v.id.startsWith(g + '/'))),
    origCond: false, origFx: false,
    addFx: own || !v.old,
    addLines: own || !v.old && v.pages.some((p) => p.list.some((c) => c.c === 'say' && typeof c.at === 'string')),
  };
}
