import {act,newStoryGame,F,R} from '../src/game';
import {beginWeek08} from '../src/core/first-week08';
import {ensureHand} from '../src/core/hand';
import {ensureFeed} from '../src/core/feed';
import {ensureActivity} from '../src/core/activity';
import {draft} from '../src/core/studio';

/** 데뷔 뒤 첫 팀 네 명, DAY 225(32주차 월요일) 아침 */
export function debuted(seed=12345){
  const s=newStoryGame(seed);
  act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
  beginWeek08(s,F);
  act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
  act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
  s.company.debutDay=15;s.day=224;s.minute=R.dayStartMinute;s.phase='morning';s.firstWeek08!.free=true;
  s.company.balance=30_000_000;
  ensureHand(s,R);ensureFeed(s,R);ensureActivity(s,R);
  s.studio=draft(s,R);
  return s;
}
type S=ReturnType<typeof debuted>;
/** 그날 넷이 함께 찍었다는 영수증(studio.recordStudio가 남기는 모양) */
export function shoot(s:S,day=s.day,id=`shoot:${day}`,note='네 명 합동 촬영 완료'){
  s.studio=draft(s,R);
  s.studio.receipts.push({parallel:{},minutes:120,id,day,title:'단체 연습',approach:'routine',grade:'success',task:'practice_group',members:[],note});
  return id;
}
