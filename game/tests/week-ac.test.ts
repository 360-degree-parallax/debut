import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,launch,issue,solo,routine,rest,type Job} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';

function setup(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  return s;
}
import {arrange,board,scheduleOptions,category} from '../src/core/week-ac';
import {bundle,dayJobs} from '../src/core/week-grid';
import {preflight} from '../src/core/preflight';
import {growthReport} from '../src/core/week-growth';
import {saveEdit,confirmWeek} from '../src/core/week-plan';
const drill=(id:string,approach:string):Job=>({...solo(id),approach});
const report:Job={task:'co_report',approach:'plain',members:[]};
it('일괄 변경은 고정과 주말을 보존하고 취소 전에는 원본 불변',()=>{
 const s=setup(),w=draft(s,R),id=s.members[0]!.id;
 w.pinned=['1-pm'];
 const a=arrange(s,w,R,[5,6,9],{...drill(id,'rap'),watch:true});
 expect(a.error).toBe('');
 expect(a.edits).toHaveLength(2);
 expect(a.skipped).toHaveLength(1);
 expect(w.afternoons?.[4]).toBeUndefined();
 expect(board(s,a.next,R)).toHaveLength(10);
 expect(saveEdit(s,w,a.next,R)).toBe('');
 expect(confirmWeek(s,s.studio!,R)).toBe(true);
 expect(deserialize(serialize(s)).studio?.afternoons?.[4]?.watch).toBe(true);
});
it('같은 시간 두 연습과 참관은 120분, 기력과 결과는 한 번만 적용',()=>{
 let s=setup();
 const [a,b,c]=s.members.map(m=>m.id) as [string,string,string];
 const two=arrange(s,draft(s,R),R,[0],{...drill(a,'dance'),alongside:[drill(b,'rap')],watch:true});
 expect(two.error).toBe('');
 const w=two.next;
 expect(preflight(s,w,R).rows.map(r=>r.ids)).toEqual([[a],[b]]);
 expect(growthReport(s,w,R).filter(x=>x.slots.length)).toHaveLength(2);
 expect('energy' in preflight(s,w,R)).toBe(false); // 참관도 기력 비용 없음
 expect(launch(s,w,R)).toBe(true);
 act.start(s);s=deserialize(serialize(s));act.finishAll(s);
 expect(s.minute).toBe(R.dayStartMinute+120);
 expect('energy' in s.manager).toBe(false);
 expect(s.studio?.receipts).toHaveLength(2);
 expect(s.studio?.receipts.filter(r=>r.parallel[c])).toHaveLength(1);
 expect(s.studio?.receipts.some(r=>r.parallel[b])).toBe(false);
});
it('보고서를 곁들여도 연습은 그대로이고, 같은 멤버가 겹치면 막는다',()=>{
 const s=setup(),id=s.members[0]!.id;
 const a=arrange(s,draft(s,R),R,[0],{...drill(id,'dance'),watch:true});
 expect(a.error).toBe('');
 const b=arrange(s,a.next,R,[0],{...drill(id,'dance'),alongside:[report]});
 expect(b.error).toBe('');
 const j=b.next.jobs[0]!;
 expect(bundle(j).map(x=>x.task)).toEqual(['train_solo','co_report']);
 expect(j.watch).toBeFalsy();
 j.alongside=[solo(id)];
 expect(issue(s,b.next,R)).toBeTruthy();
});
it('같은 난수에서 참관은 실제 성장도 예상 성장도 바꾸지 않는다(DEC-318)',()=>{
 function practice(pair:boolean){
  const s=setup(),id=s.members[0]!.id;
  const {next}=arrange(s,draft(s,R),R,[0],{...drill(id,'dance'),...(pair?{watch:true}:{})});
  const estimate=growthReport(s,next,R)[0]!.estimated[1]!;
  expect(launch(s,next,R)).toBe(true);
  act.start(s);act.finishAll(s);
  return {estimate,actual:s.members[0]!.skills.dance};
 }
 const a=practice(false),b=practice(true);
 expect(b.estimate).toEqual(a.estimate);
 expect(b.actual).toBeCloseTo(a.actual);
});
it('네 멤버와 매니저가 동시에 일해도 원안 이행은 한 칸이며 재정산되지 않는다',()=>{
 const s=setup();
 const [first,...others]=s.members.map(m=>solo(m.id));
 const all=arrange(s,draft(s,R),R,[0],{...first!,alongside:[...others,report]});
 expect(all.error).toBe('');
 const w=all.next;
 s.studio=w;
 expect(confirmWeek(s,w,R)).toBe(true);
 expect(launch(s,s.studio!,R)).toBe(true);
 act.start(s);act.finishAll(s);act.finishAll(s);
 expect(s.studio!.receipts).toHaveLength(s.members.length+1);
 expect(s.studio!.plan!.completed).toEqual(['0-am']);
 expect(s.studio!.plan!.orders!['0-am']).toEqual([]);
 expect(s.minute).toBe(R.dayStartMinute+120);
});

