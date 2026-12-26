// DEC-319: 회사 일정(월말 미달 보충 연습 · 활동기 무대)이 있는 월요일도 같은 주간표를 열고, 그 칸만 고정된다.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,issue} from '../src/core/studio';
import {assignBlock,blockView,clearBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {bundle,timetable} from '../src/core/week-grid';
import {serialize,deserialize} from '../src/core/save';
import {companySlots} from '../src/core/company-slots';
import {todaySchedule,ensureActivity} from '../src/core/activity';
import {closeFansign,fansignScene,setFansignApproach} from '../src/core/activity-scenes';
import {confirmMorning,halfDetail,setSolo,visitOn,visitPlan} from '../src/core/morning-detail';
import type {GameState} from '../src/core/model';

function setup(day:number,mod?:(s:GameState)=>void){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  mod?.(s);
  ensureHand(s,R);
  return s;
}
const drill=(s:GameState)=>{s.opening!.drill={from:s.day,to:s.day+6} as never};
const live=(s:GameState)=>{s.company.debutDay=s.day-7;s.calendar={comebacks:[s.day-7],day0Weekday:0} as never;ensureActivity(s,R,F)};
const kinds=(s:GameState)=>timetable(draft(s,R).jobs,R).map(r=>[r.half,r.job.task,r.job.company?.label]);

describe('회사 일정이 있는 주',()=>{
  it('보충 연습 주: 월요일에 다섯 날의 오전이 잡혀 있고 오후만 고른다',()=>{
    const s=setup(70,drill);
    for(let d=0;d<5;d++)expect(Object.keys(companySlots(s,d,R)),String(d)).toEqual(['am']);
    let w=draft(s,R);
    expect(timetable(w.jobs,R).find(r=>r.half==='am')!.job).toMatchObject({task:R.opening.drill.task,company:{time:R.opening.drill.time}});
    const r=assignBlock(s,w,R,0,'practice');expect(r.error).toBe('');w=r.next;
    expect(timetable(w.jobs,R).map(x=>[x.half,x.job.task])).toEqual([['am',R.opening.drill.task],['pm','train_solo']]);
    expect(issue(s,{...w,jobs:w.jobs.filter(j=>!j.company)},R)).toMatch('회사 일정');
    const gone=clearBlock(s,w,R,0);
    expect(timetable(gone.next.jobs,R).filter(x=>x.job.company)).toHaveLength(1);
  });
  it('확정한 뒤에도 회사 칸은 남고, 오후 개인 연습만 아침에 고친다',()=>{
    let s=setup(70,drill),w=draft(s,R);
    w=assignBlock(s,w,R,0,'practice').next;s.studio=w;
    expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
    expect(halfDetail(s,draft(s,R),R,'am').kind).toBe('company');
    expect(setSolo(s,R,'am',s.members[0]!.id)).not.toBe('');
    expect(setSolo(s,R,'pm',s.members[0]!.id)).toBe('');
    s=deserialize(serialize(s));
    expect(kinds(s)[0]).toEqual(['am',R.opening.drill.task,expect.any(String)]);
    expect(bundle(timetable(draft(s,R).jobs,R).find(r=>r.half==='pm')!.job).map(j=>j.share)).toContain('lead');
    expect(visitPlan(s,draft(s,R),R).map(v=>[v.half,v.place])).toEqual([['am','company'],['pm','practice']]); // 회사 일정 칸은 그대로 회사, 오후만 연습실(DEC-338 하루 두 곳)
    expect(confirmMorning(s,R)).toBe('');
    expect(visitOn(s,70)).toMatchObject({half:'am',place:'company',source:'plan'});
  });
  it('활동기: 무대가 있는 날은 그날 아침 잡히는 일정과 같다 · 활동 기록을 건드리지 않는다',()=>{
    const s=setup(140,live),before=JSON.stringify(s.activity);
    const weeks=[0,1,2,3,4].map(d=>companySlots(s,d,R));
    expect(JSON.stringify(s.activity)).toBe(before);
    expect(weeks.some(x=>Object.keys(x).length)).toBe(true);
    for(let d=0;d<5;d++){
      const at=structuredClone(s);at.day=140+d;
      const plan=todaySchedule(at,R,F);
      expect(Object.keys(weeks[d]!).sort(),String(d)).toEqual((['am','pm'] as const).filter(h=>plan[h]));
      for(const h of ['am','pm'] as const)if(plan[h])expect(weeks[d]![h]!.company).toEqual({time:plan[h]!.time,label:plan[h]!.label});
    }
    const fixed=[0,1,2,3,4].map(d=>blockView(s,draft(s,R),R,d));
    expect(fixed).toHaveLength(5);
  });
  it('회사 일정이 없는 주는 아무 칸도 잡지 않는다',()=>{
    const s=setup(70);
    for(let d=0;d<5;d++)expect(companySlots(s,d,R)).toEqual({});
    expect(kinds(s).some(x=>x[2])).toBe(false);
  });
});

describe('팬사인회 방식을 고른 뒤에도 하루가 시작됨', () => {
  const fansign=(s:GameState)=>{live(s);s.activity!.phase='live';s.activity!.sched[s.day]={pm:{task:'act_fansign',approach:'face',members:[],time:'15:00 팬사인회',label:'팬사인회'}}};
  for(const way of ['face','video'] as const)for(const confirmed of [false,true])it(way+(confirmed?' · 확정한 주':' · 확정 전'),()=>{
    const s=setup(140,fansign);
    s.studio=draft(s,R); // 고르기 전에 이번 주 주간표가 저장돼 있음
    if(confirmed)expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
    expect(fansignScene(s)).toBeTruthy();
    setFansignApproach(s,way);
    closeFansign(s);
    expect(issue(s,draft(s,R),R)).toBe('');
    if(!confirmed)expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
    act.week.run(s,()=>false);
    expect(s.day).toBe(140);
    expect(s.studio!.actual?.[0]?.find(j=>j.task==='act_fansign')?.approach).toBe(way);
  });
});
