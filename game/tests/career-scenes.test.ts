import {it,expect} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {draft,routine} from '../src/core/studio';
import {duoDays,nightDays,unlocked} from '../src/core/career-scenes';
import {planDuo,sceneById} from '../src/core/duo';
import {catalog,candidates,selectWeekStory,openWeekStory,answerStory,weekStory} from '../src/core/studio-events';
import {openWeek,startWeek,continueWeek,addSlot} from '../src/core/week';
import {serialize,deserialize} from '../src/core/save';
import {modeOn} from '../src/core/calendar';

const rules={...R,offseason:{...R.offseason,incidents:{...R.offseason.incidents,rateScale:0}}};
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
function runWeek(s:ReturnType<typeof first>,offset:number,walk=false){
  s.day=s.company.debutDay!+offset;s.mode='offseason';
  for(const m of s.members)m.state.stamina=95;
  openWeek(s,rules,F);
  if(walk)expect(addSlot(s,'s_walk',['T01'],rules)).toBeNull();
  expect(startWeek(s,rules,true)).toBeNull();
  continueWeek(s,rules,F);
  expect(s.week?.phase).toBe('summary');
}
it('주간 결산에서 열기·답변·저장 후 같은 참여자 재회. 영수증과 난수는 보존한다',()=>{
  const s=first();runWeek(s,50);
  const before=serialize(s),e=selectWeekStory(s)!;
  expect(e.id).toBe('W16');expect(serialize(s)).toBe(before);
  expect(openWeekStory(s,e.id,'stale')).toBeUndefined();
  expect(openWeekStory(s,e.id,e.source)).toEqual(e);
  expect(openWeekStory(s,e.id,e.source)).toBeUndefined();
  expect(answerStory(s,e.id,e.source,1)).toBe(true);
  expect(answerStory(s,e.id,e.source,0)).toBe(false);
  const restored=deserialize(serialize(s));
  expect(weekStory(restored)?.answer).toBe(1);
  runWeek(restored,57);
  expect(selectWeekStory(restored)?.body).toBe(e.options![1]!.later);
  expect(restored.studio!.receipts).toHaveLength(0);
  runWeek(restored,78);
  expect(selectWeekStory(restored)?.parent).not.toBe('W16');
});
it('공백기 산책이 실제 완료돼야 면담이 열리고 결원이면 숙소 공통편을 보류한다',()=>{
  const s=first();runWeek(s,176,true);
  expect(s.week!.slots[0]!.status).toBe('done');
  s.week!.slots[0]!.grade='fail';
  expect(selectWeekStory(s)?.id).not.toBe('W06');
  s.week!.slots[0]!.grade='success';
  expect(selectWeekStory(s)?.id).toBe('W06');
  s.week!.slots[0]!.status='cancelled';
  expect(selectWeekStory(s)?.id).not.toBe('W06');
  const a=first();runWeek(a,50);a.members.pop();
  expect(selectWeekStory(a)).toBeUndefined();
});
it('태05와 도07은 같은 날 같은 사건으로 기록하고 공백기 재진입 시 중복하지 않는다',()=>{
  const s=first();s.duo=[{id:'태04',day:281,event:'old',gains:[]}];
  runWeek(s,204);
  const pair=s.duo!.filter(x=>['태05','도07'].includes(x.id));
  expect(pair.map(x=>x.id)).toEqual(['태05','도07']);
  expect(pair[0]!.event).toBe(pair[1]!.event);
  const next=deserialize(serialize(s));runWeek(next,211);
  expect(next.duo!.filter(x=>x.id==='도07')).toHaveLength(1);
});
it('신생 회사 672일 달력에서 활동 업무와 공백기 루틴으로 24편 모두 도달한다',()=>{
  const s=first(),cal=s.calendar!;
  cal.comebacks=[0,135,270,405,540,675].map(n=>83+n);
  const jobs=[routine(),{...routine(),task:'field_shoot'},{...routine(),task:'rest_out'}];
  for(let d=84;d<755;){
    s.day=d;s.mode=modeOn(d,cal,R);
    if(s.mode==='offseason'){
      runWeek(s,d-83);
      d=s.day;
    }else{
      s.week=null;
      const hit=planDuo(s,jobs,R);
      if(hit)(s.duo??=[]).push({day:d,id:hit.scene.id,event:'active/'+d,gains:[]});
      d++;
    }
  }
  expect(s.duo!.map(x=>x.id).sort()).toEqual(Object.keys(duoDays).sort());
  for(const x of s.duo!){
    expect(x.day-83).toBeGreaterThanOrEqual(duoDays[x.id]!);
    const prev=sceneById(x.id).after;
    if(prev)expect(s.duo!.find(p=>p.id===prev)!.day).toBeLessThanOrEqual(x.day);
  }
});
