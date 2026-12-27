// 지금 배치를 첫날부터 8주까지 실제로 읽어 본다: 문서(event-layout.txt)에 적힌 날과 순서대로, 두 번 나오지 않고, 관리자 페이지에서 넣은 장면도 모두 나온다.
import { expect, it } from 'vitest';
import { act, monday, R } from './week1';
import { tutPick, tutSeen } from '../src/core/tutscene';
import { deserialize, serialize } from '../src/core/save';
import { addedScenes } from '../src/core/event-edits';
import { onDay, spots } from './event-spots';

/** 답에 따라 갈리거나 LINK로 오거나 화면이 따로 있는 장면 */
const loose = (id: string) => /^(d1\.(pro|door|call|meet|name)|d3\.(time|front|none)|d4\.(junhee|first)|d5\.|d6\.|d7\.|w02\.(link|side)|w05\.side|w06\.side|w07\.side|w08\.link|w03\.side|w08\.side-receipt|final\.)/.test(id);

it.each([0, 1])('배치 문서대로 8주를 읽는다(고르는 답 %i)', (pick) => {
  let s = monday(11);
  s.day = 0;
  const all: string[] = [];
  for (let d = 0; d < 56; d++) {
    const got: string[] = [];
    for (const slot of ['morning', 'night'] as const) {
      s.day = d; s.phase = slot; s.incidents = []; s.queue = [];
      for (let v = tutPick(s, R, slot); v; v = tutPick(s, R, slot)) {
        expect(all, v.id).not.toContain(v.id);
        if (v.choice) expect(act.tut.choose(s, v.id, (v.choice.options[pick] ?? v.choice.options[0]!).id), v.id).toBe(true);
        expect(act.tut.done(s, v.id), v.id).toBe(true);
        got.push(v.id); all.push(v.id);
      }
    }
    expect(got.filter((x) => !loose(x)), `DAY ${d + 1}`).toEqual(onDay(d).filter((x) => !loose(x)));
    if (d % 7 === 6) s = deserialize(serialize(s));
  }
  for (const sc of addedScenes) if (spots.some((x) => x.id === sc.id)) expect(tutSeen(s, sc.id), sc.id).toBe(true);
}, 60000);
