import {it,expect} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {draft,routine} from '../src/core/studio';
import {duoDays,nightDays,unlocked} from '../src/core/career-scenes';
import {attachDuo,planDuo,sceneById} from '../src/core/duo';
import {catalog,candidates} from '../src/core/studio-events';
import {serialize,deserialize} from '../src/core/save';
import {modeOn} from '../src/core/calendar';

function first(debut=83){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.firstWeek08={personal:[]};s.calendar={comebacks:[],day0Weekday:0};
  s.day=debut+1;s.studio=draft(s,R);s.company.debutDay=debut;
  s.checkpoint.done=true;
  return s;
}
it('실제 데뷔가 28일 늦어져도 41편의 첫날과 앞날 구분',()=>{
  const s=first(111);
  expect(Object.keys(duoDays)).toHaveLength(24);
  expect(Object.keys(nightDays)).toHaveLength(17);
  for(const offset of Object.values({...duoDays,...nightDays})){
    expect(unlocked(s,offset,110+offset)).toBe(false);
    expect(unlocked(s,offset,111+offset)).toBe(true);
    expect(unlocked(s,offset,111+672)).toBe(false);
  }
});
it('데뷔 전에는 이동 원고를 추첨하지 않고 데뷔 후에도 먼저 본 원고는 생략한다',()=>{
  const s=first();s.company.debutDay=null;
  const shoot={...routine(),task:'field_shoot'};
  for(let d=7;d<112;d++){
    s.day=d;
    const scene=planDuo(s,[routine(),shoot],R)?.scene;
    if(scene)expect(duoDays[scene.id]).toBeUndefined();
  }
  s.company.debutDay=111;s.day=119;
  expect(planDuo(s,[shoot],R)?.scene.id).toBe('승08');
  s.duo=[{id:'승08',event:'legacy',gains:[],day:10}];
  expect(planDuo(deserialize(serialize(s)),[shoot],R)).toBeUndefined();
});
for(const [id,offset] of Object.entries(nightDays))it(id+' 실제 업무와 경과일을 함께 확인',()=>{
  const s=first(),w=s.studio!,def=catalog.find(x=>x.id===id)!;
  s.phase='night';
  for(const elapsed of [offset-1,offset]){
    s.day=w.day=w.started=83+elapsed;w.week=Math.floor(s.day/7);
    w.receipts=[{id:'r',task:def.tasks[0]!,day:s.day,approach:def.approach,members:['T01'],
      title:'',parallel:{},grade:'success',minutes:60,note:''}];
    expect(candidates(s,R).some(x=>x.id===id)).toBe(elapsed===offset);
    w.receipts[0]!.grade='fail';
    expect(candidates(s,R).some(x=>x.id===id)).toBe(false);
  }
});
// PR #237: 공백기도 하루 모드다. 두 사람 원고는 그날 업무에 붙는 같은 길(attachDuo)로 기록한다.
it('공백기 하루 업무에서도 태05와 도07을 같은 사건으로 기록하고 다시 고르지 않는다',()=>{
  const s=first();s.duo=[{id:'태04',day:281,event:'old',gains:[]}];
  s.day=83+duoDays['태05']!;s.mode=modeOn(s.day,s.calendar!,R);
  expect(s.mode).toBe('offseason');
  for(const m of s.members)m.state.stamina=95;
  s.studio!.duo={id:'태05',day:s.day,uid:'u1'};
  const ev={id:'d'+s.day+':practice_group.routine::1',kind:'practice_group',day:s.day,minute:600,deltas:[],contacts:[],memories:[]};
  attachDuo(s,'u1',ev,R);
  const pair=s.duo!.filter(x=>['태05','도07'].includes(x.id));
  expect(pair.map(x=>x.id)).toEqual(['태05','도07']);
  expect(pair[0]!.event).toBe(pair[1]!.event);
  const next=deserialize(serialize(s));next.day+=7;
  const jobs=[routine(),{...routine(),task:'field_shoot'},{...routine(),task:'rest_out'}];
  expect(['태05','도07']).not.toContain(planDuo(next,jobs,R)?.scene.id);
});
it('신생 회사 672일 달력에서 활동기·공백기 하루 업무로 24편 모두 도달한다',()=>{
  const s=first(),cal=s.calendar!;
  cal.comebacks=[0,135,270,405,540,675].map(n=>83+n);
  const jobs=[routine(),{...routine(),task:'field_shoot'},{...routine(),task:'rest_out'}];
  for(let d=84;d<755;){
    s.day=d;s.mode=modeOn(d,cal,R);
    // 공백기도 활동기와 같은 하루 업무로 고른다(PR #237)
    const hit=planDuo(s,jobs,R);
    if(hit)(s.duo??=[]).push({day:d,id:hit.scene.id,event:s.mode+'/'+d,gains:[]});
    d++;
  }
  expect(s.duo!.map(x=>x.id).sort()).toEqual(Object.keys(duoDays).sort());
  for(const x of s.duo!){
    expect(x.day-83).toBeGreaterThanOrEqual(duoDays[x.id]!);
    const prev=sceneById(x.id).after;
    if(prev)expect(s.duo!.find(p=>p.id===prev)!.day).toBeLessThanOrEqual(x.day);
  }
});
