// 주간 일정 A+B(09-handoff/weekly-ab.md §5 인수 검사 중 엔진으로 재현할 수 있는 것).
import {answerStories} from './answer-stories';
import {expect,it} from 'vitest';
import {act,newStoryGame,R,enterMain} from '../src/game';
import {blockOfferTask,ensureHand} from '../src/core/hand';
import {draft,pendingCheckIn,answerCheckIn,dilemma,route,chooseRoute} from '../src/core/studio';

import {weekendInvite,answerWeekend,meeting,planWeekend,weekendOptions} from '../src/core/weekend';
import {serialize,deserialize} from '../src/core/save';
import {saveEdit,confirmWeek} from '../src/core/week-plan';
import {board} from '../src/core/week-ac';
import {bundle} from '../src/core/week-grid';
import {WEEKDAYS,BLOCKS,ACTS,assignBlock,blockOptions,blockView,blocksFilled,blockGaps,practiceFocus,savePracticeFocus,actFor,effectOf,FOCUS_SKILL} from '../src/core/week-blocks';
import {runWeekdays,autoReason} from '../src/core/week-auto';
import {taskDef} from '../src/core/tasks';
import {openIncidents,incidentDef,optionOpen} from '../src/core/incidents';
import {declineCall} from '../src/core/chat';
import {openEval} from '../src/core/opening';

