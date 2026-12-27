// 연결 색인(tools/event-tool/app/refs.mjs): 앞 · 뒤 · 조건 참조 · 끊어짐 · 고리 · 조건 추적 · 주변 자리. 있던 이벤트 전부로도 센다.
import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as F from '../tools/event-tool/app/refs.mjs';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as T from '../tools/event-tool/app/time.mjs';
// @ts-expect-error 툴 모듈에는 타입이 없다
import * as G from '../tools/event-tool/app/flow-layout.mjs';
// @ts-ignore 저장소 도구
import { LOCK } from '../tools/event-tool/check-db.mjs';

type Any = any;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name);
const { execFileSync } = await load('node:child_process');
const events: Any[] = JSON.parse(execFileSync('node', ['--input-type=module', '-e', "const { DATA } = await import('./tools/event-tool/build.mjs'); process.stdout.write(JSON.stringify(DATA.events))"], { encoding: 'utf8', maxBuffer: 1e8 }));

const own = (id: string, list: Any[] = [], more: object = {}) => ({ id: 'e.' + id, own: true, area: '본편', kind: '장면', title: id, who: ['T01'], when: '', pages: [{ id: 'main', list }], ...more });
const ask = (...opts: Any[]) => ({ c: 'ask', opts: opts.map(([id, go]) => ({ id, label: '답 ' + id, go, list: [] })) });
const item = (v: Any, row?: object, lock = '') => ({ v, t: T.timing(v, row, lock) });
const edges = (R: Any) => [...R.out.values()].flat() as Any[];
const find = (R: Any, from: string, to: string) => edges(R).find((e) => e.from === from && e.to === to);

describe('새 이벤트의 연결', () => {
  const all = [
    own('a', [ask(['o1', 'e.b'], ['o2']), { c: 'if', stat: 'rapport', who: 'T01', arms: [{ id: 'x', min: 5, go: 'e.c' }] }]),
    own('b'),
    own('c', [], { cond: { ev: 'e.b' } }),
    own('d', [], { cond: { all: [{ ev: 'e.a', ans: 'o2' }, { ev: 'e.gone' }, { in: 'T02' }] } }),
    own('e', [], { cond: { ev: 'e.a', ans: 'zz' } }),
    own('f', [ask(['o1', 'e.none'])]),
  ].map((v) => item(v));
  const R = F.buildRefs(all);
  it('답 = answer, 조건 갈래 = auto, 조건 참조 = cond', () => {
    expect(find(R, 'e.a', 'e.b')).toMatchObject({ kind: 'answer', answers: ['답 o1'] });
    expect(find(R, 'e.a', 'e.c')).toMatchObject({ kind: 'auto' });
    expect(find(R, 'e.b', 'e.c')).toMatchObject({ kind: 'cond', answers: [] });
    expect(find(R, 'e.a', 'e.d')).toMatchObject({ kind: 'cond', answers: ['답 o2'] });
    expect(R.inn.get('e.d')).toHaveLength(1);
    expect(R.branches.get('e.a')).toBe(3);
  });
  it('끊어진 연결: 지운 이벤트 · 지운 답 · 없는 이어서', () => {
    expect(R.broken.map((b: Any) => `${b.id}>${b.ev}`).sort()).toEqual(['e.d>e.gone', 'e.e>e.a', 'e.f>e.none']);
  });
  it('조건 추적: 정하는 것 · 참조하는 것', () => {
    expect(R.conds.get('ans:e.a=o2')).toMatchObject({ set: [{ id: 'e.a', text: '답 o2' }], see: [{ id: 'e.d' }] });
    expect(R.conds.get('ev:e.b').see.map((x: Any) => x.id)).toEqual(['e.c']);
    expect(R.conds.get('in:T02').see.map((x: Any) => x.id)).toEqual(['e.d']);
  });
});

