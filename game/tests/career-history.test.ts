import {it,expect} from 'vitest';
import {act,newTestGame,R,F} from '../src/game';
import {openReport} from '../src/core/notebook';
import {openWeek} from '../src/core/week';
import {concert} from '../src/core/group-level';
import {careerCalendar} from '../src/core/calendar';
import {serialize,deserialize} from '../src/core/save';
for(const extension of [0,28,56]) for(const first of ['ledger','concert']) it(first+' +'+extension,()=>{
 const s=newTestGame(7);
 const debut=83+extension, date=debut+672;
 s.day=date-1;s.company.debutDay=debut;
 s.calendar={comebacks:[],day0Weekday:2};s.mode='offseason';
 openWeek(s,R,F);
 const w=s.week!;w.drawn=[...w.days];
 expect(concert(s,R)).toBeUndefined();
 expect(act.weekRun(s,true)).toBeFalsy();
 expect(s.day).toBe(date);expect(openReport(s)?.day).toBe(date);
 expect(concert(s,R)?.day).toBe(careerCalendar(s,R).graduation);
 const a=deserialize(serialize(s));
 if(first==='ledger') act.closeNotebook(a);else act.graduate(a);
 expect(a.day).toBe(date);expect(a.week?.phase).toBe('running');
 const b=deserialize(serialize(a));
 if(first==='ledger') act.graduate(b);else act.closeNotebook(b);
 expect(b.day).toBe(w.days.at(-1)!+1);expect(b.week?.phase).toBe('summary');
 expect(b.groupLevel?.graduation?.day).toBe(date);
 expect(concert(b,R)).toBeUndefined();expect(openReport(b)).toBeUndefined();
 const before=serialize(b);act.graduate(b);act.closeNotebook(b);expect(serialize(b)).toBe(before);
});

import {applyEvent} from '../src/core/events';
import {newGame} from '../src/core/setup';
import {buildMonthReport} from '../src/core/notebook';
import {cashCheck,annualDue,timeline} from '../src/core/career-history';
import {activityNight,ensureActivity,fansOf} from '../src/core/activity';
import {reportView,submitReport} from '../src/core/month-report';
import {bookmark} from '../src/core/one-song';

const cast=()=>newGame(125,['T02','T01','T03','T20'],R,F);

it('장부 합계와 마감, 미제출과 재열람은 중복 집계하지 않는다',()=>{
 const s=cast();s.company.debutDay=null;
 for(const [d,by] of [[2,27031],[7,-1211],[19,-2300]] as const){
   s.day=d;
   applyEvent(s,{kind:'practice_group',id:'d'+d+':practice_group.routine::1',day:d,minute:800,
     deltas:[{kind:'company',key:'balance',by,cat:'업무'}],contacts:[],memories:[]},R);
 }
 s.day=27;
 const rep=buildMonthReport(s,R,[])!;
 expect(cashCheck(rep.book)).toEqual({net:23520,difference:0});
 expect(rep.recap?.weeks.map(w=>w.practice)).toEqual([1,1,1,0]);
 expect(submitReport(s,R,[]).ok).toBe(false);
 expect(buildMonthReport(s,R,[])).toBeNull();
 act.closeNotebook(s);
 const copy=deserialize(serialize(s)),before=serialize(copy);
 reportView(copy.reports![0]!,R);act.closeNotebook(copy);
 expect(serialize(copy)).toBe(before);
});

it('첫 승급과 다음 승급은 따로 기록하며 같은 완료를 재처리하지 않는다',()=>{
 const s=cast();
 for(const m of s.members){
   m.skills.rap=19;m.potential.ceiling.rap=90;
   for(const day of [8,16]){
     const e={kind:'train_solo',day,minute:700,id:'d'+day+':train_solo.routine:'+m.id,
       deltas:[{kind:'skill' as const,member:m.id,skill:'rap' as const,by:day===8?2:20}],contacts:[],memories:[]};
     applyEvent(s,e,R);applyEvent(s,e,R);
   }
   expect(s.firstTakes![m.id]!.promotions.map(p=>p.day)).toEqual([8]);
   expect(s.firstTakes![m.id]!.later?.map(p=>p.day)).toEqual([16]);
 }
});

