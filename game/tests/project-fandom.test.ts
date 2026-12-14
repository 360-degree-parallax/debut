import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { completeAssignment, currentField } from '../src/core/personal-settlement';
import { hotView, pulseView, ensureFeed } from '../src/core/feed';
import { serialize, deserialize } from '../src/core/save';
import { openWeek, startWeek, continueWeek } from '../src/core/week';
import copy from '../data/project-fandom.json';

const jobs = ['advert','acting','editing','lyrics','music'] as const;
const ids = ['T01','T02','T03','T20'];
function setup(month = 1, peer = 50) {
  const s = newGame(9,ids,R,F);
  s.calendar = { day0Weekday:0, comebacks:[] };
  s.company.debutDay = 0;
  s.day = month * 28 + 2;
  s.processed.push('personal:book:'+month+':T01','personal:date:'+month+':3');
  const a = ensureActivity(s,R)!;
  for (const id of ids) a.pub[id] = a.core[id] = id === 'T01' ? 60 : peer;
  s.members.find(m=>m.id==='T01')!.skills[currentField(s)!.skill] = 60;
  s.group.popularity = s.group.fandom = s.group.opinion = 40;
  return s;
}
function release(s:ReturnType<typeof setup>, index=0) {
  completeAssignment(s);
  s.day += [2,5,3,6,7][index]!;
  completeAssignment(s);
  s.day++;
}
for (const [index,job] of jobs.entries()) {
  it(job+' · 해당 실력 59와 60에서 흥행 및 후속 반응이 갈린다',()=>{
    const s = setup(index+1);
    const skill = (['allure','stage','comm','rap','vocal'] as const)[index]!;
    expect(currentField(s)!.skill).toBe(skill);
    s.members.find(m=>m.id==='T01')!.skills[skill] = 59;
    release(s,index);
    completeAssignment(s);
    expect(s.processed.some(k=>k.startsWith('personal:fandom:'))).toBe(false);
    expect(s.group.popularity).toBe(40);
  });
  for(const route of ['team','solo','split'] as const) {
    it(job+' '+route+' · 공개 다음 날 저장 복원과 중복 방지',()=>{
      const s = setup(index+1,route==='team'?52:51);
      if(route==='split') s.processed.push('published:personal:release:'+ (s.day-20) +':acting:T01:solid');
      release(s,index);
      expect(s.group.popularity).toBe(40);
      const core = s.activity!.core.T01!;
      const back = deserialize(serialize(s));
      completeAssignment(back);
      expect(back.group.popularity).toBeGreaterThan(40);
      expect(back.group.fandom>40).toBe(route==='team');
      expect(back.group.opinion).toBe(route==='split'?38:40);
      expect(back.activity!.core.T01).toBeCloseTo(core+{team:0,solo:2,split:1}[route]);
      const again = deserialize(serialize(back));
      completeAssignment(again);
      expect(again.group).toEqual(back.group);
      expect(again.activity!.core).toEqual(back.activity!.core);
      const name = s.members.find(m=>m.id==='T01')!.name;
      const row = copy[job][route];
      const fill = (t:string)=>t.replaceAll('{이름}',name);
      expect(pulseView(again,R).filter(p=>p.text===fill(row.text))).toHaveLength(1);
      expect(hotView(again,R).find(h=>h.title===fill(row.buzz))?.tag)
        .toBe({team:'응원',solo:'정보',split:'비판'}[route]);
    });
  }
}
it.each(['other','expired','unpublished'])('다른 멤버 공개·기간 초과·미공개는 연속 노출에서 제외 · %s',kind=>{
  const s = setup(3);
  if(kind==='other') s.processed.push('published:personal:release:68:advert:T01:hit','published:personal:release:75:music:T02:solid');
  if(kind==='expired') s.processed.push('published:personal:release:52:advert:T01:hit');
  if(kind==='unpublished') s.processed.push('personal:release:67:advert:T01:hit');
  release(s,2);
  completeAssignment(s);
  expect(s.group.opinion).toBe(40);
  expect(s.processed.some(k=>k.endsWith(':T01:solo'))).toBe(true);
});
it('팬 계정이 쉬는 날 · BUZZ 유지와 코어 상한',()=>{
  const s = setup();
  release(s);
  s.activity!.core.T01 = 99;
  ensureFeed(s,R).fans.find(f=>f.id==='fan_light')!.stage='away';
  completeAssignment(s);
  expect(s.activity!.core.T01).toBe(100);
  expect(pulseView(s,R)).toHaveLength(1);
  expect(hotView(s,R)).toHaveLength(2);
});
it('공백기 한 주에 실제 광고 공개와 다음 날 팬 반응을 한 번씩 처리',()=>{
  const s = setup(1,40);
  s.day = 28;
  s.mode = 'offseason';
  s.members.find(m=>m.id==='T01')!.skills.allure = 85;
  const quiet = {...R,offseason:{...R.offseason,incidents:{...R.offseason.incidents,rateScale:0}}};
  openWeek(s,quiet,F);
  startWeek(s,quiet,true);
  continueWeek(s,quiet,F);
  expect(s.processed.filter(k=>k.startsWith('published:personal:fandom:')))
    .toEqual(['published:personal:fandom:33:advert:T01:solo']);
});