it('제안 없는 평일에도 연습·콘텐츠·케어·매니저를 각각 고를 수 있다',()=>{
 const s=setup();
 s.hand!.cards=[];
 for(const d of [0,1,4]){
  const options=scheduleOptions(s,d,R);
  expect(new Set(options.map(category))).toEqual(new Set([0,1,2,3]));
  expect(options.some(x=>x.task==='field_shoot')).toBe(false);
 }
});
for(const [task,arity] of [['train_variety',1],['pr_fan',1],['care_talk',1],['sched_rest',1],['rel_meal',2],['pr_monitor',0],['co_report',0]] as const){
 it(task+' 선택 → 여러 칸 → 저장 → 실행',()=>{
  const s=setup(),w=draft(s,R);
  const option=scheduleOptions(s,1,R).find(j=>j.task===task&&!j.card)!;
  const job={...option,members:s.members.slice(0,arity).map(m=>m.id)};
  const a=arrange(s,w,R,[0,6],job);
  expect(a.error).toBe('');
  expect(a.edits).toHaveLength(2);
  expect(saveEdit(s,w,a.next,R)).toBe('');
  const saved=deserialize(serialize(s));
  expect(saved.studio!.afternoons![1]).toMatchObject(job);
  expect(launch(saved,saved.studio!,R)).toBe(true);
  act.start(saved);act.finishAll(saved);
  expect(saved.studio?.receipts[0]).toMatchObject(job);
 });
}
it('제안 중복과 해금되지 않은 방식은 거절한다',()=>{
 const s=setup(),w=draft(s,R);
 const job={task:'pr_fan',approach:'concept',members:[s.members[0]!.id]}; // 자유 라이브(live)는 DEC-178부터 주간 기본, 질문 골라 주기(qna)는 DEC-177로 삭제, 영상 편지(letter)는 기본 → 아직 안 열린 콘셉트(concept)
 expect(arrange(s,w,R,[0],job).error).toBeTruthy();
 expect(arrange(s,w,R,[0,5],{...job,card:'sample'}).error).toContain('오늘 한 칸');
 expect(scheduleOptions({...s,day:0},0,R).some(x=>!x.card&&x.task==='pr_fan')).toBe(false);
});
it('여러 날 빈칸에 한 번에 넣어도 원본은 그대로다',()=>{
 const s=setup();s.day=14;
 const w=draft(s,R),before=JSON.stringify(w);
 const out=arrange(s,w,R,[1,7],routine());
 expect(out.error).toBe('');
 expect(dayJobs(out.next,1)).toContainEqual({...routine(),half:'am'});
 expect(dayJobs(out.next,2)).toContainEqual({...routine(),half:'pm'});
 expect(JSON.stringify(w)).toBe(before);
});
it('전용 카드 · 고정 · 지난 날은 건드리지 않고, 주말은 칸에 없다',()=>{
 const s=setup();s.day=15;
 const w=draft(s,R);
 w.pinned=['2-am'];
 expect(arrange(s,w,R,[2],rest())).toMatchObject({next:w,edits:[]});
 expect(arrange(s,w,R,[2],rest()).error).toContain('고정');
 expect(arrange(s,w,R,[0],rest())).toMatchObject({next:w,edits:[]});
 expect(arrange(s,w,R,[9],{...routine(),card:'once'}).error).toContain('오늘 한 칸');
 expect(board(s,w,R).every(c=>c.day<5)).toBe(true);
});
