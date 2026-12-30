import later from '../data/link-daily-later.json';
import bank from '../data/link-daily.json';
import {it,expect} from 'vitest';
import {newStoryGame,act,enterMain,R} from '../src/game';
import {readRoom,settleOverdue,arrived,ensureChat,threadOptions,replyChat,sendFirst} from '../src/core/chat';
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
 expect(x.story?.seen['DAILY#E0=daily-0']).toBe(s.day);
 expect(x.story?.seen['DAILY#joke=daily-0']).toBe(x.day);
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
    for(let i=11;i<=67;i++) expect(seen.has('daily:'+room+'-'+i),room+'-'+i).toBe(i<=45);
  }
});

// 각 방 수신 번호순. 원인 대화, 실제 선택(A/B), 최소 경과일을 대조한다.
const pingCases={
  T01:'E1A3 E0B2 E2B1 E3A2 E6B2 E7B3 E9B1 E10B1 E12B1 E13A3 E14A2 P0B2 P3A1 P6A2 P9B1',
  T02:'21B1 22A2 26B1 27A1 42B2 28B2 29A3 30B1 31A3 32A1 33B2 34A1 35B2 36A2 37A1',
  T03:'21B1 22A2 26B1 27A1 42B2 28A2 29B2 30B1 31B1 32A2 33B3 34B1 35B2 36A3 37B1',
  T20:'21B1 22A2 26B1 27A1 42B2 28B1 29B2 30A1 31A2 32B1 33A2 34B1 35A1 36A2 37A2'
};
for(const [room,cases] of Object.entries(pingCases)){
  it(room+' 선연락 15편은 각각 해당 답장에서만 한 번 도착하고 두 답장 모두 가능하다',()=>{
    const base=story();
    base.rel.mgr[room]!.rapport=room==='T01'?35:55;
    base.rel.mgr[room]!.chemi=30;
    const initial=serialize(base);
    const delivered=new Set<string>();
    for(const [i,code] of cases.split(' ').entries()){
      const s=deserialize(initial);
      const source=(room==='T01'?'':room+'-')+code.slice(0,-2);
      const answer=code.at(-2)==='A'?0:1;
      const days=Number(code.at(-1));
      const target=room==='T01'?(i===0?'joke':'T01-'+(57+i)):room+'-'+(53+i);
      for(let n=0;n<25&&!dailyChoices(s,room).some(c=>c.id==='daily:'+source);n++) s.day++;
      const first=sendFirst(s,room,'daily:'+source,R)!;
      expect(first,source).toBeTruthy();
      for(const branch of [0,1]){
        const x=deserialize(serialize(s));
        expect(replyChat(x,first.id,'daily-'+branch,R)).toBe(true);
        const y=deserialize(serialize(x));
        const ping=()=>dailyPing(y,y.day*1440+y.minute);
        y.day+=days-1;
        expect(ping(),code).toBe(false);
        y.day++;
        expect(ping(),code).toBe(branch===answer);
        if(branch!==answer)continue;
        const msg=y.chat!.threads.at(-1)!;
        expect(msg.room).toBe(room);
        expect(msg.vars.daily).toBe(target);
        const row=bank[target as keyof typeof bank];
        expect(row.tag).toBe('선연락');
        expect(msg.lines.map(l=>l.text).join('\n')).toBe(row.answer);
        for(const opt of [0,1]){
          const z=deserialize(serialize(y));
          expect(replyChat(z,msg.id,'daily-'+opt,R)).toBe(true);
          expect(z.chat!.threads.at(-1)!.lines.at(-1)!.text).toBe(row.options[opt]![1]!.split('\n').at(-1));
          z.day++;
          expect(dailyPing(z,z.day*1440+z.minute)).toBe(false);
        }
        const follow=later[target as keyof typeof later];
        const original=msg.lines.length;
        msg.read=true;
        y.day++;
        settleOverdue(y,R,true);
        settleOverdue(y,R,true);
        expect(msg.read).toBe(false);
        expect(msg.lines.slice(original).map(l=>l.text).join('\n')).toBe(follow.again);
        expect(replyChat(y,msg.id,'daily-0',R)).toBe(false);
        for(const opt of [0,1]){
          const z=deserialize(serialize(y));
          const resumed=z.chat!.threads.at(-1)!;
          expect(threadOptions(z,resumed)[opt]!.label).toBe(follow.options[opt]![0]);
          expect(replyChat(z,msg.id,'again-'+opt,R)).toBe(true);
          const size=resumed.lines.length;
          z.day++;
          settleOverdue(z,R,true);
          expect(resumed.lines).toHaveLength(size);
          expect(resumed.lines.at(-1)!.text).toBe(follow.options[opt]![1]!.split('\n').at(-1));
        }
        if('seenEnd' in follow){
          const seen=deserialize(serialize(y));
          const read=seen.chat!.threads.at(-1)!;
          read.read=true;
          seen.day++;
          settleOverdue(seen,R,true);
          expect(read.lines.slice(msg.lines.length).map(l=>l.text).join('\n')).toBe(follow.seenEnd);
          expect(read.status).toBe('done');
        }
        const beforeEnd=msg.lines.length;
        y.day++;
        settleOverdue(y,R,true);
        y.day++;
        settleOverdue(y,R,true);
        expect(msg.lines.slice(beforeEnd).map(l=>l.text).join('\n')).toBe(follow.end);
        expect(msg.status).toBe('done');
        expect(threadOptions(y,msg)).toEqual([]);
        expect(ping()).toBe(false);
        delivered.add(target);
      }
    }
    expect(delivered.size).toBe(15);
  });
}

