import {fixedPerMonth} from '../src/core/company';
import {cashFlow} from '../src/core/cash-flow';
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {assignBlock} from '../src/core/week-blocks';
import {sendReply} from '../src/core/post';
import {drawCards,ensureHand,fitsSpan,SUPPORT_TEXT} from '../src/core/hand';
import {draft,launch} from '../src/core/studio';
import {saveEdit,finishPersonalDay} from '../src/core/week-plan';
import {serialize,deserialize} from '../src/core/save';
import {board,scheduleOptions} from '../src/core/week-ac';
import {individualWeek} from '../src/core/individual-week';
import {advance,startRun,nightRecovery} from '../src/core/day';
import {TEST_FIXTURE as F} from '../src/core/config';
import {Rng} from '../src/core/rng';
import {resolveTask,taskDef} from '../src/core/tasks';
import {applyEvent} from '../src/core/events';
import {allowed,blocked,bonus,schedule,periods,sleeping,settle} from '../src/core/schedule';
function setup(seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[]} as never;
  return s;
}
it('58종의 이름, 추천 시각, 정상 및 실패 효과를 실제 엔진으로 처리',()=>{
 const s=setup();expect(Object.keys(schedule)).toHaveLength(58);
 for(const [id,c] of Object.entries(schedule)){
   const def=taskDef(id)!;
   expect(def.name,id).toBe(c.name);
   expect(allowed(id,periods[Number(c.best)-1]!),id).toBe(true);
   for(const grade of ['success','fail'] as const){
    if(grade==='fail'&&def.nocheck)continue;
    const st=structuredClone(s);
    const o={uid:'test',task:id,approach:def.approaches[0]!.id,members:st.members.slice(0,def.arity).map(m=>m.id)};
    const r=resolveTask(st,o,600,new Rng(42),R,grade);
    expect(applyEvent(st,r.event,R).applied,id).toBe(true);
    expect(applyEvent(st,r.event,R).applied,id).toBe(false);
    expect(JSON.stringify(st.members)).not.toContain('NaN');
   }
 }
});
it('현재와 다음 날의 저녁 예약을 저장하고 분리해서 실행한다',()=>{
 const s=setup(),w=draft(s,R);
 const film={task:'slot_film',members:[],approach:'standard'};
 expect(individualWeek(s,w,R,{}, {10:film,11:film}).error).toContain('주 1회');
 const p=individualWeek(s,w,R,{}, {10:film,11:{...film,task:'slot_snack'}});
 expect(p.error).toBe('');expect(board(s,p.next,R)[11]?.job?.task).toBe('slot_snack');
 expect(saveEdit(s,w,p.next,R)).toBe('');
 const a=deserialize(serialize(s));
 expect(launch(a,draft(a,R),R)).toBe(true);expect(a.queue.map(j=>j.slot)).toEqual(periods);
 const start=a.company.balance;
 startRun(a);const result=advance(a,840,R);
 expect(result.filter(r=>r.order.task==='slot_film')).toHaveLength(1);
 expect(a.company.balance).toBe(start-20000);
 expect(blocked(a,film)).toContain('횟수');
 expect(allowed('slot_film','am')).toBe(false);
});
it('준비는 한 번만 적용하고 심야 회복 감소는 대상에게만 적용한다',()=>{
 const s=setup(),m=s.members[0]!,rng=new Rng(4);
 const o={uid:'a',members:[m.id],task:'slot_warm',approach:'standard'};
 resolveTask(s,o,600,rng,R);
 const vocal={...o,task:'train_solo',approach:'vocal'};
 expect(bonus(s,vocal)).toBe(6);resolveTask(s,vocal,840,rng,R);expect(bonus(s,vocal)).toBe(0);
 resolveTask(s,{...o,task:'slot_live'},1100,rng,R);
 const other=s.members[1]!;m.state.stamina=other.state.stamina=40;
 nightRecovery(s,R,F);expect(other.state.stamina-m.state.stamina).toBe(3);
});
it('주말 세 칸을 순서대로 한 번만 결산한다',()=>{
  const s=setup();s.day=12;s.mode='active';s.hand=null;
  const a=s.members[0]!.id;s.members[0]!.state.stamina=30;
  const w=draft(s,R);w.weekendJobs=Object.fromEntries(['slot_hello','slot_meal','slot_film'].map((task,i)=>['5-'+periods[i],{task,approach:'standard',members:i===2?[]:[a]}]));
  s.studio=w;
  expect(finishPersonalDay(s,R,12)).toBe(true);
  expect(s.schedule?.history.map(x=>x.task)).toEqual(['slot_hello','slot_meal','slot_film']);
  expect(finishPersonalDay(s,R,12)).toBe(false);
});
it('장시간 일정 뒤에는 고정 일정과 중복 배치할 수 없다',()=>{
 const s=setup();
 s.hand!.slots={am:null,pm:{type:'practice'},eve:null};
 expect(fitsSpan(s,'am','field_shoot',R)).toBe(false);
 expect(fitsSpan(s,'am','care_leave',R)).toBe(false);
 expect(fitsSpan(s,'eve','slot_live',R)).toBe(true);
});
it('조기 취침은 선택한 멤버의 그날 밤만 적용된다',()=>{
 const s=setup(),id=s.members[0]!.id;
 resolveTask(s,{task:'slot_sleep',approach:'standard',members:[id],uid:'sleep'},1100,new Rng(2),R);
 s.phase='night';
 expect(sleeping(s,id)).toBe(true);expect(sleeping(s,s.members[1]!.id)).toBe(false);
 s.day++;expect(sleeping(s,id)).toBe(false);
});
it('100개 시드로 4주간 같은 낮 일정을 유지하고 저녁 효과를 비교한다',()=>{
 const stats:number[][]=[[],[],[],[]],original:number[]=[],free:number[]=[];
 for(let seed=1;seed<=100;seed++){
   const initial=setup(seed);
   const play=(eve:number)=>{
    const s=structuredClone(initial),rng=new Rng(seed),extra=new Rng(seed+100);
    const base=s.company.balance,fans=s.group.fandom;
    const skill=()=>s.members.reduce((v,m)=>v+m.skills.vocal,0);
    const start=skill();let tired=0;
    for(let d=0;d<28;d++){
      s.day=7+d;
      const run=(task:string,k:number)=>{
        const def=taskDef(task)!;
        const order={uid:'b'+d+'-'+k,task,approach:def.approaches[0]!.id,members:def.arity?[s.members[d%s.members.length]!.id]:[]};
        const r=resolveTask(s,order,540+k*240,k===2?extra:rng,R);
        applyEvent(s,r.event,R);
      };
      if(d%7<5){
        run('train_solo',0);run(d%2?'pr_fan':'ext_fee',1);
        if(eve===1)run(['slot_film','slot_walk','slot_snack','slot_walk','slot_walk'][d%7]!,2);
        if(eve===2)run(['slot_film','slot_demo','slot_snack','slot_walk','slot_demo'][d%7]!,2);
        if(eve===3&&d%7===0)run('slot_walk',2);
      }
      tired+=s.members.filter(m=>m.state.stamina<28).length;
      nightRecovery(s,R,F);
    }
    return [s.company.balance-base,skill()-start,s.group.fandom-fans,tired/(28*s.members.length)];
   };
   const a=play(0),b=play(1);
   for(const [i,out] of [[2,original],[3,free]] as const)out.push(100*(play(i)[0]!-a[0]!)/Math.max(1,Math.abs(a[0]!)));
   a.forEach((v,i)=>stats[i]!.push(i===3?(b[i]!-v)*100:100*(b[i]!-v)/Math.max(1,Math.abs(v))));
 }
 const medians=stats.map(x=>x.sort((a,b)=>a-b)[49]!);
 console.log('original rotation / free cash %',original.sort((a,b)=>a-b)[49],free.sort((a,b)=>a-b)[49]);
 console.log('100 seeds · 28 days · net cash %, vocal %, fandom %, fatigue pp',medians);
 expect(medians.every(Number.isFinite)).toBe(true);
 expect(free.every(x=>x===0)).toBe(true);
 expect(medians[0]!).toBeLessThan(0);
 expect(schedule.slot_snack!.always!['co.balance']).toBe(-40000);
 expect(schedule.slot_film!.always!['co.balance']).toBe(-20000);
 expect(medians[1]!).toBeLessThanOrEqual(15);expect(medians[2]!).toBeLessThanOrEqual(15);expect(medians[3]!).toBeLessThanOrEqual(5);
},120000);
it('확정 뒤 잔고가 줄면 당일 야식만 자율로 바꾼다',()=>{
 const s=setup(),w=draft(s,R);
 w.plan={weekdaysOnly:true,original:{},edits:[],excluded:{},completed:[]};
 w.evenings={1:{task:'slot_snack',members:[],approach:'standard',half:'eve'}};
 s.studio=w;s.day=8;s.hand=null;ensureHand(s,R);
 s.company.balance=1000000;
 expect(draft(s,R).jobs.find(x=>x.half==='eve')?.task).toBe('slot_snack');
 s.company.balance=0;
 const day=draft(s,R);
 expect(day.jobs.find(x=>x.half==='eve')?.task).toBe('free_time');
 expect(day.left?.join(' ')).toContain('잔고 부족');
});

