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
import {nextAction,targets} from '../src/ui/week-goal';
it('데뷔 기준과 이번 주 행동을 구분한다',()=>{
 const s=setup(),w=draft(s,R);
 expect(targets(s,R)).toMatchObject({limit:R.opening.checkpoints[0]!.target*100,final:Math.round(R.opening.checkpoints.at(-1)!.target*100),stage:{target:20}});
 expect(nextAction({...w,jobs:[]})).toContain('편성');
 expect(nextAction({...w,calendar:{1:w.jobs[0]!}})).toContain('시작');
 expect(nextAction({...w,started:7})).toContain('이어');
});

it('첫날은 편성 확정 전 초안이 있어도 HOME에서 시작하지 않는다',()=>{
 const s=setup(0),w=draft(s,R);
 const job=w.jobs[0]!;
 expect(nextAction({...w,calendar:{1:job}})).toBe('주간 일정 편성하기');
 expect(nextAction({...w,afternoons:{2:job}})).toBe('주간 일정 편성하기');
 expect(nextAction({...w,started:0})).toBe('이번 주 이어하기');
});
