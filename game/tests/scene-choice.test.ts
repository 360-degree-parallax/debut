import { describe, expect, test } from 'vitest';
import { act, newTestGame } from '../src/game';
import { forceIncident, incidentDef } from '../src/core/incidents';
import { choiceInfo, liveEffects } from '../src/ui/scene-choice';
import { deserialize, serialize } from '../src/core/save';

// #221 사건 선택지: 이미 끝(0 · 100)에 닿은 값은 ↑ · ↓로 보이지 않아야 하고, 답은 한 번만 지급된다.
describe('사건 장면 선택지 실제 변화', () => {
  const open = () => {
    const s = newTestGame(1);
    const m = s.members[0]!;
    const inc = forceIncident(s, 'live_mistake_vocal', [m.id])!;
    const opt = (id: string) => incidentDef(inc.id)!.options.find((o) => o.id === id)!;
    return { s, m, inc, opt };
  };
  test('보통 값이면 정의된 방향 그대로', () => {
    const { s, inc, opt } = open();
    expect(choiceInfo(liveEffects(s, opt('cover').effects, inc.members), '', '', null)).toBe('멘탈 ↑  ·  신뢰도 ↑  ·  여론 ↓');
  });
  test('멤버 관계의 공개 이름만 쓰고 회사 신임과 구분한다', () => {
    expect(choiceInfo({'m.chemi':2,'m.rapport':1,'all.guard':-1}, '', '', null))
      .toBe('호감도 ↑  ·  신뢰도 ↑  ·  전원 경계심 ↓');
    expect(choiceInfo({'co.trust':1,'group.popularity':2,'co.balance':-1}, '', '', null))
      .toBe('신임 ↑  ·  인지도 ↑  ·  자금 ↓');
  });
  test('숨김 축은 읽거나 표시하지 않고 상한으로 오인하지 않는다', () => {
    const { s, m } = open();
    Object.defineProperty(s.rel, 'loyal', { get: () => { throw Error('read hidden effect'); } });
    const effects = {
      'me.conscience':1,'m.loyal':1,'all.loyal':1,'pair.crack':-1,'opair.battle':1,
      'team.combi':1,'pair.chemi':1,'other.rapport':1,'me.trust':1,'m.guard.extra':1,
    };
    expect(liveEffects(s, effects, [m.id])).toEqual(effects);
    expect(choiceInfo(effects, '', '', null)).toBe('');
  });
  test('상한에 닿은 값은 ↑에서 빠짐', () => {
    const { s, m, inc, opt } = open();
    m.state.mental = 100; s.rel.mgr[m.id]!.rapport = 100;
    expect(choiceInfo(liveEffects(s, opt('cover').effects, inc.members), '', '', null)).toBe('여론 ↓');
  });
  test('바닥에 닿은 값은 ↓에서 빠짐', () => {
    const { s, m, inc, opt } = open();
    m.state.stamina = 0; m.state.mental = 0;
    expect(Object.keys(liveEffects(s, opt('practice').effects, inc.members)!)).toEqual(['m.grow@vocal']);
  });
  test('상한에서 고르면 실제로도 안 오르고, 다시 답해도 두 번 지급되지 않음', () => {
    const { s, m, inc } = open();
    m.state.mental = 100; s.rel.mgr[m.id]!.rapport = 100;
    act.choose(s, inc.uid, 'cover');
    expect(m.state.mental).toBe(100);
    expect(s.rel.mgr[m.id]!.rapport).toBe(100);
    const n = s.results.length, mental = m.state.mental, opinion = s.group.opinion;
    act.choose(s, inc.uid, 'cover');
    expect([s.results.length, m.state.mental, s.group.opinion]).toEqual([n, mental, opinion]);
  });
  test('저장 → 불러오기 뒤 같은 사건에 다시 답해도 지급 없음', () => {
    const { s, m, inc } = open();
    act.choose(s, inc.uid, 'cover');
    const back = deserialize(serialize(s));
    const bm = back.members.find((x) => x.id === m.id)!;
    const was = [bm.state.mental, back.rel.mgr[m.id]!.rapport, back.group.opinion, back.results.length];
    act.choose(back, inc.uid, 'cover');
    expect([bm.state.mental, back.rel.mgr[m.id]!.rapport, back.group.opinion, back.results.length]).toEqual(was);
  });
});
