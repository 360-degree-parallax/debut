import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {draft,launch,routine,ST,type StudioState} from '../src/core/studio';
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
import {prepareMissions,chooseMission} from "../src/core/mission-flow";
function start(day=7,seed=3){
 const s=setup(day,seed);
 s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};
 prepareMissions(s,R);
 return s;
}
import {catalog,candidates,selectStory,openStory,answerStory,limits,tonight} from '../src/core/studio-events';
import {taskDef} from '../src/core/tasks';
type Row=StudioState['receipts'][number];
const base=start(14);
function night(day=14,task='practice_group',members:string[]=[],approach='routine'){
 const s=structuredClone(base);s.day=day;s.phase='night';
 const w=s.studio!;w.week=Math.floor(day/7);w.started=w.day=day;
 const r:Row={id:'job/'+day,day,task,approach,members,parallel:{},minutes:120,title:'연습',grade:'success',note:''};
 w.receipts=[r];return s;
}
it('월요일 실제 업무 완료에서 정산을 열고 불러오기·중복 입력·다음 주 이월 검증',()=>{
 const s=start(14);
 const m=s.studio!.mission!;expect(chooseMission(s,m.slate.ids[0]!,R)).toBe(true);
 const w=draft(s,R);w.jobs=[routine()];
 expect(launch(s,w,R)).toBe(true);
 act.start(s);
 for(let i=0;i<20&&s.phase==='running';i++){
  for(const ev of s.incidents)ev.status='done';
  if(s.chat)s.chat.call=null;
  act.finishAll(s);
 }
 expect(s.phase).toBe('night');
 const rng=s.rng,balance=s.company.balance;
 const e=openStory(s,R)!;expect(e?.source).toBe(s.studio!.receipts[0]!.id);
 const x=deserialize(serialize(s));expect(openStory(x,R)).toBeUndefined();
 expect(answerStory(x,e.id,e.source,5)).toBe(false);
 expect(answerStory(x,e.id,e.source,0)).toBe(true);
 expect(answerStory(x,e.id,e.source,1)).toBe(false);
 expect(x.rng).toBe(rng);expect(x.company.balance).toBe(balance);
 const next=setup(21);next.studio=deserialize(serialize(x)).studio;
 prepareMissions(next,R);expect(next.studio!.stories?.[0]?.answer).toBe(0);
});
for(const def of catalog)for(const n of [0,1])it(def.id+' 선택 '+n+' 즉시 반응과 같은 당사자 후속',()=>{
 const task=def.tasks[0]!,t=taskDef(task)!;
 expect(t).toBeDefined();
 const ids=base.members.map(m=>m.id).sort(a=>a===def.lead?-1:1).slice(0,t.arity);
 const s=night(14,task,ids,def.approach??t.approaches[0]!.id);
 if(def.trust)s.rel.mgr.T02!.high={rapport:true,chemi:false};
 if(def.clip)s.studio!.receipts[0]!.note='네 명 합동 촬영 완료';
 if(def.public)s.feed={posts:[{kind:'official',at:1}]} as typeof s.feed;
 const e=candidates(s,R).find(x=>x.id===def.id)!;
 expect(e?.options).toHaveLength(2);s.studio!.stories=[e];
 expect(answerStory(s,e.id,e.source,n)).toBe(true);
 expect(tonight(s)?.options?.[n]?.result).toBeTruthy();
 const w=s.studio!;w.started=w.day=s.day=16;w.receipts=[{...w.receipts[0]!,day:16,id:'second'}];
 const after=openStory(s,R)!;
 expect(after.parent).toBe(def.id);expect(after.body).toBe(def.options[n]!.later);
 expect(after.options).toBeUndefined();
});
it('휴가·다른 동료·미공개·신뢰 부족·미촬영·실패·기한·무응답·강제 사건을 분리',()=>{
 const s=night();const w=s.studio!;
 s.rel.mgr.T02!.high={rapport:false,chemi:false};
 expect(candidates(s,R).map(e=>e.id)).toEqual(['W01','W02']);
 w.receipts[0]!.grade='fail';expect(selectStory(s,R)).toBeUndefined();
 w.receipts[0]!.grade='success';
 s.incidents.push({status:'open',blocking:true,day:12} as typeof s.incidents[number]);
 expect(selectStory(s,R)).toBeUndefined();s.incidents=[];
 expect(candidates(night(14,'pr_monitor'),R)).toEqual([]);
 const x=night(14,'train_solo',['T01'],'dance');const a=openStory(x,R)!;
 const y=night(16,'train_solo',['T02'],'dance');y.studio!.stories=[a];
 expect(selectStory(y,R)).toBeUndefined();
 const z=night(16,'train_solo',['T01'],'dance');z.studio!.stories=[a];
 expect(selectStory(z,R)).toBeUndefined();
 answerStory(x,a.id,a.source,0);z.studio!.stories=x.studio!.stories;
 expect(selectStory(z,R)?.parent).toBe(a.id);
 z.day=z.studio!.started=z.studio!.receipts[0]!.day=42;z.studio!.week=6;
 expect(selectStory(z,R)).toBeUndefined();
});
for(const [i,p] of ST.pairs.entries())it('조합 '+i+' 동시 참여·휴가·후속 분리',()=>{
 const s=night(14,'co_report'),w=s.studio!;
 w.receipts[0]!.parallel={[p.a]:p.mode,[p.b]:p.mode} as Row['parallel'];
 w.jobs=[{task:'care_leave',members:[p.a],approach:'leave'}];
 expect(selectStory(s,R)).toBeUndefined();w.jobs=[];
 expect(openStory(s,R)?.body).toBe(p.text);
 s.day=w.started=w.receipts[0]!.day=15;expect(selectStory(s,R)).toBeUndefined();
 s.day=w.started=w.receipts[0]!.day=16;w.receipts[0]!.id='next';
 expect(openStory(s,R)?.id).toBe('pair/'+i+'/after');
 s.day=w.started=w.receipts[0]!.day=18;expect(selectStory(s,R)).toBeUndefined();
});
it('100개 시드 × 12주 정산 추첨 · 중복과 상한 검사',()=>{
 const counts=new Map<string,number>();
 let max=0,total=0;
 for(let seed=0;seed<100;seed++){
  const s=night(),w=s.studio!;w.mission!.slate.seed=seed;
  if(seed%2)s.feed={posts:[{kind:'official',at:1}]} as typeof s.feed;
  for(let week=2;week<14;week++){
   w.week=week;
   for(let d=0;d<5;d++){
    const day=week*7+d;s.day=w.started=w.day=day;
    const def=catalog[(seed+week*5+d)%catalog.length]!;
    const task=def.tasks[0]!,t=taskDef(task)!;
    const members=s.members.map(m=>m.id).sort(a=>a===def.lead?-1:1).slice(0,t.arity);
    w.receipts=[{...w.receipts[0]!,id:'job/'+day,day,task,members,approach:def.approach??t.approaches[0]!.id,
     note:def.clip?'네 명 합동 촬영 완료':''}];
    const e=openStory(s,R);if(!e)continue;
    if(e.options)answerStory(s,e.id,e.source,seed%2);
    counts.set(e.id,(counts.get(e.id)??0)+1);total++;
   }
   const rows=(w.stories??[]).filter(e=>Math.floor(e.day/7)===week);
   max=Math.max(max,rows.length);
   expect(rows.length).toBeLessThanOrEqual(limits.weekly);
   expect(rows.filter(e=>e.options).length).toBeLessThanOrEqual(limits.choices);
  }
  expect(new Set(w.stories!.map(e=>e.id)).size).toBe(w.stories!.length);
 }
 for(const item of catalog)expect(counts.get(item.id),item.id).toBeGreaterThan(0);
 console.log({total,max,counts:Object.fromEntries(counts)});
});
it('기존 약속을 먼저 처리하고 노출하지 않은 후보는 남긴다',()=>{
 const s=night();
 const link='follow:editing:14:T01';
 const key='appointment:14:credit:'+link;
 s.processed.push(key,'answered:'+link);
 expect(openStory(s,R)).toBeUndefined();
 expect(s.studio!.stories).toBeUndefined();
 s.processed.push('closed:'+key);
 expect(selectStory(s,R)).toBeDefined();
});
it('공개 예약 시각 전에는 검색 결과를 만들지 않는다',()=>{
 const s=night(14,'pr_monitor');
 s.feed={posts:[{kind:'official',at:s.day*1440+s.minute+1}]} as typeof s.feed;
 expect(selectStory(s,R)).toBeUndefined();
 s.minute++;
 expect(selectStory(s,R)?.id).toBe('W11');
});
it('2주차 조합 이력은 첫 대화 재탕 없이 후속으로 진입',()=>{
 const s=night(14,'co_report');
 const w=s.studio!;w.history=[0];w.receipts[0]!.parallel={T01:'vocal',T03:'vocal'};
 expect(openStory(s,R)?.id).toBe('pair/0/after');
});
it('읽던 장면은 저장 당시의 본문·선택·후속을 한 벌로 유지한다',()=>{
 const s=night();
 const e=openStory(s,R)!;
 const saved=deserialize(serialize(s));
 const old=tonight(saved)!;
 old.body='이전 판에서 읽은 내용';
 old.options![1]!.later='이전 답의 뒷일';
 expect(answerStory(saved,e.id,e.source,1)).toBe(true);
 expect(tonight(saved)!.body).toBe(old.body);
 const next=night(16);
 next.studio!.stories=deserialize(serialize(saved)).studio!.stories;
 expect(openStory(next,R)?.body).toBe('이전 답의 뒷일');
 expect(catalog.find(d=>d.id===e.id)!.options[1]!.later).not.toBe('이전 답의 뒷일');
});
import {storyTone} from '../src/core/studio-events';
it('선택형과 조합의 첫 장면과 후속이 같은 분위기 분류를 사용한다',()=>{
 for(const id of [...catalog.map(d=>d.id),...ST.pairs.map((_,i)=>'pair/'+i)]){
   const first={id,source:'a',day:14,title:'',body:'',lead:id,cast:[]};
   expect(storyTone(first),id).toBeTruthy();
   expect(storyTone({...first,id:id+'/after',parent:id})).toBe(storyTone(first));
 }
});
it('직전과 같은 분위기도 남기되 다른 첫 장면이 있으면 덜 뽑는다. 저장 뒤에도 동일하다',()=>{
 const s=night(16),w=s.studio!;
 const last={id:'W09/after',parent:'W09',day:14,source:'old',lead:'W09',cast:[],title:'',body:''};
 s.rel.mgr.T02!.high={rapport:false,chemi:false};
 const rng=s.rng;
 let before=0,after=0;
 for(let seed=0;seed<500;seed++){
   w.mission!.slate.seed=seed;
   w.stories=[];
   before+=Number(selectStory(s,R)?.id==='W01');
   w.stories=[last];
   after+=Number(selectStory(s,R)?.id==='W01');
 }
 expect(after).toBeGreaterThan(0);
 expect(after).toBeLessThan(before);
 expect(s.rng).toBe(rng);
 expect(selectStory(deserialize(serialize(s)),R)?.id).toBe(selectStory(s,R)?.id);
 const only=night(16,'train_variety',['T01'],'camera');
 only.studio!.stories=[{...last,id:'D01',parent:undefined}];
 expect(selectStory(only,R)?.id).toBe('W09');
});
for(const [id,task,mode,other] of [
 ['W13','care_talk','listen','solve'],
 ['W14','sched_coord','consult','notify'],
 ['W15','pr_fan','live','qna'],
] as const)it(id+' 업무 방식과 답변한 당사자가 모두 맞아야 재회한다',()=>{
 const first=night(14,task,['T02'],mode);
 const scene=candidates(first,R).find(x=>x.id===id)!;
 expect(scene.cast).toEqual(['T02']);
 expect(candidates(night(14,task,['T02'],other),R).some(x=>x.id===id)).toBe(false);
 first.studio!.stories=[scene];
 expect(answerStory(first,id,scene.source,1)).toBe(true);
 const saved=deserialize(serialize(first));
 function again(member:string,approach:string){
   const s=night(16,task,[member],approach);
   s.studio!.stories=saved.studio!.stories;
   return candidates(s,R).find(x=>x.parent===id);
 }
 expect(again('T01',mode)).toBeUndefined();
 expect(again('T02',other)).toBeUndefined();
 expect(again('T02',mode)?.body).toBe(scene.options![1]!.later);
});
