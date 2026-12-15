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
import {beforeReply,dueLink,followInfo} from '../src/core/link-follow';
it('건너뛰기도 기한 직전에 멈추며 처리 후 다시 열리지 않는다',()=>{
 const s=setup(14),now=s.day*1440+s.minute;
 s.incidents=[{id:'test',uid:'test',status:'open',deadline:now+20,day:s.day,minute:s.minute,members:['T01'],blocking:false,chosen:null}];
 s.inbox.push({to:'manager',from:'T01',channel:'dm',incident:'test',text:'',read:true,day:s.day,minute:s.minute,id:'msg'});
 expect(beforeReply(s,120)).toBe(19);
 expect(followInfo(s,'T01',now,true,0).until).toContain('까지');
 s.incidents[0]!.status='done';
 expect(dueLink(structuredClone(s))).toBeUndefined();
 expect(beforeReply(s,120)).toBe(120);
});