it('오디션 제안은 해당 멤버가 다음 주 한 번만 예약한다',()=>{
 const s=setup(),w=draft(s,R),id=s.members[0]!.id;
 s.schedule={day:s.day,stock:{offer:13,['audition'+id]:13},history:[],fatigue:{}};
 const j=scheduleOptions(s,0,R).find(x=>x.task==='field_escort'&&!x.card)!;
 expect(j.members).toEqual([id]);
 expect(individualWeek(s,w,R,{}, {0:j}).error).toBe('');
 expect(individualWeek(s,w,R,{}, {0:j,1:j}).error).toBe(R.weekBlocks.text.offerUsed);
 settle(s,j,false,taskDef(j.task)!);
 expect(scheduleOptions(s,1,R).some(x=>x.task==='field_escort'&&!x.card)).toBe(false);
});
it('대표 면담은 해금된 방식으로 낮에 주 1회 편성한다',()=>{
 const s=setup(),w=draft(s,R);
 const j=scheduleOptions(s,0,R).find(x=>x.task==='co_ceo'&&x.approach==='push')!;
 expect(j).toBeDefined();
 expect(individualWeek(s,w,R,{}, {5:j}).error).toBe('');
 expect(individualWeek(s,w,R,{}, {5:j,6:j}).error).toContain('주 1회');
 expect(individualWeek(s,w,R,{}, {10:j}).error).toContain('시간');
});
it('실제 숏폼 성공분만 하루 한 편 편집하며 고정 팬사인회는 편지를 남긴다',()=>{
 const s=setup();
 const job=(task:string)=>({task,approach:'standard',members:[] as string[]});
 const shoot={...job('train_variety'),approach:'camera',shortform:true as const};
 const def=taskDef(shoot.task)!;
 settle(s,{...shoot,shortform:undefined},true,def);settle(s,shoot,false,def);
 expect(blocked(s,job('slot_edit'))).toContain('촬영분');
 for(const m of s.members)settle(s,{...shoot,members:[m.id]},true,def);
 expect(s.schedule?.stock.clip).toBe(1);
 expect(blocked(s,job('slot_edit'))).toBe('');
 settle(s,job('slot_edit'),false,taskDef('slot_edit')!);
 expect(s.schedule?.stock.clip).toBe(0);
 settle(s,job('act_fansign'),true,taskDef('act_fansign')!);
 s.day++;
 expect(blocked(s,job('slot_letter'))).toBe('');
 expect(s.schedule?.stock.mail).toBe(1);
});
it('쇼케이스 리허설도 참여한 멤버만 저녁 연장 연습을 한다',()=>{
 const s=setup(),members=[s.members[0]!.id];
 const j={task:'slot_extra',approach:'dance',members};
 const am={task:'act_showcase_rehearsal',approach:'go',members:[] as string[]};
 expect(blocked(s,j,[am])).toBe('');
 expect(blocked(s,j,[{...am,members:[s.members[1]!.id]}])).toContain('리허설');
 expect(blocked(s,j,[am,{...j,task:'train_solo'}])).toContain('개인 연습');
});
it('주중 활동기가 시작되면 닫힌 합동 연습만 자율로 전환한다',()=>{
 const s=setup(),w=draft(s,R);
 w.plan={weekdaysOnly:true,original:{},edits:[],excluded:{},completed:[]};
 w.evenings={1:{task:'train_joint',members:s.members.slice(0,2).map(m=>m.id),approach:'order',half:'eve'}};
 s.studio=w;s.day=8;s.hand=null;s.company.debutDay=7;s.mode='offseason';ensureHand(s,R);
 expect(draft(s,R).jobs.find(x=>x.half==='eve')?.task).toBe('train_joint');
 s.mode='active';s.activity=null;
 const day=draft(s,R);
 expect(day.jobs.find(x=>x.half==='eve')?.task).toBe('free_time');
 expect(day.left?.join(' ')).toContain('활동 기간 변경');
});

