// 팀 밖 사람과의 만남: 첫 만남 → 다시 만남 → 수습 → 먼저 온 연락 → 두 번째 일 → 대답 → 지킨 약속. 실제 이벤트를 하루씩 넘기며 눌러서 본다
import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import json from '../data/outside.json';
import { R } from '../src/game';
import { byRank } from '../src/core/event-run';
import { mark, OUTSIDE, paceOk } from '../src/core/outside';
import { deserialize, serialize } from '../src/core/save';
import { DB, read, write } from '../src/core/stat';
import { guestHalf } from '../src/ui/guest-art';
import { hasArt } from '../src/art';
import { at, live, lover, person } from './outside-live';

for (const who of ['T05', 'T10', 'T12'] as const) person(who);

describe('여러 사람', () => {
  it('하루에 한 명, 같은 사람은 정한 날이 지나야 다시 나온다', () => {
    const s = at(22), seen = live(s, { 6: 'friend' }, 60, ['T05', 'T10', 'T12']), by = new Map<number, Set<string>>();
    for (const x of seen) by.set(x.day, (by.get(x.day) ?? new Set()).add(x.who));
    expect(Math.max(...[...by.values()].map((x) => x.size))).toBe(json.pace.perDay);
    for (const who of ['T05', 'T10', 'T12']) { const d = [...new Set(seen.filter((x) => x.who === who).map((x) => x.day))]; expect(d.length).toBeGreaterThan(5); for (let i = 1; i < d.length; i++) expect(d[i]! - d[i - 1]!).toBeGreaterThanOrEqual(json.pace.same); }
  });
  it('같은 밤에 겹치면 이어지는 만남이 첫 만남보다 먼저다', () => {
    const ids = Object.keys(days.scenes).filter((x) => /^e\.(kw|ed|se)/.test(x)).sort(byRank), i = (x: string) => ids.indexOf('e.' + x);
    expect(i('kw3b')).toBeLessThan(i('ed7')); expect(i('ed7')).toBeLessThan(i('kw6')); expect(i('kw6')).toBeLessThan(i('ed1')); expect(i('se10')).toBeLessThan(i('kw1'));
  });
  it('만나는 사람이 있으면 두 번째 사람에게 바로 답할 수 없고, 먼저 정리해야 한다', () => {
    const s = at(22); live(s, { 6: 'same' }, 12, ['T05']); expect(lover(s)).toBe(5);
    const two = structuredClone(s), seen = live(two, { ed6: 'same' }, 14, ['T10']); expect(lover(two)).toBe(5); expect(seen.some((x) => x.ans === 'same')).toBe(false);
    const k = live(s, { ed6: 'part', kw9: 'end', ed6b: 'same', kw10: 'again' }, 24, ['T05', 'T10']).map((x) => `${x.ev}=${x.ans}`);
    expect(k.indexOf('e.kw9=end')).toBeGreaterThan(k.indexOf('e.ed6=part')); expect(k.indexOf('e.ed6b=same')).toBeGreaterThan(k.indexOf('e.kw9=end')); expect(k).toContain('e.kw10=again');
    expect(lover(s)).toBe(10); expect(read(s, 'team', 'v.part')).toBe(0);
  });
  it('마음을 바꿔 계속 만나기로 하면 아무도 바뀌지 않는다', () => {
    const s = at(22); live(s, { 6: 'same' }, 12, ['T05']); const k = live(s, { ed6: 'part', kw9: 'stay' }, 24, ['T05', 'T10']).map((x) => x.ev); expect(lover(s)).toBe(5); expect(k).not.toContain('e.ed6b');
  });
  it('이미 팀에 있는 옛 저장에서는 같은 사람이 밖에서 나오지 않는다', () => { const s = at(22); s.members[3]!.id = 'T05'; expect(live(s, {}, 10, ['T05'])).toEqual([]); });
  it('간격은 자료의 값을 따르고 지표는 저장에 남는다', () => {
    const s = at(22); mark(s, 'T05'); expect(paceOk(s, 'T05')).toBe(false); expect(paceOk(s, 'T10')).toBe(false); s.day++; expect(paceOk(s, 'T10')).toBe(true); expect(paceOk(s, 'T05')).toBe(false);
    s.day += json.pace.same; expect(paceOk(s, 'T05')).toBe(true); mark(s, 'T05', 'later'); s.day += json.pace.same; expect(paceOk(s, 'T05')).toBe(false); s.day += json.pace.again; expect(paceOk(s, 'T05')).toBe(true);
    write(s, R, 'team', 'v.lover', 5); expect(read(deserialize(serialize(s)), 'team', 'v.lover')).toBe(5);
  });
  it('스무 명 모두 상반신 그림과 얼굴 자리가 있다', () => { for (const [id, x] of Object.entries(OUTSIDE)) { expect(hasArt(guestHalf(id)!), id).toBe(true); const [cx, top, chin] = x.face as [number, number, number]; expect(cx > 300 && cx < 740 && top < chin && chin < 520, id).toBe(true); } });
});

// 갈림길과 팀 밖 사람들의 답은 어느 것을 골라도 상대(멤버 · 팀 · 돈) 쪽 수치와 매니저 능력치가 함께 움직인다(DEC-476)
it('모든 답에 상대 수치와 매니저 능력치가 붙어 있다', () => {
  const lanes = ['갈림길', '팀 밖 사람들'], from = Object.entries(days.scenes).filter(([, r]) => lanes.includes((r as { lane?: string }).lane ?? '')).map(([id]) => id);
  const all = new Set(from), bare: string[] = [];
  for (const id of all) for (const c of DB.events[id]?.cmds ?? []) {
    if (c.c === 'if') for (const a of c.arms) if (a.go) all.add(a.go);
    if (c.c === 'ask') for (const o of c.opts) {
      if (o.go) all.add(o.go);
      const fx = o.fx ?? [];
      if (!fx.some((f) => f.who === 'manager') || !fx.some((f) => f.who !== 'manager')) bare.push(`${id} ${o.id}`);
    }
  }
  expect(all.size).toBeGreaterThan(60); expect(bare).toEqual([]);
});