function setup(seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[]} as never;
  return s;
}
const plan=(s:ReturnType<typeof setup>,acts:string[])=>{
  let w=draft(s,R);
  // 묶음 표기 셋 = 월·화 / 수·목 / 금. 고정 일정만 있는 날은 건너뜀
  (acts.length===3?[acts[0]!,acts[0]!,acts[1]!,acts[1]!,acts[2]!]:acts).forEach((id,b)=>{
    if(blockView(s,w,R,b).fixed)return;
    const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  expect(saveEdit(s,draft(s,R),w,R)).toBe('');
  return s.studio!;
};

it('평일은 하루씩 다섯 칸, 한 칸이 그날 오전 · 오후를 같은 활동으로 채운다',()=>{
  expect(BLOCKS.map(b=>b.days)).toEqual([[0],[1],[2],[3],[4]]);
  const s=setup(),w=plan(s,['practice','joint','dorm']);
  const cells=board(s,w,R);
  expect(cells.filter(c=>c.half==='eve'&&!c.job)).toHaveLength(5);
  expect(cells.filter(c=>!c.fixed).length).toBeGreaterThan(4);
  for(const c of cells.filter(c=>c.half!=='eve'&&(!c.fixed||c.job?.task==='train_team4'))){
    const b=BLOCKS.findIndex(x=>(x.days as readonly number[]).includes(c.day));
    expect(actFor(s,R,c.job),c.label).toBe(['practice','practice','joint','joint','dorm'][b]);
  }
  expect(blocksFilled(s,w,R)).toBe(true);
  expect(blockView(s,w,R,4).label).toBe('금');
});

it('연습 한 번으로 네 명이 각자 저장된 종목을 연습한다(매력 = 매혹 축)',()=>{
  const s=setup();
  const f=practiceFocus(s,R);
  expect(Object.keys(f).sort()).toEqual(s.members.map(m=>m.id).sort());
  const w=plan(s,['practice']);
  const job=board(s,w,R)[0]!.job!;
  const jobs=bundle(job);
  expect(jobs).toHaveLength(s.members.length);
  for(const j of jobs)expect(j.approach).toBe(f[j.members[0]!]);
  const charm=taskDef('train_solo')!.approaches.find(a=>a.id==='charm');
  expect(charm?.grow).toBe(FOCUS_SKILL.charm);
});

it('도하만 매력 → 댄스: 취소하면 그대로, 저장하면 도하만 바뀌고 저장 · 재접속 뒤에도 유지',()=>{
  const s=setup();
  const before=practiceFocus(s,R);
  const doha=s.members.find(m=>m.id==='T03')?.id??s.members[2]!.id;
  // 취소 = 저장을 부르지 않음
  expect(practiceFocus(s,R)).toEqual(before);
  expect(savePracticeFocus(s,R,{...before,[doha]:'dance'})).toBe('');
  const after=practiceFocus(s,R);
  for(const m of s.members)expect(after[m.id]).toBe(m.id===doha?'dance':before[m.id]);
  const back=deserialize(serialize(s));
  expect(practiceFocus(back,R)[doha]).toBe('dance');
  // 다음 배정부터 새 종목
  const w=plan(back,['practice']);
  expect(bundle(board(back,w,R)[0]!.job!).find(j=>j.members[0]===doha)?.approach).toBe('dance');
  expect(savePracticeFocus(s,R,{[doha]:'piano' as never})).not.toBe('');
});

it('고정 칸은 블록 배정이 덮지 않는다',()=>{
  const s=setup();
  const w=draft(s,R);w.pinned=['1-pm'];
  const r=assignBlock(s,w,R,1,'dorm');
  expect(r.error).toBe('');
  expect(r.skipped.some(x=>x.includes('고정'))).toBe(true);
});

it('효과 문구는 실제 업무 정의에서 읽고, 열릴 시기가 아닌 카드는 목록에 없으며 제안이 없으면 잠긴다(DEC-178)',()=>{
  const s=setup();
  s.hand!.cards=s.hand!.cards.filter(c=>!blockOfferTask(R,c.task));
  const opts=blockOptions(s,draft(s,R),R,0),ids=opts.map(o=>o.act.id);
  expect(ids.length).toBeLessThan(ACTS.length);
  const dorm=opts.find(o=>o.act.id==='dorm')!;
  expect(dorm.error).toBe('');
  expect(dorm.cost).toMatch(/체력 \+/);
  for(const id of ['busking','open','adshoot'])expect(ids).not.toContain(id);
  for(const id of ['photo','escort'])expect(opts.find(o=>o.act.id===id)!.error).toBe(R.weekBlocks.text.offer);
  expect(opts.find(o=>o.act.id==='fanlive')!.error).toBe('');
  expect(effectOf(s,R,null)).toEqual({gain:'',cost:''});
});

it('편성 · 예측만으로는 시간 · 보상 · 비용이 생기지 않는다',()=>{
  const s=setup(),snap=JSON.stringify([s.day,s.minute,s.company.balance,s.members]);
  blockOptions(s,draft(s,R),R,1);
  assignBlock(s,draft(s,R),R,1,'trip');
  expect(JSON.stringify([s.day,s.minute,s.company.balance,s.members])).toBe(snap);
});

it('확정한 평일은 하루씩 다시 누르지 않고 금요일 밤을 지나 주말에서 멈춘다 · 다시 불러도 중복 없음',()=>{
  const s=setup(5);
  plan(s,['practice','joint','dorm']);
  expect(autoReason(s,R)).toBe('unconfirmed');
  expect(confirmWeek(s,s.studio!,R)).toBe(true);
  const hooks={start:(x:typeof s)=>act.start(x),finish:(x:typeof s)=>{act.finishAll(x)},endDay:(x:typeof s)=>{act.endDay(x);return true}};
  let guard=0,r,invited=false;
  do{
    r=runWeekdays(s,R,hooks);
    // 사건 · 전화 등 선택이 필요하면 첫 선택지로 답하고 이어 간다(실제 화면에서는 플레이어가 고름)
    for(const i of openIncidents(s)){const o=incidentDef(i.id)?.options.find(x=>optionOpen(s,x,R));if(o)act.choose(s,i.uid,o.id);}
    if(s.chat?.call)declineCall(s,R);
    answerStories(s);
    if(pendingCheckIn(s))answerCheckIn(s,R,false);
    if(weekendInvite(s,R)){invited=true;expect(answerWeekend(s,R,s.day,true)).toBe(true);}
    if(s.phase==='morning'&&dilemma(s,draft(s,R),R)&&route(draft(s,R))<0){const w=draft(s,R);chooseRoute(s,w,1,R);s.studio=w;}
    if(s.opening?.weekReport&&!s.opening.weekReport.closed)act.closeWeekReport(s);
    while(openEval(s))act.closeEval(s);
  }while(r.stop!=='weekend'&&++guard<12&&s.day%7<5);
  expect(s.day%7).toBe(5);
  // 금요일에 수락한 약속은 토요일 한 칸에 고정된다
  expect(invited).toBe(true);
  expect(meeting(s,s.day,'am')).toBeTruthy();
  const snapshot=serialize(s);
  // 주말에서 다시 불러도 아무 일도 생기지 않는다(재접속)
  const again=deserialize(snapshot);
  expect(runWeekdays(again,R,hooks).stop).toBe('weekend');
  expect(serialize(again)).toBe(snapshot);
  // 날마다 받은 결과가 있고, 같은 날 같은 업무 결과가 두 번 쌓이지 않았다
  const ids=s.results.filter(c=>c.day>=7&&c.day<12).map(c=>c.id);
  expect(ids.length).toBeGreaterThan(0);
  expect(new Set(ids).size).toBe(ids.length);
});

it('주간 결과 카드: 사건에 답하고 이어 가도(카드를 본 뒤에도) 같은 주 기록 하나로 합치고, 본 기간 업무 결과는 다시 뜨지 않는다',()=>{
  const s=setup(5);
  plan(s,['practice','joint','dorm']);
  expect(confirmWeek(s,s.studio!,R)).toBe(true);
  const balance=s.company.balance;
  let guard=0,r;
  do{
    r=act.week.run(s);
    act.week.seen(s); // 카드 버튼을 누름
    for(const i of openIncidents(s)){const o=incidentDef(i.id)?.options.find(x=>optionOpen(s,x,R));if(o)act.choose(s,i.uid,o.id);}
    if(s.chat?.call)declineCall(s,R);
    answerStories(s);
    if(pendingCheckIn(s))answerCheckIn(s,R,false);
    if(weekendInvite(s,R))answerWeekend(s,R,s.day,true);
    if(s.phase==='morning'&&dilemma(s,draft(s,R),R)&&route(draft(s,R))<0){const w=draft(s,R);chooseRoute(s,w,1,R);s.studio=w;}
    if(s.opening?.weekReport&&!s.opening.weekReport.closed)act.closeWeekReport(s);
    while(openEval(s))act.closeEval(s);
  }while(r.stop!=='weekend'&&++guard<12&&s.day%7<5);
  const log=s.studio!.runLog!;
  expect(log.from).toBe(7);
  expect(log.before.balance).toBe(balance);
  expect(log.stop).toBe('weekend');
  expect(log.seen).toBe(true);
  expect(s.results.filter(c=>c.work&&c.day>=7&&c.day<=log.to&&!c.work.viewed)).toEqual([]);
  // 주말에서 다시 눌러도(진행 0일) 본 카드가 다시 뜨지 않는다
  expect(act.week.run(s).days).toBe(0);
  expect(s.studio!.runLog!.seen).toBe(true);
});

it('평일 진행: 연락 · 사건 멈춤은 카드 없이 답한 뒤 스스로 이어 가고, 카드는 평일이 끝나야 뜬다',async()=>{
  const {weekCard,paused,canResume}=await import('../src/ui/week-run');
  const {snap,needsChoice}=await import('../src/core/week-auto');
  const s=setup(5);
  plan(s,['practice','joint','dorm']);
  expect(confirmWeek(s,s.studio!,R)).toBe(true);
  s.studio!.runLog={from:7,to:8,stop:'choice',before:snap(s)};
  expect(weekCard(s)).toBeUndefined();
  expect(paused(s)).toBeTruthy();
  expect(canResume(s)).toBe(!needsChoice(s,R));
  s.studio!.runLog.stop='weekend';
  expect(paused(s)).toBeUndefined();
  expect(weekCard(s)).toBeTruthy();
  act.week.seen(s);
  expect(weekCard(s)).toBeUndefined();
});

// 2026-12-18 무트: 「평일 일정 확정 안되는 이유?」 — 자유 첫 주는 월요일 오전만 미리 차 있어 월 · 화 카드에 「라이브 연습」이 보여도
// 나머지 세 칸이 비어 확정이 꺼져 있었다. 빈칸 수와 이유를 엔진이 돌려주고, 같은 활동을 다시 배정하면 빈칸만 채워진다.
function freeFirstWeek(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,true);
  enterMain(s);
  return s;
}
it('일부 칸만 찬 블록은 빈칸 수와 확정이 막힌 이유를 보이고, 같은 활동을 다시 배정하면 빈칸만 채운다',()=>{
  const s=freeFirstWeek();
  expect(s.day).toBe(0);
  let w=draft(s,R);
  for(const [b,id] of [[1,'letter'],[2,'letter'],[3,'letter'],[4,'dorm']] as const){const r=assignBlock(s,w,R,b,id);expect(r.error).toBe('');w=r.next}
  expect(saveEdit(s,draft(s,R),w,R)).toBe('');
  w=draft(s,R);
  const mon=blockView(s,w,R,0);
  expect(mon.act).toBe('live'); // 카드에는 활동 이름이 보이지만
  expect(mon.empty).toBe(1);    // 월 오후가 비어 있다(화요일은 다른 칸)
  expect(blocksFilled(s,w,R)).toBe(false);
  const g=blockGaps(s,w,R);
  expect(g.gaps.map(v=>v.index)).toEqual([0]);
  expect(g.reason).toContain('월 1칸');
  const r=assignBlock(s,w,R,0,mon.act);
  expect(r.error).toBe('');
  expect(blocksFilled(s,r.next,R)).toBe(true);
  expect(blockGaps(s,r.next,R).reason).toBe('');
  expect(blockView(s,r.next,R,0).act).toBe('live');
});

it('주간 일정 화면에서 첫 주 주말 오전을 정하면 매니저의 방이 그 활동으로 열리고, 오후 두 시 칸은 지우지 않는다',()=>{
  const s=freeFirstWeek();
  const sat=5,opts=weekendOptions(s);
  const out=opts.find(a=>a.tab===0)!;
  // 금요일 LINK에서 잡힌 것처럼 토요일 오후 두 시 약속을 넣어 둔다
  const w=draft(s,R);
  expect(saveEdit(s,w,{...w,personal:{...(w.personal??{}),'5-pm':'한유리'}},R)).toBe('');
  expect(planWeekend(s,R,sat,out.id)).toBe('');
  expect(draft(s,R).personal?.['5-am']).toBe(out.name);
  expect(draft(s,R).personal?.['5-pm']).toBe('한유리');
  expect(s.firstWeek08!.personal[0]).toBe(out.name);
  expect(s.firstWeek08!.personal.every(x=>typeof x==='string')).toBe(true);
  // 비워 두면 둘 다 지운다
  expect(planWeekend(s,R,sat,null)).toBe('');
  expect(draft(s,R).personal?.['5-am']).toBeUndefined();
  expect(s.firstWeek08!.personal[0]).toBe('');
  // 지난 주의 주말 · 평일 날은 못 고른다
  expect(planWeekend(s,R,2,out.id)).not.toBe('');
});

it('월~금 카드는 같은 일정이어도 하루씩 독립 편성한다',()=>{
 const s=freeFirstWeek();
 let w=draft(s,R);
 expect(WEEKDAYS.map(p=>p.label).join('')).toBe('월화수목금');
 for(const [day,id] of ['practice','dorm','practice','practice','dorm'].entries()){
   const before=board(s,w,R).filter(c=>c.day!==day);
   const r=assignBlock(s,w,R,day,id,WEEKDAYS);
   expect(r.error).toBe('');
   w=r.next;
   expect(board(s,w,R).filter(c=>c.day!==day)).toEqual(before);
   expect(blockView(s,w,R,day,WEEKDAYS).act).toBe(id);
 }
 expect(blockGaps(s,w,R,WEEKDAYS).gaps).toEqual([]);
 expect(blocksFilled(s,w,R)).toBe(true);
});
