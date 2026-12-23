import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {serialize,deserialize} from '../src/core/save';
import {pairKey} from '../src/core/model';
import {buildMonthReport,closeNotebook} from '../src/core/notebook';
import {castingEncounter,confirmCasting,contractKey,recordRequest,interveneCasting} from '../src/core/project-casting';
import scenes from '../data/casting-pairs.json';
import choices from '../data/casting-interventions.json';

const jobs:Record<string,string>={T01:'advert',T02:'editing',T03:'lyrics',T20:'acting'};
function setup(key:string,extra:boolean) {
  const [a,b]=key.split(':') as [string,string];
  const s=newGame(9,Object.keys(jobs),R,F);
  s.company.debutDay=0;
  s.day=55;
  const job=jobs[b]!;
  s.processed.push(contractKey(1)+a);
  recordRequest(s,2,job,a);
  buildMonthReport(s,R,[]);
  expect(confirmCasting(s,2,job,a,extra?10:3,R,extra)).toBe(true);
  return {s,a,b};
}

it('모든 배정 방향에 서로 다른 선택과 대사가 세 개씩 있다',()=>{
  expect(Object.keys(choices).sort()).toEqual(Object.keys(scenes).sort());
  for(const options of Object.values(choices)){
    expect(options).toHaveLength(3);
    expect(new Set(options.map(o=>o.id)).size).toBe(3);
    expect(new Set(options.map(o=>o.label)).size).toBe(3);
    for(const o of options) expect(o.lines.length).toBeGreaterThan(1);
  }
});
for(const [key,options] of Object.entries(choices)){
  it.each(options.map((o,i)=>[o.id,i===1] as const))(key+' · %s 관계 반영과 재선택 차단',(id,extra)=>{
    const {s,a,b}=setup(key,extra);
    const pair=s.rel.pairs[pairKey(a,b)]!;
    const before={...pair};
    const trust=[a,b].map(m=>s.rel.mgr[m]!.rapport);
    const balance=s.company.balance;
    expect(interveneCasting(s,2,extra,id)).toBe(true);
    expect(pair.combi-before.combi).toBe(id==='bridge'?1:0);
    expect(pair.crack-before.crack).toBe(id==='bridge'?-1:id==='cold'?1:0);
    expect(pair.battle-before.battle).toBe(id==='rival'?2:0);
    for(const [i,m] of [a,b].entries()){
      const change=s.rel.mgr[m]!.rapport-trust[i]!;
      if(id===(i===0?'lead':'peer')) expect(change).toBeGreaterThan(0);
      else expect(change).toBe(0);
    }
    expect(s.company.balance).toBe(balance);
    const loaded=deserialize(serialize(s));
    expect(castingEncounter(loaded,2,extra)?.chosen).toEqual(options.find(o=>o.id===id));
    const saved=serialize(loaded);
    for(const o of options) expect(interveneCasting(loaded,2,extra,o.id)).toBe(false);
    expect(serialize(loaded)).toBe(saved);
  });
}
it('미선택 마감은 방관 선택이 아니며 다른 계약과 없는 선택지는 무효',()=>{
  const {s}=setup('T02:T20',false);
  expect(interveneCasting(s,2,true,'peer')).toBe(false);
  expect(interveneCasting(s,2,false,'cold')).toBe(false);
  expect(interveneCasting(s,1,false,'peer')).toBe(false);
  closeNotebook(s,R);
  s.day=2*R.idol.monthDays+3-1; // DEC-220: 섭외가 POST로 옮겨 보고를 덮은 뒤에도 참여일 전날까지 고를 수 있고, 참여일부터는 안 됨
  expect(interveneCasting(s,2,false,'peer')).toBe(false);
  expect(castingEncounter(s,2)?.chosen).toBeUndefined();
});
