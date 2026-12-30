import { afterStage, chooseEnding } from '../src/core/stage-day';
import {planOffer,sendReply} from '../src/core/post';
import {saveEdit} from '../src/core/week-plan';
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,launch,issue,solo} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';

function setup(seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  return s;
}
import {ensureActivity,resolveOrder} from '../src/core/activity';
import {prepareMissions,chooseMission} from '../src/core/mission-flow';
import {recordStudio} from '../src/core/studio';
import {targets,markReference,footage,recordPrep} from '../src/core/ending';
import {prepOptions} from '../src/core/week-ac';
import {addSignal,buzzBoard,publishEnding,airEnding,officialLeft} from '../src/core/feed';
import {saveBuzzLine,publicClip} from '../src/core/buzzNotes';
import {Rng} from '../src/core/rng';

function live(seed=3){
 const s=setup(seed);
 s.company.debutDay=6;
 const a=ensureActivity(s,R)!;
 a.phase='live';a.cycle=1;a.comeback=7;
 a.sched={11:{pm:{task:'act_live',show:'test',label:'금요일 생방',time:'18:00',approach:'quick',members:[]}}};
 prepareMissions(s,R);
 chooseMission(s,s.studio!.mission!.slate.ids[0]!,R);
 s.studio!.mission!.intro=undefined;
 return s;
}
it('기록은 편성을 바꾸지 않고 출처 변경과 저장 뒤에도 같은 방송에 남는다',()=>{
 const s=live(),a=targets(s)[0]!,before=JSON.stringify(s.studio);
 addSignal(s,R,'stage',['T20'],null,{},{kind:'task',id:'t',label:'음방'});
 const b=buzzBoard(s,R)[0]!;
 saveBuzzLine(s,R,b.id,0,'text');
 markReference(s,b.id,0,a);
 saveBuzzLine(s,R,b.id,0,'stage');
 expect(deserialize(serialize(s)).feed!.buzzNotes![0]!.air).toEqual(a);
 expect(JSON.stringify(s.studio)).toBe(before);
 markReference(s,b.id,0,a);
 expect(s.feed!.buzzNotes![0]!.air).toBeUndefined();
});
it('이번 주 열린 칸만 고르고 실제 완료한 합동 연습을 한 번 반영한다',()=>{
 const s=live(),a=targets(s)[0]!,w=draft(s,R);
 w.pinned=['2-pm'];
 const options=prepOptions(s,w,R,a,'duo');
 expect(options.every(o=>o.cell.day<4&&o.cell.key!==7)).toBe(true);
 const o=options.find(x=>x.cell.day===0);
 expect(o).toBeDefined();
 expect(launch(s,o!.result.next,R)).toBe(true);
 const q=s.queue.find(j=>j.ending)!;
 expect(q.ending?.kind).toBe('duo');
 const r=resolveOrder(s,q,700,new Rng(1),R);
 r.roll.grade='success';
 recordStudio(s,r,R);recordStudio(s,r,R);
 expect(s.endingRecords).toHaveLength(1);
 s.day=11;
 airEnding(s,R,'test','success');airEnding(s,R,'test','success');
 expect(s.endingRecords![0]?.aired).toBe('duo');
 expect(publicClip(s,s.endingRecords![0]!.buzz!)).toMatchObject({kind:'stage',ids:['T20','T02']});
});
it('개인 영상은 보류와 예약 중에 발행되지 않으며 공개는 하루 한 번',()=>{
 const s=live(),a=targets(s)[0]!;
 const j=prepOptions(s,draft(s,R),R,a,'solo').find(x=>x.cell.day===0)!.result.next.jobs.find(j=>j.ending)!;
 const before=buzzBoard(s,R).length;
 recordPrep(s,{...j,uid:'test'},'success');
 expect(footage(s)).toHaveLength(1);
 expect(buzzBoard(s,R)).toHaveLength(before);
 expect(officialLeft(s,R)).toBe(1);
 s.feed!.officialDay=s.day;
 expect(publishEnding(s,R,a)).toBe(false);
 s.day++;
 expect(publishEnding(s,R,a)).toBe(true);
 expect(publishEnding(s,R,a)).toBe(false);
 expect(officialLeft(s,R)).toBe(0);
 expect(footage(s)).toHaveLength(0);
 expect(buzzBoard(s,R)).toHaveLength(before+1);
});

