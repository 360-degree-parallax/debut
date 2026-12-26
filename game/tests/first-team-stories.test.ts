import { it,expect } from 'vitest';
import { act,F,R } from '../src/game';
import { newGame } from '../src/core/setup';
import { openEight,forceIncident } from '../src/core/incidents';
import { personalDraft,offDay,fiftieth,afterPair,evaluationMemory,nextPractice,pitches } from '../src/core/first-team-stories';
import { takeAfter,takeLines,takeText } from '../src/core/free-eight';
import { reviewPlan,ensureFeed,publishEight,reviewDraft } from '../src/core/feed';
import { scoopArticle } from '../src/core/scoop';
import { videoJob,duoDone } from '../src/core/duo-practice';
import type {GameState} from '../src/core/model';

const ids=['T01','T02','T03','T20'];
function start(seed=15){
 const s=newGame(seed,ids,R,F);
 s.firstWeek08={...s.firstWeek08,free:true} as GameState['firstWeek08'];
 s.day=21;s.minute=530;
 return s;
}
it.each(Object.keys(pitches))('%s · 제안 당사자와 실제 촬영한 두 사람, 공개 뒤 답글',key=>{
 const s=start(),pair=key.split('|'),copy=pitches[key]!;
 const i=forceIncident(s,'duo_request',[...pair].reverse())!;
 expect(i.members[0]).toBe(copy.from);
 expect(s.inbox.at(-1)?.text).toBe(copy.ask);
 expect(act.choose(s,i.uid,'pass_up')).toBeTruthy();
 s.duoSync={[key]:{opened:true,n:0,day:20}};
 const o={...videoJob(s)!,uid:'pair'};
 if(i.story?.door){
   s.running={order:o,startedAt:470,endsAt:590};
   const scene=openEight(s)!;
   expect(scene.id).toBe('door_mirror');
   act.choose(s,scene.uid,'mirror');
 }
 duoDone(s,R,o);
 expect(takeAfter(s,o,true)).toBeUndefined();
 duoDone(s,R,{...o.alongside![0]!,uid:'side'});
 const t=takeAfter(s,o,true)!;
 if(t.door){
   expect(takeText(t)).toContain('거울');
   expect(takeLines(t)[0]).toContain('거울');
 }else{
   expect(takeText(t)).toBe(copy.caption);
   expect(takeLines(t)).toEqual([copy.fan]);
 }
 const kept=JSON.parse(JSON.stringify(s));
 expect(publishEight(kept,R,t.key,'keep')).toBe(true);
 expect(publishEight(kept,R,t.key,'post')).toBe(false);
 expect(publishEight(s,R,t.key,'post')).toBe(true);
 expect(publishEight(s,R,t.key,'post')).toBe(false);
 afterPair(s);expect(i.story?.returned).toBeFalsy();
 s.minute+=3;afterPair(s);afterPair(s);
 if(t.door){
   expect(i.story?.returned).toBeFalsy();
   expect(evaluationMemory(s,27,true)).toContain('찍은');
   return;
 }
 expect(i.story?.returned).toBe(true);
 expect(s.inbox.filter(m=>m.id.startsWith(i.uid+'/published/'))).toHaveLength(copy.after.split('\n').length);
 expect(evaluationMemory(s,27,true)).toContain('찍은');
});
it.each(ids)('%s · 외출, 정산, 생일과 출석 보고',who=>{
 const s=start();
 for(const [name,choice] of [['family_call','send'],['settle_q','explain'],['birthday','party'],['skip_practice','ask']] as const){
  const i=forceIncident(s,name,[who])!;
  expect(i.story).toBeDefined();
  expect(act.choose(s,i.uid,choice)).toBeTruthy();
  expect(s.inbox.filter(m=>m.id===i.uid+'#reply')).toHaveLength(1);
  expect(act.choose(s,i.uid,choice)).toBeNull();
  if(name==='skip_practice'){
   s.day++;
   const o={uid:'abc',task:'train_solo',members:[who],approach:'dance'};
   expect(!!nextPractice(s,o)).toBe(!!i.story?.prepared);
   expect(nextPractice(s,o)).toBeUndefined();
  }
 }
});
it.each(['reveal','cover','wait'])('과거 기사 %s · 확인 기록과 기사 판정 일치',choice=>{
 const s=start();
 const i=forceIncident(s,'opinion_drop',[])!,msg=s.inbox.at(-1)!;
 const r=i.story!.report!;
 expect(scoopArticle(s,msg).body).toBe(r.body);
 expect(msg.text).not.toContain(r.check);
 act.choose(s,i.uid,choice);
 expect(s.life?.press.at(-1)?.truth).toBe(r.truth);
 expect(s.feed?.posts.filter(p=>p.text===r.statement).length??0).toBe(choice==='reveal'?1:0);
});
it.each(['ok','fix','block'] as const)('검수 %s · 자동 처리와 직접 답장 구분',choice=>{
 for(const auto of [false,true]){
  const s=start(),uid='draft:test';
  ensureFeed(s,R).tasks.push({uid,item:0,member:'T01',kind:'draft',status:'open',chosen:null,day:s.day+1});
  expect(reviewDraft(s,R,uid,choice,auto)).toBeNull();
  expect(s.inbox.some(m=>m.id.startsWith('review/'))).toBe(!auto);
 }
});
it('9주차와 예전 저장에는 소급하지 않는다',()=>{
 const s=start();s.day=56;
 expect(forceIncident(s,'family_call',['T01'])!.story).toBeUndefined();
 expect(evaluationMemory(s,55,true)).toBeUndefined();
});

