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

for (const [room,delay,task,state] of [
 ['T02',2,'train_joint','stamina'],['T03',3,'field_shoot','mental'],['T20',2,'train_solo','mental']
] as const) {
 it(room+' keeps its own promise across saves and shares the daily limit',()=>{
   const s=story();
   const key='daily:'+room+'-';
   const t=sendFirst(s,room,key+'08',R)!;
   expect(t.lines.at(-1)?.from).toBe(room);
   const x=deserialize(serialize(s));
   expect(replyChat(x,t.id,'daily-0',R)).toBe(true);
   const y=deserialize(serialize(x));
   const ids=()=>dailyChoices(y,room).map(c=>c.id);
   expect(ids()).not.toContain(key+'08');
   expect(sendFirst(y,'T01','daily:E0',R)?.room).toBe('T01');
   expect(y.chat!.firstLeft).toBe(0);
   y.day+=delay-1;
   expect(ids()).not.toContain(key+'09');
   y.day++;
   expect(ids()[0]).toBe(key+'09');
   expect(dailyChoices(y,'T01').some(c=>c.id===key+'09')).toBe(false);
   const other=deserialize(serialize(s));
   expect(replyChat(other,t.id,'daily-1',R)).toBe(true);
   other.day+=delay;
   expect(dailyChoices(other,room).some(c=>c.id===key+'09')).toBe(false);
 });
 it(room+' filters participation and condition, including the daily snapshot',()=>{
   const s=story();
   const key='daily:'+room+'-';
   const ids=()=>dailyChoices(s,room).map(c=>c.id);
   s.processed.push('d19:'+task+'.small:T01:audit');
   expect(ids()).not.toContain(key+'01');
   s.processed.push('d19:'+task+'.small:'+room+':audit');
   s.members.find(m=>m.id===room)!.state[state]=30;
   expect(ids()).toContain(key+'01');
   expect(ids()).toContain(key+'10');
   expect(ids().length).toBeLessThanOrEqual(5);
   expect(sendFirst(s,'T01',key+'01',R)).toBeNull();
   const before=ids();
   const t=sendFirst(s,room,key+'01',R)!;
   expect(replyChat(s,t.id,'daily-1',R)).toBe(true);
   expect(t.lines.at(-1)?.from).toBe(room);
   expect(ids()).toEqual(before.filter(id=>id!==key+'01'));
 });
}

it('도하의 4인 연습은 네 명이 함께한 날만 열리고 승재의 첫 추천은 따로 남는다',()=>{
 const s=story();
 const ids=()=>dailyChoices(s,'T03').map(c=>c.id);
 s.processed.push('d19:train_team4.small:T02+T03:audit');
 expect(ids()).not.toContain('daily:T03-02');
 s.processed.push('d19:train_team4.full:T01+T02+T03+T20:audit');
 expect(ids()).toContain('daily:T03-02');
 const t=sendFirst(s,'T03','daily:T03-08',R)!;
 expect(replyChat(s,t.id,'daily-0',R)).toBe(true);
 expect(dailyChoices(s,'T01').map(c=>c.id)).toEqual(expect.arrayContaining(['daily:E0','daily:E1']));
 s.day+=3;
 const next=sendFirst(s,'T03','daily:T03-09',R)!;
 expect(replyChat(s,next.id,'daily-1',R)).toBe(true);
 expect(next.lines.slice(-2).map(l=>l.from)).toEqual(['T03','T03']);
 expect(ids()).not.toContain('daily:T03-09');
});

for(const room of ['T02','T03','T20']) {
  const key=(n:number)=>'daily:'+room+'-'+n;
  const routes=[
    [21,0,2,46],[22,1,2,47],[23,0,2,48],[24,1,2,49],[25,0,2,50],[46,1,2,51],[41,0,2,52],
    [21,1,1,53],[22,0,2,54],[26,1,1,55],[27,0,1,56],[42,1,2,57]
  ] as const;
  it(room+' 선택한 답장에만 후속과 선연락이 이어진다',()=>{
    const base=story();
    base.rel.mgr[room]!.rapport=55;
    const before=serialize(base);
    for(const [n,index,delay,target] of routes) {
      const s=deserialize(before);
      const ids=()=>dailyChoices(s,room).map(c=>c.id);
      const start=n===46?21:n;
      for(let i=0;i<25 && !ids().includes(key(start));i++) s.day++;
      const first=sendFirst(s,room,key(start),R)!;
      expect(first,key(start)).toBeTruthy();
      if(n===46) {
        expect(replyChat(s,first.id,'daily-0',R)).toBe(true);
        s.day+=2;
      }
      const t=n===46?sendFirst(s,room,key(n),R)!:first;
      for(const branch of [0,1]) {
        const x=deserialize(serialize(s));
        expect(replyChat(x,t.id,'daily-'+branch,R)).toBe(true);
        const y=deserialize(serialize(x));
        const available=()=>dailyChoices(y,room).some(c=>c.id===key(target));
        const ping=()=>dailyPing(y,y.day*1440+y.minute);
        y.day+=delay-1;
        if(target<53) expect(available()).toBe(false);
        else if(branch===index) expect(ping()).toBe(false);
        y.day++;
        if(target<53) expect(available(),key(target)).toBe(branch===index);
        else {
          const left=y.chat!.firstLeft;
          expect(ping(),key(target)).toBe(branch===index);
          if(branch!==index) continue;
          const msg=y.chat!.threads.at(-1)!;
          expect(msg.tpl).toBe(key(target));
          expect(msg.lines.every(l=>l.from===room)).toBe(true);
          expect(replyChat(y,msg.id,'daily-1',R)).toBe(true);
          expect(y.chat!.firstLeft).toBe(left);
          expect(ping()).toBe(false);
        }
      }
    }
  });
}

it('세 방의 신규 일반 원고 105편이 전부 열리고 선연락은 발신 목록에 섞이지 않는다',()=>{
  for(const room of ['T02','T03','T20']) {
    const s=story();
    s.rel.mgr[room]!.rapport=55;
    const seen=new Set<string>();
    const collect=()=>dailyChoices(s,room).forEach(c=>seen.add(c.id));
    for(let i=0;i<25;i++) { collect(); s.day++; }
    s.chat!.life??={used:[]};
    for(const n of ['01','02','03','10']) s.chat!.life.used.push('daily:'+room+'-'+n);
    for(const task of ['train_solo','practice_group','train_joint','field_shoot','train_variety','rest_out','care_dinner','song_rehearsal']) {
      s.processed.push('d'+s.day+':'+task+'.small:'+room+':audit');
      collect(); s.day++;
    }
    const m=s.members.find(m=>m.id===room)!;
    m.state.stamina=m.state.mental=25;
    collect();
    for(let i=11;i<=57;i++) expect(seen.has('daily:'+room+'-'+i),room+'-'+i).toBe(i<=45);
  }
});
