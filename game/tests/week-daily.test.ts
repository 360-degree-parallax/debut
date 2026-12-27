// DEC-197 「한 번 정하고 하루씩」의 엔진: 확정 뒤 잠금 · 하루 마감 직전 멈춤 · 다음 날 버튼 한 번.
import {answerStories} from './answer-stories';
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek,saveEdit,WEEK_LOCKED} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {replaceJob} from '../src/core/week-grid';
import {serialize,deserialize} from '../src/core/save';
import {focusPrompt,resolveFocus} from '../src/core/week-choice';
import {answerWeekend} from '../src/core/weekend';
import {tutPick} from '../src/core/tutscene';

function setup(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=70;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[],free:true} as never;
  ensureHand(s,R);
  return s;
}
function confirmed(daily:boolean,acts=['live','live']){
  const s=setup();
  let w=draft(s,R);
  acts.forEach((id,b)=>{const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily})).toBe(true);
  return s;
}
const change=(s:ReturnType<typeof setup>,d:number)=>{
  const w=draft(s,R);
  return saveEdit(s,w,replaceJob(w,d,'am',0,{task:'rest_dorm',approach:'dorm',members:[]},R),R);
};

it('하루씩 확정한 주는 평일 칸을 못 바꾸고 비워 둔 금요일만 넣을 수 있다',()=>{
  const s=confirmed(true),before=JSON.stringify(s);
  expect(change(s,0)).toBe(WEEK_LOCKED);
  expect(change(s,3)).toBe(WEEK_LOCKED);
  expect(JSON.stringify(s)).toBe(before);
  const w=draft(s,R);
  expect(saveEdit(s,w,replaceJob(w,4,'am',-1,{task:'rest_dorm',approach:'dorm',members:[]},R),R)).toBe('');
});

it('예전 방식 확정은 지금처럼 고칠 수 있다',()=>{
  expect(change(confirmed(false),1)).not.toBe(WEEK_LOCKED);
});

it('하루 마감 직전에서 멈추고 다음 날 버튼은 한 번만 넘긴다',()=>{
  const s=confirmed(true);
  let first=act.week.run(s);
  // 답할 일(월요일 밤 전화)이 있으면 그 전에 멈춤. 거절하고 이어 가면 월요일 밤에서 다시 멈춤
  if(needsChoice(s,R)){act.chat.decline(s);first=act.week.run(s)}
  expect(needsChoice(s,R)).toBe('');
  expect([first.stop,s.day,s.phase]).toEqual(['day',70,'night']);
  expect(act.week.run(s).stop).toBe('day'); // 다시 불러도 넘어가지 않음
  expect(s.day).toBe(70);
  answerStories(s);
  const back=deserialize(serialize(s));
  expect([back.day,back.phase,back.studio?.plan?.daily]).toEqual([70,'night',true]);
  expect(act.week.next(back,70)).not.toBeNull();
  expect(back.day).toBe(71);
  const after=serialize(back);
  expect(act.week.next(back,70)).toBeNull(); // 연타
  expect(serialize(back)).toBe(after);
});

it('비워 둔 금요일은 기본 연습이 아니라 휴식으로 지나간다',()=>{
  const s=confirmed(true);
  s.day=74;s.hand=null;ensureHand(s,R); // 월~목을 지난 금요일 아침
  if(needsChoice(s,R)==='invite')answerWeekend(s,R,s.day,false);
  for(let k=0;k<9;k++){const x=tutPick(s,R,'morning');if(!x)break;act.tut.done(s,x.id)}
  if(needsChoice(s,R)==='morning')act.chat.decline(s);
  expect(needsChoice(s,R)).toBe('');
  act.week.run(s);
  if(s.phase==='running'){const f=focusPrompt(s,R);if(!resolveFocus(s,R,f?.current??f?.options[0]?.id))delete s.studio!.checkIn;act.week.run(s)}
  expect([s.day,s.phase]).toEqual([74,'night']);
  expect(s.studio!.actual?.[4]?.map(j=>j.task)).toEqual(['rest_dorm']);
});
