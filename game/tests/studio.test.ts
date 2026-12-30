import {note} from '../src/core/story-mark';
import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand,programsFor,taskCost} from '../src/core/hand';
import {devPressure} from '../src/core/pressure';
import {recentSupport} from '../src/core/budget';
import {serialize,deserialize} from '../src/core/save';
import {firstJoint,available,draft,chooseRoute,elapsed,issue,launch,proposals,summary,type Job} from '../src/core/studio';
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
const talk={task:'care_talk',approach:'listen',members:['T01']};
const solo={task:'train_solo',approach:'dance',members:['T02']};
const practice={task:'practice_group',approach:'routine',members:[]};
function play(s:ReturnType<typeof setup>,w:ReturnType<typeof draft>){
 expect(issue(s,w,R)).toBe('');expect(launch(s,w,R)).toBe(true);act.start(s);
 for(let n=0;n<20&&s.phase==='running';n++){
 for(const i of s.incidents)i.status='done';
 if(s.chat)s.chat.call=null;
 act.finishAll(s)}
 expect(s.phase).toBe('night');
}
it('첫 주부터 열고 확정 일정은 보존한다',()=>{
 for(let day=0;day<7;day++) expect(available(setup(day),R)).toBe(true);
 const s=setup();expect(available(s,R)).toBe(true);
 s.hand!.slots.am={type:'practice'};expect(available(s,R)).toBe(false);
});
it('세 업무 실제 시간, 재진입, 저장 회복',()=>{
 const s=setup(), w=draft(s,R);w.jobs=[practice,solo,talk];
 const original=serialize(s);expect(elapsed(w.jobs)).toBe(420);expect(issue(s,w,R)).toBe('');expect(serialize(s)).toBe(original);
 play(s,w);expect(s.minute-R.dayStartMinute).toBe(420);
 expect(deserialize(serialize(s)).studio?.receipts).toHaveLength(3);expect(launch(s,w,R)).toBe(false);
});
it('여러 회차의 압박으로 들어온 업무를 그대로 보여 준다',()=>{
 for(let seed=1;seed<=10;seed++){const s=setup(14,seed);devPressure(s,R,'limit');
 const offers=proposals(s,R);expect(offers.map(o=>o.job.card)).toEqual(s.hand!.cards.map(c=>c.uid));
 expect(offers.filter(x=>R.pressure.paidTasks.includes(x.job.task)).length).toBeGreaterThanOrEqual(R.pressure.paidCards);}
});
it('잔액 하한·휴가·시간·중복을 확정 전에 검사한다',()=>{
 const s=setup(),w=draft(s,R);s.company.balance=R.support.lesson.cost;
 const lesson={task:'lesson_ext',approach:'vocal',members:['T20']};
 w.jobs=[lesson,lesson];expect(issue(s,w,R)).toContain('비용');
 w.jobs=[{task:'care_leave',approach:'short',members:['T01']},practice];expect(issue(s,w,R)).toContain('휴가');
 w.jobs=[practice,practice,talk];expect(issue(s,w,R)).toBe('');
 w.jobs=[practice,practice,practice,talk];expect(issue(s,w,R)).toContain('오늘 안');
 w.jobs=[talk,talk,talk];expect(launch(s,w,R)).toBe(false);expect(s.queue).toHaveLength(0);
 for(const p of programsFor(s,R).filter(p=>p.cost))expect(p.cost).toBe(taskCost(p.task,R));
});
it('대표 결재가 찾는 업무 ID와 후속 카드 소모를 보존한다',()=>{
 for(const task of ['co_report','co_ceo']){
 const s=setup(),w=draft(s,R);
 s.hand!.cards.push({task,uid:'fixture',kind:'chance',approach:null,members:[],reason:'',need:null,day:s.day,expires:s.day});
 const o=proposals(s,R).at(-1)!.job;w.jobs=[o,o];expect(launch(s,w,R)).toBe(false);
 w.jobs=[o];play(s,w);expect(s.hand!.cards.some(c=>c.uid==='fixture')).toBe(false);
 expect(recentSupport(s,R)[task==='co_report'?'report':'ceo']).toBe(true);}
});
it('승재 분기 3개와 목표 4개, 재촬영 유무를 저장해도 기록이 분리된다',()=>{
 for(let g=0;g<4;g++)for(let c=0;c<3;c++)for(let redo=0;redo<2;redo++){
 let s=setup(9);const w=draft(s,R,g);chooseRoute(s,w,c,R);play(s,w);
 for(const day of [10,11,12,13]){const prev=deserialize(serialize(s)).studio;s=setup(day);s.studio=prev;const d=draft(s,R);if(day===12)d.jobs=redo?[practice]:[{task:'rest_dorm',approach:'dorm',members:[]}];play(s,d)}
 if(g===0)expect(summary(s.studio!).includes('달성')).toBe(!!redo||c===1);
 expect(s.studio!.routes[2]).toBe(c);
 }
});
it('인지도 잠금은 편성 시에도 걸리고, 단골 보수와 최고 단계는 불러온 뒤에도 남는다',async()=>{
 const {noteTier,noteClient}=await import('../src/core/recognition-state');
 const {previewOrder}=await import('../src/core/hand');
 const s=setup(20);s.company.debutDay=0;s.group.popularity=0;
 const w=draft(s,R);
 s.hand!.cards.push({task:'ext_meeting',uid:'meeting',kind:'chance',approach:'small',members:[],reason:'',need:null,day:s.day,expires:s.day});
 const j={...proposals(s,R).at(-1)!.job,approach:'tv'};w.jobs=[j];
 expect(issue(s,w,R)).toContain('방식');
 const hi=()=>previewOrder(s,j,R)!.effects.find(e=>e.key==='balance')!.hi;
 s.group.popularity=R.recognition.gates.at(-1)!.at;noteTier(s,R);
 const before=hi();for(let n=0;n<R.recognition.clients.levels[0]!;n++)noteClient(s,R,j.task);
 s.group.popularity=0;
 expect(hi()).toBeGreaterThan(before);expect(issue(deserialize(serialize(s)),w,R)).toBe('');
});
it('현행 두 칸과 같은 그룹 연습 두 번이면 경험·피로·잔액이 같다',()=>{
 const a=setup(),b=deserialize(serialize(a)),w=draft(b,R);w.jobs=[practice,practice];
 expect(act.hand.start(a)).toBe(true);
 for(let n=0;n<20&&a.phase==='running';n++){for(const i of a.incidents)i.status='done';if(a.chat)a.chat.call=null;act.finishAll(a)}
 // 손패는 같은 훈련을 해도 주간표의 라이브 연습 선택 효과가 없다. 비교군에 그 효과만 한 번 더한다.
 note(a,R,'ACT/live','put');note(a,R,'ACT/live');
 play(b,w);
 expect(b.story?.seen['ACT/live#main=put']).toBe(b.day);
 expect(b.members.map(m=>[m.skills,m.state])).toEqual(a.members.map(m=>[m.skills,m.state]));
 expect(b.company.balance).toBe(a.company.balance);expect(b.manager).toEqual(a.manager);
});
it('개인 시간은 별도 기록한다. 단체 연습 성장치를 두 번 주지 않는다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[solo];w.duties.T01='rest';const before=structuredClone(s.members.find(m=>m.id==='T01')!.skills);
 play(s,w);expect(s.studio!.receipts[0]!.parallel.T01).toBe('rest');expect(s.studio!.receipts[0]!.parallel.T02).toBeUndefined();
 expect(s.members.find(m=>m.id==='T01')!.skills).toEqual(before);
});
it('4주를 연속으로 진행해 고정 일정 복귀와 저장, 주간 기록을 확인한다',async()=>{
 const {openEval,closeWeekReport}=await import('../src/core/opening');
 for(const seed of [2,7,11]){
 let s=setup(7,seed);
 for(let day=7;day<35;day++){
  for(const i of s.incidents)i.status='done';if(s.chat)s.chat.call=null;
  if(s.opening?.weekReport&&!s.opening.weekReport.closed)closeWeekReport(s);
  while(openEval(s))act.closeEval(s);
  ensureHand(s,R);
  expect(s.day).toBe(day);
  if(available(s,R)){
    const w=draft(s,R,Math.floor(day/7)%4);
    if(day===9)chooseRoute(s,w,seed%3,R);
    play(s,w);
  }else{
   expect(act.hand.start(s)).toBe(true);
   for(let i=0;i<20&&s.phase==='running';i++){for(const x of s.incidents)x.status='done';if(s.chat)s.chat.call=null;act.finishAll(s)}
  }
  expect(s.phase).toBe('night');
  for(const i of s.incidents)i.status='done';if(s.chat)s.chat.call=null;
  act.endDay(s);s=deserialize(serialize(s));
 }
 expect(s.day).toBe(35);expect(s.studio!.archive.length).toBeGreaterThanOrEqual(2);
 }
});
it('미리 잡은 일정은 저장 뒤 해당 날짜에만 쓰고 다음 주엔 초기화한다',()=>{
 const s=setup(7),w=draft(s,R);w.calendar[1]=solo;s.studio=w;
 const b=deserialize(serialize(s));b.day=8;expect(draft(b,R).jobs).toEqual([solo]);
 b.day=14;expect(draft(b,R).calendar).toEqual({});
});
for(const approach of ['order','free'])it('이름 입력 후 주간표에서 첫 이틀 합동 연습 및 방식 선택 '+approach,()=>{
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
 for(const day of [0,1]){
  expect(s.day).toBe(day);expect(available(s,R)).toBe(true);
  const w=draft(s,R);expect(w.jobs).toHaveLength(0);
  expect(issue(s,w,R)).toContain('합동');
  const j=firstJoint(s,R)!.job;
  w.jobs=[day?{...j,approach}:j];w.calendar[3]=practice;s.studio=w;
  play(s,draft(deserialize(serialize(s)),R));
  expect(s.studio!.receipts).toHaveLength(day+1);expect(s.opening!.t4![day?'second':'first']?.day).toBe(day);
  expect(s.studio!.receipts.at(-1)?.approach).toBe(day?approach:j.approach);
  expect(s.studio!.requests??[]).toHaveLength(0);
  if(!day){for(const i of s.incidents)i.status='done';if(s.chat)s.chat.call=null;act.endDay(s)}
 }
});
it('개인 시간은 짧은 일로 나눠도 두 시간 분량을 넘지 않는다',()=>{
 function run(jobs:Job[]){
  const s=setup(),w=draft(s,R);w.jobs=jobs;w.duties.T03='dance';
  const m=s.members.find(m=>m.id==='T03')!,before=m.skills.dance;
  play(s,w);return m.skills.dance-before;
 }
 const once=run([solo]);expect(once).toBeGreaterThan(0);
 expect(run([talk,talk,solo])).toBeLessThanOrEqual(once+1e-9);
});
for(const answer of ['lesson','talk','later'])it('LINK는 다음 편성일에 실제 수행한 일로 답한다 '+answer,()=>{
 const s=setup(),w=draft(s,R);w.jobs=[solo];w.duties.T01='vocal';play(s,w);
 expect(s.studio!.requests?.[0]?.id).toBe('T01');
 const n=deserialize(serialize(s));n.day++;n.hand=null;n.phase='morning';n.minute=R.dayStartMinute;ensureHand(n,R);
 const plan=draft(n,R);
 plan.jobs=answer==='lesson'?[{...solo,members:['T01'],approach:'vocal'}]:answer==='talk'?[talk]:[practice];
 expect(n.studio!.requests?.[0]?.answer).toBeUndefined();
 play(n,plan);expect(n.studio!.requests?.[0]?.answer).toBe(answer);
 expect(n.chat!.threads.filter(t=>t.tpl==='studio:T01')).toHaveLength(2);
});

