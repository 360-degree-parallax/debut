import {expect,it} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {placeJoint} from '../src/core/first-week08';
import {draft,firstJoint,launch,answerCheckIn} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {gradeMeter,previewPractice} from '../src/ui/live-practice';
import {practiceRows} from '../src/ui/practice-result';

it('승급 경계에서 다음 구간으로 넘어가며 최고 등급은 가득 찬다',()=>{
 expect(gradeMeter(3400,200,0)).toMatchObject({grade:'D',left:100});
 expect(gradeMeter(3400,200,.49)).toMatchObject({grade:'D',left:2});
 expect(gradeMeter(3400,200,.5)).toMatchObject({start:'D',grade:'C',width:0,left:1500});
 expect(gradeMeter(3400,200,1).width).toBeCloseTo(100/15);
 expect(gradeMeter(9900,100,1)).toMatchObject({grade:'SSS',width:100,next:null});
 expect(gradeMeter(210,0,1).base).toBe(gradeMeter(210,0,1).width);
});
it.each([true,false])('첫 합동 연습 예상치와 완료 기록 대조 · 촬영 %s',film=>{
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);
 ensureHand(s,R);
 const j=firstJoint(s,R)!.job;
 const w=placeJoint(s,placeJoint(s,draft(s,R),j,'am'),{...j,approach:'free'},'pm');
 launch(s,w,R,true);act.start(s);
 const before=structuredClone(s);
 expect(previewPractice(s)).toHaveLength(4);
 expect(s).toEqual(before);
 act.finishAll(s);
 expect(answerCheckIn(s,R,film)).toBe(true);
 for(let i=0;i<2;i++){
   const rows=previewPractice(s);
   expect(rows).toHaveLength(4);
   act.tick(s,s.running!.endsAt-s.minute);
   const result=s.results.filter(x=>x.work?.task==='practice_group'||x.work?.task==='train_team4').at(-1)!;
   expect(rows.map(r=>r.top)).toEqual(practiceRows(result.id,s.members,result.changes).map(r=>r.top));
 }
});
