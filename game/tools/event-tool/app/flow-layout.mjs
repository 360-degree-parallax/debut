// 「이어짐」의 자리 셈(답마다 세로 길). DOM · 화면 상태 없는 순수 함수.
// 카드는 칸(slot) × 줄(row) 격자에만 놓고, 선은 카드 사이의 틈(가로 · 세로)으로만 다닌다.
// 그래서 선은 카드를 가로지르지 않고, 같은 틈에서는 자리(track)를 나눠 서로 겹치지 않는다.

export const SIZE = { label: 60, now: 72, answer: 82, event: 104, gapX: 20, gapY: 28, track: 9, tag: 20, said: 20 };
// 한 때(같은 날)의 묶음은 처음 CAP개만. 카드는 늘 한 칸(W)이라 옆으로 늘어선다
const CAP = 6, COLS = 6, BACK = 8, MAX = 400;

const bare = (id) => id.split('@')[0];
const linkOf = (a) => a.from ?? (a.ev ? { ev: a.ev, ans: a.ans, beat: a.beat } : null);
export const atomsOf = (c) => (!c || typeof c !== 'object' ? [] : c.all ? c.all.flatMap(atomsOf) : c.any ? c.any.flatMap(atomsOf) : [c]);

/** 세 값 셈: 'y' 맞음 · 'n' 안 맞음 · 'm' 그럴 수도 */
function holds(c, atom) {
  if (!c || typeof c !== 'object') return 'y';
  if (c.all) { let out = 'y'; for (const x of c.all) { const r = holds(x, atom); if (r === 'n') return 'n'; if (r === 'm') out = 'm'; } return out; }
  if (c.any) { let out = 'n'; for (const x of c.any) { const r = holds(x, atom); if (r === 'y') return 'y'; if (r === 'm') out = 'm'; } return out; }
  const r = atom(c);
  return !c.not ? r : r === 'y' ? 'n' : r === 'n' ? 'y' : 'm';
}

/**
 * input = { center, answers: [{ key, ans, beat, go }], arms: [{ key, go }], inn(id), out(id)  (refs의 선),
 *   cond(id), old(id), day(id) → 날 | null, chain(from, to), back, fwd, more: { 열쇠: 더 볼 수 }, showOld }
 */
