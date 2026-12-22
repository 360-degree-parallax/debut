import {describe,it,expect} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import type {GameState,TaskOrder} from '../src/core/model';
import {newGame} from '../src/core/setup';
import {serialize,deserialize} from '../src/core/save';
import {recordAfterBroadcast,dailyAfter,readAfter,chooseAfter,latestBroadcast} from '../src/core/after-broadcast';
import copy from '../data/after-broadcast.json';
import activity from '../data/activity.json';

const state=()=>{
 const s=newGame(125,['T01','T02','T03','T20'],R,F);
 s.day=98;s.minute=1180;
 s.opening={...s.opening,flow:'fixed4'} as GameState['opening'];
 s.group.popularity=0;
 return s;
};
function finish(s:GameState,task:string,members:string[]=[]){
 recordAfterBroadcast(s,R,{task,members,approach:'quick',uid:'demo-'+s.day} as TaskOrder);
}
function show(s:GameState,task:string,index=0,members:string[]=[]){
 const am={task,members,approach:'quick',time:'08:30',label:'라디오 생방',show:task==='act_variety'?undefined:activity.shows[index]!.id};
 s.activity={...s.activity,sched:{[s.day]:{am}}} as GameState['activity'];
 finish(s,task,members);
}
describe('현장과 생활 기록',()=>{
 for(const [index,task] of ['care_dinner','fan_meeting','rest_out'].entries()){
   it(task+' 네 단계는 실제 열람한 이전 단계에만 이어진다',()=>{
     const s=state();
     s.albumShelf=[{name:'첫 음반',day:50}] as GameState['albumShelf'];
     for(const [i,pop] of [0,40,60,80].entries()){
       s.group.popularity=pop;
       finish(s,task);
       expect(dailyAfter(s)?.lines).toEqual([[copy.low,copy.midAgain,copy.highAgain,copy.topAgain][i]![index]]);
       readAfter(s);
       s.day+=13;
       finish(s,task);
       expect(dailyAfter(s)).toBeUndefined();
       s.day++;
     }
   });
 }
 it('읽지 않은 질문과 미발매 음원은 회수하지 않는다',()=>{
   const s=state();
   finish(s,'rest_out');expect(dailyAfter(s)).toBeUndefined();
   s.group.popularity=60;finish(s,'care_dinner');
   s.day+=7;s.group.popularity=80;finish(s,'care_dinner');
   expect(dailyAfter(s)?.lines[0]).toBe(copy.top[0]);
   readAfter(s);s.day+=7;s.group.popularity=40;finish(s,'care_dinner');
   expect(dailyAfter(s)).toBeUndefined();
 });
 it('같은 저인지도 장소는 14일 뒤 한 번만 달라진다',()=>{
   const s=state();
   finish(s,'care_dinner');readAfter(s);
   s.day+=13;finish(s,'care_dinner');expect(dailyAfter(s)).toBeUndefined();
   s.day++;finish(s,'care_dinner');expect(dailyAfter(s)?.lines[0]).toBe(copy.lowAgain[0]);
   readAfter(s);s.day+=14;finish(s,'care_dinner');expect(dailyAfter(s)).toBeUndefined();
 });
 it('독립 장면은 같은 프로그램 재방문을 구별한다',()=>{
   const s=state();
   finish(s,'act_live');expect(dailyAfter(s)).toBeUndefined();
   show(s,'act_live');expect(dailyAfter(s)?.kind).toBe('live');readAfter(s);
   s.day+=2;show(s,'act_live');expect(dailyAfter(s)).toBeUndefined();
   s.day+=26;show(s,'act_live',1);expect(dailyAfter(s)).toBeUndefined();
   s.day+=7;show(s,'act_live');expect(dailyAfter(s)?.kind).toBe('revisit');readAfter(s);
   s.day+=28;show(s,'act_live');expect(dailyAfter(s)?.kind).toBe('return');
 });
 it('열람한 날부터 14일, 방송끼리는 28일을 비우고 미열람은 밀어내지 않는다',()=>{
   const s=state();
   show(s,'act_live');readAfter(s);
   s.day+=13;finish(s,'care_dinner');expect(dailyAfter(s)).toBeUndefined();
   s.day++;expect(dailyAfter(s)).toBeUndefined();
   finish(s,'care_dinner');expect(dailyAfter(s)?.kind).toBe('shop');
   s.day+=13;show(s,'act_prerec');expect(dailyAfter(s)).toBeUndefined();
   s.day++;show(s,'act_live');show(s,'act_prerec');
   expect(dailyAfter(s)?.kind).toBe('prerec');
   show(s,'act_variety',0,['T20']);expect(dailyAfter(s)?.kind).toBe('radio');
   readAfter(s);
   s.day+=14;finish(s,'care_dinner');readAfter(s);
   s.day+=13;show(s,'act_prerec');expect(dailyAfter(s)).toBeUndefined();
   s.day++;show(s,'act_prerec');expect(dailyAfter(s)?.kind).toBe('prerec');
 });
 it('라디오는 실제 출연자를 확인한다',()=>{
   const s=state();
   show(s,'act_variety',0,['T03']);expect(latestBroadcast(s)).toBeUndefined();
   expect(s.afterBroadcast?.dohaRadioDay).toBe(s.day);
   s.day++;show(s,'act_variety',0,['T20']);
   expect(dailyAfter(s)?.kind).toBe('radio');expect(latestBroadcast(s)?.kind).toBe('radio');
 });
 it('사전 녹화 인사는 한 번만 정산하며 구버전도 읽힌다',()=>{
   let s=state();
   const old=deserialize(JSON.stringify({...s,version:22}));
   expect(old.afterBroadcast).toBeUndefined();
   show(s,'act_prerec');chooseAfter(s,1);expect(s.afterBroadcast?.greetingAt).toBeUndefined();
   readAfter(s);chooseAfter(s,0);s=deserialize(serialize(s));chooseAfter(s,1);
   expect(dailyAfter(s)?.choice).toBe(0);
   expect(s.afterBroadcast?.greetingAt).toBe(s.day*1440+s.minute);
 });
});
