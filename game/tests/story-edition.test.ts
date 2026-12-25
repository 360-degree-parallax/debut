import {expect,it} from 'vitest';
import {resolveStory,monthClosed} from '../src/core/edition';
import {serialize,deserialize} from '../src/core/save';
import {act,newStoryGame,R,enterMain} from '../src/game';
import {buildMonthReport} from '../src/core/notebook';

it('월말 평가와 월말 노트북을 모두 닫아야 그 달이 끝난다',()=>{
 const s=newStoryGame(123);
 act.prologue(s,'영원','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 enterMain(s);
 for(let i=0;i<=27;i++){s.day=i;expect(monthClosed(s,27)).toBe(false)}
 const first=buildMonthReport(s,R,[])!;
 expect(first.month).toBe(1);
 expect(monthClosed(s,27)).toBe(false);
 act.closeNotebook(s);
 expect(monthClosed(s,27)).toBe(true);
 const copy=deserialize(serialize(s));
 expect(monthClosed(copy,27)).toBe(true);
 copy.opening!.evals=[{day:27,seen:false} as NonNullable<NonNullable<typeof s.opening>['evals']>[number]];
 expect(monthClosed(copy,27)).toBe(false);
 copy.opening!.evals[0]!.seen=true;
 expect(monthClosed(copy,27)).toBe(true);
 // 둘째 달은 따로 본다(DEC-359)
 copy.day=55;expect(monthClosed(copy,55)).toBe(false);
 buildMonthReport(copy,R,[]);expect(monthClosed(copy,55)).toBe(false);
 act.closeNotebook(copy);expect(monthClosed(copy,55)).toBe(true);
});
it('구매와 복원은 스토어 재조회 후에만 인정한다',async()=>{
 let owned=false;
 const store={status:async()=>({owned}),purchase:async()=>{},restore:async()=>{owned=true}};
 expect((await resolveStory(store,'purchase')).owned).toBe(false);
 expect((await resolveStory(store,'restore')).owned).toBe(true);
 expect((await resolveStory(store,'status')).owned).toBe(true);
});
