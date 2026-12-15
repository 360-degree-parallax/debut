import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {draft} from '../src/core/studio';
import {ensureHand} from "../src/core/hand";
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
import {repeatPlan,vacant} from '../src/core/week-repeat';
import {rest,routine} from '../src/core/studio';
import {dayJobs} from '../src/core/week-grid';
it('평일 빈칸만 여러 날 편성하고 원본을 유지한다',()=>{
 const s=setup(14),w=draft(s,R),before=JSON.stringify(w);
 const cells=[{day:1,half:'am' as const},{day:2,half:'pm' as const}];
 const out=repeatPlan(s,w,routine(),cells,R);
 expect(out.error).toBe('');
 for(const c of cells)expect(dayJobs(out.next,c.day)).toContainEqual({...routine(),half:c.half});
 expect(JSON.stringify(w)).toBe(before);
 expect(repeatPlan(s,w,routine(),[...cells,cells[0]!],R).next).toBe(w);
});
it('전용 카드, 고정, 휴가, 주말과 이미 채운 칸은 보호한다',()=>{
 const s=setup(14),w=draft(s,R);
 w.pinned=['1-am'];w.calendar[2]={...rest(),task:'care_leave'};
 for(const day of [0,1,2,5,6])expect(vacant(s,w,{day,half:'am'},R)).toBe(false);
 expect(repeatPlan(s,w,{...routine(),card:'once'},[{day:4,half:'pm'}],R).error).toBeTruthy();
});
