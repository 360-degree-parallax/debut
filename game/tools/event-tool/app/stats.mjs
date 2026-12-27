// 개수 · 예상 읽는 시간 · 멤버 분량. 모든 보기가 이 셈 하나를 쓴다. DOM · 화면 상태가 없는 순수 함수.
// items = entries()의 것 [{ v, t, ch, place }]. 같은 배열이면 한 번만 센다(entries()는 이벤트가 바뀔 때만 새 배열).
import { CHARS_PER_MINUTE, channelOf, inWeek } from './time.mjs';

export { CHARS_PER_MINUTE };
export const WEEKS = 108;

// ── 메시지 사이 기다림(ms). LINK 대화만. src/ui/first-night.ts lineDelay에서 「앞말을 읽는 시간」을 뺀 것(읽는 시간은 글자로 센다)
export function waitMs(who, text) {
  if (!who) return 850;
  if (who === '나' || who === 'me') return 750;
  return (text.startsWith('연락처 ·') || text.length <= 5 ? 620 : 850) + Math.min(520, text.length * 18);
}

// ── 이벤트 하나의 분량. 벡터의 칸: c 읽는 글자(대사 · 지문 · 답), l 대사 수, a 답 수, w 기다림(ms), 'l:T01' · 'c:T01' 멤버의 대사 수 · 글자
const add = (into, x) => { for (const k in x) into[k] = (into[k] ?? 0) + x[k]; return into; };
const sum = (list) => list.reduce((n, r) => ({ min: add(n.min, r.min), max: add(n.max, r.max) }), { min: {}, max: {} });
const widest = (list, pick) => { const out = {}; for (const x of list) for (const k in x) out[k] = 0; for (const k in out) out[k] = pick(...list.map((x) => x[k] ?? 0)); return out; };
/** 서로 못 만나는 것 가운데 하나만 지난다: 칸마다 가장 적은 것과 가장 많은 것 */
const either = (list) => (list.length ? { min: widest(list.map((r) => r.min), Math.min), max: widest(list.map((r) => r.max), Math.max) } : { min: {}, max: {} });
const maybe = (r) => ({ min: {}, max: r.max });

const SILENT = new Set(['', '알림']);
const MEMBER = { 표승재: 'T01', 진태건: 'T02', 남도하: 'T03', 안준희: 'T20' };
/** 말하는 사람 → 멤버 id. 있던 글은 이름으로, 새 글은 id로 적혀 있다 */
export const speaker = (who) => (/^T\d+$/.test(who ?? '') ? who : MEMBER[who]);

function line(c, link) {
  const one = (text = '') => {
    const x = { c: text.length };
    if (link) x.w = waitMs(c.who, text);
    if (!SILENT.has(c.who ?? '')) x.l = 1;
    const m = speaker(c.who);
    if (m) { x['l:' + m] = 1; x['c:' + m] = text.length; }
    return { min: x, max: x };
  };
  // 멤버별로 다른 글
  return c.by ? either([c.text, ...Object.values(c.by)].map(one)) : one(c.text);
}
function ask(c, link) {
  const opts = c.opts ?? [];
  const shown = (o) => { const n = o.label?.length ?? 0; return { c: n, a: 1 }; };
  const labels = { min: opts.filter((o) => !o.cond && !o.if).reduce((n, o) => add(n, shown(o)), {}), max: opts.reduce((n, o) => add(n, shown(o)), {}) };
  return sum([labels, either(opts.map((o) => cmds(o.list, link)))]);
}
function cmds(list = [], link = false) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c.gone) continue;
    if (c.c === 'say') {
      if (!c.only) { out.push(line(c, link)); continue; }
      // 조건이 붙은 줄이 이어지면 조건마다 한 갈래로 본다
      const arms = new Map();
      for (; i < list.length && list[i].c === 'say' && list[i].only; i++) {
        const k = JSON.stringify(list[i].only);
        if (!list[i].gone) (arms.get(k) ?? arms.set(k, []).get(k)).push(line(list[i], link));
      }
      i--;
      const l = [...arms.values()].map(sum);
      out.push(l.length > 1 ? either(l) : maybe(sum(l)));
    } else if (c.c === 'ask') out.push(ask(c, link));
    else if (c.c === 'if' && c.arms?.some((a) => a.list)) out.push(either(c.arms.map((a) => cmds(a.list, link))));
  }
  return sum(out);
}

