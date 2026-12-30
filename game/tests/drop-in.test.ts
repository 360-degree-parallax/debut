// 저녁에 저절로 생기는 만남: 일정을 잡지 않아도 열리고, 하루 한 번 · 한 주 두 번까지이며, 저장해도 이어진다
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureChat } from '../src/core/chat';
import { book } from '../src/core/life/shared';
import { chooseLife } from '../src/core/life/index';
import { visitDays } from '../src/core/life/outing';
import { visitOption } from '../src/core/life/place';
import { answerDrop, countEvening, dropMember, dropScene, endDrop, startDrop } from '../src/core/life/drop-in';
import { deserialize, serialize } from '../src/core/save';
import type { GameState } from '../src/core/model';

function night(day = 31) {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  Object.assign(s, { day, phase: 'night', minute: 21 * 60 }); ensureChat(s).threads = [];
  for (const m of s.members) m.state.stamina = 80;
  return s;
}
const processed = (s: GameState) => s.processed.filter((x) => x === 'life/meet/' + s.day).length;
describe('저절로 생기는 저녁 만남', () => {
  it('고르지 않아도 한 명과 장면이 열리고, 답과 효과는 한 번씩만', () => {
    const s = night(), id = dropMember(s, R)!; expect(id).toBeTruthy();
    expect(startDrop(s, R)).toBe(true);
    const v = dropScene(s)!; expect(v.id).toBe(id); expect(v.lines.length).toBeGreaterThan(0); expect(v.choices).toHaveLength(2);
    expect(processed(s)).toBe(1); expect(visitDays(s, id, R)).toEqual([31]); expect(s.teamOps!.personal).toBe(31);
    expect(endDrop(s)).toBe(false); // 답하기 전에는 닫히지 않음
    const t = deserialize(serialize(s))!; expect(dropScene(t)).toEqual(v);
    expect(answerDrop(t, R, 'placeTalk')).toBe(true); expect(answerDrop(t, R, 'placeAsk')).toBe(false);
    expect(dropScene(t)!.picked!.reply.length).toBeGreaterThan(0); expect(endDrop(t)).toBe(true); expect(dropScene(t)).toBeUndefined();
    expect(startDrop(t, R)).toBe(false); expect(chooseLife(t, id, 'visit', R)).toBe(false); expect(visitOption(t, id, R)).toBeUndefined();
    expect(processed(t)).toBe(1); expect(t.chat!.threads).toHaveLength(0);
  });
  it('이미 만난 날 · 초대가 온 밤 · 주말 · 이른 주에는 생기지 않는다', () => {
    const used = night(); book(used).personal = 31; expect(dropMember(used, R)).toBeUndefined();
    const asked = night(); book(asked).invite = { member: 'T01', ctx: 'usual', day: 31, thread: 'x' }; expect(dropMember(asked, R)).toBeUndefined();
    expect(dropMember(night(33), R)).toBeUndefined(); expect(dropMember(night(R.worldInvite.when.fromDay - 1), R)).toBeUndefined();
    const day = night(); day.phase = 'morning'; expect(dropMember(day, R)).toBeUndefined();
  });
  it('만난 지 며칠이 지나야 하고 한 주 횟수를 넘지 않는다. 오래 못 본 멤버가 먼저', () => {
    const s = night(28), W = R.worldPlace.drop, met: [number, string][] = [];
    for (let d = 28; d < 84; d++) { Object.assign(s, { day: d, phase: 'night' }); if (startDrop(s, R)) { met.push([d, dropScene(s)!.id]); answerDrop(s, R, 'placeAsk'); endDrop(s); } }
    for (let i = 1; i < met.length; i++) expect(met[i]![0] - met[i - 1]![0]).toBeGreaterThanOrEqual(W.gap);
    for (let w = 4; w < 12; w++) expect(met.filter(([d]) => Math.floor(d / 7) === w).length).toBeLessThanOrEqual(W.perWeek);
    expect(new Set(met.slice(0, 4).map(([, id]) => id)).size).toBe(4);
  });
  it('주간표의 산책으로 만난 날은 그날의 만남 한 번으로 센다', () => {
    const s = night(); countEvening(s, R, 'slot_walk', ['T02']); countEvening(s, R, 'slot_talk', ['T02']);
    expect(visitDays(s, 'T02', R)).toEqual([31]); expect(s.rel.mgr.T02!.sharedLast).toBe(31);
    expect(dropMember(s, R)).toBeUndefined(); expect(chooseLife(s, 'T02', 'visit', R)).toBe(false);
    const other = night(); countEvening(other, R, 'slot_snack', []); countEvening(other, R, 'train_solo', ['T02']); expect(dropMember(other, R)).toBeTruthy();
  });
});