import {tutFlags,tutPick,type TutSlot} from '../src/core/tutscene';
import {LINK_THREAD} from '../src/core/fixed4';
import {openWeekReport} from '../src/core/opening';
for(const link of ['time','front','none'])it('첫 주 대본과 미리 정한 일정 · '+link,()=>{
 let s=newStoryGame(13);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 const seen:string[]=[];
 function drain(slot:Exclude<TutSlot,'intro'|'prologue'>){
  for(let i=0;i<25;i++){
   const v=tutPick(s,R,slot);if(!v)return;
   if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,(v.id==='d2.junhee'&&link!=='none'?v.choice.options.find(o=>o.id===link):undefined)?.id??v.choice.options[0]!.id);
   expect(act.tut.done(s,v.id)).toBe(true);seen.push(v.id);
  }
  throw Error('장면이 끝나지 않음');
 }
 for(let d=0;d<7;d++){
  ensureHand(s,R);drain('morning');
  expect(available(s,R),'DAY '+(d+1)).toBe(true);
  const w=draft(s,R);
  if(!d)w.calendar={2:{...solo,members:['T20']},3:practice,4:{task:'rest_dorm',approach:'dorm',members:[]},5:practice,6:practice};
  if(d<2)w.jobs=[firstJoint(s,R)!.job];else expect(w.jobs[0]).toEqual(w.calendar[d]);
  play(s,w);
  if(d===6){expect(openWeekReport(s)).toBeTruthy();drain('report')}
  drain('night');
  if(d===1){expect(tutFlags(s)['junhee.ans']).toBe(link==='none'?'time':link);expect(act.t4.openLink(s)).toBe('T01');if(link!=='none'){expect(act.chat.reply(s,LINK_THREAD,link==='time'?'redial':'ask')).toBe(true);expect(act.chat.callChoose(s,'end')).toBe(true)}}
  if(d<6){for(const i of s.incidents)i.status='done';if(s.chat)s.chat.call=null;act.endDay(s);s=deserialize(serialize(s))}
 }
 expect(seen).toEqual(expect.arrayContaining(['d3.files','d4.morning','d5.office','d6.pick']));
 expect(s.studio!.receipts).toHaveLength(7);
});

