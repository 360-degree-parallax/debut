import {it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock,WEEKDAYS} from '../src/core/week-blocks';
import {previewWeek} from '../src/core/week-preview';
import {TEST_FIXTURE} from '../src/core/config';
it('tmp',()=>{
  const s=newStoryGame(7);
  act.nameCompany(s,'회사');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'팀');act.t4.done(s,false);
  s.day=14;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]} as never;ensureHand(s,R);
  for(const id of ['practice','joint','duo']){
    const w=draft(s,R),r=assignBlock(s,w,R,0,id,WEEKDAYS);
    const p=previewWeek(s,r.next,R,TEST_FIXTURE);
    const b=p.blocks[0]!;
    console.log(id,r.error,JSON.stringify(s.members.map(m=>[m.id,+(b.after as any).members[m.id].stamina.toFixed(1)-+(b.before as any).members[m.id].stamina.toFixed(1)])),JSON.stringify((r.next.jobs.length?r.next.jobs:[r.next.calendar[0]]).map(j=>j!.task)));
  }
});
