import {answerCheckIn,draft,elapsed,issue,launch,pendingCheckIn} from '../src/core/studio';
import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
const solo={task:'train_solo',approach:'dance',members:['T02']};
const practice={task:'practice_group',approach:'routine',members:[]};
import {ensureFeed} from '../src/core/feed';
import {revision,submitReview} from '../src/core/wordReview';
it('예상 일정은 큐를 쓰지 않고, 추가 업무는 확인 한 번에 한 건만 쌓인다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice,solo];
 const before=JSON.stringify(s);
 expect(issue(s,w,R)).toBe('');
 expect(JSON.stringify(s)).toBe(before);
 expect(launch(s,w,R,true)).toBe(true);
 act.start(s);
 expect(pendingCheckIn(s)).toBeUndefined();
 act.tick(s,240);
 expect(pendingCheckIn(s)).toBeDefined();
 expect(answerCheckIn(s,R,true)).toBe(true);
 expect(answerCheckIn(s,R,true)).toBe(false);
 expect(elapsed(s.studio!.jobs)).toBe(600);
 expect(s.queue).toHaveLength(2);
});
it('시간표가 꽉 차면 추가 요청 없음',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice,practice];
 expect(launch(s,w,R,true)).toBe(true);
 expect(s.studio?.checkIn).toBeUndefined();
});
it('검수 기한 뒤에 남아 있는 창에서도 원문을 게시할 수 없다',()=>{
 const s=setup(),uid='draft:late';
 const f=ensureFeed(s,R);
 f.tasks.push({uid,item:40,member:s.members[0]!.id,kind:'draft',status:'open',chosen:null,day:s.day});
 const v=revision(s,uid)!;
 s.day++;
 expect(submitReview(s,R,uid,v,'ok')).toContain('기한');
 expect(f.tasks.at(-1)?.status).toBe('open');
});
