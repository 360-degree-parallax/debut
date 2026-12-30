// DEC-178 잠긴 활동 카드(화보 · 라이브 방송 · 외부 활동) 살리기.
import {tutPick} from '../src/core/tutscene';
import {bondView} from '../src/core/bond-scenes';
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {blockOfferExpires,blockOfferTask,ensureHand,plannedCards} from '../src/core/hand';
import {draft,pendingCheckIn,answerCheckIn} from '../src/core/studio';
import {weekendInvite,answerWeekend} from '../src/core/weekend';
import {openIncidents,incidentDef,optionOpen} from '../src/core/incidents';
import {declineCall} from '../src/core/chat';
import {openEval} from '../src/core/opening';
import {saveEdit,confirmWeek} from '../src/core/week-plan';
import {board} from '../src/core/week-ac';
import {bundle} from '../src/core/week-grid';
import {assignBlock,blockOptions,blockView,actFor} from '../src/core/week-blocks';
import {autoReason,runWeekdays} from '../src/core/week-auto';
import type {GameState,HandCard} from '../src/core/model';

function setup(seed=3,day=7){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[]} as never;
  s.firstWeek08!.free=true; // 실제 화면은 enterMain이 첫 주부터 본편으로 연다(첫 주 안내 없음)
  s.hand!.cards=s.hand!.cards.filter(c=>!blockOfferTask(R,c.task));
  return s;
}
function offer(s:GameState,task:string,expires:number):HandCard{
  const c:HandCard={uid:'h'+s.day+'.t'+task,kind:'chance',task,approach:null,members:[],reason:'시험용 제안',need:null,day:s.day,expires};
  if(task==='field_escort')c.members=[s.members[0]!.id];
  s.hand!.cards.push(c);
  return c;
}

it('블록용 제안은 다음 주 금요일까지, 일부는 그다음 주 금요일까지 남는다',()=>{
  // 수요일(내부 day 9)에 들어온 제안: 다음 주 금요일 = 18, 그다음 주 금요일 = 25
  const ends=Array.from({length:200},(_,i)=>blockOfferExpires(9,'h9.'+i,10,R));
  expect(new Set(ends)).toEqual(new Set([18,25]));
  const long=ends.filter(x=>x===25).length/ends.length;
  expect(long).toBeGreaterThan(R.weekBlocks.offers.longShare-0.15);
  expect(long).toBeLessThan(R.weekBlocks.offers.longShare+0.15);
  // 원래 시한이 더 길면 그대로
  expect(blockOfferExpires(9,'h9.0',40,R)).toBe(40);
  expect(blockOfferTask(R,'field_shoot')).toBe(true);
  expect(blockOfferTask(R,'ext_meeting')).toBe(false);
});

it('라이브 방송은 멤버마다 자유 라이브를 같은 칸에서 한다',()=>{
  const s=setup();
  const r=assignBlock(s,draft(s,R),R,0,'fanlive');
  expect(r.error).toBe('');
  const cells=board(s,r.next,R).filter(c=>c.day<1&&!c.fixed&&c.half!=='eve');
  expect(cells.length).toBeGreaterThan(0);
  for(const c of cells){
    const jobs=bundle(c.job!);
    expect(jobs).toHaveLength(s.members.length);
    for(const j of jobs)expect([j.task,j.approach]).toEqual(['pr_fan','live']);
    expect(actFor(s,R,c.job)).toBe('fanlive');
  }
  expect(saveEdit(s,draft(s,R),r.next,R)).toBe('');
});

it('화보 촬영 제안은 블록의 첫 칸 하나에 들어가고 나머지는 각자 연습, 같은 제안을 두 번 넣지 못한다',()=>{
  const s=setup();
  const c=offer(s,'field_shoot',18);
  let w=draft(s,R);
  const r=assignBlock(s,w,R,1,'photo');
  expect(r.error).toBe('');
  w=r.next;
  const cells=board(s,w,R).filter(x=>x.day===1);
  const withCard=cells.filter(x=>x.job?.card===c.uid);
  expect(withCard).toHaveLength(1);
  expect(withCard[0]!.fixed).toBe(false);
  for(const x of cells.filter(x=>x.job&&x.job.card!==c.uid))expect(bundle(x.job!).every(j=>j.task==='train_solo')).toBe(true);
  const v=blockView(s,w,R,1);
  expect([v.act,v.mixed]).toEqual(['photo',false]);
  expect(assignBlock(s,w,R,2,'photo').error).toBe(R.weekBlocks.text.offerUsed);
  // 블록을 다른 활동으로 바꾸면 제안은 빠지고 다른 날에 다시 넣을 수 있다
  const back=assignBlock(s,w,R,1,'practice');
  expect(back.error).toBe('');
  expect(board(s,back.next,R).some(x=>x.job?.card===c.uid)).toBe(false);
  expect(assignBlock(s,back.next,R,2,'photo').error).toBe('');
  expect(saveEdit(s,draft(s,R),w,R)).toBe('');
  expect(plannedCards(s).has(c.uid)).toBe(true);
});

