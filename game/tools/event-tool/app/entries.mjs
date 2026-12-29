// 목록 · 찾기 · 검수가 같이 쓰는 색인: 이벤트마다 { v, t(언제), cat(갈래), ch(채널) }. index()가 돈 뒤에 처음 부를 때만 다시 만든다.
import { DATA, codeOf, MEMBERS, NAME, deep, sceneOf } from './data.mjs';
import { EV, REV } from './model.mjs';
import { atOf, lockText } from './seat.mjs';
import { DB, ui } from './state.mjs';
import { channelOf, timing } from './time.mjs';
import { cast, weeksOf } from './stats.mjs';
import { dayFrom, followers, placeOf, reviews } from './place.mjs';

/** 독립형의 세부(거르기 「갈래」). 배치 유형과 따로 걸고 둘 다 맞는 것만 보인다 */
const CATS = { main: '메인', period: '기간', cond: '조건' };
let cache = { rev: -1 };
function entries() {
  if (cache.rev !== REV) {
    const raw = [...EV.values()].map((v) => ({ v, t: timing(v, DB.days[sceneOf(v.id) || v.id], lockText(v), atOf(v), DATA.range[v.id]) }));
    const list = raw.map(({ v, t }) => {
      const place = placeOf(v, raw);
      // 종속형의 날은 저장하지 않고 앞 이벤트에서 센다
      const day = place.type === 'chain' && t.day === null ? dayFrom(v, raw) : null;
      // 독립형인데 아직 못 옮기면 「게임이 정한 때」가 아니라 「아직」이 까닭이다
      const why = place.type === 'free' && !t.edit && place.why;
      return { v, t: { ...t, ...(day === null ? {} : { day, until: day }), ...(why ? { why } : {}) }, cat: place.type === 'free' && t.edit && CATS[t.how] ? t.how : '', ch: channelOf(v), place };
    });
    cache = { rev: REV, raw, list, byId: new Map(list.map((x) => [x.v.id, x])) };
  }
  return cache.list;
}
const entry = (id) => (entries(), cache.byId.get(id));
const placeFor = (v) => entry(v.id)?.place ?? placeOf(v, cache.raw);
const followersOf = (id) => (entries(), followers(id, cache.raw));
const reviewList = () => (entries(), reviews(cache.raw));
/** 글 색인. 안 바뀐 이벤트는 같은 객체라 한 번만 만든다 */
const hays = new WeakMap();
const textsOf = (v) => v.pages.flatMap((p) => deep(p.list)).flatMap((c) => [c.text, ...(c.opts ?? []).map((o) => o.label), ...Object.values(c.by ?? {})]).filter(Boolean);
function hay(v) {
  let h = hays.get(v);
  if (h === undefined) hays.set(v, (h = [v.title, v.when, v.kind, ...(v.who ?? []).map((x) => NAME[x]), ...textsOf(v)].join('\n').toLowerCase()));
  return h;
}
const MEMBER_IDS = MEMBERS.map((m) => m.id);
/** 목록의 거르기. f = { how, ch, who, edit } */
// peek = 거르기에 안 걸려도 잠깐 보이는 것
const passes = (e, f, word) => e.v.id === ui.peek || ((!f.week || (f.week === 'none' ? !e.v.old && !weeksOf(e).length : weeksOf(e).includes(f.week))) && (!f.how || e.cat === f.how) && (!f.place || e.place.type === f.place) && (!f.ch || e.ch === f.ch) && (!f.who || cast(e.v).named.includes(f.who)) && (!f.edit || e.t.edit) && (!word || hay(e.v).includes(word) || codeOf(e.v.id).toLowerCase().includes(word)));

export { CATS, MEMBER_IDS, entries, entry, followersOf, passes, placeFor, reviewList };