it('먼저 보내고 답을 고르지 않은 일상은 다음 날 종료하고 약속을 만들지 않는다',()=>{
  const s=story();
  const msg=sendFirst(s,'T02','daily:T02-08',R)!;
  s.day++;
  settleOverdue(s,R,true);
  expect(msg.status).toBe('done');
  expect(replyChat(s,msg.id,'daily-0',R)).toBe(false);
  s.day++;
  expect(dailyChoices(s,'T02').some(c=>c.id==='daily:T02-09')).toBe(false);
});

it('승재 보컬 요청과 겹친 연락은 저장과 기록 정리 후에도 남고 일정 답변 직후에는 끼어들지 않는다',()=>{
  const s=story();
  const t=sendFirst(s,'T01','daily:E1',R)!;
  expect(replyChat(s,t.id,'daily-0',R)).toBe(true);
  s.day+=3;
  const at=s.day*1440+s.minute;
  s.chat!.threads.push({...structuredClone(t),id:'weekly-vocal:T01',kind:'member',status:'read',vars:{day:String(s.day+1)},chosen:[],at});
  expect(dailyPing(s,at)).toBe(false);
  const x=deserialize(serialize(s));
  x.chat!.threads=x.chat!.threads.filter(v=>v.id!==t.id);
  const vocal=x.chat!.threads.at(-1)!;
  vocal.chosen.push('vocal');vocal.status='done';
  vocal.lines.push({from:'manager',text:'확인',at});
  expect(dailyPing(x,at+59)).toBe(false);
  expect(dailyPing(x,at+60)).toBe(true);
  expect(x.chat!.threads.at(-1)!.vars.daily).toBe('joke');
});

it('일자 전환에서 도하 사인 재연락과 결말이 나오기 전에 같은 방 관계 사건의 기한이 시작되지 않는다',()=>{
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,true);enterMain(s);
 s.firstWeek08={personal:[],free:true};s.hand=null;s.minute=1200;s.phase='night';
 const ch=ensureChat(s);ch.threads=[];ch.firstLeft=2;ch.call=null;
 for(const i of s.incidents)i.status='done';
 s.day=s.chat!.day=21;
 const first=sendFirst(s,'T03','daily:T03-31',R)!;
 expect(replyChat(s,first.id,'daily-1',R)).toBe(true);
 for(let i=0;i<3;i++){
   s.phase='night';s.minute=1200;
   act.endDay(s);
   const t=s.chat!.threads.find(t=>t.tpl==='daily:T03-61')!;
   expect(t).toBeTruthy();
   expect(s.chat!.threads.filter(x=>x.room==='T03' && x.tpl.startsWith('lk:'))).toHaveLength(0);
   expect(threadOptions(s,t).map(o=>o.id)).toEqual([['daily-0','daily-1'],['again-0','again-1'],[]][i]);
   if(i===2)expect(t.lines.at(-1)?.text).toBe('그게 딱 하나라서요');
   readRoom(s,'T03');
 }
});
