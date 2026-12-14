import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { firstJoint } from '../src/core/studio';
import { HT, pickLabel } from '../src/ui/home-view';
import { checkStartName, submitOnEnter } from '../src/ui/start-form';
import T from '../data/start-ui.json';

describe('첫 출근', () => {
  it('저장할 이름 기준으로 길이를 표시하고 링크와 기호를 구별한다', () => {
    expect(checkStartName('   ', R).name).toBe('');
    expect(checkStartName(' 한   결 ', R)).toMatchObject({name:'한 결', length:3});
    expect(checkStartName('가'.repeat(12), R).name).toHaveLength(12);
    expect(checkStartName('가'.repeat(13), R).name).toBe('');
    expect(checkStartName('가'.repeat(11)+'😀', R).name).toBe('');
    expect(checkStartName('www.test', R).error).toBe(T.link);
    expect(checkStartName('<이름>', R).error).not.toBe(T.link);
  });
  it('조합 중이거나 반복한 Enter로 제출하지 않는다', () => {
    const key = (opts: Partial<KeyboardEvent>) => submitOnEnter({key:'Enter', ...opts} as KeyboardEvent);
    expect(key({})).toBe(true);
    expect(key({isComposing:true})).toBe(false);
    expect(key({keyCode:229})).toBe(false);
    expect(key({repeat:true})).toBe(false);
  });
  it('첫날 빈 편성표에만 합동 연습을 안내한다', () => {
    const s = newStoryGame(3);
    act.nameCompany(s,'일신기획'); act.prologue(s,'한결','f','nerve');
    act.t4.next(s); act.t4.done(s,false); act.t4.nameGroup(s,'온새미'); act.t4.done(s,false);
    expect(pickLabel(s,R,[])).toBe(HT.sched.firstJoint);
    expect(pickLabel(s,R,[firstJoint(s,R)!.job])).toBe(HT.sched.pick);
    s.day = 1;
    expect(pickLabel(s,R,[])).toBe(HT.sched.pick);
  });
});
