import {expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {answerWeekend,weekendInvite,activities,doActivity,selectActivity,weekendInfo,meeting,IDLE_ID,planWeekend,inviteConflict,skipDay} from '../src/core/weekend';
import {editCost,confirmWeek,planScore,finishPersonalDay,studies} from '../src/core/week-plan';
import {draft} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import {availableSources,recorded} from '../src/core/wordReview';
function setup(day=12){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  s.calendar={...structuredClone(F.calendar),day0Weekday:0};
  s.firstWeek08={personal:[]};s.day=day;s.phase='morning';
  s.studio=draft(s,R);
  return s;
}
it('평일 업무 10칸만 평가하고 주말 약속 변경은 무료',()=>{
  const s=setup(7),w=s.studio!;
  const job={task:'practice_group',approach:'routine',members:[]};
  w.jobs=[job,{...job,half:'pm'}];w.afternoons={};
  for(let i=1;i<5;i++){w.calendar[i]=job;w.afternoons[i]=job}
  const xp=s.manager.xp.route??0;
  expect(confirmWeek(s,w,R)).toBe(true);
  expect(s.manager.xp.route).toBe(xp+R.weekPlan.routeXp);
  const p=s.studio!.plan!;
  p.completed=[...Object.keys(p.original),'5-am'];
  expect(planScore(p)).toEqual({done:10,total:10,ratio:1});
  s.day=11;
  const old=draft(s,R);old.personal={'5-am':'한유리'};
  expect(editCost(s,old,{...old,personal:{}},R).fee).toBe(0);
});
it('본편 주말은 하루 한 가지: 토요일 약속은 그 한 칸을 차지하고 다른 활동 · 비우기로 덮이지 않으며 보상은 한 번',()=>{
  const s=setup(),n=s.manager.xp.network??0;
  s.studio!.personal={'5-am':'한유리'};
  expect(meeting(s,12,'am')?.name).toBe('한유리');
  expect(selectActivity(s,12,'am','out-0')).toBe(false);
  expect(selectActivity(s,12,'am',IDLE_ID)).toBe(false); // 약속이 있는 날은 비워 둘 수 없음
  expect(planWeekend(s,R,12,null)).not.toBe('');
  expect(doActivity(s,R,12,'am','meet-0')).toBe(true);
  const x=deserialize(serialize(s));
  expect(weekendInfo(x).pm).toBe('한유리'); // 하루 한 칸 — 오후는 닫힘
  expect(doActivity(x,R,12,'am','meet-0')).toBe(false);
  expect(selectActivity(x,12,'pm','out-0')).toBe(false);
  expect(finishPersonalDay(x,R,12)).toBe(true);
  expect(x.manager.xp.network).toBeCloseTo(n+0.3);
});
it('주말 미리 편성: 토 · 일 각각 하나, 비워 두기 가능, 편성만으로는 보상 · 시간 변화 없음',()=>{
  const s=setup(11),before=JSON.stringify([s.manager,s.day,s.minute]);
  expect(planWeekend(s,R,12,'out-0')).toBe('');
  expect(planWeekend(s,R,13,'coach')).toBe('');
  expect(s.studio!.personal).toMatchObject({'5-am':'음반점','6-am':studies.find(x=>x.skill==='coach')!.label});
  expect(planWeekend(s,R,13,null)).toBe('');
  expect(s.studio!.personal?.['6-am']).toBeUndefined();
  expect(planWeekend(s,R,12,'meet-1')).not.toBe(''); // 약속은 금요일 LINK 제안으로만
  expect(planWeekend(s,R,10,'out-0')).not.toBe('');  // 평일
  expect(JSON.stringify([s.manager,s.day,s.minute])).toBe(before);
});
it.each([5])('첫 주 학습은 한 번, 오후를 비워도 진행되고 회복·보상 없음 (day %i)',day=>{
  const s=setup(day),old=s.manager.xp.coach??0;
  expect(selectActivity(s,day,'am','coach')).toBe(true);
  expect(doActivity(s,R,day,'am','coach')).toBe(true);
  const manager=JSON.stringify(s.manager);
  expect(selectActivity(s,day,'pm',IDLE_ID)).toBe(true);
  expect(doActivity(s,R,day,'pm',IDLE_ID)).toBe(true);
  expect(doActivity(s,R,day,'pm',IDLE_ID)).toBe(false); // 같은 칸 두 번 처리 안 함
  expect(JSON.stringify(s.manager)).toBe(manager);
  expect('energy' in s.manager).toBe(false);
  if(day===5)act.endDay(s);else finishPersonalDay(s,R,day);
  expect(s.manager.xp.coach).toBeCloseTo(old+0.5);
});
it('자료 조사에서 근거를 찾기 전까지 시간을 소모하지 않고 기록 후 목록에서 제외',()=>{
  const s=setup(),a=availableSources(s)[0]!,id='file-'+a.id;
  expect(selectActivity(s,12,'am',id)).toBe(true);
  expect(doActivity(s,R,12,'am',id,-1)).toBe(false);
  expect(weekendInfo(s).am).toBeUndefined();
  expect(doActivity(s,R,12,'am',id,a.key)).toBe(true);
  expect(recorded(s,a.id)).toBe(true);
  expect(activities(s).some(x=>x.id===id)).toBe(false);
});
it('금요일 LINK 응답은 토요일 한 칸에만 반영 · 이미 잡힌 약속 보존 · 고른 활동과 겹치면 교체를 확인한 뒤에만',()=>{
  const s=setup(11);
  expect(weekendInvite(s,R)?.name).toBe('한유리');
  expect(answerWeekend(s,R,10,true)).toBe(false);
  expect(answerWeekend(s,R,11,true)).toBe(true);
  expect(answerWeekend(s,R,11,true)).toBe(false);
  expect(meeting(deserialize(serialize(s)),12,'am')?.name).toBe('한유리');
  const x=setup(11);
  x.studio!.personal={'5-am':'강재욱'};
  expect(weekendInvite(x,R)).toBeUndefined();
  expect(answerWeekend(x,R,11,true)).toBe(false);
  expect(meeting(x,12,'am')?.name).toBe('강재욱');
  const y=setup(11);
  expect(answerWeekend(y,R,11,false)).toBe(true);
  expect(meeting(y,12,'am')).toBeUndefined();
  const z=setup(11);
  expect(planWeekend(z,R,12,'out-0')).toBe('');
  expect(inviteConflict(z,R)).toBe('음반점');
  expect(answerWeekend(z,R,11,true)).toBe(false);      // 교체 확인 전에는 그대로
  expect(z.studio!.personal?.['5-am']).toBe('음반점');
  expect(answerWeekend(z,R,11,true,true)).toBe(true);  // 바꾸기로 고르면 약속
  expect(meeting(z,12,'am')?.name).toBe('한유리');
});
it('주말은 외출·자기계발·약속·조사 4분류이고 휴식 탭과 인물 인터뷰 분석은 목록에 없다',()=>{
  const s=setup(),list=activities(s);
  const count=(tab:number)=>list.filter(a=>a.tab===tab).length;
  expect([count(0),count(1),count(2)]).toEqual([4,4,4]);
  expect(list.some(a=>a.tab===4||a.id.startsWith('rest-'))).toBe(false);
  expect(list.filter(a=>a.tab===1).map(a=>a.name)).toEqual(['공연장 답사','건강 관리 세미나','보컬 수업 참관','계약 실무 스터디']);
  expect(list.some(a=>a.id==='observe'||a.name==='인물 인터뷰 분석')).toBe(false);
  expect(list.some(a=>a.id===IDLE_ID)).toBe(false); // 비워 두기는 목록 밖 버튼
});
it('토·일을 모두 비워도 약속 없이 정산까지 넘어가고 보상·기력 변화가 없다',()=>{
  const s=setup(5),before=JSON.stringify(s.manager);
  for(const half of ['am','pm'] as const){
    expect(selectActivity(s,5,half,IDLE_ID)).toBe(true);
    expect(doActivity(s,R,5,half,IDLE_ID)).toBe(true);
  }
  expect(weekendInfo(s).pm).toBeTruthy();
  expect(JSON.stringify(s.manager)).toBe(before);
});
it('본편 토 · 일을 모두 비워도 정산까지 넘어가고 보상 변화 없음',()=>{
  const s=setup(12),before=JSON.stringify(s.manager);
  expect(skipDay(s,R,12)).toBe(true);
  expect(finishPersonalDay(s,R,12)).toBe(true);
  act.endDay(s);
  expect(s.day).toBe(13);
  expect(skipDay(s,R,13)).toBe(true);
  expect(finishPersonalDay(s,R,13)).toBe(true);
  expect(JSON.stringify(s.manager)).toBe(before);
});
