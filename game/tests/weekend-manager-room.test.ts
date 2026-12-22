// DEC-203 주말 = 매니저의 방.
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import {answerWeekend,people,SCRIPTS} from '../src/core/weekend';
import {roomView,roomDay,busyWeekend,busyNight} from '../src/core/weekend-room';
import {tutPick} from '../src/core/tutscene';

function at(day:number){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar={day0Weekday:0,comebacks:[]} as never;
  s.firstWeek08={personal:[],free:true} as never;
  ensureHand(s,R);
  return s;
}
const clear=(s:ReturnType<typeof at>)=>{
  for(let k=0;k<9;k++){const x=tutPick(s,R,s.phase==='night'?'night':'morning');if(!x)break;act.tut.done(s,x.id)}
  act.chat.decline(s);
};

it('토요일에 온 것은 저장에 고정되고, 답은 한 번만 반영된다',()=>{
  const s=at(75);
  act.weekendRoom.open(s);
  const pick=s.weekendRoom!.now!.pick,turn=s.weekendRoom!.turn;
  expect(pick).toBe('out-0');
  const back=deserialize(serialize(s));
  act.weekendRoom.open(back);
  expect([back.weekendRoom!.now!.pick,back.weekendRoom!.turn]).toEqual([pick,turn]);
  expect(act.weekendRoom.go(s)).toBe(true);
  const xp=()=>JSON.stringify(s.manager);
  const before=xp();
  expect(act.weekendRoom.answer(s,-1)).toBe(true);
  expect(s.weekendRoom!.now!.gain).toEqual({skill:'plan',by:R.weekPlan.outingXp});
  expect(xp()).not.toBe(before);
  const once=JSON.stringify(s);
  expect(act.weekendRoom.answer(s,-1)).toBe(false);
  expect(JSON.stringify(s)).toBe(once);
  expect(s.weekendRoom!.items.map(x=>x.id)).toEqual(['out-0']);
  expect(act.weekendRoom.night(s)).toBe(true);
});

it('월요일로를 누르면 월요일 아침까지 한 번만 넘어간다. 장면을 안 봐도 된다',()=>{
  const s=at(12);
  act.weekendRoom.open(s);
  clear(s);
  expect(act.weekendRoom.leave(s)).toBe('monday');
  expect([s.day,s.weekendRoom!.items]).toEqual([14,[]]);
  act.weekendRoom.leave(s);
  expect(s.day).toBe(14);
});

it('답할 일(월말 평가 주)이 있으면 거기서 멈추고 날짜를 넘기지 않는다',()=>{
  const s=at(75);
  act.weekendRoom.open(s);
  clear(s);
  expect(act.weekendRoom.leave(s)).toBe('choice');
  const day=s.day;
  expect([act.weekendRoom.leave(s),s.day]).toEqual(['choice',day]);
});

it('금요일에 수락한 약속의 상대가 그 주말에 온다. 거절하면 가게',()=>{
  for(const yes of [true,false]){
    const s=at(74);
    expect(answerWeekend(s,R,74,yes)).toBe(true);
    const w=draft(s,R);s.studio=w;s.day=75;
    act.weekendRoom.open(s);
    expect(people.some(p=>p.id===s.weekendRoom!.now!.pick)).toBe(yes);
  }
});

it('차례가 빈 칸이면 소식 없는 주말, 세 번째부터는 장면 없이 방만',()=>{
  const s=at(75);
  s.weekendRoom={turn:R.weekendRoom.rotation.indexOf(''),visits:{},items:[]};
  act.weekendRoom.open(s);
  expect([roomView(s)!.a,act.weekendRoom.go(s)]).toEqual([undefined,false]);
  const t=at(75);
  t.weekendRoom={turn:0,visits:{'out-0':2},items:[]};
  act.weekendRoom.open(t);
  expect(act.weekendRoom.go(t)).toBe(true);
  expect([t.weekendRoom!.now!.stage,t.weekendRoom!.items.length]).toEqual(['night',0]);
  expect(t.weekendRoom!.visits['out-0']).toBe(3);
});

it('첫 주 토요일은 방이 아니다. 원고는 아직 없다',()=>{
  expect(roomDay(at(5),R)).toBe(false);
  expect(roomDay(at(75),R)).toBe(true);
  expect(SCRIPTS).toEqual({});
});

it('활동기에 토 · 일 고정 일정이 있으면 방 대신 그 일이 먼저, 일요일 밤 한 화면만',()=>{
  const s=at(75);
  s.company.debutDay=10;s.mode='active';
  s.activity={phase:'live',comeback:60,cycle:1,sched:{76:{pm:{task:'act_fansign',approach:'face',members:[],time:'14:00',label:'팬사인회'}}}} as unknown as NonNullable<typeof s.activity>;
  expect([busyWeekend(s,R),roomDay(s,R)]).toEqual([true,false]);
  s.day=76;s.phase='night';
  expect(busyNight(s,R)).toBe(true);
  expect(act.weekendRoom.closeBusy(s)).toBe(true);
  expect(busyNight(s,R)).toBe(false);
  s.activity!.sched={75:{rest:true},76:{}};
  expect([busyWeekend(s,R),roomDay(s,R)]).toEqual([false,true]);
});