/** 반드시 맞아야 하는 조건 마디 */
const needs = (c) => (!c ? [] : c.all ? c.all.flatMap(needs) : c.any ? [] : [c]);
/** 서로 못 만나는 무리와 그 안의 갈래. 같은 곳의 다른 답 · 멤버마다의 대목 · 「누구일 때」 */
function fork(cond, id = '') {
  for (const c of needs(cond)) {
    const f = c.from ?? (c.ev ? c : null);
    if (f?.ans !== undefined && !c.not) return [`${f.ev}#${f.beat ?? ''}`, String(f.ans)];
    if (!c.not && /일 때$/.test(c.t ?? '')) return ['일 때', c.t];
  }
  return /^T\d+$/.test(id) ? ['멤버', id] : null;
}
/** [{ r, fork, sure }] → 조건 없이 늘 지나는 것은 더하고, 못 만나는 갈래는 가장 큰 하나만 */
function merge(parts) {
  const sure = [], free = [], groups = new Map();
  for (const p of parts) {
    if (p.sure) sure.push(p.r);
    else if (!p.fork) free.push(maybe(p.r));
    else {
      const arms = groups.get(p.fork[0]) ?? groups.set(p.fork[0], new Map()).get(p.fork[0]);
      add(arms.get(p.fork[1]) ?? arms.set(p.fork[1], {}).get(p.fork[1]), p.r.max);
    }
  }
  return sum([...sure, ...free, ...[...groups.values()].map((arms) => ({ min: {}, max: widest([...arms.values()], Math.max) }))]);
}

const made = new WeakMap();
/** 이벤트를 한 번 지날 때의 { min, max } 벡터 */
export function measure(v) {
  let r = made.get(v);
  if (r) return r;
  const link = channelOf(v) === 'LINK';
  // 새 이벤트의 꼴(pages)과 뽑아 온 꼴(beats) 둘 다
  const pages = v.pages ?? (v.beats ?? []).map((b) => ({ id: b.id, cond: b.cond, list: [...b.lines.map(([who, text, only]) => ({ c: 'say', who, text, only })), ...(b.ask ? [{ c: 'ask', opts: b.ask.map((o) => ({ ...o, list: (o.lines ?? []).map(([who, text, only]) => ({ c: 'say', who, text, only })) })) }] : []), ...(b.after ?? []).map(([who, text, only]) => ({ c: 'say', who, text, only }))] }));
  const parts = pages.map((p) => ({ r: cmds(p.list, link), sure: !p.cond, fork: fork(p.cond, p.id) }));
  r = merge(parts);
  // 대목마다 조건이 있으면 적어도 하나는 지난다
  if (parts.length && parts.every((p) => !p.sure)) r = { min: either(parts.map((p) => p.r)).min, max: r.max };
  made.set(v, r);
  return r;
}

export const seconds = (x, cpm = CHARS_PER_MINUTE) => ((x.c ?? 0) / cpm) * 60 + (x.w ?? 0) / 1000;

/** 여러 이벤트를 함께 지날 때. 조건 없는 것만 최소에 넣고, 같은 곳의 다른 답에 붙은 것은 한쪽만 더한다 */
export function total(items) {
  return merge(items.map(({ v }) => ({ r: measure(v), sure: !v.cond && !v.add, fork: fork(v.cond) ?? fork(v.add) })));
}
/** 예상 읽는 시간(초) { min, max } */
export function reading(items, cpm = CHARS_PER_MINUTE) {
  const r = total(items);
  return { min: seconds(r.min, cpm), max: seconds(r.max, cpm) };
}
/** 「3분」 · 「3~5분」. 1분이 안 되면 「1분 안」 */
export function timeText({ min, max }) {
  if (!max) return '0분';
  if (max < 60) return '1분 안';
  const m = (s) => Math.round(s / 60), h = (n) => (n < 60 ? `${n}분` : `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ''}`);
  return m(min) === m(max) ? h(m(max)) : max < 3600 ? `${m(min)}~${m(max)}분` : `${h(m(min))}~${h(m(max))}`;
}

