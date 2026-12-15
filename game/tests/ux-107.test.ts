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
import {propose,canCopy} from '../src/core/plan-tools';
import {rest,routine} from '../src/core/studio';
import {dayJobs} from '../src/core/week-grid';
it('복사 미리보기는 주말·전용 카드·고정 일정을 건드리지 않는다',()=>{
 const s=setup(14),w=draft(s,R);
 expect(canCopy(w)).toBe(false);
 w.pinned=['0-am'];w.priorJobs={0:[rest()],1:[routine()],2:[{...rest(),card:'expired'}],5:[rest()]};
 const before=JSON.stringify(w);
 const p=propose(s,w,R,'지난주 복사');
 expect(p.next.jobs).toEqual(w.jobs);
 expect(dayJobs(p.next,1)[0]?.task).toBe('practice_group');
 expect(p.skipped.length).toBe(1);
 expect(dayJobs(p.next,5)).toEqual([]);
 expect(JSON.stringify(w)).toBe(before);
});
it('녹화일과 주말은 추천 제외',()=>{
 const s=setup(),w=draft(s,R);
 const p=propose(s,w,R,'균형 운영');
 expect(p.edits.length).toBeGreaterThan(0);
 for(const d of [2,5,6])expect(dayJobs(p.next,d)).toEqual(dayJobs(w,d));
});
