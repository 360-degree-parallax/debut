import {recordPractice} from '../src/core/member-practice';
import {pruneLeft} from '../src/core/leave-jobs';
import {it,expect} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {enqueue,dequeue} from '../src/core/day';
import {importSave,serialize} from '../src/core/save';
import {exitNight} from '../src/core/exit';
import {ensureLife} from '../src/core/life';
import {weekResult} from '../src/core/week-result';
import {draft} from '../src/core/studio';
import {previewWeek} from '../src/core/week-preview';

function game(){
  const s=newGame(19,F.memberIds,R,F);
  s.day=14;
  return s;
}

it('중간 업무를 빼고 다시 넣어도 한 건씩 취소한다',()=>{
  const s=game();
  const add=()=>expect(enqueue(s,'train_solo','vocal',[s.members[0]!.id],R)).toBeNull();
  add();add();add();
  const kept=s.queue[2]!;
  dequeue(s,s.queue[1]!.uid);
  add();
  dequeue(s,s.queue[2]!.uid);
  expect(s.queue).toContain(kept);
});

it.each(['state','skills','potential'])('멤버 %s가 빠진 저장 거절',key=>{
  const data=JSON.parse(serialize(game()));
  delete data.members[0][key];
  expect(importSave(JSON.stringify(data)).ok).toBe(false);
});

it('월요일 밤에도 다음 주 월요일의 일은 미리 계산한다',()=>{
  const s=game(),w=draft(s,R);
  w.week=3;w.day=21;
  w.jobs=[{task:'train_solo',approach:'vocal',members:[s.members[0]!.id]}];
  s.phase='night';
  expect(previewWeek(s,w,R,F).halves.am).toBeDefined();
  w.week=2;w.day=14;
  expect(previewWeek(s,w,R,F).halves.am).toBeUndefined();
});

it.each(['dance','joint'])('%s 목표와 다른 연습은 부분 진행이 아니다',id=>{
  const s=game(),w=draft(s,R);
  s.studio=w;
  w.mission={selected:id,cards:[{id,why:'plain'}],previous:[],groupOnly:false,rehearsal:false,slate:{seed:1,week:2,ids:[id]},blocked:[],seen:[]};
  w.receipts=[{day:14,task:'train_solo',approach:'vocal',members:[s.members[0]!.id],parallel:{},minutes:60,id:'x',title:'',grade:'success',note:'',
    ...(id==='joint'?{duo:{with:s.members[1]!.id,video:true}}:{})}];
  expect(weekResult(s)?.state).toBe('none');
});

it.each(['share','rest','solo'] as const)('%s 매달 계약액과 누적 차감액이 일치한다',kind=>{
  const s=game(),from=s.day,days=R.idol.monthDays,perMonth=R.life.exit.money.cost[kind];
  s.company.balance=10000000;
  ensureLife(s).contracts.push({kind,member:s.members[0]!.id,from,until:from+6*days,perMonth});
  for(let n=1;n<=6;n++){
    for(let d=0;d<days;d++){exitNight(s,R);s.day++}
    expect(s.company.balance).toBe(10000000-n*perMonth);
  }
});

it('팀에 없는 멤버는 병행 연습과 오후 칸에서 빠진다',()=>{
  const s=game(),w=draft(s,R);
  const gone={task:'train_solo',approach:'vocal',members:['gone']};
  const here={...gone,members:[s.members[0]!.id]};
  w.jobs=[{...here,alongside:[gone]}];
  w.calendar[1]={...gone,alongside:[here]};
  w.afternoons={2:gone};
  pruneLeft(s,w,0,true);
  expect(w.jobs[0]?.alongside).toBeUndefined();
  expect(w.calendar[1]?.members).toEqual(here.members);
  expect(w.afternoons[2]).toBeUndefined();
});

it('부탁한 멤버가 직접 연습할 때만 개인 부탁을 완료한다',()=>{
  const s=game(),who=s.members[0]!.id;
  s.memberPractice={asked:{},last:{},log:[],offer:{week:2,who,focus:'vocal',basis:[8,10],choice:'solo'}};
  const finish=(id:string)=>recordPractice(s,{uid:id,task:'train_solo',approach:'vocal',members:[id]},id,R);
  finish(s.members[1]!.id);
  expect(s.memberPractice.offer?.done).toBeUndefined();
  finish(who);
  expect(s.memberPractice.offer?.done).toBe(s.day);
});
