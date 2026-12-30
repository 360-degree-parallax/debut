// 이탈 신호를 아침에 알리는 규칙(#457): 한 명 · 두 명 · 회복 · 새 신호 · 예전 저장 · 고정 일정.
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {atBottom,exitNight} from '../src/core/exit';
import {careRoom,currentSigns,newSigns,seeSign} from '../src/core/exit-watch';
import {deserialize,serialize} from '../src/core/save';
import {ensureHand} from '../src/core/hand';
import type {GameState} from '../src/core/model';

function game(day=22){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
  s.day=day;s.minute=R.dayStartMinute;s.phase='morning';s.mode='active';s.firstWeek08={personal:[],free:true};s.hand=null;ensureHand(s,R);
  return s;
}
const sink=(s:GameState,...ids:string[])=>{for(const id of ids){s.members.find(m=>m.id===id)!.state.motivation=20;s.rel.mgr[id]!.rapport=20}};
const nights=(s:GameState,n:number)=>{for(let i=0;i<n;i++){exitNight(s,R);s.day++}};
/** 신호가 k개가 될 때까지 */
const until=(s:GameState,id:string,k:number)=>{for(let i=0;i<20&&(s.life?.signals[id]??0)<k;i++)nights(s,1);expect(s.life!.signals[id]).toBe(k)};

it('아무 일이 없으면 알리지 않는다',()=>{
  const s=game();nights(s,8);
  expect(currentSigns(s)).toEqual([]);
});
it('짧은 답 하나에도 실제로 온 답과 나온 밤을 알린다',()=>{
  const s=game();sink(s,'T02');until(s,'T02',1);
  const [x]=newSigns(s);
  expect(x!.id).toBe('T02');
  expect(x!.signs).toHaveLength(1);
  expect(x!.signs[0]).toMatchObject({kind:'chat',night:s.day-1,ask:'오늘 하루 어땠어?'});
  expect(['…','네','괜찮아요','알겠어요']).toContain(x!.signs[0]!.word);
});
it('열어 보면 사라지고, 새 신호가 나오면 다시 알린다. 저장해도 같다',()=>{
  let s=game();sink(s,'T02');until(s,'T02',1);seeSign(s,'T02');
  expect(newSigns(s)).toEqual([]);expect(currentSigns(s)).toHaveLength(1);
  s=deserialize(serialize(s));expect(newSigns(s)).toEqual([]);
  until(s,'T02',2);
  expect(newSigns(s)[0]!.signs.map(x=>x.kind)).toEqual(['chat','practice']);
  expect(newSigns(s)[0]!.signs[1]!.night).toBe(s.day-1);
});
it('두 명 중 한 명만 나아지면 그 멤버만 빠진다',()=>{
  const s=game();sink(s,'T02','T20');until(s,'T02',1);
  expect(currentSigns(s).map(x=>x.id)).toEqual(['T02','T20']);
  const m=s.members.find(x=>x.id==='T02')!;m.state.motivation=80;m.state.mental=80;expect(atBottom(s,m,R)).toBe(false);
  nights(s,3);
  expect(currentSigns(s).map(x=>x.id)).toEqual(['T20']);
});
it('다음 위기의 첫 신호는 지난번 본 기록과 섞이지 않는다',()=>{
  const s=game();sink(s,'T02');until(s,'T02',2);seeSign(s,'T02');
  s.life!.low.T02=0;s.life!.signals.T02=0;until(s,'T02',1);
  expect(newSigns(s)[0]!.signs).toHaveLength(1);
  expect(s.life!.signAt!.T02).toEqual([s.day-1]);
});
it('날짜 기록이 없는 예전 저장도 열린다',()=>{
  const s=game();sink(s,'T02');until(s,'T02',2);const chat=currentSigns(s)[0]!.signs[0]!;
  delete s.life!.signAt;delete s.life!.signSeen;
  const [x]=newSigns(s);
  expect(x!.signs[0]).toEqual(chat);expect(x!.signs[1]).toEqual({kind:'practice'});
});
it('이미 이야기를 꺼냈으면 비어 있고, 조회는 이탈 날수를 바꾸지 않는다',()=>{
  const s=game();sink(s,'T02');until(s,'T02',1);
  const before=JSON.stringify([s.life!.low,s.life!.signals,s.day,s.minute]);
  newSigns(s);seeSign(s,'T02');careRoom(s,R,'T02');
  expect(JSON.stringify([s.life!.low,s.life!.signals,s.day,s.minute])).toBe(before);
  s.life!.exit={member:'T02'} as never;expect(currentSigns(s)).toEqual([]);
});
it('평일에는 오후 칸을 먼저 권하고, 주말에는 권하지 않는다',()=>{
  const s=game(23);expect(careRoom(s,R,'T02')?.half).toBe('pm');
  s.day=26;expect(careRoom(s,R,'T02')).toBeNull();
});