/**
 * 칸 하나(주 · 채널 · 멤버)의 수와 분량. { count, channels, time, main(본편 시간), lines, answers }, 시간은 초, 모두 { min, max }.
 * member를 주면 time · lines는 그 멤버의 말만
 */
export function summary(list, cpm = CHARS_PER_MINUTE, member = null) {
  const t = total(list), pick = (k) => ({ min: t.min[k] ?? 0, max: t.max[k] ?? 0 });
  const said = (c) => ({ min: (c.min / cpm) * 60, max: (c.max / cpm) * 60 });
  const channels = {};
  for (const e of list) channels[e.ch] = (channels[e.ch] ?? 0) + 1;
  return {
    count: list.length, channels, time: member ? said(pick('c:' + member)) : { min: seconds(t.min, cpm), max: seconds(t.max, cpm) },
    main: reading(list.filter((e) => e.ch === '본편'), cpm), lines: pick(member ? 'l:' + member : 'l'), answers: pick('a'),
  };
}

// ── 수치: 이벤트 하나를 지날 때 바뀌는 값의 폭. 여러 답은 더하지 않고 가장 적은 것~가장 많은 것 ──
const ZERO = { min: {}, max: {} };
const flat = (x) => ({ min: x, max: { ...x } });
const optional = (r) => either([r, ZERO]);
/**
 * 효과 하나(자료의 글에 딸린 수치 또는 툴로 더한 것) → [{ who, stat, delta, when?, later? }]. who = 멤버 id · 'all' · 'each'(이름 없는 그 멤버) · 'two'(둘) · ''(멤버 지표가 아님).
 * read = db-count.mjs reader(). kindOf(stat) = 'member' · 'manager' · …. 숫자가 없는 것은 뺀다
 */
export function parseFx(f, read, kindOf) {
  if (typeof f !== 'string') {
    if ((f.op !== '+' && f.op !== '-') || typeof f.a !== 'number') return [];
    const who = kindOf(f.stat) !== 'member' ? '' : /^T\d+$/.test(f.who ?? '') ? f.who : f.who === 'all' ? 'all' : 'each';
    return [{ who, stat: f.stat, delta: f.op === '-' ? -f.a : f.a }];
  }
  return read.items(f).filter((x) => x.n !== null && !x.cap).map((x) => ({ who: kindOf(x.stat) === 'member' ? x.who : '', stat: x.stat, delta: x.n, ...(x.when ? { when: x.when } : {}), ...(x.later ? { later: x.p } : {}), ...(x.times ? { times: x.times } : {}), ...(x.once ? { once: true } : {}) }));
}
const fxMade = new WeakMap();
/**
 * 이벤트 v에서 바뀌는 값 { rows: [{ who, stat, min, max }], asks: 고르는 자리마다 답 수 }.
 * 한 자리의 답은 하나만 고르니 폭, 여러 자리와 늘 지나는 것은 더한다. 조건 붙은 대목은 0까지 넓힌다
 */