import {pendingCheckIn,answerCheckIn} from '../src/core/studio';
for(const goal of [0,1,2,3])for(const accept of [true,false])it('주간 목표 '+goal+' 중간 연락 저장과 답변 '+accept,()=>{
 let s=setup(),w=draft(s,R,goal);w.jobs=[practice];
 expect(launch(s,w,R,true)).toBe(true);act.start(s);act.finishAll(s);
 expect(pendingCheckIn(s)).toBeTruthy();
 const at=s.minute;
 s=deserialize(serialize(s));act.tick(s,1440);expect(s.minute).toBe(at);
 expect(answerCheckIn(s,R,accept)).toBe(true);expect(answerCheckIn(s,R,accept)).toBe(false);
 expect(s.queue.length).toBe(accept?1:0);
 for(let i=0;i<10&&s.phase==='running';i++){for(const x of s.incidents)x.status='done';if(s.chat)s.chat.call=null;act.finishAll(s)}
 expect(s.phase).toBe('night');
 expect(s.studio!.receipts.length).toBe(accept?2:1);
 expect(!!s.studio!.checkIn?.done).toBe(accept);
 expect(s.studio!.baseline?.T01).toBeDefined();
});
it('시간이 없으면 연락이 일정을 덮지 않는다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice,practice];expect(launch(s,w,R,true)).toBe(true);expect(s.studio!.checkIn).toBeUndefined();
});
it('같은 시간에 보컬을 맞춘 두 사람의 기록은 한 번만 남는다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[solo,solo];w.duties={T01:'vocal',T03:'vocal'};play(s,w);
 expect(s.studio!.moments).toEqual([{day:7,index:0}]);
});