it.each(ids)('같은 점심도 네 명의 검수 미리보기와 최종 글이 일치한다 · %s',member=>{
 for(const choice of ['ok','fix'] as const){
  const s=start(),uid='draft:lunch';
  const copy=personalDraft(s,member,1)!;
  ensureFeed(s,R).tasks.push({uid,item:1,member,kind:'draft',status:'open',chosen:null,day:s.day+1,personalCopy:copy});
  const preview=reviewPlan(s,uid)!;
  expect(reviewDraft(s,R,uid,choice)).toBeNull();
  const post=s.feed!.posts.at(-1)!;
  expect(post.text).toBe(preview.publish[choice]);
  expect(post.lines).toEqual([choice==='ok'?copy.comment:copy.revised]);
 }
});
it('다른 사람의 휴식으로는 미뤄 둔 외출 이야기가 열리지 않는다',()=>{
 const s=start(),i=forceIncident(s,'family_call',['T20'])!;
 act.choose(s,i.uid,'later');
 s.day++;
 const o={task:'sched_rest',uid:'rest',members:['T01'],approach:'half'};
 offDay(s,o);expect(i.story?.returned).toBeFalsy();
 o.members=['T20'];offDay(s,o);offDay(s,o);
 expect(s.inbox.filter(m=>m.id.startsWith(i.uid+'/rest/'))).toHaveLength(2);
});
it('첫 출근 50일은 한 번만 단체방에 남기고 팬에게는 공개하지 않는다',()=>{
 const s=start();s.day=49;
 fiftieth(s);fiftieth(s);
 expect(s.inbox.filter(m=>m.id.startsWith('day50/'))).toHaveLength(5);
 expect(s.feed?.posts.length??0).toBe(0);
});

it('기획 성공의 팬덤 보상은 공개 때 한 번, 보관과 실패 때는 없음',()=>{
 for(let seed=1;seed<=50;seed++){
  const s=start(seed),pair=['T01','T02'],key=pair.join('|');
  s.manager.xp.plan=R.skillLevels.at(-1)!;
  const i=forceIncident(s,'duo_request',pair)!;
  const before=s.group.fandom;
  act.choose(s,i.uid,'plan');
  expect(s.group.fandom).toBe(before);
  if(!i.story?.prepared)continue;
  s.duoSync={[key]:{opened:true,n:0,day:20,video:{day:s.day,members:pair}}};
  const o={uid:'duet',task:'pr_fan',approach:'letter',members:['T01'],duoSync:{video:true as const,with:'T02'}};
  expect(takeAfter(s,o,false)).toBeUndefined();
  const t=takeAfter(s,o,true)!;
  const archived=JSON.parse(JSON.stringify(s));
  publishEight(archived,R,t.key,'keep');
  expect(archived.group.fandom).toBe(before);
  expect(publishEight(s,R,t.key,'post')).toBe(true);
  const after=s.group.fandom;
  expect(after).toBeGreaterThan(before);
  expect(publishEight(s,R,t.key,'post')).toBe(false);
  expect(s.group.fandom).toBe(after);
  return;
 }
 throw Error('기획 성공 경로 미검증');
});
it('미룬 제안은 같은 짝의 다음 제안으로, 다른 짝에는 최초 제안으로 이어진다',()=>{
 const s=start(),first=forceIncident(s,'duo_request',['T01','T03'])!;
 act.choose(s,first.uid,'later');
 s.day+=15;
 const next=forceIncident(s,'duo_request',['T03','T01'])!;
 expect(s.inbox.find(m=>m.incident===next.uid)?.text).toBe(pitches['T01|T03']!.again);
 expect(evaluationMemory(s,55,true)).toBeUndefined();
 s.day+=15;
 const other=forceIncident(s,'duo_request',['T01','T20'])!;
 expect(s.inbox.find(m=>m.incident===other.uid)?.text).toBe(pitches['T01|T20']!.ask);
});