describe('고리와 대목 조건', () => {
  it('이어서가 되돌아오면 run, 조건끼리 기다리면 wait, 한 대목의 조건은 고리가 아니다', () => {
    const R = F.buildRefs([
      own('a', [ask(['o', 'e.b'])]), own('b', [ask(['o', 'e.a'])]),
      own('c', [], { cond: { ev: 'e.d' } }), own('d', [], { cond: { ev: 'e.c' } }),
      own('p', [], { pages: [{ id: 'main', list: [] }, { id: 'later', cond: { ev: 'e.q' }, list: [] }] }), own('q', [], { cond: { ev: 'e.p' } }),
    ].map((v) => item(v)));
    expect(R.loops.run.map((g: string[]) => [...g].sort())).toEqual([['e.a', 'e.b']]);
    expect(R.loops.wait.map((g: string[]) => [...g].sort())).toEqual([['e.c', 'e.d']]);
    expect(find(R, 'e.q', 'e.p')).toMatchObject({ kind: 'cond', part: true });
    expect(F.reaches(R, 'e.c', 'e.d')).toBe(true);
    expect(F.reaches(R, 'e.q', 'e.p')).toBe(false);
  });
  it('깊은 고리도 터지지 않는다', () => {
    const n = 20000;
    expect(F.cycles(Array.from({ length: n }, (_, i) => i), (i: number) => [(i + 1) % n])).toHaveLength(1);
  });
});

describe('지표를 바꾸는 방식', () => {
  it('올림 · 내림 · 켜고 끔', () => {
    expect([F.statHow('+', 3), F.statHow('+', -3), F.statHow('-', 3), F.statHow('=', 3), F.statHow('=', 1, true), F.statHow('=', 0, true)]).toEqual(['up', 'down', 'down', 'set', 'set', 'down']);
    expect([F.textHow('네 → 표승재 신뢰도 +3', '신뢰도'), F.textHow('네 → 멘탈 -2', '멘탈'), F.textHow('네 → 멘탈 −2', '멘탈')]).toEqual(['up', 'down', 'down']);
  });
  it('새 것은 refs에서, 있던 것은 글에서 읽고 확인 안 됨으로 표시', () => {
    const R = F.buildRefs([item(own('a'))], {
      refs: [{ id: 'e.a', how: 'up', ref: { stat: 'mental', op: '-', a: 2 }, text: '멘탈 -2' }],
      use: new Map([['mental', { up: [{ id: 'X', text: '답 → 멘탈 +1' }, { id: 'e.a', text: '', made: true }], see: [{ id: 'Y', text: '멘탈 40 이상' }] }]]),
      stats: new Map([['mental', { name: '멘탈', type: 'num' }]]),
    });
    expect(R.conds.get('stat:mental')).toMatchObject({ down: [{ id: 'e.a', sure: true }], up: [{ id: 'X', sure: false }], see: [{ id: 'Y', sure: false }] });
  });
});

