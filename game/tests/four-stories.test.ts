import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { DB, read } from '../src/core/stat';
import { eventStart, eventChoose, eventDone, ready } from '../src/core/event-run';

function team() {
  const s = newGame(2,['T01','T02','T03','T20'],R,F);
  s.company.debutDay = 10;
  s.day = 60;
  s.four={shows:[60],meal:{key:'x',day:61,orders:80,applicants:23,late:1,choices:['a','b','c'],price:12000},
    ad:{month:2,extra:false,shoot:63,status:'pending',fee:100,partnerFee:100}};
  s.life={sports:[{key:'x',members:['T20'],status:'picked'}]} as unknown as typeof s.life;
  s.phase = 'night';
  s.mode = 'active';
  s.firstWeek08 = {free:true} as NonNullable<typeof s.firstWeek08>;
  return s;
}

it('모든 분기에서 실제 지표를 한 번씩만 변경하고 재선택을 막는다', () => {
  let count = 0;
  for (const [id,ev] of Object.entries(DB.events)) {
    if (!id.startsWith('e.cFour')) continue;
    for (const cmd of ev.cmds) if (cmd.c === 'ask') for (const o of cmd.opts) {
      count++;
      const s = team();
      for (const m of s.members) m.state.stamina = m.state.mental = 50;
      eventStart(s,R,id);
      const fx = o.fx ?? [];
      expect(fx.length).toBeGreaterThan(0);
      const before = fx.map(f => read(s,f.who,f.stat));
      expect(eventChoose(s,R,id,o.id)).toBe(true);
      expect(eventChoose(s,R,id,o.id)).toBe(false);
      fx.forEach((f,i) => expect(read(s,f.who,f.stat)).toBeCloseTo(before[i]! + Number(f.a)));
      expect(eventDone(s,R,id)).toBe(true);
      expect(ready(s,id)).toBe(false);
    }
  }
  expect(count).toBe(9);
});


it('공동 출연일에만 선택한 후속을 연다',()=>{
  const s=team(), id='e.cFourDance';
  eventStart(s,R,id);
  eventChoose(s,R,id,'a');
  eventDone(s,R,id);
  expect(ready(s,id+'a1')).toBe(true);
  expect(ready(s,id+'b1')).toBe(false);
  eventStart(s,R,id+'a1');
  eventDone(s,R,id+'a1');
  s.day++;
  expect(ready(s,id+'a2')).toBe(false);
  s.four!.shows!.push(s.day);
  expect(ready(s,id+'a2')).toBe(true);
});

import {ensureActivity} from '../src/core/activity';
import {autoSubmit} from '../src/core/month-report';
import {buildMonthReport,chooseSettle} from '../src/core/notebook';
import {assignmentAt,bookProject,postProject,completeAssignment,projectsFor} from '../src/core/personal-settlement';
import {type GameState} from '../src/core/model';
import {anniversary} from '../src/core/group-level';
import {weeklyScenes} from '../src/core/weekly-prologue';
function setup(score=100){
  const s=newGame(9,['T01','T02','T03','T20'],R,F);
  s.company.debutDay=0;
  s.manager.xp.negotiate=99;
  const a=ensureActivity(s,R,F)!;
  a.pub={T01:score,T02:0,T03:10,T20:20};
  a.core={...a.pub};
  s.members.find(m=>m.id==="T01")!.skills.allure=score;
  return s;
}
function settle(s:GameState,n:number){
  s.day=n*R.idol.monthDays-1;
  const rep=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for(const row of rep.sheets!) if(!row.done) chooseSettle(s,row.member,'fix',R);
  return rep;
}


it('일주년 전날 밤 주간표에 사진 장면이 나온다',()=>{
  const s=team();
  s.day=anniversary(s,R)!-2;
  expect(ready(s,'e.cFourAlbum')).toBe(false);
  s.day++;
  expect(weeklyScenes(s,'night')).toContain('e.cFourAlbum');
});
it.each(['a','b','c'])('첫 단독 광고 %s의 출연과 정산',choice=>{
  const s=setup();
  s.opening={flow:'fixed4'} as NonNullable<typeof s.opening>;
  settle(s,1);
  expect(bookProject(s,1,'T20',3)).toBe(true);
  const ad=s.four!.ad!;
  expect(ad.status).toBe('pending');
  const id='e.cFourAd';
  eventStart(s,R,id);
  expect(eventChoose(s,R,id,choice)).toBe(true);
  eventDone(s,R,id);
  const cash=s.company.balance;
  postProject(s,2,R);
  expect(s.company.balance).toBe(cash);
  if(choice==='a'){
    s.day=ad.shoot;
    expect(assignmentAt(s,s.day)).toBeUndefined();
    s.day--;
    expect(ready(s,id+'a1')).toBe(true);
    eventStart(s,R,id+'a1');
    eventDone(s,R,id+'a1');
    expect(ad.signed).toBe(s.day);
  }
  s.day=ad.shoot;
  const rows=projectsFor(s,2);
  if(choice==='c'||ad.status==='lost'){
    expect(assignmentAt(s,s.day)).toBeUndefined();
    expect(rows).toHaveLength(0);
    return;
  }
  expect(rows.length).toBe(choice==='a'?1:2);
  expect(rows[0]!.fee).toBe(choice==='a'?Math.round(ad.fee/2):ad.fee);
  completeAssignment(s);
  postProject(s,2,R);
  postProject(s,2,R);
  expect(s.company.balance).toBe(cash+rows.reduce((sum,j)=>sum+j.fee-j.cost,0));
});

it.each(['a','b','c'])('도시락 %s의 잔여 수량과 다음 날 분기',choice=>{
  const s=team(),id='e.cFourMeal',m=s.four!.meal!;
  expect(ready(s,id)).toBe(true);
  eventStart(s,R,id);
  eventChoose(s,R,id,choice);
  eventDone(s,R,id);
  expect(m.crew).toBe(choice==='a'?34:choice==='b'?0:56);
  expect(Object.values(m.refunds??{}).reduce((a,b)=>a+b,0)).toBe(choice==='b'?57*10500:0);
  s.day++;
  s.life!.sports[0]!.status='done';
  for(const c of ['a','b','c']) expect(ready(s,id+c+'1')).toBe(c===choice);
  m.late=0;
  expect(ready(s,id+'c2')).toBe(choice==='c');
});
