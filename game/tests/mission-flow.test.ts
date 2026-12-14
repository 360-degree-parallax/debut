import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {draft,chooseRoute,issue,launch} from '../src/core/studio';
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
import {missionName,prepareMissions,chooseMission,finishIntro,missionPool,fridayOption} from '../src/core/mission-flow';
import {weeklyProgress,routine,rest,solo,specialOption} from '../src/core/studio';
import {confirmWeek} from '../src/core/week-plan';
import {closeWeekReport} from "../src/core/opening";
function start(day=7,seed=3){
 const s=setup(day,seed);
 s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};
 prepareMissions(s,R);
 return s;
}
function execute(s:ReturnType<typeof setup>,w:ReturnType<typeof draft>){
 expect(issue(s,w,R)).toBe('');
 expect(launch(s,w,R,true)).toBe(true);
 act.start(s);
 for(let i=0;i<20&&s.phase==='running';i++){
   for(const ev of s.incidents)ev.status='done';
   if(s.chat)s.chat.call=null;
   if(s.studio?.checkIn&&!s.studio.checkIn.answer)s.studio.checkIn.answer='no';
   act.finishAll(s);
 }
 expect(s.phase).toBe('night');
}
it('튜토리얼과 주중 진행 중인 저장, 이미 확정된 표는 그대로 둔다',()=>{
 expect(start(0).studio?.mission).toBeUndefined();
 expect(start(8).studio?.mission).toBeUndefined();
 const s=setup();expect(confirmWeek(s,draft(s,R),R)).toBe(true);
 prepareMissions(s,R);expect(s.studio?.mission).toBeUndefined();
});
for(const id of ['group-video','field','rest','song'])it('DAY 08 도입과 저장 '+id,()=>{
 const s=start(),m=s.studio!.mission!;
 expect(m.slate.ids).toEqual(['group-video','field','rest','song']);
 expect(m.blocked).toEqual([]);
 expect(chooseMission(s,id,R)).toBe(true);
 expect(s.studio!.mission!.intro).toBe(id);
 s.studio!.mission!.page=2;
 const copy=deserialize(serialize(s));
 prepareMissions(copy,R);
 expect(copy.studio!.mission!.page).toBe(2);
 finishIntro(copy.studio!);
 expect(weeklyProgress(copy.studio!).reached).toBe(false);
 expect(chooseMission(copy,id,R)).toBe(true);
 expect(copy.studio!.mission!.intro).toBeUndefined();
 expect(copy.studio!.receipts).toEqual([]);
 expect(confirmWeek(copy,draft(copy,R),R)).toBe(true);
 expect(chooseMission(copy,'rest',R)).toBe(false);
});
it('기존 금요일 약속과 편집한 오전은 목표 변경으로 지우지 않는다',()=>{
 const s=start();s.studio!.calendar[4]=solo('T01');s.studio!.jobs=[rest()];
 chooseMission(s,'song',R);finishIntro(s.studio!);chooseMission(s,'group-video',R);
 expect(s.studio!.calendar[4]).toEqual(solo('T01'));expect(s.studio!.jobs).toEqual([rest()]);
});
for(const path of [0,1,2])it('수요일 녹화 선택과 실제 촬영 기록 '+path,()=>{
 const s=start();chooseMission(s,'group-video',R);finishIntro(s.studio!);
 const wed=setup(9);wed.studio=s.studio;const w=draft(wed,R);chooseRoute(wed,w,path,R);execute(wed,w);
 expect(weeklyProgress(wed.studio!).reached).toBe(path===1);
 if(path!==1){
  const fri=setup(11);fri.studio=wed.studio;const f=draft(fri,R);f.jobs=[solo('T01'),{...routine(),half:'pm'}];
  execute(fri,f);expect(weeklyProgress(fri.studio!).reached).toBe(true);
 }
});
it('3주차 직접 편성, 주별 추첨 고정, 실제 종료 및 다음 주 이월',()=>{
 const s=start(14);s.hand!.cards=[];
 const pool=missionPool(s,draft(s,R),R).feasible;
 expect(pool.has('fee')).toBe(false);expect(pool.has('field')).toBe(false);
 expect(pool.has('dance')).toBe(true);
 const slate=s.studio!.mission!.slate;
 expect(slate.ids.length).toBe(4);
 const copy=deserialize(serialize(s));copy.rng++;prepareMissions(copy,R);
 expect(copy.studio!.mission!.slate).toEqual(slate);
 expect(chooseMission(copy,'nonexistent',R)).toBe(false);
 const found=Array.from({length:30},(_,i)=>start(14,i)).find(x=>x.studio!.mission!.slate.ids.includes('dance'))!;
 expect(chooseMission(found,'dance',R)).toBe(true);
 const w=draft(found,R);w.jobs=[{...solo('T01'),approach:'dance'}];
 expect(weeklyProgress(w).reached).toBe(false);
 expect(specialOption(found,R).open).toBe(false);
 execute(found,w);
 expect(weeklyProgress(found.studio!).reached).toBe(true);
 expect(missionName(found.studio!)).toBe('안무 집중');
 const next=setup(21);next.studio=found.studio;prepareMissions(next,R);
 expect(next.studio!.mission!.previous).toEqual(found.studio!.mission!.slate.ids);
 expect(next.studio!.archive[0]).toContain('안무 집중');
});
it('금요일에는 빈 오후만 재촬영에 쓰고, 기존 오전 약속과 오후 예약을 유지한다',()=>{
 const s=start();expect(launch(s,s.studio!,R,true)).toBe(false);
 chooseMission(s,'group-video',R);expect(launch(s,s.studio!,R,true)).toBe(false);
 finishIntro(s.studio!);
 const fri=setup(11);fri.studio=s.studio;const w=draft(fri,R);
 w.jobs=[solo('T01')];
 const option=fridayOption(fri,w,R);
 expect(option).toEqual([...w.jobs,{...routine(),half:'pm'}]);
 expect(w.jobs.length).toBe(1);
 w.jobs.push({...rest(),half:'pm'});
 expect(fridayOption(fri,w,R)).toBeUndefined();
});
it('첫 주 보고가 닫힌 뒤에만 목표 선택을 시작한다',()=>{
 const s=setup();
 s.opening!.weekReport={closed:false} as NonNullable<NonNullable<typeof s.opening>['weekReport']>;
 prepareMissions(s,R);
 expect(s.studio?.mission).toBeUndefined();
 closeWeekReport(s);
 prepareMissions(s,R);
 expect(s.studio?.mission?.slate.ids).toHaveLength(4);
});
it('추첨은 게임 난수와 잔고를 바꾸지 않고 주말을 평일 실적으로 사용하지 않는다',()=>{
 const s=setup(14);
 const rng=s.rng, balance=s.company.balance;
 const w=draft(s,R);
 for(let d=0;d<4;d++){w.calendar[d]=routine();(w.afternoons??={})[d]=routine()}
 w.jobs=[routine(),{...routine(),half:'pm'}];
 s.studio=w;
 prepareMissions(s,R);
 expect(s.studio.mission?.slate.ids).not.toContain('rest');
 expect(s.studio.mission?.slate.ids).not.toContain('practice');
 expect(s.rng).toBe(rng);
 expect(s.company.balance).toBe(balance);
});