import {points as pts,gain as gn,rewardHint,displayChange as dc} from '../src/core/points';
const points=(v:number)=>pts(v,R),gain=(a:number,b:number)=>gn(a,b,R),displayChange=(c:{from?:number;by:number})=>dc(c,R);
import {activity,ST} from '../src/core/studio';
it('실력은 만 점 단위, 체력과 비용은 기존 단위',()=>{
 expect(points(100)).toBe(10000);
 expect(gain(32.7,34.4)).toBe(170);
 expect(displayChange({from:32.7,by:1.7})).toBe(170);
 expect(displayChange({from:32.7,by:0.6})).toBe(60);
 expect(displayChange({by:-8})).toBe(-8);
 expect(displayChange({by:-150000})).toBe(-150000);
});
it('사건의 성공 보상에는 실력만 표시하고 숨김 값은 생략',()=>{
 expect(rewardHint({check:true,success:{'m.grow@vocal':0.4,'pair.combi':2}})).toBe('성공 시 보컬 ↑');
 expect(rewardHint({effects:{'pair.combi':1}})).toBe('');
});
it('개별 활동 기본값과 직접 지정, 여섯 조합',()=>{
 const s=setup(),w=draft(s,R);
 for(const m of s.members)m.state.stamina=80;
 expect(activity(s,w,talk,'T02',R)).toBe('dance');
 expect(activity(s,w,talk,'T03',R)).toBe('vocal');
 w.duties.T02='rest';
 expect(activity(s,w,talk,'T02',R)).toBe('rest');
 expect(new Set(ST.pairs.map(p=>[p.a,p.b].sort().join())).size).toBe(6);
});

