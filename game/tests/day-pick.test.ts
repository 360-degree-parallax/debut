// DEC-425 HOME에서 일정 고르기: 줄 순서 · 사람 고르기 · 넣은 값이 화면과 같음
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand, programsFor, slotOrder } from '../src/core/hand';
import { planPage, planRows, putPlan, staminaAfter, suggest, swapWho } from '../src/ui/day-pick-view';

const day = () => {
  const s = newStoryGame(31);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
  s.day = 92; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar = { comebacks: [119], day0Weekday: 0 }; s.company.debutDay = 0; s.checkpoint.done = true; s.firstWeek08 = { personal: [] };
  ensureHand(s, R); s.hand!.slots.am = null;
  return s;
};

describe('일정 고르기', () => {
  it('오늘 들어온 카드가 먼저, 그다음 직접 잡는 일이 빠짐없이', () => {
    const s = day(), rows = planRows(s, R, 'am', {}), cards = s.hand!.cards.filter((c) => c.kind !== 'urgent').map((c) => c.uid);
    const offers=rows.filter(r=>!r.uid.startsWith('prog:'));
    expect(offers.map(r=>r.uid).sort()).toEqual([...cards].sort());
    for(const off of [false,true]){
      const group=rows.filter(r=>!!r.off===off);
      const ordered=cards.filter(id=>group.some(x=>x.uid===id));
      expect(group.slice(0,ordered.length).map(r=>r.uid)).toEqual(ordered);
    }
    expect(rows.filter(r=>r.uid.startsWith('prog:')).map((r) => r.uid).sort()).toEqual(programsFor(s, R, 'am').map((p) => 'prog:' + p.id).sort());
  });
  it('고르기만 해서는 저장이 바뀌지 않고, 넣으면 고른 사람 · 방식 그대로', () => {
    const s = day(); s.hand!.slots.pm=null; // 고정 방송이 없는 오후
    const kept = JSON.stringify(s), who = [s.members[1]!.id, s.members[3]!.id];
    expect(planRows(s,R,'am',{}).some(r=>r.uid==='prog:meal')).toBe(false);
    const row = planRows(s, R, 'pm', { 'prog:meal': { way: 'store', who } }).find((r) => r.uid === 'prog:meal')!;
    expect(JSON.stringify(s)).toBe(kept);
    expect(putPlan(s, 'pm', row)).toBe(true);
    expect(s.hand!.slots.pm).toMatchObject({ task: 'rel_meal', approach: 'store', members: who });
  });
  it('줄마다 넣을 수 있고, 넣은 업무가 화면의 업무와 같다', () => {
    for (const r of planRows(day(), R, 'am', {}).filter((x) => !x.off)) {
      const s = day();
      expect(putPlan(s, 'am', r), r.uid).toBe(true);
      const o = slotOrder(s, 'am', R)!;
      expect([o.task, o.approach, [...o.members].sort()], r.uid).toEqual([r.task, r.way, [...r.members].sort()]);
    }
  });
  it('한 명만 쉬기는 고른 사람이 쉰다', () => {
    const s = day(), id = s.members[2]!.id;
    const row = planRows(s, R, 'am', { 'prog:rest': { way: 'one', who: [id] } }).find((r) => r.uid === 'prog:rest')!;
    expect(row.pick).toBe(1);
    putPlan(s, 'am', row);
    expect(s.hand!.slots.am).toMatchObject({ type: 'rest', approach: 'one', member: id });
  });
  it('돈이 모자란 일은 뒤로 가고 넣을 수 없다', () => {
    const s = day(); s.company.balance = 0;
    const rows = planRows(s, R, 'am', {}), off = rows.filter((r) => r.off);
    expect(off.length).toBeGreaterThan(0);
    expect(rows.slice(-off.length)).toEqual(off);
    expect(putPlan(s, 'am', off[0]!)).toBe(false);
    expect(s.hand!.slots.am).toBeNull();
  });
  it('사람 바꾸기는 늘 정해진 수 · 처음 고른 사람은 처진 사람', () => {
    expect(swapWho(['a', 'b'], 'c', 2)).toEqual(['b', 'c']);
    expect(swapWho(['a', 'b'], 'a', 2)).toEqual(['a', 'b']);
    expect(swapWho(['a'], 'c', 1)).toEqual(['c']);
    const s = day(); s.members[2]!.state.mental = 5; s.members[2]!.state.motivation = 5;
    expect(suggest(s, R, 'am', 'care_talk', 1)).toEqual([s.members[2]!.id]);
  });
  it('세 장씩 돌고, 정해진 체력 변화만 미리 보여 준다', () => {
    expect(planPage([1, 2, 3, 4], 1)).toEqual({ rows: [4], rest: 1 });
    expect(planPage([1, 2, 3, 4], 2).rows).toEqual([1, 2, 3]);
    const s = day(); for (const m of s.members) m.state.stamina = 50;
    const rest = planRows(s, R, 'am', {}).find((r) => r.uid === 'prog:rest')!;
    expect(staminaAfter(s, rest, s.members[0]!.id)).toBeGreaterThan(50);
    expect(staminaAfter(s, undefined, s.members[0]!.id)).toBe(50);
  });
});