it('당일 아침 확정표를 다시 열 때 상태가 회복된 멤버의 식사를 재검사한다',()=>{
 const s=setup(),w=draft(s,R),m=s.members[0]!;
 w.plan={weekdaysOnly:true,original:{},edits:[],excluded:{},completed:[]};
 w.jobs=[{task:'slot_meal',members:[m.id],approach:'standard',half:'am'}];
 s.studio=w;m.state.stamina=30;
 expect(draft(s,R).jobs[0]?.task).toBe('slot_meal');
 m.state.stamina=80;
 expect(draft(s,R).jobs[0]?.task).toBe('free_time');
 expect(w.jobs[0]?.task).toBe('slot_meal');
});

it('인기 80에 도달한 데뷔 팀은 실제 해외 제안을 회신하고 실행한다',()=>{
 const s=setup();s.company.debutDay=0;s.group.popularity=80;
 const draw=()=>{
   for(let i=0;i<100;i++){
     s.hand!.cards=[];
     const offer=drawCards(s,5,R,{allowUrgent:false}).find(c=>c.task==='overseas_offer');
     if(offer)return offer;
   }
 };
 const card=draw()!;
 expect(card).toBeDefined();
 s.studio=draft(s,R);s.studio.jobs=[];
 expect(sendReply(s,R,card.uid,{kind:'accept'}).ok).toBe(true);
 expect(launch(s,draft(s,R),R)).toBe(true);
 startRun(s);
 expect(advance(s,840,R).filter(x=>x.order.task==='overseas_offer')).toHaveLength(1);
});
it('주간 숏폼 촬영에서 생긴 원본을 다음 날 편집한다',()=>{
 const s=setup(),w=draft(s,R);
 const r=assignBlock(s,w,R,0,'camera');
 expect(r.error).toBe('');
 expect(saveEdit(s,w,r.next,R)).toBe('');
 expect(launch(s,draft(s,R),R)).toBe(true);
 startRun(s);
 const shots=advance(s,840,R).filter(x=>x.order.shortform);
 expect(shots.length).toBeGreaterThan(0);
 expect(s.schedule?.stock.clip).toBe(1);
 s.day++;s.minute=R.dayStartMinute;s.phase='morning';s.hand=null;ensureHand(s,R);
 const edit={task:'slot_edit',approach:'standard',members:[],half:'pm' as const};
 const today=draft(s,R);
 today.jobs=[edit];
 expect(launch(s,today,R)).toBe(true);
 startRun(s);
 expect(advance(s,840,R).filter(x=>x.order.task==='slot_edit')).toHaveLength(1);
 expect(s.schedule?.stock.clip).toBe(0);
});