import {specialOption} from '../src/core/studio';
import maps from '../data/studio-map.json';
import {boostOpportunity} from '../src/core/opportunity';
import {resolveTask} from '../src/core/tasks';
import {Rng} from '../src/core/rng';

it('각 장소 그림, 같은 네 자리와 터치 간격',()=>{
 expect(maps.positions).toEqual([12.5,37.5,62.5,87.5]);
 expect(new Set(maps.rooms.map(r=>r.id)).size).toBe(6);
 for(const room of maps.rooms){
   expect(Object.keys(import.meta.glob('../public/studio/*.webp'))).toContain('../public/studio/'+room.id+'.webp');
 }
});
for(const goal of [0,1,2,3])it('특기 선택 조건과 저장 복귀 · '+goal,()=>{
 let s=setup(),w=draft(s,R,goal);w.jobs=[practice];
 expect(launch(s,w,R,true)).toBe(true);act.start(s);act.finishAll(s);
 const k=['route','press','coord','coach'][goal]!;
 s.manager.xp[k]=0;
 expect(answerCheckIn(s,R,'special')).toBe(false);
 s.manager.xp[k]=20;
 if(goal!==2)expect(specialOption(s,R).open).toBe(false);
 s.studio!.receipts.push({parallel:{},minutes:120,id:'earlier',day:s.day,title:'완료',approach:'vocal',grade:'success',task:['practice_group','care_talk','rest_dorm','train_solo'][goal]!,members:['T03','T01'],note:''});
 if(goal===3){
   const m=s.members.find(x=>x.id==='T01')!;
   m.state.stamina=3;expect(answerCheckIn(s,R,'special')).toBe(false);m.state.stamina=100;
 }
 if(goal===2){
   expect(specialOption(s,R).enough).toBe(true); // 기력 조건 없음(폐지): 막는 것은 현장 일정이 잡혀 있는지뿐
   s.queue.push({...practice,uid:'future',task:'field_shoot'});
   expect(answerCheckIn(s,R,'special')).toBe(false);s.queue.pop();
 }
 expect(answerCheckIn(s,R,'special')).toBe(true);
 s=deserialize(serialize(s));
 expect(answerCheckIn(s,R,'special')).toBe(false);
 const q=s.queue[0]!,res=resolveTask(s,q,s.minute,new Rng(99),R);
 expect(res.roll.grade).toBe('success');
 const amounts=res.event.deltas.map(d=>d.by);
 boostOpportunity(s,res,R);
 const delta=res.event.deltas.find((d)=>d.kind==='skill'&&d.by>0&&
   (goal===0?d.member==='T20'&&d.skill==='stage':true)||goal===2&&d.kind==='state'&&d.stat==='stamina');
 expect(delta).toBeDefined();
 if(goal!==1)expect(delta!.by).toBeCloseTo(amounts[res.event.deltas.indexOf(delta!)]!*2);
 else expect(delta!.by).toBeGreaterThan(0);
 for(let n=0;n<12&&s.phase==='running';n++){for(const x of s.incidents)x.status='done';if(s.chat)s.chat.call=null;act.finishAll(s)}
 expect(s.studio!.checkIn?.done).toBe(true);
 expect(s.studio!.receipts).toHaveLength(3);
});
it('일반 수락은 연습 실력만 1.6배, 체력 소모는 유지',()=>{
 const s=setup(),w=draft(s,R,0);w.jobs=[practice];
 expect(launch(s,w,R,true)).toBe(true);act.start(s);act.finishAll(s);
 expect(answerCheckIn(s,R,true)).toBe(true);
 const result=resolveTask(s,s.queue[0]!,s.minute,new Rng(3),R);
 const base=structuredClone(result.event.deltas);
 boostOpportunity(s,result,R);
 expect(base.some(d=>d.kind==='skill'&&d.by>0)).toBe(true);
 result.event.deltas.forEach((d,i)=>expect(d.by).toBeCloseTo(base[i]!.by*(d.kind==='skill'?1.6:1)));
});

