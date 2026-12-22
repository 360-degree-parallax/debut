import {expect,it} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {ensureChat} from '../src/core/chat';
import {draft} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek,saveEdit} from '../src/core/week-plan';
import {serialize,deserialize} from '../src/core/save';
import {offerScene} from '../src/core/link-scenes';
import {hasDailyContact,quietMoment} from '../src/core/daily-rhythm';
import {pulseLinkLife} from '../src/core/link-life';

function game(){
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,true);enterMain(s);
 return s;
}
it('confirmation preserves the morning and the original plan after reload',()=>{
 const s=game(),day=s.day,minute=s.minute;
 let plan=draft(s,R);
 for(const [i,id] of [[0,'live'],[1,'practice'],[2,'practice']] as const)
   plan=assignBlock(s,plan,R,i,id).next;
 expect(saveEdit(s,draft(s,R),plan,R)).toBe('');
 expect(confirmWeek(s,s.studio!,R)).toBe(true);
 const saved=deserialize(serialize(s));
 expect(saved.studio?.plan?.original).toEqual(s.studio!.plan!.original);
 expect(confirmWeek(saved,saved.studio!,R)).toBe(false);
 expect([saved.phase,saved.day,saved.minute,saved.running]).toEqual(['morning',day,minute,null]);
});
function night(){
 const s=game();s.day=16;s.minute=1200;s.phase='night';
 s.studio=draft(s,R);
 s.studio.receipts=[{id:'practice',day:s.day,task:'practice_group',members:[],title:'합동 연습',minutes:60,parallel:{},grade:'success',note:''}];
 const ch=ensureChat(s);ch.day=s.day;ch.threads=[];ch.call=null;
 return s;
}
it('quiet moments only use work completed today and do not change state on reread',()=>{
 const s=night(),before=serialize(s);
 expect(quietMoment(s)?.text).toBeTruthy();
 expect(quietMoment(deserialize(before))).toEqual(quietMoment(s));
 expect(serialize(s)).toBe(before);
 s.day++;
 expect(quietMoment(s)).toBeUndefined();
});
it('one optional push suppresses a second push and the quiet card until tomorrow',()=>{
 const s=night(),ch=ensureChat(s);ch.life={used:[],pushDay:s.day};
 expect(hasDailyContact(s)).toBe(true);
 expect(offerScene(s,ch,0)).toEqual([]);
 expect(quietMoment(s)).toBeUndefined();
 s.day++;
 expect(hasDailyContact(s)).toBe(false);
});
it('a scheduled exchange blocks another automatic invitation',()=>{
 const s=night(),ch=ensureChat(s);
 ch.used['scene:day']=s.day;
 pulseLinkLife(s,R,'night');
 expect(ch.threads.some(t=>t.tpl==='j_trainee_group')).toBe(false);
});
