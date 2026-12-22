import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {planDuo,scenes,attachDuo,arcFor} from '../src/core/duo';
import {applyEvent,type GameEvent} from '../src/core/events';
import {draft,launch,routine} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import {ensureHand} from '../src/core/hand';
import {SKILLS} from '../src/core/model';
import {points} from '../src/core/points';

function setup(day=7){
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 s.studio=draft(s,R);
 return s;
}
const job=(task:string)=>({...routine(),task});
const ev=(day:number):GameEvent=>({id:'test'+day,day,kind:'practice_group',minute:555,deltas:[],contacts:[],memories:[]});
it('첫 주와 개인 주말, 휴가, 개인 일정에는 끼어들지 않는다',()=>{
 for(const day of [0,6,12,13])expect(planDuo(setup(day),[routine()],R)).toBeUndefined();
 const s=setup();
 expect(planDuo(s,[job('train_solo')],R)).toBeUndefined();
 expect(planDuo(s,[job('care_leave'),routine()],R)).toBeUndefined();
 s.members.forEach(m=>m.state.stamina=0);
 expect(planDuo(s,[routine()],R)?.scene.rewards).toHaveLength(0);
});
it('프리뷰 없이 실행해도 같은 날 한 번, 저장을 다시 읽어도 재지급 안 함',()=>{
 let s=setup(18);
 s.duo=['준01','준02'].map((id,i)=>({id,day:11+i*3,event:id,gains:[]}));
 const w=draft(s,R);w.jobs=[routine()];
 const snapshot=serialize(s);
 expect(planDuo(s,w.jobs,R)?.scene.id).toBe('준03');
 expect(serialize(s)).toBe(snapshot);
 expect(launch(s,w,R)).toBe(true);
 s=deserialize(serialize(s));act.start(s);
 for(let i=0;i<20&&s.phase==='running';i++){
   for(const incident of s.incidents)incident.status='done';
   if(s.chat)s.chat.call=null;
   act.finishAll(s);
 }
 const entry=s.duo!.at(-1)!;
 expect(entry.discovered).toBe('동경');
 expect(entry.gains.map(x=>x.bonus)).toEqual([20,10]);
 for(const x of entry.gains)expect(points(s.members.find(m=>m.id===x.member)!.skills[x.skill],R)).toBe(x.before+x.regular+x.bonus);
 expect(s.results.find(x=>x.id===entry.event)).toBeTruthy();
 const restored=deserialize(serialize(s));
 expect(planDuo(restored,[routine()],R)).toBeUndefined();
 const retry=ev(18);
 attachDuo(restored,restored.studio!.duo!.uid,retry,R);
 expect(retry.deltas).toHaveLength(0);
 expect(restored.duo).toEqual(s.duo);
});
it('상한에서 잘린 실제 성장량과 최초 등급 승급을 함께 기록한다',()=>{
 const s=setup(),m=s.members.find(m=>m.id==='T20')!;
 m.skills.vocal=9.5;m.potential.ceiling.vocal=10;
 const event=ev(s.day);
 s.duo=[{id:'준02',event:'before',day:6,gains:[]}];
 s.studio!.duo={id:'준03',uid:'a',day:s.day};
 event.deltas.push({kind:'skill',skill:'vocal',member:m.id,by:.4});
 attachDuo(s,'b',event,R);expect(s.duo).toHaveLength(1);
 attachDuo(s,'a',event,R);applyEvent(s,event,R);
 expect(s.duo!.at(-1)!.gains[0]).toMatchObject({regular:40,bonus:10});
 expect(m.skills.vocal).toBe(10);
 expect(s.firstTakes?.T20?.promotions.some(p=>p.skill==='vocal'&&p.after===1000)).toBe(true);
 expect(s.duo!.at(-1)!.discovered).toBeUndefined();
});
it('40편 원고, 12방향, 22편 성장과 선행 장면의 도달 가능성',()=>{
 expect(scenes).toHaveLength(40);
 expect(new Set(scenes.map(x=>x.pair.join()))).toHaveLength(12);
 expect(scenes.filter(x=>x.rewards.length)).toHaveLength(22);
 expect(scenes.flatMap(x=>x.lines)).toHaveLength(474);
 const s=setup();
 for(let day=7;day<755;day++){
   if(day===83){
     expect(s.duo).toHaveLength(16);
     s.company.debutDay=83;
   }
   s.day=day;
   const pick=planDuo(s,[routine(),job('field_shoot')],R);
   if(!pick)continue;
   const d=pick.scene;
   for(const g of d.rewards)expect(SKILLS).toContain(g.skill);
   if(d.after)expect(s.duo?.some(x=>x.id===d.after)).toBe(true);
   const e=ev(day);
   s.studio!.duo={id:d.id,day,uid:e.id};
   attachDuo(s,e.id,e,R);applyEvent(s,e,R);
 }
 expect(scenes.filter(x=>!s.duo?.some(e=>e.id===x.id))).toEqual([]);
 expect(s.duo).toHaveLength(40);
 expect(new Set(s.duo!.flatMap(e=>e.discovered?[e.discovered]:[]))).toHaveLength(7);
});
it('관찰 기간이 지난 첫 기록으로 동경을 붙이지 않는다',()=>{
 const s=setup(32);
 s.duo=['준01','준02','준03'].map((id,i)=>({id,day:[10,31,32][i]!,event:id,gains:[]}));
 expect(arcFor(s,'준03',R)).toBeUndefined();
});