it('무대일 · 활동 고정 · 결원 · 방송 뒤 날짜는 교체하지 않는다',()=>{
 const s=live(),a=targets(s)[0]!,w=draft(s,R);
 s.activity!.sched[8]={rest:true};
 expect(prepOptions(s,w,R,a,'duo').some(x=>x.cell.day===1||x.cell.day>=4)).toBe(false);
 s.members=s.members.filter(m=>m.id!=='T02');
 expect(prepOptions(s,w,R,a,'solo')).toHaveLength(0);
 expect(prepOptions(s,w,R,a,'duo')).toHaveLength(0);
});
it('다음 날 개인 영상 예약이 살고, 미완료 영상은 공개 불가',()=>{
 const s=live(),a=targets(s)[0]!,w=draft(s,R);
 const o=prepOptions(s,w,R,a,'solo').find(x=>x.cell.day===1&&x.cell.half==='am')!;
 expect(saveEdit(s,w,o.result.next,R)).toBe('');
 const next=deserialize(serialize(s));
 next.day++;
 const j=draft(next,R).jobs[0]!;
 expect(j.ending?.kind).toBe('solo');
 recordPrep(next,{...j,uid:'fail'},'fail');
 expect(publishEnding(next,R,a)).toBe(false);
 expect(footage(next)).toHaveLength(0);
});
it('본방 미채택은 이전 준비 업무를 팬에게 전하지 않는다',()=>{
 const s=live(),a=targets(s)[0]!;
 const j=prepOptions(s,draft(s,R),R,a,'duo').find(x=>x.cell.day===0)!.result.next.jobs.find(j=>j.ending)!;
 recordPrep(s,{...j,uid:'rehearsal'},'success');
 s.day=a.day;
 airEnding(s,R,a.show,'fail');
 const e=s.endingRecords![0]!;
 expect(e.aired).toBe('single');
 expect(publicClip(s,e.buzz!)).toMatchObject({ids:['T20']});
 expect(JSON.stringify(buzzBoard(s,R).find(x=>x.id===e.buzz))).not.toContain('태건');
});
it('실제 활동기 무대 결과를 읽고 본방이 끝난 뒤에만 반응을 연다',()=>{
 const s=live();s.day=11;
 expect(s.endingRecords).toBeUndefined();
 resolveOrder(s,{uid:'live',task:'act_live',members:[],approach:'quick'},900,new Rng(4),R);
 // DEC-204: 반응은 무대를 보고 엔딩에 누구를 잡을지 고른 뒤에 열림
 expect(s.endingRecords).toBeUndefined();
 afterStage(s,R);
 expect(chooseEnding(s,R,'T20')).toBe(true);
 expect(s.endingRecords?.[0]?.shot).toBe('first');
 expect(s.activity!.stages).toHaveLength(1);
});

it('POST 이동은 마감 전으로 한정되며 직전 고정된 후보는 거절한다',()=>{
 const s=live(5),w=draft(s,R),air=targets(s)[0]!;
 const opt=prepOptions(s,w,R,air,'duo').find(x=>x.cell.day===0&&x.cell.half==='am')!;
 expect(saveEdit(s,w,opt.result.next,R)).toBe('');
 // 저녁 일정이 있어도 오후가 비어 있으면 겹치지 않는다. 두 칸이 이어져야 하는 단체 촬영은 하나를 옮겨야 한다
 const full=draft(s,R),snack={task:'slot_snack',approach:'standard',members:[],half:'eve' as const};
 expect(saveEdit(s,full,{...full,jobs:[...full.jobs,snack]},R)).toBe('');
 expect(s.hand!.cards.filter(c=>c.task==='ext_meeting').map(c=>planOffer(s,R,c.uid)).map(p=>[p.state,p.conflict])).toEqual([['ok',false]]);
 const card=s.hand!.cards.find(c=>c.kind==='chance'&&planOffer(s,R,c.uid).moves.some(m=>m.jobIndex===0))!;
 const plan=planOffer(s,R,card.uid);
 expect(plan.moves.length).toBeGreaterThan(0);
 const mine=plan.moves.filter(m=>m.jobIndex===0); // 방송 준비(마감이 있는 일)를 옮기는 후보
 expect(mine.length).toBeGreaterThan(0);expect(mine.every(m=>m.day<air.day)).toBe(true);
 const move=mine[0]!;
 s.studio!.pinned=[move.day%7+'-am'];
 expect(sendReply(s,R,card.uid,{kind:'accept',move}).ok).toBe(false);
 expect(s.studio!.jobs[0]?.ending?.kind).toBe('duo');
 s.studio!.pinned=[];
 expect(sendReply(s,R,card.uid,{kind:'accept',move}).ok).toBe(true);
 expect(s.studio!.calendar[move.day%7]?.ending?.day).toBe(air.day);
});
