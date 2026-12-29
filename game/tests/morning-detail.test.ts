// DEC-319 「월요일은 큰 일정, 아침은 세부」의 규칙: 추천 그대로 · 한 명 집중 · 짝 종목 · 하루 한 번 확정 · 방문 기록.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {bundle,timetable} from '../src/core/week-grid';
import {serialize,deserialize} from '../src/core/save';
import {resolveTask} from '../src/core/tasks';
import {bandGains} from '../src/core/gain-band';
import {Rng} from '../src/core/rng';
import {tutPick} from '../src/core/tutscene';
import {syncOf} from '../src/core/duo-practice';
import {confirmMorning,halfDetail,morningOpen,roomsOf,setLesson,setPair,setSolo,soloRows,visitOn,visitRooms} from '../src/core/morning-detail';
import {weekCard} from '../src/ui/week-run';
import type {GameState} from '../src/core/model';

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open'); // 무작위 사건은 따로 시험함
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
/** 그 주 월요일에 활동을 놓고 하루씩으로 확정한 판 */
function week(monday:number,acts:string[]){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=monday;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  ensureHand(s,R);quiet(s);
  let w=draft(s,R);
  acts.forEach((id,b)=>{const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  return s;
}
const run=(s:GameState)=>act.week.run(s,()=>true,{morning:true});
/** 밤까지 이어 감(오는 연락은 넘기고) */
function toNight(s:GameState){
  let l=run(s);
  for(let i=0;i<8&&s.phase!=='night';i++){quiet(s);l=run(s)}
  return l;
}
const share=(s:GameState,half:'am'|'pm')=>Object.fromEntries(bundle(timetable(draft(s,R).jobs,R).find(r=>r.half===half)!.job).map(j=>[j.members[0],j.share]));

describe('아침 세부',()=>{
  it('아무것도 안 바꾸면 추천 그대로 — 화면 없이 돌린 하루와 결과가 같다',()=>{
    const a=week(70,['practice','joint']),b=structuredClone(a);
    expect(morningOpen(a,R)).toBe(true);
    expect(run(a).stop).toBe('morning');
    expect([a.day,a.phase]).toEqual([70,'morning']);
    expect(confirmMorning(a,R)).toBe('');
    toNight(a);
    for(let i=0;i<8&&b.phase!=='night';i++){quiet(b);act.week.run(b)}
    expect([a.phase,b.phase]).toEqual(['night','night']);
    expect(b.studio!.detail).toBeUndefined();
    expect(a.members.map(m=>m.skills)).toEqual(b.members.map(m=>m.skills));
  });
  it('하루에 한 번만 확정된다(두 번 누름 · 새로고침)',()=>{
    let s=week(70,['practice']);
    expect(confirmMorning(s,R)).toBe('');
    const once=JSON.stringify(s.visits);
    expect(confirmMorning(s,R)).not.toBe('');
    s=deserialize(serialize(s));
    expect(morningOpen(s,R)).toBe(false);
    expect(confirmMorning(s,R)).not.toBe('');
    expect(JSON.stringify(s.visits)).toBe(once);
    expect(run(s).stop).not.toBe('morning');
  });
  it('아침마다 멈추고, 멈춘 일은 주간 결과 카드로 뜨지 않는다',()=>{
    const s=week(14,['practice','joint']);
    confirmMorning(s,R);toNight(s);
    for(let i=0;i<6&&s.day===14;i++){quiet(s);act.week.next(s,14,()=>true,{morning:true})}
    for(let i=0;i<5&&s.studio!.runLog?.stop!=='morning';i++){quiet(s);run(s)}
    expect([s.day,s.phase,s.studio!.runLog?.stop]).toEqual([15,'morning','morning']);
    expect(weekCard(s)).toBeFalsy();
    expect(morningOpen(s,R)).toBe(true);
  });
  it('한 명 집중은 고른 반나절에만 1.3 · 0.9, 「넷이 고르게」는 추천으로 되돌린다',()=>{
    const s=week(70,['practice']),before=JSON.stringify(draft(s,R).jobs.map(j=>bundle(j).map(x=>[x.members,x.approach,x.share])));
    const lead=s.members[2]!.id;
    expect(setSolo(s,R,'pm',lead,{[lead]:'dance'})).toBe('');
    expect(Object.values(share(s,'am')).every(x=>x===undefined)).toBe(true);
    expect(share(s,'pm')).toEqual(Object.fromEntries(s.members.map(m=>[m.id,m.id===lead?'lead':'rest'])));
    expect(halfDetail(s,draft(s,R),R,'pm').foci[lead]).toBe('dance');
    expect(setSolo(s,R,'pm',null)).toBe('');
    expect(JSON.stringify(draft(s,R).jobs.map(j=>bundle(j).map(x=>[x.members,x.approach,x.share])))).toBe(before);
    const st=structuredClone(s),id=lead;
    const gain=(sh?:'lead'|'rest')=>{
      const x=structuredClone(st);
      const r=resolveTask(x,{uid:'t',task:'train_solo',approach:'vocal',members:[id],...(sh?{share:sh}:{})},600,new Rng(1),R,'success');
      bandGains(r.event.deltas,r.def.id,R,1,r.order); // 하루 마감과 같은 순서: 폭 안으로 옮긴 뒤 나눔
      return r.event.deltas.filter(d=>d.kind==='skill').reduce((n,d)=>n+(d as {by:number}).by,0)};
    expect(R.weekDaily.focusShare).toEqual({lead:1.3,rest:.9});
    const even=gain();
    expect(even).toBeGreaterThan(0);
    expect(gain('lead')).toBeCloseTo(even*1.3);
    expect(gain('rest')).toBeCloseTo(even*.9);
  });
  it('세부를 바꿔도 약속한 칸 · 바꾼 횟수 · 의욕 · 자금은 그대로다',()=>{
    const s=week(70,['practice','lesson']);
    const kept=()=>JSON.stringify([draft(s,R).plan!.orders,s.company.balance,s.members.map(m=>m.state.motivation),s.studio!.plan!.edits]);
    const was=kept();
    expect(setSolo(s,R,'am',s.members[0]!.id)).toBe('');
    expect(kept()).toBe(was);
  });
  it('줄에 보이는 수는 추천 · 집중 모두 그대로 일어난다(1.3배)',()=>{
    const s=week(70,['practice']),rows=soloRows(s,R,F,'am');
    expect(rows).toHaveLength(3);
    expect(rows.filter(r=>r.on)).toEqual([rows[0]]);
    expect(rows[0]!.lead).toBeNull();
    expect(rows[1]!.by).toBeGreaterThanOrEqual(rows[2]!.by);
    setSolo(s,R,'am',rows[2]!.lead);
    expect(soloRows(s,R,F,'am').find(r=>r.on)?.lead).toBe(rows[2]!.lead);
  });
  it('둘이 연습: 종목은 그 짝만 하루 내내 바뀌고 짝 호흡 정보는 남는다',()=>{
    const s=week(14,['duo']),[a,b]=roomsOf(s,draft(s,R),R);
    const f=a!.focus==='dance'?'vocal':'dance';
    const sync=syncOf(s,R,a!.ids[0],a!.ids[1]);
    expect(setPair(s,R,a!.ids,f)).toBe('');
    expect(roomsOf(s,draft(s,R),R)).toEqual([{...a!,focus:f},b]);
    for(const j of draft(s,R).jobs)for(const x of bundle(j))expect(x.duoSync?.with).toBeTruthy();
    expect(morningOpen(s,R)).toBe(true); // 종목을 눌러도 하루는 시작되지 않음
    expect(confirmMorning(s,R)).not.toBe(''); // 첫 네 주는 방을 골라야 함
    expect(confirmMorning(s,R,1)).toBe('');
    expect(visitOn(s,s.day)).toMatchObject({place:'practice',ids:b!.ids,source:'chosen'});
    expect(visitOn(s,s.day)!.done).toBeUndefined();
    toNight(s);
    expect(visitOn(s,s.day)!.done).toBe(true);
    expect(syncOf(s,R,a!.ids[0],a!.ids[1])).toBeGreaterThan(sync); // 가지 않은 방도 그대로 연습함
  });
  it('방 고르기는 첫 네 주의 둘이 연습에만, 집중 레슨은 그 사람의 종목만',()=>{
    const late=week(70,['duo']);
    expect(roomsOf(late,draft(late,R),R)).toHaveLength(2);
    expect(visitRooms(late,draft(late,R),R)).toEqual([]);
    expect(confirmMorning(late,R)).toBe('');
    const solo=week(14,['practice']);
    expect(visitRooms(solo,draft(solo,R),R)).toEqual([]);
    const s=week(70,['lesson']),d=halfDetail(s,draft(s,R),R,'am');
    expect(d.kind).toBe('lesson');
    const f=d.foci[d.lead!]==='rap'?'vocal':'rap';
    expect(setLesson(s,R,'am',f)).toBe('');
    const now=halfDetail(s,draft(s,R),R,'am');
    expect([now.lead,now.foci[now.lead!]]).toEqual([d.lead,f]);
  });
});
