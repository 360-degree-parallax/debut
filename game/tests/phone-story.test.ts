import {draft,routine} from '../src/core/studio';
import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureChat,answerCall,chooseCall,callOptions,declineCall,returnCall,drawChat} from '../src/core/chat';
import {serialize,deserialize} from '../src/core/save';
import {phoneReady} from '../src/core/phone-script';

function incoming(script:string,member='T03'){
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
 s.day=36;s.phase='morning';
 const ch=ensureChat(s);
 ch.day=s.day;
 ch.call={id:'call36:'+member,at:s.day*1440+s.minute,member,script,status:'ring',urgent:script==='call_urgent',thread:null};
 return s;
}
it('preserves the caller, incident and followup across saves',()=>{
 const s=incoming('call_after_fight');
 const pair=Object.values(s.rel.pairs).find(p=>[p.a,p.b].includes('T03')&&[p.a,p.b].includes('T01'))!;
 pair.crack=55;
 s.chat!.call!.other='T01';
 expect(answerCall(s,R)).toBe(true);
 const t=s.chat!.threads.at(-1)!;
 expect(t.lines[1]!.text).toContain('승재 형');
 expect(chooseCall(s,'r0',R)).toBe(true);
 expect(pair.crack).toBeLessThan(55);
 const loaded=deserialize(serialize(s));
 loaded.day++;
 drawChat(loaded,'morning',R);
 drawChat(loaded,'morning',R);
 const next=loaded.chat!.threads.filter(t=>t.id.endsWith(':next'));
 expect(next).toHaveLength(1);
 expect(next[0]!.lines[0]!.text).toContain('승재 형');
});
it('offers 「응. 나 듣고 있어.」 as the mind level 2 card, not as a mid-call answer',()=>{
 const s=incoming('call_night_talk');
 answerCall(s,R);
 s.chat!.call!.cursor=1;
 expect(callOptions(s,R).map(x=>x.label)).not.toContain('응. 나 듣고 있어.');
 s.manager.xp.mind=R.skillLevels[1]!;
 expect(callOptions(s,R).map(x=>x.id)).toContain('skill:mind');
 expect(chooseCall(s,'skill:mind',R)).toBe(true);
 const t=s.chat!.threads.at(-1)!;
 expect(t.lines.some(l=>l.from==='T03'&&l.text==='…네. 저 방금 그 말 좀 듣고 싶었어요.')).toBe(true);
 expect(chooseCall(s,'skill:mind',R)).toBe(false);
});
it('keeps a missed safety call actionable after save and another call',()=>{
 const s=incoming('call_urgent');
 declineCall(s,R);
 const saved=deserialize(serialize(s));
 const ch=saved.chat!;
 expect(ch.threads.at(-1)!.lines[1]!.text).toContain('화장실');
 const id=ch.callbacks![0]!.id;
 ch.call=null;
 expect(returnCall(saved,id,R)).toBe(true);
 expect(chooseCall(saved,'r0',R)).toBe(true);
 expect(returnCall(saved,id,R)).toBe(false);
});
it('distinguishes four voices and seven reasons for missing a call',()=>{
 const missed=new Set<string>();
 for(const script of ['call_after_fight','call_cant_sleep','call_homesick','call_good_news','call_night_talk','call_urgent','call_fan_worry']){
   const first=new Set<string>();
   for(const member of ['T01','T02','T03','T20']){
     const s=incoming(script,member);
     answerCall(s,R);
     first.add(s.chat!.threads.at(-1)!.lines[1]!.text);
     expect(chooseCall(s,'r1',R)).toBe(true);
   }
   expect(first.size).toBe(4);
   const s=incoming(script);
   declineCall(s,R);
   missed.add(s.chat!.threads.at(-1)!.lines[1]!.text);
 }
 expect(missed.size).toBe(7);
});
it('checks the schedule, actual success and repeat interval',()=>{
 const s=incoming('call_homesick');
 expect(phoneReady(s,'T03','call_good_news')).toBe(false);
 s.studio=draft(s,R);
 s.studio.calendar[s.day%7+1]=routine();
 expect(phoneReady(s,'T03','call_cant_sleep')).toBe(true);
 s.studio.receipts.push({parallel:{},minutes:60,id:'training',day:s.day,title:'연습',grade:'success',task:'train_solo',members:['T03'],note:''});
 expect(phoneReady(s,'T03','call_good_news')).toBe(true);
 expect(phoneReady(s,'T02','call_good_news')).toBe(false);
 s.studio=undefined;
 expect(phoneReady(s,'T03','call_cant_sleep')).toBe(false);
 declineCall(s,R);
 expect(phoneReady(s,'T03','call_homesick')).toBe(false);
 s.day+=4;
 expect(phoneReady(s,'T02','call_homesick')).toBe(true);
 expect(phoneReady(s,'T03','call_homesick')).toBe(false);
});
