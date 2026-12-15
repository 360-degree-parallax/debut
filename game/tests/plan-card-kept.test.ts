import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,dropToFit,type Job} from '../src/core/studio';
import {confirmWeek,saveEdit,planScore} from '../src/core/week-plan';

// DEC-171 ④: 카드·급한 일로 바뀐 칸과 긴 카드에 밀려 뺀 연습은 주간 계획을 지킨 것으로 센다.
function setup(){
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 s.manager.energy=100;
 for(const [uid,kind,task,approach,members] of [['o1','chance','care_talk','listen',['T01']],['u1','urgent','care_talk','listen',['T01']],['long1','chance','field_shoot','tight',[]]] as const)
  s.hand!.cards.push({uid,kind,task,approach,members:[...members],reason:'t',need:kind==='urgent'?'sched_coord':null,day:s.day,expires:s.day+1} as never);
 return s;
}
const practice:Job={task:'practice_group',approach:'routine',members:[]};
const solo:Job={task:'train_solo',approach:'dance',members:['T02']};
const rest:Job={task:'rest_dorm',approach:'dorm',members:[]};
const card=(uid:string,task='care_talk',approach='listen',members:string[]=['T01']):Job=>({task,approach,members,card:uid});
function planned(jobs:Job[]){
 const s=setup(),w=draft(s,R);w.jobs=jobs;s.studio=w;
 expect(confirmWeek(s,w,R)).toBe(true);
 return {s,w:draft(s,R)};
}

it('들어온 카드로 바꾼 칸은 지킨 것으로 센다',()=>{
 const {s,w}=planned([practice]);
 expect(saveEdit(s,w,{...w,jobs:[card('o1')]},R)).toBe('');
 const p=s.studio!.plan!;
 expect(p.kept?.length).toBeGreaterThan(0);
 expect(planScore(p).done).toBe(p.kept!.length);
});
it('급한 일 카드로 바꾼 칸도 지킨 것으로 센다',()=>{
 const {s,w}=planned([practice]);
 expect(saveEdit(s,w,{...w,jobs:[card('u1')]},R)).toBe('');
 expect(planScore(s.studio!.plan!).done).toBeGreaterThan(0);
});
it('긴 카드에 밀려 뺀 연습도 지킨 것으로 센다',()=>{
 const {s,w}=planned([practice]);
 const job=card('long1','field_shoot','tight',[]);
 const r=dropToFit(s,w,job,R)!;
 expect(r.dropped.length).toBe(1);
 expect(saveEdit(s,w,{...w,jobs:r.jobs},R)).toBe('');
 expect(planScore(s.studio!.plan!).done).toBeGreaterThan(0);
});
it('칸을 비우면 깨진 것으로 센다',()=>{
 const {s,w}=planned([practice,{...solo,half:'pm'}]);
 expect(saveEdit(s,w,{...w,jobs:[{...solo,half:'pm'}]},R)).toBe('');
 const p=s.studio!.plan!;
 expect(p.kept??[]).toEqual([]);
 expect(planScore(p).done).toBe(0);
});
it('카드 없이 다른 연습으로 바꾸면 깨진 것으로 센다',()=>{
 const {s,w}=planned([practice]);
 expect(saveEdit(s,w,{...w,jobs:[{...solo}]},R)).toBe('');
 expect(s.studio!.plan!.kept??[]).toEqual([]);
 expect(planScore(s.studio!.plan!).done).toBe(0);
});
it('카드로 바꾼 칸을 다시 비우면 지킴이 풀린다',()=>{
 const {s,w}=planned([practice]);
 expect(saveEdit(s,w,{...w,jobs:[card('o1')]},R)).toBe('');
 const w2=draft(s,R);
 expect(saveEdit(s,w2,{...w2,jobs:[rest]},R)).toBe('');
 expect(planScore(s.studio!.plan!).done).toBe(0);
});