export function effects(v, read, kindOf) {
  let r = fxMade.get(v);
  if (r) return r;
  const asks = [];
  // 때가 붙은 것은 안 일어날 수도 있다. 나중에 확률로 오는 것은 「누구|지표|%」 칸에 따로 모은다.
  // once = 대화 한 번에 한 번만 주는 경험: 답이 여러 자리여도 cap을 넘지 않는다
  const cap = {}, free = new Set();
  const one = (f) => sum(parseFx(f, read, kindOf).map((x) => {
    const k = x.who + '|' + x.stat + (x.later ? '|' + x.later : ''), n = x.times ?? 1;
    if (x.once) cap[k] = Math.max(cap[k] ?? 0, x.delta); else free.add(k);
    const r = { min: { [k]: Math.min(x.delta, x.delta * n) }, max: { [k]: Math.max(x.delta, x.delta * n) } };
    return x.when ? optional(r) : r;
  }));
  const walk = (list = []) => sum(list.filter((c) => !c.gone).map((c) => {
    if (c.c === 'set') return one(c);
    if (c.c === 'if') return either((c.arms ?? []).filter((a) => a.list).map((a) => walk(a.list)));
    if (c.c !== 'ask') return ZERO;
    const opts = (c.opts ?? []).filter((o) => o.id !== 'line');
    if (opts.length) asks.push(opts.length);
    return either((c.opts ?? []).map((o) => sum([...[...(o.fx ?? []), ...(o.more ?? [])].map(one), walk(o.list)])));
  }));
  const pages = v.pages ?? (v.beats ?? []).map((b) => ({ id: b.id, cond: b.cond, list: b.ask ? [{ c: 'ask', opts: b.ask }] : [] }));
  const sure = [], groups = new Map();
  for (const p of pages) {
    const x = sum([walk(p.list), ...(p.end ?? []).map(one)]);
    const way = p.cond && fork(p.cond, p.id);
    if (!p.cond) sure.push(x);
    else if (!way) sure.push(optional(x));
    else {
      const arms = groups.get(way[0]) ?? groups.set(way[0], new Map()).get(way[0]);
      arms.set(way[1], sum([arms.get(way[1]) ?? ZERO, x]));
    }
  }
  const all = sum([...sure, ...[...groups.values()].map((arms) => either([...arms.values(), ZERO]))]);
  const rows = [...new Set([...Object.keys(all.min), ...Object.keys(all.max)])].map((k) => {
    const [who, stat, later] = k.split('|'), top = k in cap && !free.has(k) ? cap[k] : Infinity;
    return { who, stat, min: Math.min(all.min[k] ?? 0, top), max: Math.min(all.max[k] ?? 0, top), ...(later ? { later: Number(later) } : {}) };
  }).filter((x) => x.min || x.max);
  fxMade.set(v, (r = { rows, asks }));
  return r;
}
/** 여러 이벤트 가운데 한 번에 가장 크게: 겹쳐 나온다는 보장이 없어 더하지 않는다 */
export function widestFx(list) {
  const out = new Map();
  for (const r of list) for (const x of r.rows) {
    const k = x.who + '|' + x.stat + '|' + (x.later ?? ''), y = out.get(k);
    if (!y) out.set(k, { ...x });
    else { y.min = Math.min(y.min, x.min); y.max = Math.max(y.max, x.max); }
  }
  return [...out.values()];
}

// ── 주차와 개수 ──
/** 놓이는 주(1~108). 날이 없거나 이레보다 길면 []: 조건이 맞을 때 나오는 것이라 주를 못 정한다. 캘린더의 inWeek와 같은 기준(자리에 놓인 옛 저장 장면도 캘린더처럼 센다) */
export function weeksOf({ t }) {
  if (t.how === 'none' || t.day === null) return [];
  const until = t.until ?? Infinity;
  if (until - t.day > 6) return [];
  const a = Math.floor(t.day / 7) + 1, b = Math.min(WEEKS, Math.floor(until / 7) + 1);
  return a < 1 || a > WEEKS ? [] : a === b ? [a] : [a, b];
}
const chained = (e) => e.place?.type === 'chain';
const weekCache = new WeakMap();
function weekly(items) {
  let w = weekCache.get(items);
  if (w) return w;
  const own = items.filter((e) => !chained(e)), follow = items.filter(chained);
  weekCache.set(items, (w = { own: [[]], chain: [[]] }));
  for (let n = 1; n <= WEEKS; n++) {
    for (const [list, out] of [[own, w.own], [follow, w.chain]]) { const { cards, bands } = inWeek(list, n); out.push([...cards, ...bands]); }
  }
  return w;
}
/**
 * 주마다의 이벤트[1~108] = 캘린더의 카드 + 기간(inWeek의 cards + bands). 캘린더 · 왼쪽 주차 목록 · 로드맵의 주차 수는 모두 이것.
 * 종속형(chainByWeek로 따로)과 기한 없는 것은 뺀다. 두 주에 걸친 기간은 두 주에 모두
 */
