import {it,expect} from 'vitest';
import {newStoryGame,act,R} from '../src/game';
import {ensureChat,threadOptions,replyChat,drawChat,sendFirst,CHAT} from '../src/core/chat';
import {offerPersonal,offerScene,stories,firstWordsFor,resumeScenes,contact} from '../src/core/link-scenes';
import {serialize,deserialize} from '../src/core/save';
import {deliverDm} from '../src/core/realtime-dm';
function story(){
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
 s.day=19;s.minute=1100;s.phase='night';
 const ch=ensureChat(s);ch.day=s.day;
 return s;
}
const ids=['T01','T02','T03','T20'];
const event=(task:string,who=ids.join('+'))=>'d19:'+task+'.small:'+who+':audit';
it('does not fill an empty day with unconnected messages',()=>{
 const s=story(),ch=ensureChat(s);
 s.studio=undefined;s.processed=[];
 expect(offerScene(s,ch,0)).toEqual([]);
 expect(offerPersonal(s,ch,0)).toBeUndefined();
 expect(deliverDm(s,{leftAt:1,dueAt:10},R)).toBeNull();
 expect(sendFirst(s,'T03','praise',R)).toBeNull();
 const generated=drawChat(s,'night',R);
 expect(generated.some(t=>CHAT.templates.some(x=>x.id===t.tpl)||CHAT.group.some(x=>x.id===t.tpl))).toBe(false);
});
it('keeps each group cast, keeps the aside private and returns the selected outcome to the group',()=>{
 for(const row of stories)for(const idx of [0,1]){
   const s=story(),ch=ensureChat(s);
   for(const x of stories)if(row!==x)ch.used['scene:'+x[0]]=15;
   const src=event(row[1].split(' ')[0]!);
   s.processed.push(src);
   const [group,aside]=offerScene(s,ch,s.day*1440+s.minute);
   expect(group?.vars.source,row[0]).toBe(src);
   expect(group!.lines.every(l=>ids.includes(l.from)&&l.text)).toBe(true);
   expect(offerScene(s,ch,1)).toHaveLength(0);
   if(!row[3]){expect(aside).toBeUndefined();continue}
   const loaded=deserialize(serialize(s));
   const t=loaded.chat!.threads.find(x=>x.id===aside!.id)!;
   const choice=threadOptions(loaded,t);
   expect(choice).toHaveLength(2);
   expect(replyChat(loaded,t.id,choice[idx]!.id,R)).toBe(true);
   expect(replyChat(loaded,t.id,choice[idx]!.id,R)).toBe(false);
   const result=loaded.chat!.threads.at(-1)!;
   expect(result.room).toBe('group');
   expect(result.lines[0]!.text).toBe(row[idx===0?5:6]![3]);
   expect(ids).toContain(result.lines[0]!.from);
   expect(result.lines.some(l=>t.lines.some(p=>p.text===l.text))).toBe(false);
 }
});
it('drawChat delivers an authored exchange for a participating member once',()=>{
 const s=story(),ch=ensureChat(s);
 ch.quota=5;ch.maxReply=3;ch.per={};
 s.processed.push(event('practice_group'));
 const out=drawChat(s,'slot',R);
 expect(out.some(t=>t.tpl==='scene:cough:aside')).toBe(true);
 expect(drawChat(s,'night',R).some(t=>t.tpl.startsWith('scene:'))).toBe(false);
});
it('a private job follows only its participant into the next morning, once',()=>{
 const s=story(),ch=ensureChat(s);
 s.processed.push(event('train_solo','T20'));
 expect(contact(s,'T03','praise')).toBeUndefined();
 const t=offerPersonal(s,ch,s.day*1440+s.minute)!;
 expect(t.room).toBe('T20');
 expect(replyChat(s,t.id,'r0',R)).toBe(true);
 const next=deserialize(serialize(s));next.day++;
 resumeScenes(next,next.chat!,next.day*1440);
 resumeScenes(next,next.chat!,next.day*1440);
 const group=next.chat!.threads.filter(x=>x.vars.source===t.id);
 expect(group).toHaveLength(1);expect(group[0]!.room).toBe('T20');
});
it('the four voices differ even when mood and prompt match',()=>{
 for(const kind of ['hi','praise','plan','yesterday'])for(const mood of ['good','flat','cool'] as const){
   const s=story();
   expect(new Set(ids.map(id=>firstWordsFor(s,id,kind,mood))).size).toBe(4);
 }
});

it('a real-time aside follows the week-two group and cannot fire twice',()=>{
 const s=story();s.day=8;s.minute=560;s.phase='morning';
 const plan={leftAt:700,dueAt:1700};
 const t=deliverDm(s,plan,R)!;
 const logs=ensureChat(s).threads;
 const parent=logs.find(g=>g.room==='group'&&g.vars.source===t.vars.source);
 expect(parent).toBeDefined();
 expect(logs.indexOf(parent!)).toBeLessThan(logs.indexOf(t));
 const saved=deserialize(serialize(s));
 expect(deliverDm(saved,plan,R)).toBeNull();
 expect(threadOptions(saved,saved.chat!.threads.at(-1)!)).toEqual(threadOptions(s,t));
});
it('does not show the same task twice or cast uninvolved people',()=>{
 const s=story(),ch=ensureChat(s);
 const id=event('train_joint','T01+T20');
 s.processed.push(id);
 ch.used['source:'+id]=s.day;
 expect(offerPersonal(s,ch,0)).toBeUndefined();
 expect(offerScene(s,ch,0)).toHaveLength(0);
 delete ch.used['source:'+id];
 const threads=offerScene(s,ch,0);
 expect(threads.length).toBeGreaterThan(0);
 expect(threads.every(t=>t.members.every(m=>m==='T01'||m==='T20'))).toBe(true);
});
it('does not consume activity rolls for scheduling messages',()=>{
 const s=story();
 const rng=s.rng;
 drawChat(s,'morning',R);
 expect(s.rng).toBe(rng);
});

it('names the video in both rooms even if the player opens the private chat first',()=>{
 const s=story(),ch=ensureChat(s);
 s.processed.push(event('practice_group'));
 const [group,aside]=offerScene(s,ch,0);
 expect(group?.lines[0]?.text).toContain('연습 영상');
 expect(group?.lines.map(l=>l.text).join(' ')).toMatch(/회사.*기침.*음 이탈/);
 expect(aside?.lines[0]?.text).toMatch(/연습 영상.*음 이탈/);
});
it('avoids unidentified takes in the opening of each scheduled room',()=>{
 for(const row of stories)for(const opener of [row[2].slice(1),row[4]??'']){
   expect(opener.split('|')[0],row[0]).not.toMatch(/첫 번째 거|두 번째 거|^저예요|^어제 거|^오늘 거/);
 }
});
