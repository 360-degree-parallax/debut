import {expect,it} from 'vitest';
import {missions,reached,drawMissions,drawStory} from '../src/core/weekly-missions';
import type {StudioState} from '../src/core/studio';
import {taskDef} from '../src/core/tasks';
import hand from '../data/hand.json';

const ids = missions.map(m=>m.id);
const all = {week:2,seed:123,feasible:new Set(ids)};
function log(...rows:string[]):StudioState {
  return {week:2,goal:0,calendar:{},day:14,jobs:[],routes:[],duties:{},archive:[],
    receipts:rows.map((row,i)=>{
      const [task,approach,member,day='14',note='']=row.split('/');
      return {id:String(i),task:task!,approach,members:member?[member]:[],day:Number(day),note,
        minutes:120,title:'',grade:'success',parallel:{}};
    })};
}
const done=(id:string,...rows:string[])=>reached(missions.find(m=>m.id===id)!,log(...rows));
it('일곱 분야에 네 개씩, 실제 업무와 방식만 참조한다',()=>{
  expect(new Set(ids).size).toBe(28);
  const categories=new Set(missions.map(m=>m.category));
  expect(categories.size).toBe(7);
  for(const c of categories) expect(missions.filter(m=>m.category===c)).toHaveLength(4);
  for(const m of missions){
    expect(reached(m,log())).toBe(false);
    if(!m.task) continue;
    const def=taskDef(m.task)!;
    expect(def,m.id).toBeDefined();
    if(m.approach) expect(def.approaches.map(a=>a.id)).toContain(m.approach);
    if(hand.chance.find(x=>x.task===m.task)?.when?.includes('debuted')) expect(m.gate).toContain('데뷔 후');
    const row=m.task+'/'+(m.approach??def.approaches[0]!.id);
    expect(done(m.id,row+'/T01/14',row+'/T02/15'),m.id).toBe(true);
    expect(done(m.id,row+'/T01/13')).toBe(false);
    if(m.approach)expect(done(m.id,m.task+'/other/T01',m.task+'/other/T02')).toBe(false);
  }
});
it('기존 네 판정과 중복 인원·날짜·순서',()=>{
  const group='practice_group/routine', v='train_solo/vocal/';
  expect(done('group-video',group+'//14/준희가 잘린 영상')).toBe(false);
  expect(done('group-video',group+'//14/네 명 합동 촬영 완료')).toBe(true);
  expect(done('field','care_talk')).toBe(false);
  expect(done('field','field_escort')).toBe(true);
  expect(done('rest','rest_dorm','rest_dorm///15')).toBe(true);
  expect(done('rest','rest_dorm','rest_dorm')).toBe(false);
  expect(done('song',group,v+'T01',v+'T02')).toBe(false);
  expect(done('song',v+'T01',v+'T02',group)).toBe(true);
  expect(done('listen','care_talk/listen/T01','care_talk/listen/T01')).toBe(false);
  expect(done('practice',group,group)).toBe(false);
});
it('첫 주 제외, 둘째 주 고정, 세 번째 주부터 가능한 분야를 섞고 저장한 순서를 유지',()=>{
  expect(drawMissions({...all,week:0}).ids).toEqual([]);
  expect(drawMissions({...all,week:1}).ids).toEqual(['group-video','field','rest','song']);
  const saved=drawMissions(all);
  expect(drawMissions(all)).toEqual(saved);
  expect(drawMissions({...all,feasible:new Set()},JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  expect(drawMissions({...all,week:3,feasible:new Set()},saved).ids).toEqual([]);
  const few=new Set(['rap','vocal','dance']);
  expect(new Set(drawMissions({...all,feasible:few}).ids)).toEqual(few);
});
it('같은 분야 쏠림을 막고 필요에 맞는 후보 확률을 높인다',()=>{
  const ever = new Set<string>();
  let rest=0,fee=0;
  for(let seed=0;seed<500;seed++){
    const {ids}=drawMissions({...all,seed});
    expect(new Set(ids.map(id=>missions.find(m=>m.id===id)?.category)).size).toBe(4);
    ids.forEach(id=>ever.add(id));
    const urgent=drawMissions({...all,seed,tired:true,cashShort:true}).ids;
    rest+=Number(urgent.includes('rest'))-Number(ids.includes('rest'));
    fee+=Number(urgent.includes('fee'))-Number(ids.includes('fee'));
  }
  expect(ever.size).toBe(28);
  expect(rest).toBeGreaterThan(0);
  expect(fee).toBeGreaterThan(0);
});
it('후속 우선, 읽은 사건과 근거 없는 사건은 제외',()=>{
  const events=[{id:'a',lead:'T01',eligible:true},{id:'b',lead:'T02',eligible:true,followUp:true},{id:'c',lead:'T03',eligible:false}];
  const pick=(...seen:string[])=>drawStory('1/2/slot',events,new Set(seen),new Map(),'T02')?.id;
  expect(pick()).toBe('b');
  expect(pick('b')).toBe('a');
  expect(pick('a','b')).toBeUndefined();
});