it('외부 레슨은 다른 요일의 예약까지 합산하고 한도가 찬 확정표도 진행할 수 있다',()=>{
 const s=setup(),w=draft(s,R);
 const j={task:'lesson_ext',members:[s.members[0]!.id],approach:'vocal',half:'am' as const};
 expect(individualWeek(s,w,R,{}, {0:j,1:j,3:j}).error).toContain(SUPPORT_TEXT.ui.lessonLimit);
 w.plan={weekdaysOnly:true,original:{},edits:[],excluded:{},completed:[]};
 w.jobs=[j,{task:'co_report',approach:'plain',members:[],half:'pm'}];
 s.studio=w;
 for(let i=0;i<R.support.lesson.perWeek;i++)s.processed.push('d7:lesson_ext.vocal:T01:test'+i);
 const ready=draft(s,R);
 expect(ready.jobs.map(x=>x.task)).toEqual(['free_time','co_report']);
 expect(ready.left?.join(' ')).toContain(SUPPORT_TEXT.ui.lessonLimit);
 expect(launch(s,ready,R)).toBe(true);
});

it('고정 4인 신생 회사만 운영비를 낮추고 예상 지출과 승급 기준에 같은 금액을 쓴다',()=>{
 const s=setup();
 expect(fixedPerMonth(s,R)).toBe(18000*R.idol.monthDays);
 expect(cashFlow(s,R).fixed).toBe(18000*7);
 const old=structuredClone(s);delete old.opening!.flow;
 expect(fixedPerMonth(old,R)).toBe(25000*R.idol.monthDays);
 expect(cashFlow(old,R).fixed).toBe(25000*7);
 s.company.tier=old.company.tier='중소';
 expect(fixedPerMonth(s,R)).toBe(fixedPerMonth(old,R));
});
