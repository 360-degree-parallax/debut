import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import {choiceWindow,focusPrompt,scheduleFocus,resolveFocus} from '../src/core/week-choice';
function fixture(week=7,task='train_joint',approach='order'){
  const s=newStoryGame(3);
  act.nameCompany(s,'시험');act.prologue(s,'시험','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'시험');act.t4.done(s,false);
  s.firstWeek08={personal:[],practiceAnswer:'yes'};
  s.day=(week-1)*7;s.hand=null;s.minute=480;s.phase='morning';ensureHand(s,R);
  const job={task,approach,members:['T01','T02']};
  s.studio={...draft(s,R),jobs:[job],started:s.day};
  s.running={startedAt:480,endsAt:660,order:{...job,uid:'test'}};s.phase='running';
  s.incidents=[];return s;
}
it('연속 3주 최대 1회 · 첫 주 포함 4회 이하',()=>{
  expect([1,2,3,4,5,6,7,8,9,10,11,12].filter(w=>choiceWindow(w,[1]))).toEqual([4,7,10]);
  expect(choiceWindow(7,[5])).toBe(false);
  expect(choiceWindow(10,[1,2,4,7])).toBe(false);
});
it('건너뛰기와 복귀 모두 멈추고 한 번만 반영',()=>{
  let s=fixture();scheduleFocus(s,R);act.finishAll(s);
  expect(s.minute).toBe(510);s=deserialize(serialize(s));
  expect(focusPrompt(s,R)?.options.length).toBeGreaterThan(1);
  expect(resolveFocus(s,R,'not-open')).toBe(false);
  expect(resolveFocus(s,R,'free')).toBe(true);
  expect(s.running?.order.approach).toBe('free');
  expect(resolveFocus(s,R,'order')).toBe(false);
  scheduleFocus(s,R);expect(s.studio?.checkIn).toBeUndefined();
});
it('촬영 없는 4주, 영상 없는 10주, 기존 요청과 조합 후속에서는 비움',()=>{
  for(const s of [fixture(4),fixture(10)]){scheduleFocus(s,R);expect(s.studio?.checkIn).toBeUndefined()}
  const s=fixture();s.studio!.duo={day:s.day,id:'x',uid:'test'};
  scheduleFocus(s,R);expect(s.studio?.checkIn).toBeUndefined();
  delete s.studio!.duo;
  s.studio!.checkIn={day:s.day,at:490,job:s.studio!.jobs[0]!};
  scheduleFocus(s,R);expect(s.studio?.checkIn?.at).toBe(490);
  const t=fixture(10);t.processed.push('practice-footage:sample');scheduleFocus(t,R);
  expect(t.studio?.checkIn?.at).toBe(510);
});

import {weekReview} from '../src/core/week-review';
import {ensureFeed} from '../src/core/feed';
it('마감 카드와 검수를 모으고 이미 편성·처리한 건과 내일 마감은 제외한다',()=>{
  const s=fixture();
  const card={need:null,task:'field_shoot',kind:'chance' as const,expires:s.day,members:[],reason:'',day:s.day,approach:null};
  s.hand!.cards=[{...card,uid:'used'},{...card,uid:'due'},{...card,uid:'later',expires:s.day+1}];
  s.studio!.jobs[0]!.card='used';
  ensureFeed(s,R).tasks=[{uid:'post',member:'T01',kind:'draft',status:'open',item:40,day:s.day,chosen:null}];
  const before=serialize(s);
  expect(weekReview(s)).toMatchObject({count:2,cards:[{id:'due'}],approvals:[{id:'post'}]});
  expect(serialize(s)).toEqual(before);
  s.feed!.tasks[0]!.day++;
  expect(weekReview(s).count).toBe(1);
});
it('이미 시작한 조합 후속이 겹치면 임의 선택만 제거한다',()=>{
  const s=fixture();scheduleFocus(s,R);s.minute=510;
  s.studio!.duo={day:s.day,id:'x',uid:'test'};
  expect(resolveFocus(s,R,'free')).toBe(false);
  expect(s.studio?.checkIn).toBeUndefined();
  expect(s.running?.order.approach).toBe('order');
});
it('4주 차 촬영은 남은 시간이 있을 때만 휴식 시간을 더한다',()=>{
  const s=fixture(4,'field_shoot','tight');
  s.running!.endsAt=780;
  scheduleFocus(s,R);s.minute=510;
  expect(resolveFocus(s,R,'breaks')).toBe(true);
  expect(s.running?.endsAt).toBe(840);
  const t=fixture(4,'field_shoot','tight');
  t.studio!.jobs.push({task:'train_joint',members:['T01','T02'],approach:'order'});
  t.queue.push({...t.studio!.jobs[1]!,uid:'test2'});
  scheduleFocus(t,R);t.minute=510;
  expect(resolveFocus(t,R,'breaks')).toBe(false);
});