import {weeklyProgress,weekHint,solo as vocal,routine} from '../src/core/studio';
import {reunionText} from '../src/core/studio-scenes';
import scenes from '../data/studio-scenes.json';

it('곡 선정 전에도 다른 두 명의 개인 보컬 뒤 합동 연습으로 준비를 마친다',()=>{
 let previous;
 for(const day of [21,22,23]){
   const s=setup(day);
   if(previous)s.studio=previous;
   const w=draft(s,R,3);
   expect(w.jobs[0]!.task).toBe(day===23?'practice_group':'train_solo');
   play(s,w);previous=deserialize(serialize(s)).studio!;
   expect(weeklyProgress(previous).reached).toBe(day===23);
 }
});
it('예약, 같은 사람 반복, 순서가 뒤집힌 합동은 제외하고 실제 리허설은 인정한다',()=>{
 const s=setup(21),w=draft(s,R,3);w.calendar[1]=vocal('T02');
 const add=(j:Job)=>w.receipts.push({...j,parallel:{},minutes:120,id:'x',day:21,title:'',grade:'success',note:''});
 add(routine());add(vocal('T01'));add(vocal('T01'));
 expect(weeklyProgress(w).vocals.size).toBe(1);
 add(vocal('T02'));expect(weeklyProgress(w).reached).toBe(false);
 add({...routine(),task:'song_rehearsal'});expect(weeklyProgress(w).reached).toBe(true);
});
it('외부 제안이 없어도 면담을 외부 일정으로 기록하지 않는다',()=>{
 const s=setup(14),w=draft(s,R,1);s.hand!.cards=[];
 expect(weekHint(s,w,R)).toBe(ST.weekly.waiting);
 w.jobs=[{...talk,members:['T03']}];play(s,w);expect(weeklyProgress(s.studio!).reached).toBe(false);
});
for(const scene of scenes)for(const answer of ['lesson','talk','later'] as const)
it('다시 모인 날 한 번만 · '+scene.id+' '+answer,()=>{
 const s=setup(12),w=draft(s,R);w.jobs=[routine()];
 w.requests=[{id:scene.id,day:11,end:12,answer}];play(s,w);
 expect(s.studio!.requests![0]!.reunion).toBeUndefined();
 let state=deserialize(serialize(s)).studio!;
 for(const day of [13,14]){
   const n=setup(day);n.studio=state;const plan=draft(n,R);
   plan.jobs=[routine()];play(n,plan);state=deserialize(serialize(n)).studio!;
   const request=state.requests![0]!;
   expect(request.reunion).toBe(13);
   expect(reunionText(request)).toBe(scene.returnScene[answer]);
 }
});