it('시한이 블록 전에 끝나는 제안은 그 블록에 못 넣는다',()=>{
  const s=setup();
  offer(s,'field_shoot',8); // 화요일까지
  const w=draft(s,R);
  expect(assignBlock(s,w,R,1,'photo').error).toBe('');
  expect(assignBlock(s,w,R,2,'photo').error).toBe(R.weekBlocks.text.offer);
});

it('블록에 넣은 제안은 평일 자동 진행에서 그날 실제로 쓰이고 손패에서 빠진다',()=>{
  const s=setup(5);
  const c=offer(s,'field_shoot',18);
  let w=draft(s,R);
  for(const [b,id] of [[0,'practice'],[1,'photo'],[2,'dorm']] as const){const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next}
  expect(saveEdit(s,draft(s,R),w,R)).toBe('');
  expect(confirmWeek(s,s.studio!,R)).toBe(true);
  const hooks={start:(x:typeof s)=>act.start(x),finish:(x:typeof s)=>{act.finishAll(x)},endDay:(x:typeof s)=>{act.endDay(x);return true}};
  let guard=0,r;
  do{
    r=runWeekdays(s,R,hooks);
    // 2주차 인수인계와 준희의 요청도 플레이어가 읽어야 자동 편성이 이어진다.
    const read=new Set<string>();
    for(let v;(v=tutPick(s,R,s.phase==='night'?'night':'morning'));){
      expect(read.has(v.id),v.id).toBe(false);
      read.add(v.id);
      if(v.choice&&!v.choice.picked)expect(act.tut.choose(s,v.id,v.choice.options[0]!.id)).toBe(true);
      expect(act.tut.done(s,v.id)).toBe(true);
    }
    for(const i of openIncidents(s)){const o=incidentDef(i.id)?.options.find(x=>optionOpen(s,x,R));if(o)act.choose(s,i.uid,o.id);}
    if(s.chat?.call)declineCall(s,R);
    if(pendingCheckIn(s))answerCheckIn(s,R,false);
    const bv=bondView(s);if(bv){if(!bv.done)act.life.bondPick(s,bv.choices[0]!.id);act.life.bondClose(s);}
    if(weekendInvite(s,R))answerWeekend(s,R,s.day,true);
    if(s.opening?.weekReport&&!s.opening.weekReport.closed)act.closeWeekReport(s);
    while(openEval(s))act.closeEval(s);
    expect(r.stop).not.toBe('blocked');
  }while(r.stop!=='weekend'&&++guard<24&&s.day%7<5);
  expect(s.day%7).toBe(5);
  expect(s.results.some(x=>x.day>=7&&x.day<12&&x.id.includes('field_shoot'))).toBe(true);
  expect(s.hand!.cards.some(x=>x.uid===c.uid)).toBe(false);
  expect(s.post?.cases[c.uid]?.status).toBe('booked');
});

it('광고 촬영은 데뷔 뒤 인지도 중간부터, 공개 연습은 DAY 29부터 보인다',()=>{
  const s=setup();
  const ids=(x:GameState)=>blockOptions(x,draft(x,R),R,0).map(o=>o.act.id);
  expect(ids(s)).not.toContain('adshoot');
  s.company.debutDay=0;s.group.popularity=100;
  expect(ids(s)).toContain('adshoot');
  const t=setup(3,28);
  const o=blockOptions(t,draft(t,R),R,0).find(x=>x.act.id==='open')!;
  expect(o.error).toBe('');
  expect(o.job?.task).toBe('train_open');
  const r=assignBlock(t,draft(t,R),R,0,'open');
  expect(r.error).toBe('');
});

it('첫 주도 확정만 하면 자동 진행 대상이다(첫 주 안내 없음)',()=>{
  const s=setup(3,0);
  expect(autoReason(s,R)).toBe('unconfirmed');
});
