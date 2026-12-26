// 월말 평가에서 떨어진 주의 주말(DEC-231): 토 · 일도 매니저의 방, 토요일에 소식과 보충 연습 중 하나.
import {completeOrder} from '../src/core/day';
import {describe,expect,it} from 'vitest';
import {act,enterMain,F,newStoryGame,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {CORE_SKILLS,type GameState} from '../src/core/model';
import {roomDay,roomView,drillReason} from '../src/core/weekend-room';
import {available} from '../src/core/studio';
import {weekday} from '../src/core/calendar';
import {tutPick} from '../src/core/tutscene';
import {morningKinds} from '../src/core/morning';
import {closeNotebook,openReport} from '../src/core/notebook';
import {points} from '../src/core/points';

const first=R.opening.checkpoints[0]!.day;
function clear(s:GameState){
  for(let i=0;i<30;i++){
    if(morningKinds(s,true).includes('report'))act.closeWeekReport(s);
    if(morningKinds(s,true).includes('evaluation'))act.closeEval(s);
    if(openReport(s))closeNotebook(s,R);
    const v=tutPick(s,R,'morning');
    if(!v)break;
    if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,v.choice.options[0]!.id);
    act.tut.done(s,v.id);
  }
  for(const x of s.incidents)if(x.status==='open')x.status='done';
  if(s.chat)s.chat.call=null;
}
/** 실제 새 판을 첫 월말 평가 전날부터 v 실력으로 지나 day 아침까지 */
function game(v:number,day:number){
  const s=newStoryGame(12345);
  act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
  beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);enterMain(s);
  act.t4.nameGroup(s,'온새미');
  for(const id of ['d1.meet','d1.first-practice','d1.named','d1.night'])act.tut.done(s,id);
  s.day=4;s.phase='morning';ensureHand(s,R);s.phase='night';s.minute=1080;act.endDay(s);s.opening!.t4!.intro='done';
  for(const d of [7,8,9,10,14,21]){s.day=d;s.phase='morning';clear(s)}
  s.day=first-2;s.phase='morning';
  for(const m of s.members)for(const k of CORE_SKILLS){m.skills[k]=v;m.potential.ceiling[k]=Math.max(95,m.potential.ceiling[k])}
  for(let i=0;i<20&&s.day<day;i++){clear(s);s.phase='night';s.minute=1080;act.endDay(s)}
  clear(s);ensureHand(s,R);
  expect(s.day).toBe(day);
  return s;
}
const sat=first+6; // 떨어진 주의 토요일
const skills=(s:GameState)=>s.members.map(m=>({...m.skills}));
const manager=(s:GameState)=>({...s.manager.xp});
const monday=(s:GameState)=>{
  for(let i=0;i<6&&s.day<sat+2;i++){clear(s);act.weekendRoom.leave(s)}
  expect(s.day).toBe(sat+2);
};

describe('떨어진 주의 주말', ()=>{
  it('토 · 일은 잠기지 않는 매니저의 방, 평일 아침 잠금은 그대로', ()=>{
    for(const day of [first,sat]){
      const s=game(5,day);
      expect(s.opening!.drill).toMatchObject({from:first,to:sat});
      expect(weekday(s.day,s.calendar!)).toBeGreaterThanOrEqual(5);
      expect(s.hand!.slots.am).toBeNull();
      expect(roomDay(s,R)&&available(s,R)).toBe(true);
    }
    const weekday_=game(5,first+1);
    expect(weekday_.hand!.slots.am).toMatchObject({type:'fixed',task:R.opening.drill.task,drill:true});
  });
  it('고르기 전에 까닭: 날 수 · 본업(공개 눈금) · 지친 멤버', ()=>{
    const s=game(5,sat);
    s.members[1]!.state.stamina=10;
    act.weekendRoom.open(s);
    expect(s.weekendRoom!.now!.drill).toBe(true);
    expect(roomView(s)!.a).toBeDefined();
    const why=drillReason(s,R)!;
    expect(why.days).toBe(R.opening.checkpoints[1]!.day-sat);
    expect(why.target).toBe(points(R.opening.checkpoints[0]!.target,R));
    expect(why.skills.every(x=>x.low)).toBe(true);
    expect(why.tired.map(m=>m.id)).toContain(s.members[1]!.id);
  });
  it('연습: 네 명이 한 번, 저장 · 두 번 눌러도 한 번, 소식은 지나감', ()=>{
    let s=game(20,sat);
    act.weekendRoom.open(s);
    const before=skills(s),stamina=s.members.map(m=>m.state.stamina),results=s.results.length,xp=manager(s);
    // 같은 저장에서 경험만 켠 업무 = 평일 보충 연습은 경험이 붙고(noXp 없음), 주말 연습은 안 붙음(DEC-236)
    const weekday_=structuredClone(s),D=R.opening.drill;
    completeOrder(weekday_,{uid:'cmp',task:D.task,approach:D.approach,members:s.members.map(m=>m.id).slice(0,4),slot:'am'},R);
    expect(manager(weekday_)).not.toEqual(xp);
    expect(act.weekendRoom.drill(s)).toBe(true);
    expect(manager(s)).toEqual(xp);
    expect(skills(s)).toEqual(skills(weekday_));
    expect(s.rng).toBe(weekday_.rng);
    const after=skills(s);
    after.forEach((m,i)=>expect(m.dance).toBeGreaterThan(before[i]!.dance));
    s.members.forEach((m,i)=>expect(m.state.stamina).toBeLessThan(stamina[i]!));
    expect(s.results.length).toBe(results+1);
    expect(s.weekendRoom!.now!.practice).toHaveLength(4);
    s=deserialize(serialize(s));s=enterMain(s);
    const once=JSON.stringify(s);
    expect(act.weekendRoom.drill(s)).toBe(false);
    expect(act.weekendRoom.go(s)).toBe(false);
    expect(act.weekendRoom.answer(s,0)).toBe(false);
    expect(act.weekendRoom.answer(s,-1)).toBe(false);
    expect(JSON.stringify(s)).toBe(once);
    expect(act.weekendRoom.night(s)).toBe(true);
    expect(s.weekendRoom!.items).toEqual([]);
    const mid=skills(s);
    monday(s);
    expect(skills(s)).toEqual(mid);
  });
  it('소식: 매니저만 자라고 연습은 못 고름', ()=>{
    const s=game(20,sat);
    act.weekendRoom.open(s);
    const members=skills(s),xp=manager(s);
    expect(act.weekendRoom.go(s)).toBe(true);
    expect(act.weekendRoom.drill(s)).toBe(false);
    const v=roomView(s)!;
    expect(act.weekendRoom.answer(s,v.answers.length?0:-1)).toBe(true);
    expect(manager(s)).not.toEqual(xp);
    expect(act.weekendRoom.night(s)).toBe(true);
    expect(skills(s)).toEqual(members);
    monday(s);
    expect(skills(s)).toEqual(members);
  });
  it('넘기면 둘 다 없음', ()=>{
    const s=game(20,sat),members=skills(s),xp=manager(s);
    act.weekendRoom.open(s);
    monday(s);
    expect(skills(s)).toEqual(members);
    expect(manager(s)).toEqual(xp);
    expect(act.weekendRoom.drill(s)).toBe(false);
  });
  it('통과한 달 · 훈련 주간이 아닌 주말은 고르기 없음', ()=>{
    for(const s of [game(80,sat),game(5,sat+7)]){
      act.weekendRoom.open(s);
      expect(s.weekendRoom!.now!.drill).toBeUndefined();
      expect(act.weekendRoom.drill(s)).toBe(false);
    }
  });
});
