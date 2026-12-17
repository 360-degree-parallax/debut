import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,launch,issue,solo} from '../src/core/studio';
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
import {bundle} from '../src/core/week-grid';
import {preflight} from '../src/core/preflight';
import {growthReport} from '../src/core/week-growth';
import {saveEdit,confirmWeek} from '../src/core/week-plan';
it('일괄 변경은 고정과 주말을 보존하고 취소 전에는 원본 불변',()=>{
 const s=setup(),w=draft(s,R),id=s.members[0]!.id;
 w.pinned=['1-pm'];
 const a=arrange(s,w,R,[5,6,9],id,'rap',true);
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
 const one=arrange(s,draft(s,R),R,[0],a,'dance',true);
 const two=arrange(s,one.next,R,[0],b,'rap');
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
it('매니저 교체 시 기존 연습을 보존하고 중복 멤버 차단',()=>{
 const s=setup(),id=s.members[0]!.id;
 const a=arrange(s,draft(s,R),R,[0],id,'dance',true);
 const b=arrange(s,a.next,R,[0],'manager','report');
 expect(b.error).toBe('');
 const j=b.next.jobs[0]!;
 expect(bundle(j).map(x=>x.task)).toEqual(['train_solo','co_report']);
 expect(j.watch).toBeFalsy();
 j.alongside=[solo(id)];
 expect(issue(s,b.next,R)).toBeTruthy();
});
it('같은 난수에서 참관의 실제 성장과 예상 성장은 같은 값만큼 증가한다',()=>{
 function practice(pair:boolean){
  const s=setup(),id=s.members[0]!.id;
  const {next}=arrange(s,draft(s,R),R,[0],id,'dance',pair);
  const estimate=growthReport(s,next,R)[0]!.estimated[1]!;
  expect(launch(s,next,R)).toBe(true);
  act.start(s);act.finishAll(s);
  return {estimate,actual:s.members[0]!.skills.dance};
 }
 const a=practice(false),b=practice(true);
 expect(b.estimate.max-a.estimate.max).toBe(R.weekPlan.watchPoints);
 expect((b.actual-a.actual)*R.studio.pointScale).toBeCloseTo(R.weekPlan.watchPoints);
});
it('네 멤버와 매니저가 동시에 일해도 원안 이행은 한 칸이며 재정산되지 않는다',()=>{
 const s=setup();
 let w=draft(s,R);
 for(const m of s.members)w=arrange(s,w,R,[0],m.id,'vocal').next;
 w=arrange(s,w,R,[0],'manager','report').next;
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
  const a=arrange(s,w,R,[0,6],s.members[0]!.id,job);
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
 expect(arrange(s,w,R,[0],job.members[0]!,job).error).toBeTruthy();
 expect(arrange(s,w,R,[0,5],job.members[0]!,{...job,card:'sample'}).error).toContain('오늘 한 칸');
 expect(scheduleOptions({...s,day:0},0,R).some(x=>!x.card&&x.task==='pr_fan')).toBe(false);
});