// ── 「이어짐」의 자리 셈(flow-layout.mjs) ──
/** 화면(flow-view.mjs)이 넘기는 것과 같은 꼴. views = id → { cond, old, answers, day } */
const layoutOf = (R: Any, center: string, info: (id: string) => Any, more: Any = {}) => G.layout({
  center, answers: info(center).answers ?? [], arms: [],
  inn: (id: string) => R.inn.get(id) ?? [], out: (id: string) => R.out.get(id) ?? [],
  cond: (id: string) => info(id).cond ?? null, old: (id: string) => !!info(id).old, day: (id: string) => info(id).day ?? null,
  chain: () => false, back: 2, fwd: 2, ...more,
});
/** 선이 카드 안을 지나거나, 두 선이 같은 자리에 포개진 것의 수 */
function broken(L: Any) {
  const boxes = [...L.boxes.values()], segs = L.edges.flatMap((e: Any, n: number) => e.pts.slice(1).map((b: number[], i: number) => ({ n, a: e.pts[i], b })));
  const range = (s: Any, k: number) => [Math.min(s.a[k], s.b[k]), Math.max(s.a[k], s.b[k])] as [number, number];
  let cross = 0, over = 0;
  for (const s of segs) {
    const [x0, x1] = range(s, 0), [y0, y1] = range(s, 1);
    cross += boxes.filter((b: Any) => x1 > b.x + 1 && x0 < b.x + b.w - 1 && y1 > b.y + 1 && y0 < b.y + b.h - 1).length;
  }
  for (const k of [0, 1]) { // k = 선이 뻗는 축
    const line = segs.filter((s: Any) => Math.abs(s.a[1 - k] - s.b[1 - k]) < 0.5 && Math.abs(s.a[k] - s.b[k]) > 0.5).sort((p: Any, q: Any) => p.a[1 - k] - q.a[1 - k]);
    for (let i = 0; i < line.length; i++) for (let j = i + 1; j < line.length && line[j].a[1 - k] - line[i].a[1 - k] < 2; j++) {
      const [a0, a1] = range(line[i], k), [b0, b1] = range(line[j], k);
      if (line[i].n !== line[j].n && Math.min(a1, b1) - Math.max(a0, b0) > 4) over++;
    }
  }
  return { cross, over };
}
const overlapped = (L: Any) => { const l = [...L.boxes.values()] as Any[]; return l.some((a, i) => l.slice(i + 1).some((b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1)); };

describe('답마다 세로 길', () => {
  const answers = (...ids: string[]) => ids.map((a) => ({ key: 'main=' + a, ans: a, beat: 'main' }));
  const after = (cond: object) => own('x', [], { cond });
  const build = (list: Any[]) => {
    const R = F.buildRefs(list.map((v) => item(v))), by = new Map(list.map((v) => [v.id, v]));
    return { R, info: (id: string) => { const v = by.get(id)!; return { cond: v.cond, answers: v.pages[0].list.flatMap((c: Any) => (c.opts ?? []).map((o: Any) => ({ key: 'main=' + o.id, ans: o.id, beat: 'main', go: o.go }))) }; } };
  };
  const at = (L: Any, id: string) => L.nodes.get(id)?.cols;
  it('답 · 안 고름 · 못 봄 · 다시 만남', () => {
    const no = (a: string) => ({ ev: 'e.c', ans: a, not: true });
    const { R, info } = build([
      own('c', [ask(['1'], ['2'])]),
      { ...after({ ev: 'e.c', ans: '1' }), id: 'e.one' }, { ...after({ ev: 'e.c', ans: '2' }), id: 'e.two' },
      { ...after({ all: [no('1'), no('2')] }), id: 'e.none' },
      { ...after({ all: [{ ev: 'e.c', ans: '1' }, { ev: 'e.one' }] }), id: 'e.next' },
      { ...after({ ev: 'e.c' }), id: 'e.any' },
      { ...after({ any: [{ all: [{ ev: 'e.c', ans: '1' }, { ev: 'e.one', not: true }] }, { all: [{ ev: 'e.c', ans: '2' }, { ev: 'e.two', not: true }] }] }), id: 'e.missed' },
    ]);
    const L = layoutOf(R, 'e.c', info);
    // 줄을 건너뛰는 선은 카드에 적고, 답을 고르면 긋는다
    expect(L.boxes.get('e.missed').said).toHaveLength(2);
    expect(L.edges.every((e: Any) => e.t.row === e.s.row + 1)).toBe(true);
    const P = layoutOf(R, 'e.c', info, { focus: { col: 'main=1' } });
    expect(broken(P)).toEqual({ cross: 0, over: 0 });
    expect(P.boxes.get('e.missed').h).toBe(L.boxes.get('e.missed').h);
    expect(L.cols.map((c: Any) => c.key)).toEqual(['main=1', 'main=2', 'none']);
    expect([at(L, 'e.one'), at(L, 'e.two'), at(L, 'e.none'), at(L, 'e.next')]).toEqual([['main=1'], ['main=2'], ['none'], ['main=1']]);
    expect(at(L, 'e.any')).toHaveLength(3);
    expect(at(L, 'e.missed')).toEqual(['main=1', 'main=2']);
    const label = (from: string, to: string) => P.edges.find((e: Any) => e.from === from && e.to === to)?.label;
    expect([label('col:main=1', 'e.one'), label('col:none', 'e.none'), label('e.one', 'e.next'), label('col:main=1', 'e.missed')]).toEqual(['고름', '안 고름', '봄', '고름 · 못 봄']);
    expect(P.edges.some((e: Any) => e.from === 'col:main=1' && e.to === 'e.next')).toBe(false); // 앞 이벤트를 거치는 것은 한 줄만
    expect(broken(L)).toEqual({ cross: 0, over: 0 });
    expect(overlapped(L)).toBe(false);
  });
  it('안 고름으로만 나오는 것이 없으면 그 길은 없다. 답 0 · 1 · 4개 이상', () => {
    for (const n of [0, 1, 5, 9]) {
      const ids = Array.from({ length: n }, (_, i) => 'o' + i);
      const { R, info } = build([own('c', n ? [ask(...ids.map((i): [string] => [i]))] : []), ...(n ? ids.map((a) => ({ ...after({ ev: 'e.c', ans: a }), id: 'e.' + a })) : [{ ...after({ ev: 'e.c' }), id: 'e.f' }])]);
      const L = layoutOf(R, 'e.c', info);
      expect(L.cols.length).toBe(n ? Math.min(n, 6) : 1);
      expect(L.hiddenCols).toBe(Math.max(0, n - 6));
      expect(L.nodes.size).toBe(n ? Math.min(n, 6) : 1);
      expect(broken(L)).toEqual({ cross: 0, over: 0 });
    }
  });
  it('긴 길은 단계로 끊고, 고리가 있어도 끝난다. 앞 이벤트가 여럿이어도 된다', () => {
    const chain = Array.from({ length: 30 }, (_, i) => ({ ...after({ ev: i ? 'e.s' + (i - 1) : 'e.c' }), id: 'e.s' + i }));
    const { R, info } = build([own('c', [], { cond: { all: [{ ev: 'e.p' }, { ev: 'e.q' }, { ev: 'e.s29' }] } }), own('p'), own('q'), ...chain]);
    const L = layoutOf(R, 'e.c', info, { fwd: 4 });
    expect([...L.nodes.keys()]).toEqual(['e.s0', 'e.s1', 'e.s2', 'e.s3']);
    expect([...L.up.keys()].sort()).toEqual(['e.p', 'e.q', 'e.s28', 'e.s29']);
    expect(broken(L)).toEqual({ cross: 0, over: 0 });
    expect(overlapped(L)).toBe(false);
  });
});

describe('있던 이벤트 전부', () => {
  const scenes = days.scenes as Record<string, Any>;
  // 화면(data.mjs)의 꼴: 대목 = 쪽, 답은 ask 명령
  const view = (e: Any) => ({ ...e, pages: e.beats.map((b: Any) => ({ id: b.id, cond: b.cond, list: b.ask ? [{ c: 'ask', opts: b.ask }] : [] })) });
  const items = events.map((e) => {
    const row = e.id.startsWith('TUT/') ? scenes[e.id.slice(4)] : undefined;
    return item(view(e), row, row ? LOCK[e.id.slice(4)] ?? '' : '게임이 정한 때에 나와서 자리를 못 옮겨요.');
  });
  const R = F.buildRefs(items);
  it('끊어진 연결과 바로 이어지는 고리가 없다', () => {
    expect(R.broken).toEqual([]);
    expect(R.loops.run).toEqual([]);
    expect(R.loops.wait).toEqual([]);
    expect(edges(R).length).toBeGreaterThan(1000);
    for (const e of edges(R)) expect(e.from).not.toBe(e.to);
  });
  const byId = new Map(items.map((x) => [x.v.id, x]));
  const info = (id: string) => {
    const x = byId.get(id)!, v = x.v as Any;
    return { cond: v.pages[0]?.cond ?? v.cond, old: v.old, day: x.t.day, answers: v.pages.flatMap((p: Any) => p.list.flatMap((c: Any) => (c.opts ?? []).filter((o: Any) => o.id !== 'line').map((o: Any) => ({ key: `${p.id}=${o.id}`, ans: o.id, beat: p.id })))) };
  };
  const linked = [...R.out.keys()] as string[];
  it('이어진 이벤트 전부: 카드는 안 겹치고, 선은 카드를 안 지나고 서로 안 포개진다. 선은 자료에 있는 연결만', () => {
    let worst = 0, slow = '', cross = 0, over = 0, odd = 0, clash = 0;
    for (const id of linked) {
      const t0 = performance.now(), L = layoutOf(R, id, info), ms = performance.now() - t0;
      if (ms > worst) [worst, slow] = [ms, id];
      const b = broken(L); cross += b.cross; over += b.over; if (b.over) {
        const segs = L.edges.flatMap((e: Any) => e.pts.slice(1).map((q: number[], i: number) => ({ e: e.from + '>' + e.to, a: e.pts[i], q })));
        for (const x of segs) for (const y of segs) for (const k of [0, 1]) if (x.e < y.e && Math.abs(x.a[1 - k] - x.q[1 - k]) < 0.5 && Math.abs(y.a[1 - k] - y.q[1 - k]) < 0.5 && Math.abs(x.a[1 - k] - y.a[1 - k]) < 2 && Math.min(Math.max(x.a[k], x.q[k]), Math.max(y.a[k], y.q[k])) - Math.max(Math.min(x.a[k], x.q[k]), Math.min(y.a[k], y.q[k])) > 4) console.log('over', id, k, x.e, JSON.stringify([x.a, x.q]), y.e, JSON.stringify([y.a, y.q]));
      } clash += +overlapped(L);
      for (const e of L.edges) if (e.cls !== 'in' && !e.from.startsWith('col:') && !find(R, e.from, e.to)) { odd++; console.log('odd', id, e.from, e.to, e.cls); }
      odd += L.edges.filter((e: Any) => e.from.startsWith('col:') && !L.nodes.has(e.to)).length;
    }
    console.log(`자리 셈 ${linked.length}개: 가장 느린 것 ${slow} ${Math.round(worst)}ms`);
    expect({ cross, over, odd, clash }).toEqual({ cross: 0, over: 0, odd: 0, clash: 0 });
    expect(worst).toBeLessThan(600);
  }, 120000);
  it('갈림이 많은 이벤트에서 답을 고르면 그 길의 선이 그려진다', () => {
    const L = layoutOf(R, 'JOB/advert/reply', info);
    const col = L.cols[0].key, P = layoutOf(R, 'JOB/advert/reply', info, { focus: { col } });
    expect(P.edges.length).toBeGreaterThan(L.edges.length);
    for (const n of P.nodes.values() as Iterable<Any>) if (n.cols.includes(col)) expect(P.edges.some((e: Any) => e.to === n.id), n.id).toBe(true);
    expect(broken(P)).toEqual({ cross: 0, over: 0 });
  });
  it('색인 속도: 2,707 · 5,000 · 10,000개', () => {
    /** 같은 연결 꼴을 이름만 바꿔 늘린다 */
    const grow = (n: number) => Array.from({ length: n }, (_, i) => {
      const x = items[i % items.length]!, k = Math.floor(i / items.length);
      if (!k) return { ...x };
      return { t: x.t, v: JSON.parse(JSON.stringify(x.v), (key, val) => ((key === 'id' && val === x.v.id) || (key === 'ev' && typeof val === 'string') ? `${val}~${k}` : val)) };
    });
    for (const [n, limit] of [[items.length, 1500], [5000, 3000], [10000, 8000]] as const) {
      const all = grow(n), t0 = performance.now(), got = F.buildRefs(all), t1 = performance.now();
      const at = new Map(all.map((x) => [x.v.id, x]));
      layoutOf(got, 'STORY/first-post', (id) => { const x = at.get(id)!, v = x.v as Any; return { cond: v.pages[0]?.cond ?? v.cond, day: x.t.day }; }, { fwd: 4 });
      const t2 = performance.now();
      console.log(`${n}개: 색인 ${Math.round(t1 - t0)}ms, 자리 ${(t2 - t1).toFixed(1)}ms, 선 ${edges(got).length}`);
      expect(t1 - t0).toBeLessThan(limit);
      expect(t2 - t1).toBeLessThan(200);
    }
  });
});
