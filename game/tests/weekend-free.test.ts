import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';
import {canSwitchPlace,switchPlace,requestSunday,sundayTrip,travelInterest} from '../src/core/weekend-room';
import {autoMember,freeResult} from '../src/core/free-time';
import {growthAmount} from '../src/core/effects';
import {rememberDiscovery} from '../src/core/discovery';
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


function sunday(){
  const s=at(12);
  act.weekendRoom.open(s);
  clear(s);
  expect(switchPlace(s,R,'out-2')).toBe(true);
  expect(act.weekendRoom.go(s)).toBe(true);
  expect(act.weekendRoom.answer(s,0)).toBe(true);
  expect(requestSunday(s,R)).toBe(true);
  expect(act.weekendRoom.leave(s)).toBe('sunday');
  expect(s.day).toBe(13);
  delete s.weekendRoom!.now!.four; // 네 칸이 없는 주말(원고가 오는 주 · 옛 저장)의 일요일 계획
  clear(s);
  return deserialize(serialize(s));
}
it('장소 선택과 일요일 동행, 다음 주 기억, 중복 보상 차단',()=>{
  const s=sunday(),m=s.members[0]!;
  expect(sundayTrip(s,R,'out-1',m.id,'comm',{members:{}})).toBe(true);
  const back=deserialize(serialize(s));
  expect(back.weekendRoom?.visits['out-1']).toBe(1);
  expect(sundayTrip(back,R,'out-1',m.id,'rest',{members:{}})).toBe(false);
  expect(act.weekendRoom.leave(back)).toBe('monday');
  const a=back.members[0]!;
  a.state.mental=a.state.stamina=100;
  expect(autoMember(a,back.day).action).toBe('comm');
});
it('자율 사건은 수동 배정을 제외하고 최근 기억과 성향에서 고른다',()=>{
  const s=at(12),[a,b]=s.members;
  a!.broadcast={phase:'quiet',until:76,source:'old'};
  const plan={manager:'coach' as const,members:Object.fromEntries(s.members.slice(1).map(m=>[m.id,'rest' as const]))};
  const first=freeResult(s,plan,R,growthAmount);
  expect(first.discovery?.member).toBe(a!.id);
  rememberDiscovery(s,first.discovery);
  expect(freeResult(s,plan,R,growthAmount).discovery).toBeUndefined();
  delete a!.broadcast;
  expect(travelInterest(s,a!).reason).toBe('방송 이후');
  expect(b!.discovery).toBeUndefined();
});
it('첫 주말 보호, 동행과 개인 일정 겹침 차단, 전원 개인 시간 허용',()=>{
  const first=at(5);act.weekendRoom.open(first);
  expect(canSwitchPlace(first,R)).toBe(false);
  const s=sunday(),id=s.members[0]!.id;
  expect(sundayTrip(s,R,'out-1',id,'rest',{members:{[id]:'dance'}})).toBe(false);
  expect(sundayTrip(s,R,'free','','rest',{members:{[id]:'dance'}})).toBe(true);
  expect(s.weekendRoom!.now!.trip!.lines.join()).toContain('댄스');
});

it('선택 전 일요일을 보존하고 기존 진행으로 돌아가면 보상 없이 마친다',()=>{
  const s=sunday();
  expect(act.weekendRoom.leave(s)).toBe('choice');
  s.weekendRoom!.now!.explore=false;
  expect(act.weekendRoom.leave(s)).toBe('monday');
  expect(s.processed).not.toContain('weekend:13:am');
});