export function pick(input) {
  const { center, answers = [], arms = [], inn, out, cond, old = () => false, back = 2, fwd = 2, more = {}, showOld } = input;
  // ── 뒤: 진행 · 조건으로 닿는 것(한 대목에만 걸린 조건은 뺀다)
  const depth = new Map([[center, 0]]), queue = [center], olds = new Set();
  let cut = 0;
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i], d = depth.get(id);
    if (d >= fwd) continue;
    for (const e of out(id) ?? []) {
      if (e.part || depth.has(e.to)) continue;
      if (old(e.to) && !showOld) { olds.add(e.to); continue; }
      if (queue.length > MAX) { cut++; continue; }
      depth.set(e.to, d + 1); queue.push(e.to);
    }
  }
  const after = queue.slice(1), inTree = new Set(after);
  // ── 답마다 그 이벤트가 나올 수 있는가
  const beats = new Set(answers.map((a) => a.beat));
  const base = arms.length ? [...answers, ...arms] : answers.length ? [...answers] : [{ key: 'after', after: true }];
  const none = { key: 'none', none: true };
  const cols = answers.length ? [...base, none] : base;
  const goFrom = (id, from) => (out(from) ?? []).some((e) => e.to === id && !e.part && e.kind !== 'cond' && !e.not);
  const member = new Map(after.map((id) => [id, new Set(cols.map((c) => c.key))]));
  const test = (id, col) => {
    const mineGo = base.filter((c) => c.go === id);
    if (mineGo.some((c) => c.key === col.key)) return true;
    // 새 이벤트의 「이어서」로만 오는 것은 넘기는 쪽의 길을 따른다
    const parents = (inn(id) ?? []).filter((e) => !e.part && !e.not && (e.from === center || inTree.has(e.from)));
    if (!cond(id) && parents.length) return parents.some((e) => (e.from === center ? !mineGo.length && !col.none : member.get(e.from)?.has(col.key)));
    if (mineGo.length && !cond(id)) return false;
    return holds(cond(id), (a) => {
      const f = linkOf(a); if (!f) return 'm';
      const ev = bare(f.ev);
      if (ev === center) {
        if (f.ans === undefined) return 'y';
        if (col.none) return 'n';
        if (col.ans === undefined) return 'm';
        if (col.ans === f.ans && (!f.beat || col.beat === f.beat)) return 'y';
        return beats.size > 1 && f.beat && col.beat !== f.beat ? 'm' : 'n';
      }
      return inTree.has(ev) && !member.get(ev).has(col.key) ? 'n' : 'm';
    }) !== 'n';
  };
  for (let n = 0, changed = true; changed && n < 8; n++) {
    changed = false;
    for (const id of after) {
      const set = member.get(id);
      for (const c of cols) if (set.has(c.key) && !test(id, c)) { set.delete(c.key); changed = true; }
    }
  }
  // 「안 고름」 길은 그 길로만 나오는 이벤트가 있을 때만
  const hasNone = cols.includes(none) && after.some((id) => member.get(id).size === 1 && member.get(id).has('none'));
  if (cols.includes(none) && !hasNone) { cols.pop(); for (const set of member.values()) set.delete('none'); }
  for (const set of member.values()) if (!set.size) for (const c of cols) set.add(c.key);

  // ── 보일 답: 뒤가 있는 것 먼저, 차례는 원래대로
  const room = COLS + (more.cols ?? 0);
  const only = (key) => after.filter((id) => member.get(id).size < cols.length && member.get(id).has(key)).length;
  const keep = new Set((cols.length <= room ? cols : [...cols].sort((a, b) => !!only(b.key) - !!only(a.key)).slice(0, room)).map((c) => c.key));
  const shownCols = cols.filter((c) => keep.has(c.key)), hiddenCols = cols.length - shownCols.length;
  const nodes = new Map();
  for (const id of after) {
    const m = [...member.get(id)].filter((k) => keep.has(k));
    if (m.length) nodes.set(id, { id, cols: m, depth: depth.get(id) });
  }
  // ── 앞: 바로 앞부터 back단계
  const up = new Map(), upQueue = [center];
  let upHidden = 0;
  for (let i = 0; i < upQueue.length; i++) {
    const id = upQueue[i], level = up.get(id)?.level ?? 0;
    if (level >= back) continue;
    for (const e of inn(id) ?? []) {
      if (e.part || e.not || e.from === center || up.has(e.from) || depth.has(e.from)) continue;
      if (old(e.from) && !showOld) { olds.add(e.from); continue; }
      if ([...up.values()].filter((x) => x.level === level + 1).length >= BACK + (more.up ?? 0)) { upHidden++; continue; }
      up.set(e.from, { id: e.from, level: level + 1 }); upQueue.push(e.from);
    }
  }
  return { center, cols: shownCols, hiddenCols, nodes, up, old: [...olds], upHidden, cut };
}

/** 선 하나가 왜 이어지는가: 고름 · 안 고름 · 봄 · 못 봄 · 조건 */
function why(input, id, from, col, nodes) {
  const c = input.cond(id), list = atomsOf(c).map((a) => [a, linkOf(a)]), words = new Set();
  const own = (f) => f && bare(f.ev) === input.center;
  if (col) {
    if (col.go === id) return col.ans === undefined ? '조건' : '고름';
    if (col.ans !== undefined && list.some(([a, f]) => own(f) && !a.not && f.ans === col.ans && (!f.beat || f.beat === col.beat))) words.add('고름');
    else if (list.some(([a, f]) => own(f) && a.not && f.ans !== undefined)) words.add('안 고름');
    if (list.some(([a, f]) => f && a.not && !own(f) && nodes.get(bare(f.ev))?.cols.includes(col.key))) words.add('못 봄');
  } else {
    const hit = list.filter(([a, f]) => f && !a.not && bare(f.ev) === from);
    if (hit.length) words.add(hit.some(([, f]) => f.ans !== undefined) ? '고름' : '봄');
    else if (!list.some(([, f]) => own(f))) {
      const e = (input.out(from) ?? []).find((x) => x.to === id && !x.part);
      words.add(e?.kind === 'answer' ? '고름' : '조건');
    }
  }
  if (!words.size) words.add(list.some(([a, f]) => own(f) && !a.not) ? '봄' : '조건');
  return [...words].join(' · ');
}

