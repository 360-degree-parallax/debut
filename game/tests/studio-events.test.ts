import {nightDays} from '../src/core/career-scenes';
import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {reclassify} from '../src/core/relations';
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
// 기존 원고·참여자 검사는 첫 공개가 가능한 구간에서 실행한다.
function period(s:typeof base,id:string){
 if(nightDays[id]===undefined)return s;
 const w=s.studio!;
 s.company.debutDay=83;
 s.day+=665;
 w.started=w.day=s.day;w.week=Math.floor(s.day/7);
 for(const r of w.receipts)r.day=s.day;
 return s;
}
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
 const s=period(night(14,task,ids,def.approach??t.approaches[0]!.id),def.id);
 if(def.trust){s.rel.mgr.T02!.rapport=R.hiLo.up;reclassify(s,R);}
 if(def.clip)s.studio!.receipts[0]!.note='네 명 합동 촬영 완료';
 if(def.public)s.feed={posts:[{kind:'official',at:1}]} as typeof s.feed;
 const e=candidates(s,R).find(x=>x.id===def.id)!;
 expect(e?.options).toHaveLength(2);s.studio!.stories=[e];
 expect(answerStory(s,e.id,e.source,n)).toBe(true);
 expect(tonight(s)?.options?.[n]?.result).toBeTruthy();
 const back=s.day+Math.max(2,(def.options[n] as {delay?:number}).delay??0);
 const w=s.studio!;w.started=w.day=s.day=back;w.receipts=[{...w.receipts[0]!,day:back,id:'second'}];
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
 for(const post of [false,true])for(let seed=0;seed<100;seed++){
  const s=night(),w=s.studio!;w.mission!.slate.seed=seed;
  if(post)s.company.debutDay=83;
  if(seed%2)s.feed={posts:[{kind:'official',at:1}]} as typeof s.feed;
  for(let week=2;week<14;week++){
   w.week=week+(post?94:0);
   for(let d=0;d<5;d++){
    const day=w.week*7+d;s.day=w.started=w.day=day;
    const def=catalog[(seed+week*5+d)%catalog.length]!;
    const task=def.tasks[0]!,t=taskDef(task)!;
    const members=s.members.map(m=>m.id).sort(a=>a===def.lead?-1:1).slice(0,t.arity);
    w.receipts=[{...w.receipts[0]!,id:'job/'+day,day,task,members,approach:def.approach??t.approaches[0]!.id,
     note:def.clip?'네 명 합동 촬영 완료':''}];
    const e=openStory(s,R);if(!e)continue;
    if(e.options)answerStory(s,e.id,e.source,seed%2);
    counts.set(e.id,(counts.get(e.id)??0)+1);total++;
   }
   const rows=(w.stories??[]).filter(e=>Math.floor(e.day/7)===w.week);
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
 ['W15','pr_fan','live','letter'],
] as const)it(id+' 업무 방식과 답변한 당사자가 모두 맞아야 재회한다',()=>{
 const first=period(night(14,task,['T02'],mode),id);
 const scene=candidates(first,R).find(x=>x.id===id)!;
 expect(scene.cast).toEqual(['T02']);
 expect(candidates(period(night(14,task,['T02'],other),id),R).some(x=>x.id===id)).toBe(false);
 first.studio!.stories=[scene];
 expect(answerStory(first,id,scene.source,1)).toBe(true);
 const saved=deserialize(serialize(first));
 function again(member:string,approach:string){
   const s=period(night(16,task,[member],approach),id);
   s.studio!.stories=saved.studio!.stories;
   return candidates(s,R).find(x=>x.parent===id);
 }
 expect(again('T01',mode)).toBeUndefined();
 expect(again('T02',other)).toBeUndefined();
 expect(again('T02',mode)?.body).toBe(scene.options![1]!.later);
});

