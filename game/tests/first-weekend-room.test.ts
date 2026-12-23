import {describe,expect,it} from 'vitest';
import {act,enterMain,F,newStoryGame,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {openWeekReport} from '../src/core/opening';
import {answerWeekend,doActivity,selectActivity} from '../src/core/weekend';
import {roomView,roomDay,canSettle,roomScene} from '../src/core/weekend-room';
import {lunchThread,saturdayMorning,voteLunch} from '../src/core/day6';
import {answerTicket,openTicket,sunday,ticketId,ticketThread} from '../src/core/day7';
import {tutPick} from '../src/core/tutscene';
import {needsChoice} from '../src/core/week-auto';
import {morningKinds} from '../src/core/morning';
import type {GameState} from '../src/core/model';

/** guided = 안내를 켠 첫 주(점심 투표 · 정기권이 DAY 6 · 7). 아니면 실제 새 판(자유 편성) */
function friday(guided:boolean,appointment:boolean){
  const s=newStoryGame(12345);
  act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
  beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);
  if(!guided)enterMain(s);
  act.t4.nameGroup(s,'온새미');
  if(guided){act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false)}
  s.day=4;s.phase='morning';ensureHand(s,R);
  if(appointment)expect(answerWeekend(s,R,4,true)).toBe(true);
  s.phase='night';s.minute=1080;
  act.endDay(s);
  expect(s.day).toBe(5);
  return s;
}
const reload=(s:GameState)=>{const x=deserialize(serialize(s));return x.opening?.stage==='play'&&x.firstWeek08?.free?enterMain(x):x};
/** 화면이 하는 일: 원고 장면이 있으면 보고, 없으면 칸을 채움 */
function settle(s:GameState,seen:string[]){
  for(let i=0;i<30;i++){
    const w=s.firstWeek08!.weekend,slot=w?.day===s.day&&w.pm?'night':'morning';
    const v=tutPick(s,R,slot);
    if(v){seen.push(v.id);if(v.choice&&!v.choice.picked)expect(act.tut.choose(s,v.id,v.choice.options[0]!.id)).toBe(true);expect(act.tut.done(s,v.id),v.id).toBe(true);continue}
    if(canSettle(s,R)){act.weekendRoom.settle(s);continue}
    return;
  }
  throw Error('원고가 끝나지 않음');
}
/** 토요일 방 → (다녀오기) → 일요일 밤 */
function saturday(s:GameState,go:boolean,seen:string[]=[]){
  settle(s,seen);
  act.weekendRoom.open(s);
  if(go){
    expect(act.weekendRoom.go(s)).toBe(true);
    const v=roomView(s)!;
    expect(v.now.stage).toBe('scene');
    expect(v.answers).toEqual([]);
    expect(act.weekendRoom.answer(s,-1)).toBe(true);
    expect(act.weekendRoom.answer(s,-1)).toBe(false);
    expect(act.weekendRoom.night(s)).toBe(true);
  }
  for(let i=0;i<4&&s.day===5;i++){settle(s,seen);const r=act.weekendRoom.leave(s);if(r==='choice')continue;expect(r).toBe('sunday')}
  expect(s.day).toBe(6);
  settle(s,seen);
}
function monday(s:GameState,seen:string[]=[]){
  for(let i=0;i<4&&s.day===6;i++){const r=act.weekendRoom.leave(s);if(r==='choice'){settle(s,seen);continue}expect(r).toBe('monday')}
  expect(s.day).toBe(7);
  expect(act.weekendRoom.leave(s)).not.toBe('monday'); // 연타: 월요일은 그대로
  expect(s.day).toBe(7);
}