/** 색칠: 닫힌 구간이 겹치지 않게 자리 번호를 준다. → 자리 수 */
function tracks(segs, gap = 0) {
  const ends = [];
  for (const s of [...segs].sort((a, b) => a.lo - b.lo || a.hi - b.hi)) {
    let k = ends.findIndex((end) => end < s.lo - gap);
    if (k < 0) k = ends.length;
    ends[k] = s.hi; s.set(k);
  }
  return ends.length;
}

export function layout(input) {
  const P = pick(input), { cols, nodes, up, center } = P;
  const day = input.day, rows = [], boxes = new Map(), edges = [];
  const box = (key, type, row, a, b, more = {}) => { const x = { key, type, row, a, b, ...more }; boxes.set(key, x); rows[row].boxes.push(x); return x; };
  const addRow = (h, group) => rows.push({ h, group, boxes: [] }) - 1;

  // ── 때 줄: 날 순서. 날이 없으면 앞 것 바로 아래. 같은 날에 앞뒤가 있으면 줄을 나눈다
  const order = new Map();
  const at = (id, seen = new Set()) => {
    if (order.has(id)) return order.get(id);
    let v = day(id);
    if (v === null || v === undefined) {
      seen.add(id);
      const before = (input.inn(id) ?? []).filter((e) => !e.part && !e.not && !seen.has(e.from) && (e.from === center || nodes.has(e.from)));
      v = Math.max((day(center) ?? 0) + 0.1, ...before.map((e) => (e.from === center ? 0 : at(e.from, seen) + 0.001)));
    }
    order.set(id, v);
    return v;
  };
  const groups = new Map();
  for (const n of nodes.values()) {
    const v = at(n.id), d = day(n.id), key = d === null || d === undefined ? 'n' + v.toFixed(1) : 'd' + d;
    (groups.get(key) ?? groups.set(key, { key, v, day: d ?? null, list: [] }).get(key)).list.push(n);
  }
  const rankIn = (g) => {
    const rank = new Map(g.list.map((n) => [n.id, 0]));
    for (let k = 0; k < 4; k++) for (const n of g.list) for (const e of input.inn(n.id) ?? []) {
      if (!e.part && !e.not && e.from !== n.id && rank.has(e.from) && n.cols.some((c) => nodes.get(e.from).cols.includes(c))) rank.set(n.id, Math.min(4, Math.max(rank.get(n.id), rank.get(e.from) + 1)));
    }
    return rank;
  };
  const ordered = [...groups.values()].sort((a, b) => a.v - b.v);
  const colIndex = new Map(cols.map((c, i) => [c.key, i]));
  // 묶음마다 처음 CAP개(고른 것, 답 하나에만 딸린 것부터). 나머지는 「+n」
  const hidden = new Map();
  for (const g of ordered) {
    const first = (n) => (n.id === input.focus?.id ? 0 : n.cols.length === 1 ? 1 : 2);
    const cap = CAP + (input.more?.[g.key] ?? 0), kept = new Set([...g.list].sort((a, b) => first(a) - first(b)).slice(0, cap));
    if (kept.size === g.list.length) continue;
    hidden.set(g.key, g.list.length - kept.size);
    for (const n of g.list) if (!kept.has(n)) nodes.delete(n.id);
    g.list = g.list.filter((n) => kept.has(n));
  }
  /** 「어느 답이든」: 답 · 갈래 모두에서 나오는 것은 한 띠로 묶는다 */
  const common = (n) => cols.length > 1 && n.cols.length === cols.length;
  // 답마다 칸 수: 한 때에 나란히 놓을 것이 많으면 3칸까지(답이 없으면 CAP칸까지)
  const width = cols.map(() => 1);
  for (const g of ordered) {
    g.rank = rankIn(g);
    const seen = new Map();
    for (const n of g.list) if (n.cols.length === 1) { const k = n.cols[0] + '|' + g.rank.get(n.id); seen.set(k, (seen.get(k) ?? 0) + 1); }
    for (const [k, v] of seen) { const i = colIndex.get(k.split('|')[0]); width[i] = Math.max(width[i], Math.min(cols.length === 1 ? CAP : 3, v)); }
  }
  const first = []; width.reduce((s, w, i) => ((first[i] = s), s + w), 0);
  const slots = Math.max(3, width.reduce((a, b) => a + b, 0), ...ordered.map((g) => Math.min(CAP, g.list.filter(common).length)));
  const W = 232;

  // ── 앞 이벤트 줄
  for (let level = Math.max(0, ...[...up.values()].map((x) => x.level)); level > 0; level--) {
    const list = [...up.values()].filter((x) => x.level === level);
    for (let i = 0; i < list.length; i += slots) {
      const row = addRow(SIZE.event, '앞');
      list.slice(i, i + slots).forEach((n, k) => box(n.id, 'event', row, k, k, { id: n.id, up: level }));
    }
  }
  const nowRow = addRow(SIZE.now, '지금');
  const now = box(center, 'now', nowRow, 0, slots - 1, { id: center });
  let answerRow = -1;
  if (!cols[0]?.after) {
    answerRow = addRow(SIZE.answer, '답');
    cols.forEach((c, i) => box('col:' + c.key, 'answer', answerRow, first[i], first[i] + width[i] - 1, { col: c }));
  }
  // ── 뒤 이벤트 줄: 한 답짜리가 먼저, 몇 답에 걸친 것은 그 가운데 칸에, 모든 답의 것은 아래 띠에
  for (const g of ordered) {
    if (!g.list.length) continue;
    const top = Math.max(0, ...g.rank.values());
    for (let rank = 0; rank <= top; rank++) {
      const here = g.list.filter((n) => g.rank.get(n.id) === rank);
      const single = new Map(), wide = [];
      const all = here.filter(common);
      for (const n of here) if (!common(n)) n.cols.length === 1 ? (single.get(n.cols[0]) ?? single.set(n.cols[0], []).get(n.cols[0])).push(n) : wide.push(n);
      const depthHere = Math.max(0, ...[...single].map(([k, l]) => Math.ceil(l.length / width[colIndex.get(k)])));
      for (let line = 0; line < depthHere; line++) {
        const row = addRow(SIZE.event, g);
        for (const [k, l] of single) {
          const i = colIndex.get(k), w = width[i], part = l.slice(line * w, line * w + w);
          part.forEach((n, j) => box(n.id, 'event', row, first[i] + j, first[i] + j, { id: n.id, cols: n.cols }));
        }
      }
      let open = [];
      for (const n of wide) {
        const idx = n.cols.map((k) => colIndex.get(k)), a = first[Math.min(...idx)], last = Math.max(...idx), b = first[last] + width[last] - 1;
        const want = Math.floor((a + b) / 2), near = [...Array(b - a + 1).keys()].map((i) => a + i).sort((x, y) => Math.abs(x - want) - Math.abs(y - want));
        let lane, at;
        for (const l of open) if ((at = near.find((i) => !l.used.has(i))) !== undefined) { lane = l; break; }
        if (!lane) { open.push((lane = { row: addRow(SIZE.event, g), used: new Set() })); at = want; }
        lane.used.add(at); box(n.id, 'event', lane.row, at, at, { id: n.id, cols: n.cols, meet: true });
      }
      for (let i = 0; i < all.length; i += slots) {
        const row = addRow(SIZE.event, g);
        rows[row].band = true;
        all.slice(i, i + slots).forEach((n, j) => box(n.id, 'event', row, j, j, { id: n.id, cols: n.cols, meet: true, band: true }));
      }
    }
    // 「+n」은 마지막 카드 옆에. 줄이 꽉 찼으면 마지막 카드 하나를 접고 그 자리에 둔다
    if (hidden.has(g.key)) {
      const row = rows.length - 1;
      let free = Math.max(...rows[row].boxes.map((x) => x.b)) + 1, n = hidden.get(g.key);
      if (free >= slots) {
        const last = rows[row].boxes.filter((x) => x.id !== input.focus?.id).sort((x, y) => y.a - x.a)[0];
        if (last) { rows[row].boxes.splice(rows[row].boxes.indexOf(last), 1); boxes.delete(last.key); nodes.delete(last.id); g.list = g.list.filter((x) => x.id !== last.id); free = last.a; n++; }
      }
      box('more:' + g.key, 'more', row, free, free, { g: g.key, n });
    }
  }
  // 띠 = 이어진 띠 줄. 첫 줄 위에 이름 자리를 둔다
  rows.forEach((r, i) => { if (r.band && !(rows[i - 1]?.band && rows[i - 1].group === r.group)) r.pad = 22; });

  // ── 선
  const link = (s, t, data) => edges.push({ s, t, cols: [], ...data });
  if (answerRow >= 0) for (const c of cols) link(now, boxes.get('col:' + c.key), { cls: 'in', label: c.none ? '안 고름' : c.ans === undefined ? '조건' : '고름', cols: [c.key], from: center, to: 'col:' + c.key });
  const positive = (id) => (input.inn(id) ?? []).filter((e) => !e.part && !e.not);
  for (const n of nodes.values()) {
    const t = boxes.get(n.id), mentions = atomsOf(input.cond(n.id)).some((a) => { const f = linkOf(a); return f && bare(f.ev) === center && f.ans !== undefined; });
    const parents = [...new Set(positive(n.id).filter((e) => e.from !== n.id && nodes.has(e.from) && nodes.get(e.from).cols.some((c) => n.cols.includes(c))).map((e) => e.from))];
    const covered = new Set(parents.flatMap((p) => nodes.get(p).cols));
    const to = (from, s, data) => link(s, t, { from, to: n.id, cls: input.chain(from, n.id) ? 'chain' : 'free', ...data });
    for (const p of parents) to(p, boxes.get(p), { label: why(input, n.id, p, null, nodes), cols: n.cols.filter((c) => nodes.get(p).cols.includes(c)) });
    const rest = n.cols.filter((c) => !covered.has(c));
    const direct = positive(n.id).some((e) => e.from === center) || (input.inn(n.id) ?? []).some((e) => e.from === center && !e.part);
    if (!rest.length || !direct) continue; // 안 보이는 앞 이벤트를 거쳐 오는 것은 지금 카드에서 긋지 않는다
    // 답과 상관없이 나오면 지금 카드에서 한 줄만
    if (answerRow < 0 || rest.length === cols.length && !mentions && !cols.some((c) => c.go === n.id)) to(center, now, { label: why(input, n.id, center, null, nodes), cols: rest });
    else for (const k of rest) {
      const c = cols.find((x) => x.key === k), s = boxes.get('col:' + k);
      link(s, t, { from: s.key, to: n.id, cls: input.chain(center, n.id) ? 'chain' : 'free', label: why(input, n.id, center, c, nodes), cols: [k] });
    }
  }
  for (const u of up.values()) {
    for (const e of input.out(u.id) ?? []) {
      const t = e.to === center ? now : up.has(e.to) ? boxes.get(e.to) : null;
      if (!t || e.part || e.not || edges.some((x) => x.from === u.id && x.t === t)) continue;
      const lost = u.id.startsWith('lost:');
      link(boxes.get(u.id), t, { from: u.id, to: e.to, cls: lost ? 'lost' : input.chain(u.id, e.to) ? 'chain' : 'free', label: lost ? '끊어짐' : why(input, e.to, u.id, null, nodes) });
    }
  }
  // 늘 긋는 선은 바로 아랫줄로 가는 것뿐. 줄을 건너뛰는 선은 카드에 글(said)로 적고, 그 카드나 답을 골랐을 때만 긋는다.
  // 「어느 답이든」 나오는 카드는 답마다 긋지 않고 적기만 한다
  const { col, id: hot } = input.focus ?? {}, shown = [];
  const near = new Set(hot ? [hot] : []);
  for (let grew = !!hot; grew;) { grew = false; for (const e of edges) if (near.has(e.t.key) && !near.has(e.s.key)) { near.add(e.s.key); grew = true; } }
  const every = (t) => cols.length > 2 && t.cols?.length === cols.length;
  for (const e of edges) {
    // 띠에 든 카드는 지금 · 답에서 긋지 않는다(띠가 「어느 답이든」을 말한다)
    const banded = e.t.band && (!!e.s.col || e.from === center);
    const plain = e.cls === 'in' || e.cls === 'lost' || e.t.row === e.s.row + 1 && !banded;
    if (!plain && !banded) (e.t.said ??= []).push({ col: e.s.col, from: e.s.col ? null : e.from, label: e.label });
    if (plain || (col && e.cols.includes(col)) || (hot && (near.has(e.t.key) || e.s.key === hot))) shown.push(e);
  }
  for (const r of rows) if (r.boxes.some((b) => b.said)) r.h += SIZE.said; // 고르기 전후의 높이는 같다
  const placed = place(rows, shown, slots, W), bands = [];
  for (const r of rows) {
    if (!r.band) continue;
    if (r.pad) bands.push({ y: r.y - r.pad, h: r.h + r.pad }); else if (bands.length) bands.at(-1).h = r.y + r.h - bands.at(-1).y;
  }
  return { ...P, ...placed, rows, edges: shown, boxes, slots, every, hidden, bands };
}