it('활동 시작 전 팬 변화 제외, 감소 포함, 최고 순위의 첫 주차 보존',()=>{
 const s=cast();s.calendar={comebacks:[50],day0Weekday:0};s.day=49;
 const a=ensureActivity(s,R,F)!;
 for(const m of s.members)a.core[m.id]=80;
 s.day=50;ensureActivity(s,R,F);
 const from=fansOf(a,s,R);
 for(const m of s.members)a.core[m.id]=1;
 for(let i=0;i<R.offseason.calendar.activeDays;i++){s.day=50+i;activityNight(s,R,F)}
 const r=a.records[0]!;
 expect(r.liveChange?.core).toBe(r.fans.core-from.core);
 expect(r.liveChange!.core).toBeLessThan(0);
 expect(r.bestWeek).toBe(a.ranks.find(x=>x.rank===r.bestRank)?.week);
 expect(r.next).toBeGreaterThan(r.end);
});

it('1주년은 실제 데뷔일 기준이며 준비 중 첫 연습은 연간 성과에서 제외',()=>{
 const s=cast();s.company.debutDay=111;s.day=111;s.calendar={comebacks:[],day0Weekday:0};
 const a=ensureActivity(s,R)!;
 const m=s.members[0]!;
 s.firstTakes={[m.id]:{promotions:[],practice:{day:7,event:'old',minute:300,task:'train_solo'},stage:{day:112,event:'debut',minute:780,task:'act_showcase'}}};
 s.day=445;s.mode='offseason';openWeek(s,R,F);s.week!.drawn=[...s.week!.days];
 const end=s.week!.days.at(-1)!;
 act.weekRun(s,true);
 expect(s.day).toBe(447);expect(annualDue(s)).toBe(true);
 expect(s.annual!.firsts.map(p=>p.day)).toEqual([112]);
 expect(s.annual!.best).toBeNull();expect(s.annual!.prizes).toEqual([]);
 expect(a.debutFans).toBeDefined();
 const loaded=deserialize(serialize(s));
 act.closeNotebook(loaded);act.finishYear(loaded);
 expect(loaded.day).toBe(end+1);
 const done=serialize(loaded);act.finishYear(loaded);expect(serialize(loaded)).toBe(done);
});

it('타임라인에 없는 과거를 만들지 않고 같은 사진과 미래 사건을 제외한다',()=>{
 const s=cast();s.company.debutDay=null;s.day=10;
 expect(timeline(s)).toEqual([]);
 const row={key:'p',day:5,label:'연습'};
 expect(timeline(s,[row,row,{...row,key:'later',day:15}])).toEqual([row]);
});

for(const memory of ['yes','no',undefined] as const)for(const level of [28000,28600]){
 it('공연과 남은 일정 · '+memory+' '+level,()=>{
   const s=cast();s.company.debutDay=83;s.day=755;
   s.groupLevel={turns:280,closed:754,bonus:level-28000,pending:0};
   s.firstWeek08={practiceAnswer:memory,personal:[]};
   s.calendar={comebacks:[],day0Weekday:2};s.mode='offseason';openWeek(s,R,F);
   const w=s.week!;w.drawn=[...w.days];act.weekRun(s,true);
   act.graduate(s,true);
   expect(s.encoreOpen).toBe(true);expect(s.day).toBe(755);
   const loaded=deserialize(serialize(s));
   expect(bookmark(loaded)).toMatchObject({memory:memory??'unknown',venue:level===28000?'small':'large'});
   act.leaveEncore(loaded);
   expect(loaded.day).toBe(w.days.at(-1)!+1);
   const done=serialize(loaded);act.graduate(loaded,true);act.leaveEncore(loaded);
   expect(serialize(loaded)).toBe(done);
 });
}