// ── 숙소 생활 20편(W16 + H02~H20) ───────────────────────────────────────────
import bible from '../../04-scenario/event-production-bible.md?raw';
const ALL4=['T01','T02','T03','T20'];
// 원고(§11 · §10 W16)의 숙번호 → 게임 사건 번호. 숙01은 W16과 같은 편이라 한 번만 등록한다.
const dorm:Record<string,string>={'숙01':'W16',...Object.fromEntries(Array.from({length:19},(_,i)=>['숙'+String(i+2).padStart(2,'0'),'H'+String(i+2).padStart(2,'0')]))};
const md=bible.split(/\r?\n/);
// 원고 → 데이터 변환 규칙은 기존 W13~15 연결과 같다: 빈 줄을 없애 한 줄씩, 인용 표시(> )를 벗김, 머리 줄(업무 · task / approach)과 앵커는 제외.
function manuscript(key:string){
 const at=md.findIndex(l=>new RegExp('^### '+(key==='숙01'?'W16':key)+'　').test(l));
 expect(at,key).toBeGreaterThan(0);
 let end=md.length;
 for(let i=at+1;i<md.length;i++)if(/^##+ /.test(md[i]!)){end=i;break;}
 const body=md.slice(at+1,end).filter(l=>!l.startsWith('<a id'));
 const mark=body.map((l,i)=>/^\*\*[①②]　/.test(l)?i:-1).filter(i=>i>=0);
 expect(mark,key).toHaveLength(2);
 const text=(rows:string[])=>rows.map(l=>l.replace(/^> ?/,'')).filter(l=>l.trim()!=='').join('\n');
 const head=body.slice(0,mark[0]).filter(l=>l.trim()!==''&&!/^숙소 휴식 · rest_dorm \/ dorm$/.test(l));
 const title=md[at]!.replace(/^### \S+　/,'').replace(/ · 통독용 초안$/,'');
 const options=mark.map((m,k)=>{
  const part=body.slice(m+1,mark[k+1]??body.length);
  const q=part.findIndex(l=>l.startsWith('> **다시 만났을 때**'));
  expect(q,key).toBeGreaterThan(0);
  return {label:body[m]!.replace(/^\*\*[①②]　/,'').replace(/\*\*\s*$/,''),
   result:text(part.slice(0,q)),
   later:text(part.slice(q).filter(l=>l.startsWith('>')&&!l.startsWith('> **다시 만났을 때**')))};
 });
 return {title,body:text(head),options};
}
const isDorm=(d:{id:string})=>Object.values(dorm).includes(d.id);
const dormDefs=catalog.filter(isDorm);
// 표의 우선순위(P0 6 · P1 7 · P2 7)와 참여 조건: 공통 6(넷) · 개인 8(당사자) · 조합 6(두 명 모두)
const plan:Record<string,{who:string[];tier:string}>={
 '숙01':{who:ALL4,tier:'P0'},'숙02':{who:ALL4,tier:'P1'},'숙03':{who:ALL4,tier:'P1'},'숙04':{who:ALL4,tier:'P0'},'숙05':{who:ALL4,tier:'P2'},'숙06':{who:ALL4,tier:'P2'},
 '숙07':{who:['T01'],tier:'P0'},'숙08':{who:['T01'],tier:'P2'},'숙09':{who:['T02'],tier:'P1'},'숙10':{who:['T02'],tier:'P2'},
 '숙11':{who:['T03'],tier:'P1'},'숙12':{who:['T03'],tier:'P2'},'숙13':{who:['T20'],tier:'P0'},'숙14':{who:['T20'],tier:'P1'},
 '숙15':{who:['T01','T02'],tier:'P1'},'숙16':{who:['T01','T03'],tier:'P2'},'숙17':{who:['T01','T20'],tier:'P0'},
 '숙18':{who:['T02','T03'],tier:'P1'},'숙19':{who:['T02','T20'],tier:'P0'},'숙20':{who:['T03','T20'],tier:'P2'},
};
function dormNight(id:string,day:number,drop:string[]=[],task='rest_dorm',approach='dorm'){
 const s=period(night(day,task,[],approach),id);
 s.members=s.members.filter(m=>!drop.includes(m.id));
 return s;
}
it('숙소 생활 20편은 숙01(W16)을 한 번만 포함해 모두 등록되고 원고와 글자 그대로 같다',()=>{
 expect(Object.keys(dorm)).toHaveLength(20);
 expect(dormDefs).toHaveLength(20);
 expect(new Set(catalog.map(d=>d.id)).size).toBe(catalog.length);
 expect(catalog.some(d=>d.id==='H01')).toBe(false);
 expect(catalog.filter(d=>d.title==='다 보고 나면 깨워 줘')).toHaveLength(1);
 for(const [key,id] of Object.entries(dorm)){
  const def=catalog.find(d=>d.id===id)!,m=manuscript(key);
  expect(def.tasks,id).toEqual(['rest_dorm']);expect(def.approach,id).toBe('dorm');
  expect(def.title,id).toBe(m.title);
  expect(def.body,id).toBe(m.body);
  expect(def.options,id).toHaveLength(2);
  for(const n of [0,1]){
   const o=def.options[n]!;
   expect(o.label,id+'/'+n).toBe(m.options[n]!.label);
   expect(o.result,id+'/'+n).toBe(m.options[n]!.result);
   expect(o.later,id+'/'+n).toBe(m.options[n]!.later);
  }
 }
});
it('기존 W04와 W01~W15는 그대로 두고 숙소 편은 따로 둔다',()=>{
 const w04=catalog.find(d=>d.id==='W04')!;
 expect(w04.title).toBe('일어나면 전화 줘');
 expect(dormDefs.some(d=>d.id==='W04')).toBe(false);
 expect(catalog.filter(d=>!isDorm(d)).map(d=>d.id)).toEqual(
  ['W01','W02','W03','W04','W05','W06','W07','W08','W09','W10','W11','W12','S01','T01','D01','J01','W13','W14','W15']);
});
it('참여 조건: 공통은 넷, 개인은 당사자, 조합은 두 명 모두가 숙소 휴식에 있어야 열린다',()=>{
 for(const [key,{who}] of Object.entries(plan)){
  const id=dorm[key]!,def=catalog.find(d=>d.id===id)!;
  const open=(drop:string[],task?:string,approach?:string)=>candidates(dormNight(id,14,drop,task,approach),R).some(e=>e.id===id);
  expect(open([]),id).toBe(true);
  // 필요한 사람이 한 명이라도 빠지면 열리지 않는다
  for(const m of who)expect(open([m]),id+' − '+m).toBe(false);
  // 필요 없는 사람이 빠진 날은 그대로 열린다(개인·조합 편)
  for(const m of ALL4.filter(x=>!who.includes(x)))expect(open([m]),id+' − '+m).toBe(who.length===4?false:true);
  // 연습실 기록 · 다른 방식은 숙소에 함께 있었다는 근거가 아니다
  expect(open([],'practice_group','routine'),id).toBe(false);
  expect(open([],'train_solo','vocal'),id).toBe(false);
  expect(open([],'rest_dorm','other'),id).toBe(false);
  expect(open([],'rest_one','solo'),id).toBe(false);
  // 개인 편은 lead가 당사자, 공통·조합 편은 lead 없이 cast로 모두를 요구한다(조합이 한 사람의 출연 횟수로 세어지지 않게)
  if(who.length===1){expect(def.lead).toBe(who[0]);expect(def.cast).toBeUndefined();}
  else{expect(def.lead).toBeUndefined();expect(def.cast).toEqual(who);}
  const e=candidates(dormNight(id,14),R).find(x=>x.id===id)!;
  expect(e.cast).toEqual(base.members.map(m=>m.id));
 }
});
it('재회 지연 일수는 시간이 걸리는 갈래에만 있고 그 전에는 열리지 않는다',()=>{
 const delays:Record<string,[number,number]>={H07:[3,3],H08:[3,3],H12:[3,2],H15:[2,2],H17:[3,3],H19:[0,1]};
 for(const d of dormDefs){
  const got=d.options.map(o=>(o as {delay?:number}).delay??0);
  expect(got,d.id).toEqual(delays[d.id]??[0,0]);
 }
 for(const [id,pair] of Object.entries(delays))for(const n of [0,1]){
  const need=pair[n]!;
  if(need<=1)continue;
  const first=dormNight(id,14);
  const e=candidates(first,R).find(x=>x.id===id)!;first.studio!.stories=[e];
  expect(answerStory(first,id,e.source,n)).toBe(true);
  const saved=deserialize(serialize(first)).studio!.stories;
  for(const day of [16,14+need-1]){
   if(day>=14+need)continue;
   const s=dormNight(id,day);s.studio!.stories=structuredClone(saved);
   expect(candidates(s,R).some(x=>x.parent===id),id+'/'+n+' day '+day).toBe(false);
  }
  const ok=dormNight(id,14+need);ok.studio!.stories=structuredClone(saved);
  expect(candidates(ok,R).find(x=>x.parent===id)?.body,id+'/'+n).toBe(e.options![n]!.later);
 }
});
for(const def of dormDefs)for(const n of [0,1])it(def.id+' 선택 '+n+' 즉시 반응 · 저장 뒤 재회 · 다시 읽기에서 당시 선택 유지',()=>{
 const gap=Math.max(2,(def.options[n] as {delay?:number}).delay??0);
 const s=dormNight(def.id,14);
 const e=candidates(s,R).find(x=>x.id===def.id)!;
 expect(e.body).toBe(def.body);
 s.studio!.stories=[e];
 expect(answerStory(s,e.id,e.source,n)).toBe(true);
 expect(tonight(s)?.options?.[n]?.result).toBe(def.options[n]!.result);
 // 저장 → 불러오기: 읽던 장면은 고른 선택과 반응을 그대로 보여 준다(원고를 나중에 바꿔도)
 const saved=deserialize(serialize(s));
 const old=tonight(saved)!;
 expect(old.answer).toBe(n);expect(old.body).toBe(def.body);expect(old.options![n]!.result).toBe(def.options[n]!.result);
 old.options![n]!.later='저장 당시의 뒷일';old.options![1-n]!.later='다른 갈래의 뒷일';
 const next=dormNight(def.id,14+gap);next.studio!.stories=deserialize(serialize(saved)).studio!.stories;
 const after=openStory(next,R)!;
 expect(after.id).toBe(def.id+'/after');expect(after.parent).toBe(def.id);
 expect(after.body).toBe('저장 당시의 뒷일');expect(after.options).toBeUndefined();
 // 다른 갈래의 뒷일은 나오지 않고, 같은 사건은 되풀이되지 않는다
 expect(after.body).not.toBe(def.options[1-n]!.later);
 const again=dormNight(def.id,14+gap+2);again.studio!.stories=next.studio!.stories;
 expect(candidates(again,R).some(x=>x.id===def.id||x.id===def.id+'/after')).toBe(false);
 // 재회도 당시 인원이 그대로여야 한다
 const other=dormNight(def.id,14+gap,['T20']);other.studio!.stories=deserialize(serialize(saved)).studio!.stories;
 expect(candidates(other,R).some(x=>x.parent===def.id)).toBe(false);
 // 실제 원고의 뒷일(저장 전 상태) 그대로 연결되는지
 const real=dormNight(def.id,14+gap);real.studio!.stories=[{...structuredClone(e),answer:n}];
 expect(openStory(real,R)?.body).toBe(def.options[n]!.later);
});
it('데뷔 전후 숙소 휴식에서 W04와 숙소 20편이 각 시기에 뽑힌다',()=>{
 const counts=new Map<string,number>();
 for(const era of ['W04','W16'])for(let seed=0;seed<400;seed++){
  const s=dormNight(era,14+seed%3*7);s.studio!.mission!.slate.seed=seed;s.studio!.week=Math.floor(s.day/7);
  const e=openStory(s,R);if(!e)continue;
  counts.set(e.id,(counts.get(e.id)??0)+1);
 }
 for(const id of ['W04',...dormDefs.map(d=>d.id)])expect(counts.get(id),id).toBeGreaterThan(0);
 console.log('dorm-night draws',Object.fromEntries([...counts].sort()));
});

import {openEvening,selectEvening} from '../src/core/studio-events';
import {planDuo} from '../src/core/duo';

it('퇴근 후 숙소는 빈 날만 선택하고 기록·재회는 업무 카드와 공유한다',()=>{
 const s=night(56,'co_report'),w=s.studio!;
 const before=serialize(s);
 const preview=selectEvening(s,R)!;
 expect(preview.source).toBe('visit/56');
 expect(serialize(s)).toBe(before);
 const e=openEvening(s,R)!;
 expect(e).toEqual(preview);
 expect(openEvening(s,R)).toBeUndefined();
 expect(answerStory(s,e.id,e.source,0)).toBe(true);
 const restored=deserialize(serialize(s));
 expect(tonight(restored)?.answer).toBe(0);
 expect(w.receipts.map(r=>r.task)).toEqual(['co_report']);
 const later=night(59,'rest_dorm',[],'dorm');
 later.studio!.stories=restored.studio!.stories;
 expect(selectEvening(later,R)?.parent).toBe(e.id);
 expect(selectEvening(night(),R)?.source).toBe('job/14');
});
it('휴무·휴가·강제 사건·답장일과 이미 충분히 읽은 주에는 숙소 제안을 보류한다',()=>{
 const s=night(56,'co_report'),w=s.studio!;
 expect(selectEvening(night(61,'co_report'),R)).toBeUndefined();
 w.jobs=[{task:'care_leave',approach:'leave',members:['T01']}];
 expect(selectEvening(s,R)).toBeUndefined();w.jobs=[];
 s.incidents.push({status:'open',blocking:true,day:55} as typeof s.incidents[number]);
 expect(selectEvening(s,R)).toBeUndefined();s.incidents=[];
 w.requests=[{id:'T01',day:55,end:56}];
 expect(selectEvening(s,R)).toBeUndefined();w.requests=[];
 const busy=night(53,'co_report');
 busy.studio!.requests=[{id:'T01',day:49,end:50,reunion:51},{id:'T02',day:50,end:51,reunion:52}];
 expect(selectEvening(busy,R)).toBeUndefined();
});
it('초반 도입과 촬영을 비우고 같은 주의 연습 조합을 제한한다',()=>{
 const s=start();
 expect(planDuo(s,[routine()],R)).toBeUndefined();
 s.day=8;expect(planDuo(s,[routine()],R)).toBeDefined();
 s.day=9;expect(planDuo(s,[routine()],R)).toBeUndefined();
 s.duo=[{id:'준01',day:8,event:'a',gains:[]}];
 s.day=10;expect(planDuo(s,[routine()],R)).toBeUndefined();
 s.day=14;expect(planDuo(s,[routine()],R)?.scene.id).toBe('준02');
 s.members=s.members.filter(m=>m.id==='T01'||m.id==='T20');
 expect(planDuo(s,[routine()],R)?.scene.id).toBe('준02');
 s.members=s.members.slice(0,1);
 expect(planDuo(s,[routine()],R)).toBeUndefined();
});
it('월말 미달로 주간표가 열리지 않아도 보충 연습을 마치면 조합과 숙소가 이어진다',()=>{
 const s=start(21);
 s.day=28;s.hand=null;
 s.opening!.drill={from:27,to:33,task:R.opening.drill.task};
 ensureHand(s,R);
 expect(act.hand.start(s)).toBe(true);
 for(let i=0;i<20&&s.phase==='running';i++){
   for(const incident of s.incidents)incident.status='done';
   if(s.chat)s.chat.call=null;
   act.finishAll(s);
 }
 for(const incident of s.incidents)incident.status='done';
 expect(s.duo?.at(-1)?.day).toBe(28);
 expect(openEvening(s,R)?.source).toBe('visit/28');
});
it('혼자 남은 멤버의 개인 편을 같은 주에 소진하지 않고 다음 주에 이어 읽는다',()=>{
 const s=night(70,'rest_dorm',[],'dorm');
 s.members=s.members.filter(m=>m.id==='T20');
 const e=openEvening(s,R)!;
 expect(e.lead).toBe('T20');
 expect(answerStory(s,e.id,e.source,0)).toBe(true);
 const later=night(73,'rest_dorm',[],'dorm');
 later.members=s.members;later.studio!.stories=s.studio!.stories;
 expect(candidates(later,R).some(x=>x.parent===e.id)).toBe(false);
 const next=night(77,'co_report');
 next.members=s.members;next.studio!.stories=s.studio!.stories;
 expect(openEvening(next,R)?.parent).toBe(e.id);
});
