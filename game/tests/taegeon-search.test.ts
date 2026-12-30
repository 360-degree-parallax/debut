import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { forceIncident, chooseIncident, incidentFor, expireIncidents } from '../src/core/incidents';
import { searchAnswer, searchDue } from '../src/core/taegeon-search';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/core/setup';

const team = () => newGame(2, ['T01','T02','T03','T20'], R, F);
it.each(['phone','together','leave'])('어제 라이브 %s', choice => {
  const s = team();
  expect(s.members.find(m=>m.id==='T02')?.name).toBe('진태건');
  const inc = forceIncident(s,'act_fan_obsess',['T02'])!;
  expect(incidentFor(inc)?.title).toBe('어제 라이브');
  const pick = () => chooseIncident(s,inc.uid,choice,new Rng(1),R);
  expect(pick()?.option.label).toBe(searchAnswer(choice)?.label);
  expect(pick()).toBeNull();
  expect(searchDue(s)).toBeUndefined();
  const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
  loaded.day += choice === 'together' ? 3 : 2;
  loaded.phase = 'night';
  expect(searchDue(loaded)).toEqual(searchAnswer(choice)?.later);
  loaded.taeFollow!.seen = true;
  loaded.day++;
  expect(searchDue(loaded)).toBeUndefined();
});
it('다른 멤버와 시간 만료에는 후속을 예약하지 않는다', () => {
  const s = team();
  expect(forceIncident(s,'act_fan_obsess',['T01'])?.taeSearch).toBeUndefined();
  const t = team();
  forceIncident(t,'act_fan_obsess',['T02']);
  expect(expireIncidents(t,new Rng(1),R,true)).toHaveLength(1);
  expect(t.taeFollow).toBeUndefined();
});
