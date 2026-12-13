// 수첩 지난 장면 다시 읽기(DEC-153 N6, core/replay.ts): id + 날만 저장 · 날짜별 목록 · 읽기만.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { deserialize, serialize } from '../src/core/save';
import { markSeen, seenByDay } from '../src/core/replay';
import { tutDone, tutScene, tutView } from '../src/core/tutscene';
import { act, newStoryGame } from '../src/game';

function scripted(seed = 1) {
  const st = newStoryGame(seed);
  act.tut.gender(st, 'f');
  act.tut.choose(st, 'd1.pro-b', 'nerve');
  act.tut.finishPrologue(st);
  return st;
}

describe('지난 장면 다시 읽기', () => {
  it('장면 끝에 id와 날만 적힘(글 복사 없음) · 한 번만 · 빼는 장면은 안 적힘', () => {
    const st = scripted();
    expect(markSeen(st, 'd2.office')).toBe(true);
    expect(markSeen(st, 'd2.office')).toBe(false);
    expect(markSeen(st, 'd1.dm')).toBe(false); // 채팅 모양 장면은 목록에서 뺌
    expect(st.book!.seen.find((x) => x.id === 'd2.office')).toEqual({ id: 'd2.office', day: st.day });
    expect(JSON.stringify(st.book!.seen)).not.toMatch(/text|lines/);
  });
  it('tutDone이 적고 날짜별로 묶임(오래된 날부터 · 날 안에서는 본 순서)', () => {
    const st = scripted();
    st.day = 1;
    tutDone(st, R, 'd2.office');
    tutDone(st, R, 'd2.junhee');
    st.day = 0;
    tutDone(st, R, 'd1.leave');
    const days = seenByDay(st);
    expect(days.map((d) => d.day)).toEqual([0, 1]);
    expect(days[1]!.ids).toEqual(['d2.office', 'd2.junhee']);
    expect(days[0]!.ids).toContain('d1.leave');
  });
  it('다시 읽기 보기를 만들어도 판이 안 바뀜(값 · 칸 · 고른 답 · 장부)', () => {
    const st = scripted();
    tutDone(st, R, 'd2.junhee');
    const before = serialize(st);
    for (const sc of ['d2.junhee', 'd2.office', 'd3.shoot']) tutView(st, R, tutScene(sc)!);
    expect(serialize(st)).toBe(before);
  });
  it('저장 왕복 뒤에도 남음', () => {
    const st = scripted();
    tutDone(st, R, 'd2.office');
    expect(seenByDay(deserialize(serialize(st)))[0]!.ids).toContain('d2.office');
  });
});
