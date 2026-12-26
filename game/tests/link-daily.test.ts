import {it,expect} from 'vitest';
import {newStoryGame,act,R} from '../src/game';
import {arrived,ensureChat,threadOptions,replyChat,sendFirst} from '../src/core/chat';
import {dailyChoices,dailyPing} from '../src/core/link-daily';
import {syncContacts} from '../src/core/contact-queue';
import {serialize,deserialize} from '../src/core/save';

function story(){
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
 s.day=19;s.minute=1100;s.phase='night';
 const ch=ensureChat(s);ch.day=s.day;ch.firstLeft=2;
 for(const t of ch.threads)t.status='done';
 for(const i of s.incidents)i.status='done';
 return s;
}
it('resumes a question, spends once, remembers the selected promise and only delivers one callback',()=>{
 const s=story();
 const t=sendFirst(s,'T01','daily:E0',R)!;
 expect(t.status).toBe('wait');
 expect(sendFirst(s,'T01','daily:E1',R)).toBeNull();
 const x=deserialize(serialize(s));
 const restored=x.chat!.threads.find(a=>a.id===t.id)!;
 expect(threadOptions(x,restored)).toHaveLength(2);
 expect(replyChat(x,t.id,'daily-0',R)).toBe(true);
 expect(replyChat(x,t.id,'daily-0',R)).toBe(false);
 expect(x.chat!.firstLeft).toBe(1);
 expect(sendFirst(x,'T01','daily:E0',R)).toBeNull();
 const joke=sendFirst(x,'T01','daily:E1',R)!;
 expect(replyChat(x,joke.id,'daily-0',R)).toBe(true);
 expect(x.chat!.firstLeft).toBe(0);
 const ids=()=>dailyChoices(x,'T01').map(c=>c.id);
 x.day++;expect(ids()).not.toContain('daily:song');
 x.day++;expect(ids()).toContain('daily:song');
 expect(dailyPing(x,x.day*1440+x.minute)).toBe(false);
 x.day++;expect(dailyPing(x,x.day*1440+x.minute)).toBe(true);
 const ping=x.chat!.threads.at(-1)!;
 expect(replyChat(x,ping.id,'daily-0',R)).toBe(true);
 expect(dailyPing(x,x.day*1440+x.minute)).toBe(false);
});
it('checks participation, member, lock, and the actual branch',()=>{
 const s=story();
 const ids=()=>dailyChoices(s,'T01').map(c=>c.id);
 expect(ids()).not.toContain('daily:D0');
 s.processed.push('d19:train_joint.small:T02+T03:audit');
 expect(ids()).not.toContain('daily:D0');
 s.processed.push('d19:train_joint.small:T01+T03:audit');
 expect(ids()).toContain('daily:D0');
 expect(sendFirst(s,'T02','daily:D0',R)).toBeNull();
 const t=sendFirst(s,'T01','daily:E0',R)!;
 expect(replyChat(s,t.id,'daily-1',R)).toBe(true);
 s.day+=2;expect(ids()).not.toContain('daily:song');
 s.chat!.closed.T01=s.day;expect(ids()).toEqual([]);
});

it('내가 먼저 보낸 말은 방의 앞 줄 때문에 몇 분 뒤로 적혀도, 다른 연락이 기다려도 바로 보인다(DEC-414)',()=>{
 const s=story();s.minute=480;s.phase='morning';
 const at=s.day*1440+480;
 s.chat!.threads.push({id:'x',kind:'member',room:'T01',tpl:'x',members:['T01'],at,lines:[{at,from:'T01',text:'하나'},{at:at+1,from:'T01',text:'둘'}],turn:-1,status:'done',read:true,chosen:[],vars:{}});
 const t=sendFirst(s,'T01','daily:E1',R)!;
 expect(t.at).toBeGreaterThan(at);
 syncContacts(s);
 expect(arrived(s,t)).toBe(true);
 expect(arrived(s,{...t,at:t.at+1440})).toBe(false);
});