describe('첫 주말도 매니저의 방',()=>{
  it.each([true,false])('실제 새 판: 약속 %s → 토요일 방 → 일요일 밤 → 월요일',appointment=>{
    let s=friday(false,appointment);
    expect(roomDay(s,R)).toBe(true);
    act.weekendRoom.open(s);
    const v=roomView(s)!;
    expect(v.now.stage).toBe('news');
    expect(v.a!.id).toBe(appointment?'meet-3':'out-3');
    expect(v.direct).toBe(false);
    expect(v.news).toBe(appointment?v.a!.line:v.a!.hint);
    const skill=v.a!.skill!,before=s.manager.xp[skill]??0;
    act.weekendRoom.go(s);
    s=reload(s);
    act.weekendRoom.answer(s,-1);
    const by=R.weekendRoom.firstXp[appointment?'meeting':'outing'];
    expect(s.manager.xp[skill]).toBeCloseTo(before+by);
    s=reload(s);
    expect(act.weekendRoom.answer(s,-1)).toBe(false);
    act.weekendRoom.night(s);
    expect(act.weekendRoom.leave(s)).toBe('sunday');
    s=reload(s);
    expect(s.day).toBe(6);
    expect(roomView(s)!.now.stage).toBe('night');
    expect(ticketThread(s)).toBeUndefined();
    expect(s.manager.xp[skill]).toBeCloseTo(before+by);
    monday(s);
    expect(s.firstWeek08!.personal[appointment?1:0]).toBe(v.a!.name);
  });
  it('다녀오지 않고 「일요일로」: 보상 없이 월요일까지',()=>{
    const s=friday(false,false),xp=JSON.stringify(s.manager.xp);
    saturday(s,false);
    expect(JSON.stringify(s.manager.xp)).toBe(xp);
    monday(s);
  });
  it.each([[true,true],[false,true],[true,false],[false,false]])('안내 첫 주: 투표 %s · 약속 %s — 원고 순서 · 정기권 · 보고',(vote,appointment)=>{
    let s=friday(true,appointment);
    expect(saturdayMorning(s)).toBe(true);
    expect(lunchThread(s)?.read).toBe(false);
    if(vote)expect(voteLunch(s,'kimchi')).toBe(true);
    const seen:string[]=[];
    saturday(s,true,seen);
    expect(saturdayMorning(s)).toBe(false);
    expect(lunchThread(s)?.read).toBe(true);
    expect(lunchThread(s)?.chosen).toEqual(vote?['kimchi']:[]);
    // 일요일 낮에 전화 · 톡을 나눴으면 정기권만 이어서(원고 그대로)
    expect(ticketThread(s)?.lines.map(l=>l.text)).toEqual([seen.some(id=>id==='d7.call'||id==='d7.link')?sunday.intro.at(-1)!.text:sunday.question]);
    expect(seen).toContain('d6.visit');
    expect(seen).toContain('d7.report');
    expect(seen.indexOf('d6.visit')).toBeLessThan(seen.indexOf('d7.report'));
    s=deserialize(serialize(s));
    openTicket(s);
    expect(answerTicket(s,'seat')).toBe(true);
    monday(s,seen);
    expect(new Set(seen).size).toBe(seen.length);
    expect(openWeekReport(s)).toBeTruthy();
    expect(s.chat!.threads.filter(t=>t.id===ticketId)).toHaveLength(1);
    expect(ticketThread(s)!.chosen).toEqual(['seat']);
  });
  it('정기권에 답하지 않아도 월요일로',()=>{
    const s=friday(true,false);saturday(s,true);monday(s);
    expect(ticketThread(s)?.chosen).toEqual([]);
  });
  // 옛 화면에서 칸을 고르다 멈춘 저장
  const pick=(s:GameState,half:'am'|'pm',id:string)=>{expect(selectActivity(s,s.day,half,id)).toBe(true);expect(doActivity(s,R,s.day,half,id)).toBe(true);delete s.pendingScene};
  it.each([false,true])('옛 저장 · 토요일 오전만 마침(약속 %s)',appointment=>{
    let s=friday(false,appointment);
    pick(s,'am','out-1');
    const xp={...s.manager.xp};
    s=reload(s);
    act.weekendRoom.open(s);
    if(appointment){
      const v=roomView(s)!;
      expect([v.now.stage,v.a!.id]).toEqual(['news','meet-3']);
      act.weekendRoom.go(s);act.weekendRoom.answer(s,-1);act.weekendRoom.night(s);
      expect(s.manager.xp.plan).toBeCloseTo((xp.plan??0)+R.weekendRoom.firstXp.meeting);
    }else{
      expect(roomView(s)!.now.stage).toBe('night');
      expect(s.manager.xp).toEqual(xp);
    }
    expect(act.weekendRoom.leave(s)).toBe('sunday');
    monday(s);
  });
  it('옛 저장 · 토요일 오후까지 마침 / 일요일 오전 · 오후에서 멈춤',()=>{
    const done=friday(false,false);pick(done,'am','out-0');pick(done,'pm','out-1');
    const a=reload(done);act.weekendRoom.open(a);
    expect(roomView(a)!.now.stage).toBe('night');
    expect(act.weekendRoom.leave(a)).toBe('sunday');monday(a);
    for(const n of [0,1,2]){
      let s=friday(true,false);const seen:string[]=[];
      pick(s,'am','out-0');pick(s,'pm','out-1');act.endDay(s);
      if(n>0)pick(s,'am','out-2');
      if(n>1)pick(s,'pm','out-3');
      s=deserialize(serialize(s));
      const xp={...s.manager.xp};
      act.weekendRoom.open(s);
      expect(roomView(s)!.now.stage).toBe('night');
      settle(s,seen);
      expect(ticketThread(s),'일요일 '+n+'칸').toBeTruthy();
      expect(s.manager.xp).toEqual(xp);
      monday(s,seen);
    }
  });
  it('정기권이 7주차에 오는 실제 새 판: 토요일 방 → 일요일 밤에서 열고 → 월요일',()=>{
    let s=friday(false,false);
    s.day=47;s.phase='morning';
    act.weekendRoom.open(s);
    if(roomView(s)!.a){act.weekendRoom.go(s);const v=roomView(s)!;if(v.now.stage==='scene'){act.weekendRoom.answer(s,v.answers.length?0:-1);act.weekendRoom.night(s)}}
    const clear=()=>{for(let i=0;i<20;i++){
      if(morningKinds(s,true).includes('report'))act.closeWeekReport(s);
      if(morningKinds(s,true).includes('evaluation'))act.closeEval(s);
      const v=tutPick(s,R,'morning');
      if(!v)break;if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,v.choice.options[0]!.id);act.tut.done(s,v.id);
    }};
    clear();
    for(let i=0;i<4&&s.day===47;i++){const r=act.weekendRoom.leave(s);if(r==='choice'){clear();continue}expect(r).toBe('sunday')}
    expect(s.day).toBe(48);
    clear();
    if(canSettle(s,R))act.weekendRoom.settle(s);
    expect(ticketThread(s)?.lines[0]?.text).toContain('다음 주에도');
    s=deserialize(serialize(s));
    openTicket(s);
    expect(answerTicket(s,'check')).toBe(true);
    for(let i=0;i<4&&s.day===48;i++){const r=act.weekendRoom.leave(s);if(r==='choice'){clear();if(needsChoice(s,R))break;continue}expect(r).toBe('monday')}
    expect(s.day,needsChoice(s,R)).toBe(49);
    expect(roomScene(s,R)).toBeDefined();
  });
});
