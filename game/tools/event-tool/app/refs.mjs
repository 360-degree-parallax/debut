// 연결 색인. DOM · 화면 상태 없는 순수 함수. 이벤트가 바뀔 때만 다시 만든다.
// 진행(auto · answer)은 place.mjs가 「바로 앞」이라고 한 것과 새 이벤트의 「이어서」, 나머지 조건 참조는 cond. 글로만 적힌 조건은 잇지 않는다.
import { parentsOf } from './place.mjs';

const atoms = (c) => (!c || typeof c !== 'object' ? [] : c.all ? c.all.flatMap(atoms) : c.any ? c.any.flatMap(atoms) : [c]);
const linkOf = (a) => a.from ?? (a.ev ? { ev: a.ev.split('@')[0], ans: a.ans, beat: a.beat } : null);
const push = (map, key, x) => (map.get(key) ?? map.set(key, []).get(key)).push(x);

/** 답 · 갈래와 그 안의 조건을 빠짐없이 */
function read(v) {
  // conds = 이벤트가 나오는 조건, parts = 그 안의 대목 · 답 · 글 하나에만 걸린 조건
  const asks = [], arms = [], conds = [v.cond, v.add, v.pages?.[0]?.cond], parts = [];
  const walk = (list, beat) => {
    for (const c of list ?? []) {
      if (c.only && typeof c.only === 'object') parts.push(c.only);
      for (const o of c.opts ?? []) { asks.push({ ...o, beat }); parts.push(o.cond, o.if); walk(o.list, beat); }
      for (const a of c.arms ?? []) { arms.push(a); parts.push(a.if); }
    }
  };
  (v.pages ?? []).forEach((p, i) => { if (i) parts.push(p.cond); walk(p.list, p.id); });
  return { asks, arms, conds, parts };
}

/** 지표를 바꾸는 방식: 정하는(set) · 올리는(up) · 내리는(down) */
export function statHow(op, a, flag) {
  if (flag) return op === '=' && a === 0 ? 'down' : 'set';
  if (op !== '+' && op !== '-') return 'set';
  return (op === '-') !== (typeof a === 'number' && a < 0) ? 'down' : 'up';
}
/** 있던 이벤트의 「답 → 표승재 신뢰도 +3」 글에서 */
export function textHow(text, name) {
  const t = text.slice(text.lastIndexOf('→') + 1), m = new RegExp(`${name}\\s*([+\\-−])`).exec(t);
  return m ? (m[1] === '+' ? 'up' : 'down') : /끄기|해제/.test(t) ? 'down' : 'set';
}

/** 서로 되도는 무리(크기 2 이상이나 자기를 가리키는 것). 깊어도 터지지 않게 더미를 직접 쓴다 */
export function cycles(ids, next) {
  const num = new Map(), low = new Map(), on = new Set(), stack = [], out = [];
  for (const root of ids) {
    if (num.has(root)) continue;
    const todo = [[root, null]];
    while (todo.length) {
      const f = todo.at(-1), [id] = f;
      if (f[1] === null) { num.set(id, num.size); low.set(id, num.get(id)); stack.push(id); on.add(id); f[1] = next(id)[Symbol.iterator](); }
      const { value: to, done } = f[1].next();
      if (!done) {
        if (!num.has(to)) todo.push([to, null]); else if (on.has(to)) low.set(id, Math.min(low.get(id), num.get(to)));
        continue;
      }
      todo.pop();
      const up = todo.at(-1); if (up) low.set(up[0], Math.min(low.get(up[0]), low.get(id)));
      if (low.get(id) !== num.get(id)) continue;
      const group = []; let x; do { x = stack.pop(); on.delete(x); group.push(x); } while (x !== id);
      if (group.length > 1 || [...next(id)].includes(id)) out.push(group.reverse());
    }
  }
  return out;
}

/**
 * all = [{ v, t }] (place.mjs와 같은 것). refs = model.mjs statRefs(), use = statUse(글에서 읽은 것만 쓴다), stats = STAT.
 * → { out, inn: id → [{ from, to, kind, answers, not, any, part }], broken: [{ id, ev, text }], loops: { run, wait }, texts: id → [글], conds: key → 조건, branches: id → 갈림 수 }
 * 조건 key: stat:지표 · ev:이벤트 · ans:이벤트[#대목]=답 · in:멤버 · text:글
 */
