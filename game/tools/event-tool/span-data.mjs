// LINK 사건이 한 번 플레이에서 며칠에 걸쳐 몇 장면을 만나는지. 자료(data/link-events.json)의 if · req · delay를 게임의 규칙대로 따라간다
// (src/core/link-events.ts의 settle · nextBeat · delayOf). 답은 온 날에 하는 것으로 센다: 늦게 답하거나 조건이 늦으면 날은 더 걸린다.
//   → { total, scenes: [최소, 최대], days: [최소, 최대] }  days = 첫 장면이 온 날부터 마지막 장면까지

/** hash = 게임의 hashStr, rules = rules.link */
export function linkSpan(e, rules, hash) {
  const delay = (b) => { const [lo, hi] = [b.delay ?? rules.gap].flat(); return lo + (hash(e.id + b.id) % ((hi ?? lo) - lo + 1)); };
  const parse = (c) => { const not = c.startsWith('!'), s = not ? c.slice(1) : c, m = /^pick:([^=]+)=(.*)$/.exec(s); return m ? { not, key: m[1], values: m[2].split('|') } : { not, key: s }; };
  // 답 말고도 조건이 가리키는 결과(답 안 함 · 못 받음 · 끊김)만 갈래로 친다. 다른 사건의 답은 한 번 정해지면 그대로다
  const refs = new Map();
  for (const b of e.beats) for (const c of (b.if ?? []).map(parse)) if (c.values) { const set = refs.get(c.key) ?? refs.set(c.key, new Set()).get(c.key); c.values.forEach((v) => set.add(v)); }
  const outcomes = (b) => {
    const own = new Set((b.opts ?? []).map((o) => o.id));
    for (const v of refs.get(b.id) ?? []) own.add(v);
    return own.size ? [...own] : ['read'];
  };
  const ends = [];
  /** i부터 다음에 올 장면. due = 올 수 있는 날, last = 마지막으로 만난 날 */
  const walk = (i, due, known, seen, last) => {
    if (i >= e.beats.length) return void (seen && ends.push([seen, last]));
    const b = e.beats[i];
    // 다른 사건의 답과 바깥 조건은 모르므로 갈래마다 한 번씩 정한다
    for (const c of (b.if ?? []).map(parse)) {
      if (known[c.key] !== undefined) continue;
      if (c.values && !c.key.includes('/')) continue; // 이 사건의 지나간 장면: 건너뛴 것은 답이 없다
      for (const v of c.values ? [...refs.get(c.key), 'skip'] : [true, false]) walk(i, due, { ...known, [c.key]: v }, seen, last);
      return;
    }
    const holds = (b.if ?? []).map(parse).every((c) => (c.values ? c.values.includes(known[c.key]) : !!known[c.key]) !== c.not);
    if (!holds) return walk(i + 1, due, known, seen, last);
    // 기다리는 조건(req)은 끝내 안 맞으면 reqGive일 뒤에 그 장면만 건너뛴다. 만난 것으로 세지 않는다
    if (b.req) walk(i + 1, due + rules.reqGive, known, seen, last);
    const day = seen ? due : 0, next = e.beats[i + 1];
    for (const v of outcomes(b)) walk(i + 1, next ? day + delay(next) : day, { ...known, [b.id]: v }, seen + 1, day);
  };
  walk(0, 0, {}, 0, 0);
  const range = (n) => [Math.min(...ends.map((x) => x[n])), Math.max(...ends.map((x) => x[n]))];
  return { total: e.beats.length, scenes: range(0), days: range(1) };
}
