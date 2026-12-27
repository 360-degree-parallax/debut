// 배치 유형: 독립형 · 고정형 · 종속형. DOM · 화면 상태 없는 순수 함수.
// all = [{ v, t }] (t = time.mjs timing(v, row, lock)의 결과). 목록이 바뀌면 새 배열을 넘긴다(배열마다 한 번만 색인).
// 판정은 id 표가 아니라 자료가 아는 것으로 한다: 새 이벤트의 「이어서」, 있던 것의 조건이 가리키는 앞 이벤트, 때를 적은 글, 못 옮기는 까닭.

export const TYPES = { free: '독립형', fixed: '고정형', chain: '종속형' };
export const TIPS = {
  free: '기존 날짜와 조건 규칙 안에서 일정을 옮길 수 있어요.',
  fixed: '게임에서 정한 일정이라 옮길 수 없어요.',
  chain: '앞 이벤트를 옮기면 함께 이동해요.',
};
export const NOT_YET = '아직 옮길 수 없어요.';
export const NO_PARENT = '앞 이벤트를 확인할 수 없어요.';
export const OUT_OF_RANGE = '설정된 기간 안에서만 옮길 수 있어요.';
const FREE_SUB = { main: '메인', period: '기간', cond: '조건' };

// 때를 적은 글 · 못 옮기는 까닭(check-db.mjs의 WHY)
const BY_DATE = /생일 아침|해마다|그 뒤로 \d+일마다/;
const BY_CYCLE = /월말 (정산|보고)|보고서를 닫|한 월말|일마다 (월말|밤|· 첫)|\d+주마다|주마다 월요일|일 뒤 다시/;
const START = /게임을 시작하는|프롤로그$|첫 출근$/;
const MONTH_LOCK = /월말 정산 화면/;
const FOLLOW_LOCK = /앞 장면을 따라/;
const NOW = /바로|직후|첫마디|^그날($| ·)|그 일이 있은 날|(댓글이 달린|글이 올라온) \d+분|\d+분쯤 뒤|분 뒤$/;
const MUST_PARENT = /바로|직후/;
/** check-db.mjs의 band: 첫 주(월~목) · 2~8주 · 9주 뒤 */
const bandOf = (day) => (day < 7 ? { from: 0, to: 3 } : day < 56 ? { from: 7, to: 55 } : { from: 56, to: 755 });

/** 조건 가운데 반드시 맞아야 하는 「앞 이벤트」 */
function must(c, out = []) {
  if (!c || c.any) return out;
  if (c.all) c.all.forEach((x) => must(x, out));
  else if (!c.not && (c.from ?? c.ev)) out.push(c.from ?? c);
  return out;
}
const deep = (list) => (list ?? []).flatMap((c) => [c, ...(c.opts ?? []).flatMap((o) => [o, ...deep(o.list)])]);
const bare = (id) => id.split('@')[0];
const sceneRow = (x) => !x.v.own && x.v.id.startsWith('TUT/') && !!x.t.spot;
const at = (x) => x.t.day * 1440 + ({ morning: 0, start: 1, noon: 2, end: 3, night: 4, side: 5 }[x.t.spot] ?? 0) * 100;

const cache = new WeakMap();
function index(all) {
  let ix = cache.get(all);
  if (ix) return ix;
  const byId = new Map(all.map((x) => [x.v.id, x])), go = new Map();
  // 새 이벤트의 「이어서」: 받는 이벤트 → 넘기는 곳들
  for (const x of all) {
    if (!x.v.own) continue;
    for (const c of x.v.pages?.[0]?.list ?? []) {
      for (const [list, ask] of [[c.opts, true], [c.arms, false]]) {
        for (const o of list ?? []) {
          if (!o.go) continue;
          const l = go.get(o.go) ?? go.set(o.go, []).get(o.go);
          l.push({ id: x.v.id, sub: ask ? '선택 연계' : null, by: ask ? `「${o.label}」을 고르면` : '조건 갈래' });
        }
      }
    }
  }
  const rows = all.filter(sceneRow).sort((a, b) => at(a) - at(b));
  ix = { byId, go, rows, places: new Map() };
  cache.set(all, ix);
  return ix;
}

/** 답이나 본 기록으로 가리키는 앞 이벤트 */
function linkParents(v, ix) {
  const links = [...must(v.cond), ...must(v.beats?.[0]?.cond ?? v.pages?.[0]?.cond)];
  return links.map((f) => ({ ...f, ev: bare(f.ev) })).filter((f) => f.ev !== v.id && ix.byId.has(f.ev)).map((f) => {
    if (f.ans === undefined) return { id: f.ev, sub: '행동 연계', by: '그 일이 있으면' };
    const p = ix.byId.get(f.ev).v, opts = p.pages ? deep(p.pages.flatMap((g) => g.list)) : (p.beats ?? []).flatMap((b) => b.ask ?? []);
    const label = opts.find((o) => o.id === f.ans && o.label)?.label;
    return { id: f.ev, sub: '선택 연계', by: label ? `「${label}」을 고르면` : '답을 고르면' };
  });
}
/** 같은 날 바로 앞 장면 */
function sceneBefore(x, ix) {
  const i = ix.rows.indexOf(x);
  const same = ix.rows.slice(0, i).filter((y) => y.t.day === x.t.day), before = same.findLast((y) => !y.t.send) ?? same.at(-1);
  return before ? [{ id: before.v.id, sub: '행동 연계', by: '앞 장면을 보면' }] : [];
}