export const byWeek = (items) => weekly(items).own;
/** 그 주에 놓인 종속형. 「27개 · 종속형 6」처럼 따로 알린다 */
export const chainByWeek = (items) => weekly(items).chain;

/**
 * 고유 id로 센 수.
 *   total 전체(옛 저장 포함) = old 옛 저장에서만 + live 새 게임에서 나오는 것
 *   live = dated 주가 정해진 것 + open 조건이 맞을 때 나오는 것 + unplaced 아직 안 놓은 것 + later 앞 이벤트에 이어지고 주가 없는 것
 *   chain 종속형(dated · later에 걸쳐 있다), shown 지금 보이는 것
 */
export function counts(items, shown = items) {
  const n = { total: 0, old: 0, live: 0, dated: 0, open: 0, unplaced: 0, later: 0, chain: 0, shown: 0 }, seen = new Set();
  for (const e of items) {
    if (seen.has(e.v.id)) continue;
    seen.add(e.v.id);
    n.total++;
    if (e.v.old) { n.old++; continue; }
    n.live++;
    const chain = e.place?.type === 'chain' || e.t.how === 'chain';
    if (chain) n.chain++;
    if (weeksOf(e).length) n.dated++;
    else if (chain) n.later++;
    else if (e.t.how === 'none') n.unplaced++;
    else n.open++;
  }
  n.shown = new Set(shown.map((e) => e.v.id)).size;
  return n;
}

// ── 멤버 ──
const castCache = new WeakMap();
/** 나오는 멤버와 대사가 있는 멤버. named = 나온다고만 적힌 것까지, spoke = 실제 대사가 있는 것 */
export function cast(v) {
  let c = castCache.get(v);
  if (!c) {
    const spoke = Object.keys(measure(v).max).filter((k) => k.startsWith('l:')).map((k) => k.slice(2));
    castCache.set(v, (c = { spoke, named: [...new Set([...(v.who ?? []).filter((x) => /^T\d+$/.test(x)), ...spoke])] }));
  }
  return c;
}
/**
 * 멤버마다. ids = ['T01', …]. 옛 저장은 뺀다.
 * { id, events 등장, spoke 대사 있는 것, silent 이름만, solo 개인, group 단체, asks 답이 있는 것, lines, chars, seconds 말하는 시간(최대 기준),
 *   weeks[1~108] 그 주에 나온 수, last 마지막 등장 주(0 = 없음), gap 가장 길게 안 나온 주 수, gapFrom }
 */
export function memberStats(items, ids, cpm = CHARS_PER_MINUTE) {
  const out = new Map(ids.map((id) => [id, { id, events: 0, spoke: 0, silent: 0, solo: 0, group: 0, asks: 0, lines: 0, chars: 0, seconds: 0, weeks: Array(WEEKS + 1).fill(0), last: 0, gap: 0, gapFrom: 0 }]));
  for (const e of items) {
    if (e.v.old) continue;
    const { named, spoke } = cast(e.v);
    if (!named.length) continue;
    const { max } = measure(e.v), weeks = weeksOf(e);
    for (const id of named) {
      const m = out.get(id);
      if (!m) continue;
      m.events++;
      spoke.includes(id) ? m.spoke++ : m.silent++;
      named.length > 1 ? m.group++ : m.solo++;
      if (max.a) m.asks++;
      m.lines += max['l:' + id] ?? 0;
      m.chars += max['c:' + id] ?? 0;
      for (const w of weeks) m.weeks[w]++;
    }
  }
  for (const m of out.values()) {
    m.seconds = (m.chars / cpm) * 60;
    let run = 0;
    for (let w = 1; w <= WEEKS; w++) {
      if (m.weeks[w]) { m.last = w; run = 0; } else if (++run > m.gap) { m.gap = run; m.gapFrom = w - run + 1; }
    }
  }
  return [...out.values()];
}