export function buildRefs(all, { refs = [], use = new Map(), stats = new Map() } = {}) {
  const byId = new Map(all.map((x) => [x.v.id, x])), info = new Map(all.map((x) => [x.v.id, read(x.v)]));
  const out = new Map(), inn = new Map(), edges = new Map(), broken = [], texts = new Map(), conds = new Map(), branches = new Map(), seenOnce = new Set();
  const cond = (key) => conds.get(key) ?? conds.set(key, { key, set: [], up: [], down: [], see: [] }).get(key);
  const note = (key, how, id, text = '', sure = true) => {
    const k = `${key}|${how}|${id}|${text}`; if (seenOnce.has(k)) return;
    seenOnce.add(k); cond(key)[how].push({ id, text, sure });
  };
  const edge = (from, to, kind, { answer, not, any, part, by } = {}) => {
    const k = `${from}>${to}>${kind}${not ? '!' : ''}`; let e = edges.get(k);
    if (!e) { edges.set(k, (e = { from, to, kind, answers: [], not: !!not, any: !!any, part: !!part, by: by ?? '' })); push(out, from, e); push(inn, to, e); }
    else e.part &&= !!part;
    if (answer !== undefined && !e.answers.includes(answer)) e.answers.push(answer);
  };
  const breaks = (id, ev, text) => { if (!broken.some((b) => b.id === id && b.ev === ev && b.text === text)) broken.push({ id, ev, text }); };

  for (const x of all) {
    const v = x.v, id = v.id, me = info.get(id), direct = new Map(parentsOf(id, all).map((p) => [p.id, p]));
    const n = me.asks.filter((o) => o.id !== 'line').length + me.arms.length; if (n) branches.set(id, n);
    const walk = (c, any, part) => {
      if (!c || typeof c !== 'object') return;
      if (c.all) return c.all.forEach((y) => walk(y, any, part));
      if (c.any) return c.any.forEach((y) => walk(y, c.any.length > 1, part));
      const f = linkOf(c);
      if (c.in !== undefined) return note('in:' + c.in, 'see', id);
      if (!f) {
        if (c.stat) return; // 지표는 아래 refs · use에서
        if (c.t) { if (!texts.get(id)?.includes(c.t)) push(texts, id, c.t); note('text:' + c.t, 'see', id); }
        return;
      }
      const ev = f.ev.split('@')[0]; if (ev === id) return; // 제 쪽 안의 이어짐
      if (!byId.has(ev)) { breaks(id, ev, '지운 이벤트를 조건으로 봐요.'); return; }
      let answer, key = 'ev:' + ev;
      if (f.ans !== undefined) {
        const list = info.get(ev).asks.filter((o) => o.id === f.ans), o = list.find((y) => !f.beat || y.beat === f.beat) ?? (byId.get(ev).v.own ? list[0] : undefined);
        if (!o) { breaks(id, ev, '지운 답을 조건으로 봐요.'); return; }
        answer = o.label ?? '';
        key = `ans:${ev}${list.length > 1 ? '#' + o.beat : ''}=${f.ans}`;
        note(key, 'set', ev, answer);
      } else note(key, 'set', ev);
      note(key, 'see', id, c.not ? '아니어야 나와요' : '');
      const p = !c.not && direct.get(ev);
      edge(ev, id, p && !part ? (answer === undefined ? 'auto' : 'answer') : 'cond', { answer, not: c.not, any, part });
    };
    me.conds.forEach((c) => walk(c, false, false));
    me.parts.forEach((c) => walk(c, false, true));
    // 새 이벤트의 「이어서」
    if (v.own) {
      for (const [list, ask] of [[me.asks, true], [me.arms, false]]) {
        for (const o of list) {
          if (!o.go) continue;
          if (!byId.has(o.go)) breaks(id, o.go, '지운 이벤트로 이어져요.');
          else edge(id, o.go, ask ? 'answer' : 'auto', ask ? { answer: o.label ?? '' } : { by: '조건 갈래' });
        }
      }
    }
  }
  // place.mjs가 앞이라고 했지만 조건에 적혀 있지 않은 것(같은 날 앞 장면)
  for (const x of all) {
    const id = x.v.id;
    for (const p of parentsOf(id, all)) if (byId.has(p.id) && !(inn.get(id) ?? []).some((e) => e.from === p.id && e.kind !== 'cond')) edge(p.id, id, 'auto', { by: p.by });
  }
  // 지표 · 스위치
  for (const r of refs) {
    const flag = stats.get(r.ref.stat)?.type === 'flag';
    note('stat:' + r.ref.stat, r.how === 'see' ? 'see' : statHow(r.ref.op, r.ref.a, flag), r.id, r.text);
  }
  for (const [stat, u] of use) {
    const name = stats.get(stat)?.name ?? stat;
    for (const how of ['up', 'see']) for (const y of u[how]) if (!y.made) note('stat:' + stat, how === 'see' ? 'see' : y.dir ?? textHow(y.text, name), y.id, y.text, false);
  }
  const ids = [...byId.keys()], run = cycles(ids, (id) => (out.get(id) ?? []).filter((e) => e.kind !== 'cond').map((e) => e.to));
  const inRun = new Set(run.map((g) => [...g].sort().join()));
  const wait = cycles(ids, (id) => (out.get(id) ?? []).filter((e) => !e.not && !e.any && !e.part).map((e) => e.to)).filter((g) => !inRun.has([...g].sort().join()));
  return { out, inn, broken, loops: { run, wait }, texts, conds, branches };
}

/** from에서 to까지 (아니어야 하는 조건은 빼고) 갈 수 있는가 */
export function reaches(R, from, to) {
  const seen = new Set([from]), todo = [from];
  while (todo.length) {
    const id = todo.pop(); if (id === to) return true;
    for (const e of R.out.get(id) ?? []) if (!e.not && !e.part && !seen.has(e.to)) { seen.add(e.to); todo.push(e.to); }
  }
  return false;
}
