import * as story from '../src/core/story-mark';
import {it,expect,vi} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {serialize,deserialize} from '../src/core/save';
import {ensureHand} from "../src/core/hand";
import {finishPersonalDay,confirmWeek,editCost,saveEdit,settlePlan,planScore} from "../src/core/week-plan";
import {acceptVocal,vocalRequest,offerVocal,closeVocal} from "../src/core/weekly-link";
import {ensureChat} from "../src/core/chat";
import {replaceJob} from "../src/core/week-grid";
import {changeLoss} from "../src/core/studio-loss";
import {chooseRoute,draft,issue,launch} from '../src/core/studio';
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
const solo={task:'train_solo',approach:'dance',members:['T02']};
const practice={task:'practice_group',approach:'routine',members:[]};
function play(s:ReturnType<typeof setup>,w:ReturnType<typeof draft>){
 expect(issue(s,w,R)).toBe('');expect(launch(s,w,R)).toBe(true);act.start(s);
 for(let n=0;n<20&&s.phase==='running';n++){
 for(const i of s.incidents)i.status='done';
 if(s.chat)s.chat.call=null;
 act.finishAll(s)}
 expect(s.phase).toBe('night');
}

it('주간표 확정 때 활동·목표 두 개·키우기 제안을 종류마다 한 번만 반영한다',()=>{
 const s=setup(14),w=draft(s,R);
 s.hand!.cards=[{uid:'g1',kind:'grow',task:'train_solo',approach:'vocal',members:['T01'],reason:'',need:null,day:s.day,expires:s.day+5,title:'표승재의 보컬 집중 연습'}];
 w.jobs=[{task:'train_solo',approach:'vocal',members:['T01'],card:'g1'}];
 w.calendar={1:practice,2:practice,3:{task:'rest_dorm',approach:'dorm',members:[],company:{label:'고정',time:'10:00'}}};
 w.mission={selected:'group-video',also:'field',slate:{seed:3,week:w.week,ids:['group-video','field']},blocked:[],seen:[],previous:[],groupOnly:false,rehearsal:false};
 s.studio=w;
 const spy=vi.spyOn(story,'note');
 const answers=()=>spy.mock.calls.filter(([, ,id,ans])=>!!ans&&/^(ACT|WEEK|GROW)\//.test(id)).map(([, ,id,ans])=>id+'='+ans).sort();
 try {
   expect(confirmWeek(s,{...w,jobs:[practice]},R)).toBe(false);
   expect(answers()).toEqual([]);
   expect(confirmWeek(s,w,R)).toBe(true);
   const expected=['ACT/live=put','GROW/gap=put','WEEK/field=pick','WEEK/group-video=pick'];
   expect(answers()).toEqual(expected);
   expect(confirmWeek(s,w,R)).toBe(false);
   const saved=deserialize(serialize(s));
   play(saved,draft(saved,R));
   expect(answers()).toEqual(expected);
 } finally {spy.mockRestore()}
});

it('오늘 칸 변경에는 기력 비용이 없고 멤버 의욕만 깎인다. 낡은 편집은 원자적으로 거절하고 복원해도 이행에서 빠진다',()=>{
 const s=setup(),w=draft(s,R);
 expect(confirmWeek(s,w,R)).toBe(true);
 const base=draft(s,R),next=replaceJob(base,0,'am',0,solo,R);
 const cost=editCost(s,base,next,R);
 expect('energy' in cost).toBe(false);
 expect(cost.text).not.toContain('기력');
 expect(cost.dropped.size).toBeGreaterThan(0);
 const manager=JSON.stringify(s.manager),motivation=Object.fromEntries(s.members.map(m=>[m.id,m.state.motivation]));
 expect(saveEdit(s,base,next,R)).toBe('');
 expect(JSON.stringify(s.manager)).toBe(manager);
 for(const id of cost.dropped)expect(s.members.find(m=>m.id===id)!.state.motivation).toBeLessThan(motivation[id]!);
 const snapshot=serialize(s);
 expect(saveEdit(s,base,next,R)).toBeTruthy();
 expect(serialize(s)).toEqual(snapshot);
 const current=draft(s,R);
 expect(saveEdit(s,current,replaceJob(current,0,'am',0,w.jobs[0]!,R),R)).toBe('');
 expect(deserialize(serialize(s)).studio!.plan!.edits).toHaveLength(2);
});
it('오후 휴식 변경도 목표 손실을 계산하고 기력 비용은 없다',()=>{
 const s=setup(),w=draft(s,R);
 s.manager.xp.route=0;w.goal=2;w.jobs=[practice];w.afternoons={1:{task:'rest_dorm',approach:'dorm',members:[]},4:{task:'rest_dorm',approach:'dorm',members:[]}};
 s.studio=w;confirmWeek(s,w,R);
 const old=draft(s,R),next=replaceJob(old,1,'pm',0,practice,R);
 expect(changeLoss(s,old,R,old.afternoons![1]!,practice,1,next).lines.some(l=>l.id==='goal')).toBe(true);
 expect('energy' in editCost(s,old,next,R)).toBe(false);
 expect(editCost(s,old,replaceJob(old,4,'pm',0,solo,R),R).error).toBe('');
});
it('실제 영수증 2칸만 이행하며 하루·주간 중복 보상을 막는다',()=>{
 const s=setup(),w=draft(s,R);
 w.jobs=[practice,{...solo,half:'pm'}];s.studio=w;
 expect(confirmWeek(s,w,R)).toBe(true);
 play(s,draft(s,R));
 const p=s.studio!.plan!;
 expect(planScore(p).done).toBe(2);
 const before=s.members[0]!.skills.dance;
 settlePlan(s,R);
 expect(s.members[0]!.skills.dance).toBeGreaterThan(before);
 const saved=serialize(s);settlePlan(s,R);expect(serialize(s)).toEqual(saved);
 s.day=13;p.completed=Array.from({length:7},(_,i)=>[i+'-am',i+'-pm']).flat();
 const xp=s.manager.xp.route??0,trust=s.rel.mgr.T01!.rapport;
 settlePlan(s,R);settlePlan(s,R);
 expect(s.manager.xp.route).toBe(xp+1);expect(s.rel.mgr.T01!.rapport).toBe(trust+1);
});
it('승재 금요일 요청은 미리보기로 변경되지 않고 수락하면 한 번만 답장한다',()=>{
 const s=setup();s.calendar={day0Weekday:0,comebacks:[28]};
 const ch=ensureChat(s);ch.threads=[];
 offerVocal(s,ch,R);offerVocal(s,ch,R);
 const p=vocalRequest(s,R);
 expect(p?.day).toBe(11);
 expect(s.studio?.calendar[4]).toBeUndefined();
 expect(acceptVocal(s,R,'stale')).toBeTruthy();
 expect(acceptVocal(s,R,p!.token)).toBe('');
 expect(s.studio?.calendar[4]?.approach).toBe('vocal');
 expect(acceptVocal(s,R,p!.token)).toBeTruthy();
 expect(ch.threads.filter(t=>t.id==='weekly-vocal:T01')).toHaveLength(1);
 expect(ch.threads.at(-1)?.lines).toHaveLength(2);
});
it('2주차 토요일에 저장한 개인 일정만 한 번 이행한다',()=>{
 const s=setup();
 s.calendar={day0Weekday:0,comebacks:[28]};
 s.firstWeek08={personal:[]};
 const w=draft(s,R);
 w.personal={'5-am':'빵집','5-pm':'휴식'};
 s.studio=w;
 expect(confirmWeek(s,w,R)).toBe(true);
 s.day=12;s.hand=null;ensureHand(s,R);
 const restored=deserialize(serialize(s));
 expect(draft(restored,R).jobs).toHaveLength(0);
 expect(finishPersonalDay(restored,R,11)).toBe(false);
 expect(finishPersonalDay(restored,R,12)).toBe(true);
 expect(finishPersonalDay(restored,R,12)).toBe(false);
 expect(restored.studio!.plan!.completed).toEqual(['5-am','5-pm']);
 expect(restored.phase).toBe('night');
});
it('녹화 사건의 잠금만 이행률에서 빼며 경로를 바꾸면 다음 날 두 칸을 복구한다',()=>{
 const s=setup(),w=draft(s,R);
 expect(confirmWeek(s,w,R)).toBe(true);
 expect(planScore(s.studio!.plan!).total).toBe(10); // 평일 5일, 오전·오후
 s.day=R.studio.recordingDay;
 const current=draft(s,R);
 chooseRoute(s,current,0,R);
 expect(planScore(current.plan!).total).toBe(6);
 chooseRoute(s,current,1,R);
 expect(planScore(current.plan!).total).toBe(8);
});

it('미처리 보컬 요청은 금요일까지 유효하고 토요일에 한 번만 마무리한다',()=>{
 const s=setup();s.calendar={day0Weekday:0,comebacks:[28]};
 const ch=ensureChat(s);ch.threads=[];
 offerVocal(s,ch,R);
 const t=ch.threads[0]!;
 s.day=11;closeVocal(s);
 expect(t.lines).toHaveLength(1);
 s.day++;closeVocal(s);closeVocal(s);
 expect(t.status).toBe('done');
 expect(t.lines).toHaveLength(3);
 expect(t.chosen).toEqual([]);
 expect(vocalRequest(s,R)).toBeUndefined();
});
