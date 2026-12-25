// 주간표 「이 일정이면 채워져요」(M1.1): 미리 말한 것과 실제 금요일 결과가 같은지. 첫 주를 화면과 같은 길로 끝까지 해 봄.
import { describe, expect, it } from 'vitest';
import { F, R } from '../src/game';
import { confirm, monday, openMonday, toNight } from './week1';
import { chooseMission, missionOutlook } from '../src/core/mission-flow';
import { draft, weeklyProgress } from '../src/core/studio';
import { assignBlock, blockView } from '../src/core/week-blocks';
import { recommendWeek } from '../src/core/week-recommend';
import { lightsCoach } from '../src/core/first-week-lights';

const fill = (s: ReturnType<typeof monday>, id: string) => {
  let w = draft(s, R);
  if (id !== 'rec') for (let b = 0; b < 5; b++) { const r = assignBlock(s, w, R, b, id); if (!r.error) w = r.next; }
  s.studio = recommendWeek(s, w, R, F).next;
};

describe('이번 주 목표 미리 보기', () => {
  it('짠 일정대로 마치면 미리 말한 결과가 나온다', () => {
    const said = { will: 0, short: 0 };
    for (const seed of [1, 2, 3, 4, 5, 6]) for (const id of ['duo', 'practice', 'rec']) {
      const s = monday(seed);
      openMonday(s);
      const goals = s.studio!.mission!.slate.ids.filter((x) => !s.studio!.mission!.blocked.includes(x));
      if (id !== 'duo') chooseMission(s, goals[seed % goals.length]!, R); // 둘이만: 화면이 골라 둔 목표 그대로
      fill(s, id);
      const out = missionOutlook(s, draft(s, R), R);
      if (out === undefined) continue; // 합동 영상: 촬영 결과에 달림
      expect(out).not.toBe('done');
      confirm(s);
      expect(missionOutlook(s, s.studio!, R)).toBe(out);
      toNight(s, 4);
      expect([seed, id, s.studio!.mission!.selected, weeklyProgress(s.studio!).reached]).toEqual([seed, id, s.studio!.mission!.selected, out === 'will']);
      expect(missionOutlook(s, s.studio!, R)).toBe(out === 'will' ? 'done' : 'short');
      said[out as 'will' | 'short']++;
    }
    expect(said.will).toBeGreaterThan(0);
    expect(said.short).toBeGreaterThan(0);
  });

  it('저장을 바꾸지 않고, 비운 날은 없는 것으로 본다', () => {
    const s = monday(3);
    openMonday(s);
    const before = JSON.stringify(s), w = draft(s, R);
    expect(['will', 'short', undefined]).toContain(missionOutlook(s, w, R));
    expect(JSON.stringify(s)).toBe(before);
    expect(blockView(s, w, R, 1).empty).toBeGreaterThan(0);
  });

  it('첫 월요일 말풍선은 이번 주 목표 이름부터 말한다', () => {
    const s = monday(3);
    openMonday(s);
    const c = lightsCoach(s)!;
    expect(c.area).toBe('.wkv-side');
    expect(c.text).toMatch(/^이번 주 목표는 \[\[.+(이에요|예요)\]\]\. \[\[월요일\]\]부터/);
    expect(c.text).not.toContain('{');
  });
});
