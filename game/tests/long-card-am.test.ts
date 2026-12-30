import {it,expect} from 'vitest';
import {act,newStoryGame,R as fullDay} from '../src/game';
// 잔여 시간이 두 칸일 때의 DEC-171 재배치·교체 규칙.
const R={...fullDay,workdayMinutes:fullDay.hand.slotMinutes.am+fullDay.hand.slotMinutes.pm};
import {ensureHand} from '../src/core/hand';
import {draft,launch,issue,fitDay,type Job} from '../src/core/studio';
import {timetable} from '../src/core/week-grid';
import {taskMinutes} from '../src/core/tasks';
import {saveEdit} from '../src/core/week-plan';

// DEC-171: 오후에 넣은 긴 카드가 하루를 넘으면 오전으로 자동 배치한다.
function setup(){
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 // 현장 일정은 제안 카드로 들어온다
 s.hand!.cards.push({uid:'long1',kind:'chance',task:'field_shoot',approach:'tight',members:[],reason:'t',need:null,day:s.day,expires:s.day+1} as never);
 return s;
}
const practice:Job={task:'practice_group',approach:'routine',members:[]};
const solo:Job={task:'train_solo',approach:'dance',members:['T02']};
const talk:Job={task:'care_talk',approach:'listen',members:['T01']};
const shoot=(half:'am'|'pm'):Job=>({task:'field_shoot',approach:'tight',members:[],card:'long1',half});
const cap=()=>R.hand.slotMinutes.am+R.hand.slotMinutes.pm;

it('오전 연습 + 오후 300분 카드는 받아 주고 긴 카드를 오전에 돌린다',()=>{
 const s=setup(),w=draft(s,R);
 w.jobs=[solo,shoot('pm')];
 expect(taskMinutes(w.jobs[1]!)).toBe(300);
 expect(issue(s,w,R)).toBe('');
 const fit=fitDay(s,w,R);
 const rows=timetable(fit.jobs,R);
 expect(rows[0]!.job.task).toBe('field_shoot');expect(rows[0]!.start).toBe(0);expect(rows[0]!.half).toBe('am');
 expect(rows[1]!.job.task).toBe('train_solo');expect(rows[1]!.start).toBeGreaterThanOrEqual(300);
 expect(rows.at(-1)!.end).toBeLessThanOrEqual(cap());
 expect(issue(s,fit,R)).toBe('');
 expect(launch(s,w,R)).toBe(true);
 expect(s.studio!.jobs[0]!.task).toBe('field_shoot');
 expect(s.queue[0]!.task).toBe('field_shoot');
});
it('저장 지점도 오전으로 옮긴 일정표를 남긴다',()=>{
 const s=setup(),w=draft(s,R);s.studio=w;
 const next={...w,jobs:[solo,shoot('pm')]};
 expect(saveEdit(s,w,next,R)).toBe('');
 expect(s.studio!.jobs[0]!.task).toBe('field_shoot');
});
it('그래도 안 들어가면 같은 말로 거절한다',()=>{
 const s=setup(),w=draft(s,R);
 w.jobs=[practice,shoot('pm')]; // 240+300 > 480: 순서를 바꿔도 안 들어감
 expect(issue(s,w,R)).toBe('오늘 안에 끝낼 수 없어요.');
 expect(fitDay(s,w,R)).toBe(w);
 w.jobs=[practice,solo,shoot('pm')];
 expect(issue(s,w,R)).toBe('오늘 안에 끝낼 수 없어요.');
});
it('들어가는 짧은 오후 카드는 순서를 바꾸지 않는다',()=>{
 const s=setup(),w=draft(s,R);
 w.jobs=[practice,{...talk,half:'pm'}];
 expect(issue(s,w,R)).toBe('');
 expect(fitDay(s,w,R)).toBe(w);
 expect(timetable(w.jobs,R)[1]!.start).toBe(R.hand.slotMinutes.am);
});

it('세 칸이 남으면 오전 연습을 유지하고 오후부터 저녁까지 촬영한다',()=>{
 const s=setup(),w=draft(s,fullDay);
 w.jobs=[practice,shoot('pm')];
 expect(issue(s,w,fullDay)).toBe('');
 expect(fitDay(s,w,fullDay).jobs.map(j=>j.task)).toEqual(['practice_group','field_shoot']);
 expect(launch(s,w,fullDay)).toBe(true);
 expect(s.queue.map(j=>j.task)).toEqual(['practice_group','field_shoot']);
});
