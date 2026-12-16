import {describe,it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureChat,answerCall,chooseCall,callOptions,laterCall,expireLaterCall} from '../src/core/chat';
import {freshLink} from '../src/core/link-events';
import {serialize,deserialize} from '../src/core/save';
import {postRows} from '../src/core/post';
import {question,questionId,scriptId,planOf,rehearsal,workAction} from '../src/core/call-work';

function incoming(){
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
 s.day=36;s.phase='morning';
 s.link=freshLink();
 const id='call36:T03:lkl01';
 s.link.ev.l01={i:0,start:s.day,due:s.day,wait:id,picks:{},done:false};
 ensureChat(s).call={id,at:s.day*1440+s.minute,member:'T03',script:scriptId,status:'ring',urgent:false,thread:null};
 return s;
}
const row=(s:ReturnType<typeof incoming>)=>postRows(s,R).find(x=>x.id===questionId);
describe('남도하 질문지 전화',()=>{
 it('멈춤 전에는 먼저 대답할 수 없다. 저장 후 듣지 않은 말은 전문에서 빠진다',()=>{
  const start=incoming();expect(answerCall(start,R)).toBe(true);
  expect(chooseCall(start,'goggles',R)).toBe(false);
  start.chat!.call!.cursor=2;
  const s=deserialize(serialize(start));
  expect(chooseCall(s,'goggles',R)).toBe(true);
  expect(chooseCall(s,'goggles',R)).toBe(false);
  expect(s.chat!.threads.find(t=>t.id===s.chat!.call!.thread)!.lines.some(l=>l.text.includes('맨 뒷장'))).toBe(false);
  expect(s.chat!.threads.filter(t=>t.id.endsWith(':page'))).toHaveLength(1);
  expect(question(s)?.prop).toBe(true);
  expect(row(s)).toBeUndefined();
  expect(workAction(s,'draft')).toBe(true);
  expect(row(s)?.bucket).toBe('need');
 });
 it('초안 확인 후 한 번만 발송하고 다음 날 회신으로 인사 순서가 바뀐다',()=>{
  const start=incoming();answerCall(start,R);
  expect(callOptions(start,R).map(x=>x.id)).toEqual(['1','2']);
  expect(chooseCall(start,'1',R)).toBe(true);
  const s=deserialize(serialize(start));
  expect(row(s)?.state).toBe('need');
  expect(workAction(s,'send')).toBe(true);
  expect(workAction(s,'send')).toBe(false);
  expect(rehearsal(s,'practice_group')).toBeUndefined();
  s.day++;
  expect(planOf(s,question(s)!)).toBe('first');
  expect(rehearsal(s,'practice_group')).toContain('오프닝');
  expect(rehearsal(s,'practice_group')).toBeUndefined();
 });
 it('마감 후 보낸 요청은 현장 소개로 대처한다',()=>{
  const s=incoming();answerCall(s,R);chooseCall(s,'1',R);s.day++;
  workAction(s,'send');s.day++;
  expect(row(s)?.bucket).toBe('need');
  expect(workAction(s,'relay')).toBe(true);
  expect(rehearsal(s,'train_team4')).toContain('마이크');
 });
 it('도하가 직접 소개할 때 다른 업무에 소모되지 않는다',()=>{
  const s=incoming();answerCall(s,R);chooseCall(s,'2',R);
  expect(row(s)).toBeUndefined();expect(rehearsal(s,'rest_dorm')).toBeUndefined();
  expect(rehearsal(s,'practice_group')).toContain('마이크');
 });
 it('보류 후 다시 걸거나 놓친다. 부재중에는 업무가 생기지 않는다',()=>{
  const s=incoming();laterCall(s);const saved=deserialize(serialize(s));
  expect(answerCall(saved,R)).toBe(true);expireLaterCall(s,R);
  expect(s.chat?.call?.status).toBe('missed');expect(question(s)).toBeUndefined();
 });
});