function make(type, sub, more = {}) {
  // 아직 못 옮기는 독립형에 「옮길 수 있어요」라고 하지 않는다
  return { type, name: TYPES[type], sub, tip: type === 'free' && more.why ? NOT_YET : TIPS[type], ...more };
}
function judge(x, ix) {
  const { v, t } = x, sub = FREE_SUB[t.how] ?? null;
  if (v.own) {
    const parents = ix.go.get(v.id) ?? [];
    if (!parents.length) return make('free', sub);
    // 자리에도 놓였고 이어서도 나오면 지금 동작(둘 다)을 그대로 둔다
    if (FREE_SUB[t.how]) return make('free', sub, { clash: '맵에 놓여 있으면서 앞 이벤트에서 이어서도 나와요.' });
    return make('chain', parents[0].sub, { parents, why: TIPS.chain });
  }
  if (v.old) return make('free', sub, { why: `${NOT_YET} 옛 저장에서만 나와요.` });
  const range = sceneRow(x) && t.edit ? { range: bandOf(t.day) } : {};
  if (sceneRow(x) && t.edit) return make('free', sub, range);
  const when = v.when ?? '', lock = t.why ?? '';
  const fixed = (name) => make('fixed', name, { why: TIPS.fixed, rule: when });
  // 생일 자료에서 뽑은 것은 때 글에 「생일」이 없어도 날짜가 생일로 정해진다
  if (BY_DATE.test(when) || v.src === 'game/data/birthday.json') return fixed('날짜 고정');
  if (MONTH_LOCK.test(lock) || BY_CYCLE.test(when) || ['결과', '업무'].includes(v.kind) && /월말 (평가|보고)/.test(v.title ?? '')) return fixed('주기 고정');
  if (START.test(lock) || !sceneRow(x) && START.test(when)) return fixed(null);
  const follows = FOLLOW_LOCK.test(lock), links = linkParents(v, ix);
  if (follows || NOW.test(when) && (links.length || MUST_PARENT.test(when))) {
    const parents = links.length ? links : follows ? sceneBefore(x, ix) : [];
    return make('chain', parents[0]?.sub ?? null, { parents, why: parents.length ? TIPS.chain : NO_PARENT });
  }
  const own = lock && !lock.startsWith('게임이 정한 때') ? ' ' + lock : '';
  // 앞 답에 이어지지만 바로 붙지는 않는 것은 독립형이다(지연 연계는 만들지 않는다)
  const later = links.some((p) => p.sub === '선택 연계') ? ' 앞에서 고른 답이 있어야 나와요.' : '';
  // 옮길 길이 생긴 것(t.edit)은 「아직」이 아니다
  return make('free', sub, t.edit ? (t.range ? { range: t.range } : {}) : { why: NOT_YET + own + later });
}

function info(id, ix) {
  let p = ix.places.get(id);
  if (!p) { const x = ix.byId.get(id); if (x) ix.places.set(id, p = judge(x, ix)); }
  return p;
}
/**
 * → { type, name, sub, tip, why?, rule?, range?: { from, to }, from?: { id, name, by }, clash? }
 * type이 free인데 why가 있으면 「아직 옮길 수 없음」(고정형이 아니다). range는 옮길 수 있는 날의 처음과 끝.
 */
/** 바로 앞 이벤트 모두(placeOf는 첫 것만) */
export const parentsOf = (id, all) => info(id, index(all))?.parents ?? [];
export function placeOf(v, all) {
  const ix = index(all), found = ix.byId.has(v.id) ? info(v.id, ix) : judge({ v, t: { how: 'none', edit: true } }, ix);
  const { parents, ...p } = found, first = parents?.[0];
  return first ? { ...p, from: { id: first.id, name: ix.byId.get(first.id)?.v.title ?? first.id, by: first.by } } : p;
}
/** 이 이벤트를 따라 움직이는 종속형 모두(몇 단계든) */
export function followers(id, all) {
  const ix = index(all), kids = new Map(), out = new Set();
  for (const x of all) for (const p of info(x.v.id, ix).parents ?? []) (kids.get(p.id) ?? kids.set(p.id, []).get(p.id)).push(x.v.id);
  const walk = (from) => { for (const k of kids.get(from) ?? []) if (k !== id && !out.has(k)) { out.add(k); walk(k); } };
  walk(id);
  return [...out];
}
/** 종속형이면 뿌리 이벤트의 날, 아니면 제 날. 모르면 null. 저장하지 않고 늘 여기서 센다 */
export function dayFrom(v, all) {
  const ix = index(all), seen = new Set();
  const walk = (id) => {
    const x = ix.byId.get(id), p = x && info(id, ix);
    if (!x || seen.has(id)) return null;
    seen.add(id);
    if (p.type !== 'chain') return x.t.day ?? null;
    for (const q of p.parents ?? []) { const day = walk(q.id); if (day !== null) return day; }
    return null;
  };
  return walk(v.id);
}
/** 검수의 검토 목록 */
export function reviews(all) {
  const ix = index(all), out = [], add = (id, text) => out.push({ id, text });
  const looped = (id, from, seen) => (info(from, ix)?.parents ?? []).some((p) => p.id === id || !seen.has(p.id) && (seen.add(p.id), looped(id, p.id, seen)));
  for (const x of all) {
    const id = x.v.id, p = info(id, ix);
    if (p.clash) add(id, p.clash);
    if (p.type !== 'chain') continue;
    if (!p.parents?.length) add(id, NO_PARENT);
    else if (looped(id, id, new Set())) add(id, '이어지는 이벤트가 서로를 다시 불러요.');
    // 있던 장면은 제 날을 따로 갖고 있어 앞 장면을 옮겨도 남는다
    else if (sceneRow(x) && p.parents.some((q) => info(q.id, ix).type === 'free' && ix.byId.get(q.id).t.edit)) add(id, '앞 장면은 옮길 수 있는데 이 LINK · 메일의 날은 따로 적혀 있어요. 함께 옮겨지는지 확인해 주세요.');
  }
  return out;
}
