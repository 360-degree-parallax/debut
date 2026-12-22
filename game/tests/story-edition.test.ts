import {expect,it} from 'vitest';
import {resolveStory,trialComplete} from '../src/core/edition';
import {serialize,deserialize} from '../src/core/save';
import {act,newStoryGame,R,enterMain} from '../src/game';
import {buildMonthReport} from '../src/core/notebook';

it('4주차 평가와 월말 노트북을 모두 닫은 뒤에만 구매 안내를 표시한다',()=>{
 const s=newStoryGame(123);
 act.prologue(s,'영원','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 enterMain(s);
 for(let i=0;i<=27;i++){s.day=i;expect(trialComplete(s)).toBe(false)}
 const first=buildMonthReport(s,R,[])!;
 expect(first.month).toBe(1);
 expect(trialComplete(s)).toBe(false);
 act.closeNotebook(s);
 expect(trialComplete(s)).toBe(true);
 const copy=deserialize(serialize(s));
 expect(trialComplete(copy)).toBe(true);
 copy.opening!.evals=[{day:27,seen:false} as NonNullable<NonNullable<typeof s.opening>['evals']>[number]];
 expect(trialComplete(copy)).toBe(false);
 copy.opening!.evals[0]!.seen=true;
 expect(trialComplete(copy)).toBe(true);
});
it('구매와 복원은 스토어 재조회 후에만 인정한다',async()=>{
 let owned=false;
 const store={status:async()=>({owned}),purchase:async()=>{},restore:async()=>{owned=true}};
 expect((await resolveStory(store,'purchase')).owned).toBe(false);
 expect((await resolveStory(store,'restore')).owned).toBe(true);
 expect((await resolveStory(store,'status')).owned).toBe(true);
});
