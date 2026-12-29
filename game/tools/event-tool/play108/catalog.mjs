// 이벤트 맵의 이벤트 목록 → 자동 플레이가 쓰는 표. 갈래는 대시보드(dash-count.mjs kindOf)와 같은 것을 쓴다.
import { DATA } from '../build.mjs';
import { kindOf } from '../app/dash-count.mjs';
import { measure } from '../app/stats.mjs';
import { channelOf } from '../app/time.mjs';

export const catalog = () => Object.fromEntries(DATA.events.map((v) => {
  const show = channelOf(v); let c = 0, a = 0; try { const m = measure({ ...v, pages: v.beats?.map((b) => ({ id: b.id, list: [] })) ?? [] }); c = m.max?.c ?? 0; a = m.max?.a ?? 0; } catch { /* 글 길이는 못 재도 갈래는 쓴다 */ }
  return [v.id, { title: v.title, area: v.area, lane: v.lane, show, kind: kindOf({ v, ch: show }), who: (v.who ?? []).filter((x) => /^T\d+$/.test(x)), when: v.when, c, a }];
}));
