// 며칠에 걸쳐 이어지는 이벤트 셈(span-data.mjs · app/span.mjs)을 data/link-events.json의 if · req · delay와 맞춰 본다.
// 실행(game/에서): node tests/event-tool-span.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spanOf } from '../tools/event-tool/app/span.mjs';
import { events } from '../tools/event-tool/build.mjs';

const src = JSON.parse(readFileSync('data/link-events.json', 'utf8')).events;
const rules = JSON.parse(readFileSync('config/rules.json', 'utf8')).link;
const byId = new Map(events.map((e) => [e.id, e])), of = (id) => byId.get(id).span;

// 여러 장면인 20개 모두: [장면 수, 만나는 최소~최대, 걸리는 날 최소~최대]. 자료의 갈래나 간격이 바뀌면 여기서 다시 확인한다
const WANT = {
  rice: [8, [4, 4], [3, 4]], slate: [8, [4, 4], [3, 3]], g2: [3, [2, 2], [4, 4]], c: [3, [2, 3], [1, 4]], f: [3, [1, 3], [0, 15]],
  g1: [4, [2, 3], [2, 4]], a: [4, [2, 3], [1, 2]], e: [4, [2, 3], [7, 17]], d: [3, [2, 3], [1, 6]], b: [3, [1, 3], [0, 4]],
  g3: [2, [1, 2], [0, 1]], ep04: [7, [5, 5], [5, 5]], drawing: [6, [3, 5], [2, 14]], ep03: [7, [2, 4], [2, 7]], ep01: [5, [4, 5], [1, 2]],
  ep06: [7, [3, 4], [4, 5]], ep05: [3, [2, 3], [1, 1]], verse: [3, [2, 2], [4, 4]], paper: [3, [2, 2], [2, 2]], drawer: [3, [1, 1], [0, 0]],
};
const many = src.filter((e) => e.beats.length > 1);
assert.deepEqual(many.map((e) => e.id).sort(), Object.keys(WANT).sort());
for (const e of many) {
  const s = of('LINK/' + e.id), [total, scenes, days] = WANT[e.id];
  assert.deepEqual([s.total, s.scenes, s.days], [total, scenes, days], e.id);
  assert.equal(s.total, e.beats.length, e.id);
  // 최소에는 조건 때문에 건너뛸 수 있는 장면이 들지 않는다: 조건 없는 장면 + 답마다 많아야 그 답 하나가 여는 장면 수
  const forks = new Map();
  for (const b of e.beats) if (!b.req) for (const c of b.if ?? []) {
    const m = /^(!?pick:[^=]+)=(.*)$/.exec(c);
    if (!m) continue;
    const by = forks.get(m[1].replace('!', '')) ?? forks.set(m[1].replace('!', ''), new Map()).get(m[1].replace('!', ''));
    for (const v of m[2].split('|')) by.set(m[1] + v, (by.get(m[1] + v) ?? 0) + 1);
  }
  const most = e.beats.filter((b) => !b.if && !b.req).length + [...forks.values()].reduce((n, by) => n + Math.max(...by.values()), 0);
  assert.ok(s.scenes[0] <= most, `${e.id} 최소 ${s.scenes[0]} > ${most}`);
  // 날은 간격(기본 rules link.gap)의 가장 큰 값과 기다림(reqGive)의 합을 넘지 않는다
  const top = e.beats.slice(1).reduce((n, b) => n + [b.delay ?? rules.gap.value].flat().at(-1) + (b.req ? rules.reqGive.value : 0), 0);
  assert.ok(s.days[1] <= top, `${e.id} ${s.days[1]} > ${top}`);
}

// rice: 개수 → (하루) 솥 전화 → (하루) 답에 따른 장면 → (하루 · 못 받으면 이틀) 마지막. 8장면 가운데 넷
assert.deepEqual(many.find((e) => e.id === 'rice').beats.map((b) => b.if?.[0]), [undefined, undefined, 'pick:pot=eat', 'pick:pot=save', 'pick:pot=missed|cut', 'pick:pot=eat', 'pick:pot=save', 'pick:pot=missed|cut']);

// 화면 글
const view = (e) => ({ ...e, pages: e.beats.map((b) => ({ id: b.id, wait: b.wait, cond: b.cond, list: [] })) });
const all = new Map(events.map((e) => [e.id, view(e)])), text = (id) => spanOf(all.get(id), (x) => all.get(x))?.text;
assert.equal(text('LINK/rice'), '며칠에 걸쳐 이어져요 · 8장면 중 4번 만나요 · 3일 이상');
assert.match(text('LINK/b'), /3장면 중 1~3번 만나요 · 갈래에 따라/);
assert.equal(text('LINK/drawer'), undefined); // 갈래마다 한 장면이라 며칠에 걸치지 않는다
assert.match(text('WORK/T01/seed'), /2주 이상/);
const count = (kind) => [...all.values()].filter((v) => spanOf(v, (x) => all.get(x))?.kind === kind).length;
assert.deepEqual([count('link'), count('work'), count('comeback')], [19, 24, 1]);
console.log('며칠에 걸쳐 이어지는 이벤트 시험 통과');