/** 칸 · 줄을 화면 좌표로, 선을 틈으로 */
export function place(rows, edges, slots, W) {
  const mid = (b) => (b.a + b.b + 1) / 2;
  // 1) 바로 아랫줄이 아니면 지나갈 세로 틈을 고른다(여러 칸 카드가 가로막지 않는 곳)
  const vsegs = Array.from({ length: slots + 1 }, () => []);
  for (const e of edges) {
    const { s, t } = e;
    e.v = null;
    if (t.row === s.row + 1) continue;
    const lo = t.row > s.row ? s.row + 1 : t.row, hi = t.row > s.row ? t.row - 1 : s.row;
    const want = (mid(s) + mid(t)) / 2;
    const free = [...Array(slots + 1).keys()].filter((j) => { for (let r = lo; r <= hi; r++) if (rows[r].boxes.some((b) => b.a < j && j <= b.b)) return false; return true; });
    e.v = { j: free.sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || vsegs[a].length - vsegs[b].length)[0] ?? 0, k: 0 };
    vsegs[e.v.j].push({ lo: Math.min(s.row + 1, t.row), hi: Math.max(s.row + 1, t.row), set: (k) => { e.v.k = k; } });
  }
  const vcount = vsegs.map((l) => tracks(l));
  // 2) 가로 자리
  const gapW = vcount.map((n, j) => Math.max(j === 0 || j === slots ? 12 : SIZE.gapX, n ? n * SIZE.track + 8 : 0));
  const left = [], gapX = [];
  let x = SIZE.label;
  for (let j = 0; j <= slots; j++) { gapX[j] = x; x += gapW[j]; if (j < slots) { left[j] = x; x += W; } }
  const width = x;
  for (const r of rows) for (const b of r.boxes) { b.x = left[b.a]; b.w = left[b.b] + W - left[b.a]; }
  // 3) 카드의 드나드는 곳
  const outs = new Map(), ins = new Map(), push = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  for (const e of edges) { push(outs, e.s, e); push(ins, e.t, e); }
  const spread = (b, list, other, key) => list.sort((p, q) => mid(p[other]) - mid(q[other]) || p[other].row - q[other].row).forEach((e, i) => { e[key] = b.x + (b.w * (i + 1)) / (list.length + 1); });
  for (const [b, l] of outs) spread(b, l, 't', 'sx');
  for (const [b, l] of ins) spread(b, l, 's', 'tx');
  // 곧게: 드나드는 선이 하나뿐인 쪽을 반대쪽에 맞춘다
  for (const e of edges) {
    if (ins.get(e.t).length === 1 && e.sx > e.t.x + 8 && e.sx < e.t.x + e.t.w - 8) e.tx = e.sx;
    else if ((outs.get(e.s).length === 1 || e.s.type === 'now') && e.tx > e.s.x + 8 && e.tx < e.s.x + e.s.w - 8) e.sx = e.tx;
  }
  // 사이 줄에 카드가 없는 자리면 틈으로 돌지 않고 그대로 내려간다
  const through = [];
  for (const e of edges) {
    if (!e.v || e.t.row <= e.s.row) continue;
    const lo = e.s.row + 1, hi = e.t.row - 1;
    const free = !vcount.some((n, j) => n && e.sx > gapX[j] - 2 && e.sx < gapX[j] + gapW[j] + 2) && !rows.slice(lo, hi + 1).some((r) => r.boxes.some((b) => e.sx > b.x - 5 && e.sx < b.x + b.w + 5)) && !through.some((v) => Math.abs(v.x - e.sx) < 6 && v.lo <= hi + 1 && v.hi >= lo - 1);
    if (free) { e.v = null; through.push({ x: e.sx, lo, hi }); }
  }
  const gaps = Array.from({ length: rows.length + 1 }, () => ({ exits: [], entries: [], hsegs: [], tags: [] }));
  for (const e of edges) { gaps[e.s.row + 1].exits.push(e); gaps[e.t.row].entries.push(e); }
  for (const e of edges) e.vx = e.v ? gapX[e.v.j] + 4 + e.v.k * SIZE.track + (vcount[e.v.j] === 1 ? Math.max(0, gapW[e.v.j] / 2 - 4) : 0) : null;
  // 여러 칸 카드의 드나드는 곳이 세로 틈 위에 있으면 그 틈의 선을 비켜 간다
  const busy = (x) => edges.some((o) => o.vx !== null && Math.abs(o.vx - x) < 4);
  for (const e of edges) for (const key of ['sx', 'tx']) for (let n = 0; n < 12 && busy(e[key]); n++) e[key] += 4;
  for (const g of gaps) for (const e of g.exits) {
    for (let n = 0; n < 12 && g.exits.some((o) => o !== e && g.exits.indexOf(o) < g.exits.indexOf(e) && Math.abs(o.sx - e.sx) < 3); n++) e.sx += 5;
  }
  for (const g of gaps) for (const e of g.entries) {
    for (let n = 0; n < 12 && (g.exits.some((o) => o !== e && Math.abs(o.sx - e.tx) < 5) || g.entries.some((o) => o !== e && Math.abs(o.tx - e.tx) < 5)); n++) e.tx += 7;
  }
  // 4) 가로 틈의 자리
  for (const e of edges) {
    const vx = e.vx;
    const seg = (g, a, b, key) => { if (Math.abs(a - b) > 0.5) gaps[g].hsegs.push({ lo: Math.min(a, b), hi: Math.max(a, b), set: (k) => { e[key] = k; } }); };
    if (e.v) { seg(e.s.row + 1, e.sx, vx, 'k1'); seg(e.t.row, vx, e.tx, 'k2'); } else seg(e.t.row, e.sx, e.tx, 'k2');
  }
  const hcount = gaps.map((g) => tracks(g.hsegs, 3));
  // 5) 까닭 글자: 카드 바로 위. 옆 글자와 겹치면 한 층 올린다
  const tags = [];
  for (const g of gaps) {
    const used = [], said = new Set();
    for (const e of [...g.entries].sort((a, b) => a.tx - b.tx)) {
      if (!e.label || said.has(e.t.key + e.label)) continue;
      said.add(e.t.key + e.label);
      const w = [...e.label].reduce((s, c) => s + (c === ' ' || c === '·' ? 4 : 11), 14);
      const cx = Math.max(e.t.x + w / 2, Math.min(e.t.x + e.t.w - w / 2, e.tx));
      let level = 0; while (used.some((u) => u.level === level && Math.abs(u.cx - cx) < (u.w + w) / 2 + 3)) level++;
      used.push({ level, cx, w }); tags.push({ e, x: cx, level, w, text: e.label });
    }
    g.levels = used.reduce((n, u) => Math.max(n, u.level + 1), 0);
  }
  // 6) 세로 자리와 선
  const gapY = [], top = [];
  let y = 8;
  for (let r = 0; r <= rows.length; r++) {
    gapY[r] = y;
    const g = gaps[r], need = hcount[r] * SIZE.track + g.levels * SIZE.tag + (hcount[r] || g.levels ? 14 : 0);
    y += r === 0 && !g.entries.length ? 0 : Math.max(r === rows.length ? 12 : SIZE.gapY, need);
    if (r < rows.length) { y += rows[r].pad ?? 0; top[r] = y; rows[r].y = y; for (const b of rows[r].boxes) { b.y = y; b.h = rows[r].h; } y += rows[r].h; }
  }
  const height = y;
  for (const e of edges) {
    const yOf = (g, k = 0) => gapY[g] + 8 + k * SIZE.track;
    const from = [e.sx, e.s.y + e.s.h], to = [e.tx, e.t.y];
    e.pts = e.v ? [from, [e.sx, yOf(e.s.row + 1, e.k1)], [e.vx, yOf(e.s.row + 1, e.k1)], [e.vx, yOf(e.t.row, e.k2)], [e.tx, yOf(e.t.row, e.k2)], to]
      : Math.abs(e.sx - e.tx) <= 0.5 ? [from, to] : [from, [e.sx, yOf(e.t.row, e.k2)], [e.tx, yOf(e.t.row, e.k2)], to];
  }
  for (const t of tags) t.y = t.e.t.y - 12 - t.level * SIZE.tag;
  return { width, height, tags, left, W };
}
