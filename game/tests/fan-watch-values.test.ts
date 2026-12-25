// 「기능 끔」과 「제안 무시」의 주간 성취 · 성장 · 정산 · 인기 · 팬덤 · 코어 · 호흡 · 난수는 같다
// (09-handoff/weekly-ux/fandom-f1-f4.md)
import {afterEach,expect,it} from 'vitest';
import {act,R} from '../src/game';
import {draft,pendingCheckIn,answerCheckIn,dilemma,route,chooseRoute} from '../src/core/studio';
import {weekendInvite,answerWeekend} from '../src/core/weekend';
import {saveEdit,confirmWeek} from '../src/core/week-plan';
import {assignBlock,blockView} from '../src/core/week-blocks';
import {openDay} from '../src/core/day-flow';
import {launch} from '../src/core/studio';
import {openIncidents,incidentDef,optionOpen} from '../src/core/incidents';
import {declineCall} from '../src/core/chat';
import {openEval} from '../src/core/opening';
import {mondayOffer} from '../src/core/fan-plan';
import {debuted} from './fan-watch-fixture';

type S=ReturnType<typeof debuted>;
const original=R.fanWatch;
afterEach(()=>{R.fanWatch=original});
function answer(s:S){
  for(const i of openIncidents(s)){const o=incidentDef(i.id)?.options.find(x=>optionOpen(s,x,R));if(o)act.choose(s,i.uid,o.id)}
  if(s.chat?.call)declineCall(s,R);
  if(pendingCheckIn(s))answerCheckIn(s,R,false);
  if(weekendInvite(s,R))answerWeekend(s,R,s.day,false);
  if(s.phase==='morning'&&dilemma(s,draft(s,R),R)&&route(draft(s,R))<0){const w=draft(s,R);chooseRoute(s,w,1,R);s.studio=w}
  if(s.opening?.weekReport&&!s.opening.weekReport.closed)act.closeWeekReport(s);
  while(openEval(s))act.closeEval(s);
}
/** 네 주: 월요일마다 합동 영상을 올리고 평일을 실행, 주말은 넘김. enabled = 기능 켬(제안은 늘 무시) */
function play(seed:number,enabled:boolean){
  R.fanWatch=original;
  const s=debuted(seed),offers:boolean[]=[];
  for(let week=0;week<4;week++){
    const monday=s.day;
    expect([monday%7,s.phase]).toEqual([0,'morning']);
    R.fanWatch=original;
    s.studio=draft(s,R);
    s.studio.receipts.push({parallel:{},minutes:120,id:'shoot:'+monday,day:monday,title:'단체 연습',approach:'routine',grade:'success',task:'practice_group',members:[],note:'네 명 합동 촬영 완료'});
    // 끈 판: 같은 글을 올리되(올리기 단추만 켠 채), 지난 글의 뜻은 지워 관찰이 남지 않게 함
    if(!enabled)for(const p of s.feed!.posts)delete p.film?.notes;
    expect(act.feed.post(s,'film:'+(week%2?'close':'full'),'plain','night')).toBeNull();
    if(!enabled)delete s.fanWatch;
    R.fanWatch={...original,on:enabled};
    offers.push(!!mondayOffer(s,draft(s,R),R));
    let w=draft(s,R);
    ['practice','practice','joint','joint','dorm'].forEach((id,b)=>{if(blockView(s,w,R,b).fixed)return;const r=assignBlock(s,w,R,b,id);if(!r.error)w=r.next});
    expect(saveEdit(s,draft(s,R),w,R)).toBe('');
    expect(confirmWeek(s,s.studio!,R)).toBe(true);
    // 하루를 기존 명령으로 실행 · 마감(아침 장면은 건너뜀)
    for(let i=0;i<10&&!(s.day>monday&&s.day%7===0);i++){
      const day=s.day;
      answer(s);
      if(s.day%7<5){
        openDay(s);
        if(launch(s,draft(s,R),R,true))act.start(s);
        for(let k=0;k<8&&s.phase==='running';k++){act.finishAll(s);answer(s)}
      }
      answer(s);
      if(s.day===day)act.endDay(s);
    }
  }
  return {s,offers};
}
const values=(s:S)=>({day:s.day,rng:s.rng,fans:s.feed?.fans.map(f=>[f.id,f.stage,f.mood,f.busyUntil,f.fav]),members:s.members,group:s.group,company:s.company,groupLevel:s.groupLevel,
  rel:s.rel,duoSync:s.duoSync,weekly:s.weeklyRecord,results:s.results,studio:s.studio,ledger:(s as {ledger?:unknown}).ledger,notebook:(s as {notebook?:unknown}).notebook});

it.each([3,12345,777])('seed %i: 기능 끔 = 제안 무시',seed=>{
  const on=play(seed,true),off=play(seed,false);
  // 비교가 빈 비교가 아니어야 한다: 켠 판에는 관찰 · 제안 · 지난 주들이 있음
  expect(on.s.day).toBeGreaterThanOrEqual(245);
  expect(on.s.fanWatch!.obs.length).toBeGreaterThan(3);
  expect(on.offers.some(Boolean)).toBe(true);
  expect(off.s.fanWatch).toBeUndefined();
  expect(on.s.results.length).toBeGreaterThan(5);
  expect(values(on.s)).toEqual(values(off.s));
},60_000);
