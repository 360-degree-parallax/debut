import {it,expect} from 'vitest';
import {act,F,R} from '../src/game';
import {newGame} from '../src/core/setup';
import {advance} from '../src/core/day';
import {openEight} from '../src/core/incidents';
import {publishEight} from '../src/core/feed';
import {fieldAt,follow8,newsPitch,takeAfter,trainingOrders} from '../src/core/free-eight';
import {sets,cuts} from '../src/core/free-eight-copy';
import type {TaskOrder,GameState} from '../src/core/model';
const ids=['T01','T02','T03','T20'];
function setup(day=42){
 const s=newGame(521,ids,R,F);
 s.firstWeek08={...s.firstWeek08,free:true} as GameState['firstWeek08'];
 s.day=day;s.minute=540;s.phase='running';
 s.running={order:{uid:'a',task:'train_team4',approach:'dance',members:ids},startedAt:540,endsAt:720};
 return s;
}
it.each(ids)('연습 직전과 복귀 · %s',who=>{
 const s=setup(14),o=s.running!.order;
 s.members.find(m=>m.id===who)!.state.stamina=12;
 advance(s,1,R);
 const i=s.incidents.at(-1)!;
 expect(i.members).toEqual([who]);
 expect(act.choose(s,i.uid,'rest')).toBeTruthy();
 expect(act.choose(s,i.uid,'rest')).toBeNull();
 const loaded=JSON.parse(JSON.stringify(s));
 expect(trainingOrders(loaded,o,[o]).flatMap(a=>a.members)).not.toContain(who);
 expect(fieldAt(loaded)).toBe(Infinity);
 loaded.day++;
 expect(follow8(loaded,o)).toBeTruthy();
 expect(follow8(loaded,o)).toBeUndefined();
 s.day+=14;
 s.members.find(m=>m.id===who)!.state.stamina=11;
 expect(openEight(s)?.page8?.again).toBe(true);
});
it('병원 동행은 한 번만 정산한다',()=>{
 const s=setup(),cash=s.company.balance;
 s.members[0]!.state.stamina=10;
 const i=openEight(s)!;
 expect(act.choose(s,i.uid,'clinic')).toBeTruthy();
 expect(s.company.balance).toBe(cash);
 advance(s,180,R);
 expect(cash-s.company.balance).toBe(R.support.clinic.cost);
});
it.each(Object.keys(cuts))('공개 전후 · %s',code=>{
 const s=setup(),live=code.startsWith('L');
 s.group.popularity=10;
 for(const m of s.members)m.skills.comm=20;
 s.filmBook={tried:[],takes:[{key:'film',day:s.day,code}]};
 expect(newsPitch(s)).toBeUndefined();
 const way=live?'live':'post';
 expect(publishEight(s,R,'film',way)).toBe(true);
 expect(publishEight(s,R,'film',way)).toBe(false);
 expect(newsPitch(s)).toBeUndefined();
 s.day++;
 const i=openEight(s,true)!;
 expect(i.page8?.code).toBe(code);
 expect(act.choose(s,i.uid,live?'reveal':'praise')).toBeTruthy();
 expect(openEight(s,true)).toBeUndefined();
});
const tasks=['train_joint','train_team4','pr_fan','pr_fan','song_rehearsal','ext_meeting','field_escort','care_dinner','field_shoot','train_open'];
it.each(tasks.map((task,n)=>({task,n})))('현장 선택 $n',({task,n})=>{
 const s=setup(),o=s.running!.order;
 Object.assign(o,{task,approach:n===2?'letter':n===3?'live':'dance',members:n===0?ids.slice(0,2):ids,card:n===6?'guest':undefined});
 for(let k=0;k<40;k++){
  o.uid='job'+k;
  const i=openEight(s);
  if(!i)continue;
  const code='F'+(n+1);
  expect(i.page8?.code).toBe(code);
  expect(act.choose(s,i.uid,'1')).toBeTruthy();
  expect(i.page8?.result).toBe(sets[code]!.picks[1]![1]);
  return;
 }
 throw Error(task);
});
it('공개하지 않은 촬영본 및 9주차 경계',()=>{
 const s=setup(),o:TaskOrder={uid:'film',task:'pr_fan',approach:'letter',members:ids};
 const t=takeAfter(s,o,true)!;
 expect(publishEight(s,R,t.key,'keep')).toBe(true);
 expect(publishEight(s,R,t.key,'post')).toBe(false);
 s.day=56;
 expect(fieldAt(s)).toBe(Infinity);
 expect(takeAfter(s,o,true)).toBeUndefined();
});
it('동시 연습 중 짝이 쉬면 혼자 호흡을 올리지 않는다',()=>{
 const s=setup(),o=s.running!.order;
 Object.assign(o,{task:'train_solo',members:['T01'],duoSync:{with:'T02'},alongside:[{task:'train_solo',members:['T02'],approach:'dance',duoSync:{with:'T01'}}]});
 s.members.find(m=>m.id==='T02')!.state.stamina=10;
 const i=openEight(s)!;
 act.choose(s,i.uid,'rest');
 expect(trainingOrders(s,o,[o])[0]?.duoSync).toBeUndefined();
});
it('공개 재사용은 두 번째 게시 때 한 번 정산한다',()=>{
 const s=setup(),o=s.running!.order;
 s.group.popularity=10;
 s.filmBook={tried:[],takes:[{key:'first',day:s.day,code:'G1'}]};
 publishEight(s,R,'first','post');
 s.day++;
 const i=openEight(s,true)!;
 expect(act.choose(s,i.uid,'use')).toBeNull();
 s.manager.xp.plan=R.skillLevels[0]!;
 expect(act.choose(s,i.uid,'use')).toBeTruthy();
 const before=s.group.popularity;
 s.day++;
 const t=takeAfter(s,{...o,task:'pr_fan',approach:'letter'},true)!;
 expect(s.group.popularity).toBe(before);
 expect(publishEight(s,R,t.key,'post')).toBe(true);
 expect(s.group.popularity).toBeGreaterThan(before);
 expect(i.page8?.used).toBe(true);
 expect(publishEight(s,R,t.key,'post')).toBe(false);
});
