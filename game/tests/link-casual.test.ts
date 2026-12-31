import {note} from '../src/core/story-mark';
import {roomCasualOptions} from '../src/ui/link-reply';
import {linkTabBadge} from '../src/ui/link-rooms';
import {it,expect} from 'vitest';
import bank from '../data/link-casual.json';
import {newStoryGame,act,R} from '../src/game';
import {ensureChat,waitingCount,sendFirst,replyChat,readRoom} from '../src/core/chat';
import {pulseCasual,casualOptions,answerCasual,casualStateFits,type CasualRow} from '../src/core/link-casual';
import {syncContacts} from '../src/core/contact-queue';
import {serialize,deserialize} from '../src/core/save';

const cast=['T01','T02','T03','T20'];
function setup(day=9){
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
 s.firstWeek08={personal:[],free:true};
 s.day=day;s.minute=1200;s.phase='night';
 const ch=ensureChat(s);ch.day=day;ch.firstLeft=2;
 for(const t of ch.threads)t.status='done';
 for(const i of s.incidents)i.status='done';
 return s;
}
it('일상 대화의 화자와 갈래, 후속 참조가 유효하다',()=>{
 expect(new Set(bank.map(r=>r.id)).size).toBe(224);
 for(const r of bank){
  for(const [who,text] of r.lines){
   expect(cast).toContain(who);
   if(r.room!=='group')expect(who).toBe(r.room);
   expect(text?.trim()).toBeTruthy();
  }
  for(const o of r.options??[])expect(o.filter(Boolean)).toHaveLength(2);
  if(r.aside)expect(bank.find(p=>p.id===r.aside)?.lines.some(([who])=>who===r.room)).toBe(true);
 }
});
it('안 읽거나 답하지 않은 잡담은 선택, 전화 순서와 횟수를 쓰지 않는다',()=>{
 const s=setup(),ch=s.chat!;
 syncContacts(s);
 const before=JSON.stringify([s.rng,ch.delivery,ch.firstLeft,ch.seq,ch.count,ch.replyable,s.rel]);
 pulseCasual(s);syncContacts(s);
 expect(JSON.stringify([s.rng,ch.delivery,ch.firstLeft,ch.seq,ch.count,ch.replyable,s.rel])).toBe(before);
 expect(waitingCount(s)).toBe(0);
 const dm=ch.threads.find(t=>t.vars.casual&&t.room!=='group')!;
 expect(dm.status).toBe('read');
 const x=deserialize(serialize(s)),n=x.chat!.threads.length;
 pulseCasual(x);
 expect(x.chat!.threads).toHaveLength(n);
 readRoom(x,dm.room);
 expect(casualOptions(x,dm.room)).toHaveLength(2);
 const y=deserialize(serialize(x));
 expect(answerCasual(x,dm.id,0)).toBe(true);
 expect(answerCasual(x,dm.id,1)).toBe(false);
 expect(x.chat!.firstLeft).toBe(2);
 expect(x.story?.seen['CASUAL#'+dm.vars.casual+'=0']).toBe(x.day);
 expect(x.story?.seen['CASUAL#'+dm.vars.casual+'=1']).toBeUndefined();
 expect(y.story?.seen['CASUAL#'+dm.vars.casual+'=0']).toBeUndefined();
 note(y,R,'CASUAL/'+dm.vars.casual,'0');
 expect(x.rel).toEqual(y.rel);
 y.day++;expect(answerCasual(y,dm.id,0)).toBe(false);
});
it('기존 질문을 보호하고 이사 얘기를 꺼낸 갈래만 다시 연락한다',()=>{
 const s=setup(),t=sendFirst(s,'T02','daily:T02-08',R)!;
 pulseCasual(s);
 expect(s.chat!.threads.some(v=>v.room==='T02'&&v.vars.casual)).toBe(false);
 for(const choice of ['daily-0','daily-1']){
  const x=deserialize(serialize(s));
  expect(replyChat(x,t.id,choice,R)).toBe(true);
  x.day+=2;pulseCasual(x);
  expect(x.chat!.threads.some(v=>v.vars.casual==='f06')).toBe(choice==='daily-0');
 }
});
it('첫 이틀과 108주 뒤에는 시작하지 않고 실제 참여자에게만 일정 문자를 준다',()=>{
 for(const d of [0,1,756]){
  const s=setup(d);pulseCasual(s);
  expect(s.chat!.threads.some(t=>t.vars.casual)).toBe(false);
 }
 const s=setup();s.processed.push('d9:train_solo.small:T03:audit');
 pulseCasual(s);
 expect(s.chat!.threads.find(t=>t.vars.casual?.startsWith('w'))?.room).toBe('T03');
});

it('8주 내내 미답장해도 원고 중복과 선택 대기 없이 방별 상한을 지킨다',()=>{
 const s=setup(2),seen=new Set<string>();
 for(;s.day<56;s.day++){
   s.phase='running';
   for(const hour of [9,11,14,16,18,20]){
     s.minute=hour*60;
     pulseCasual(s);
   }
   const today=s.chat!.threads.filter(t=>t.vars.casual&&Math.floor(t.at/1440)===s.day);
   expect(today.length).toBeGreaterThan(0);
   for(const id of [...cast,'group'])expect(today.filter(t=>t.room===id).length).toBeLessThanOrEqual(2);
   for(const t of today){
     expect(seen.has(t.vars.casual!)).toBe(false);
     seen.add(t.vars.casual!);
     expect(t.vars.casual).not.toMatch(/^[fw]/);
   }
   expect(waitingCount(s)).toBe(0);
 }
});

it('안 읽은 일상 연락만 있으면 하단 LINK에 점으로 알린다',()=>{
 const s=setup();
 s.chat!.threads=[];
 s.inbox=[];
 pulseCasual(s);
 expect(linkTabBadge(s)?.kind).toBe('dot');
});
it('카드의 답장 가능 표시는 읽고 복귀해도 남고 답장하거나 날짜가 바뀌면 사라진다',()=>{
 const s=setup();pulseCasual(s);
 const dm=s.chat!.threads.find(t=>t.vars.casual&&t.room!=='group')!;
 const before=serialize(s);
 expect(roomCasualOptions(s,dm.room)).toHaveLength(2);
 expect(roomCasualOptions(s,'group')).toBeUndefined();
 expect(serialize(s)).toBe(before);
 readRoom(s,dm.room);
 const x=deserialize(serialize(s));
 expect(roomCasualOptions(x,dm.room)).toHaveLength(2);
 expect(answerCasual(x,dm.id,1)).toBe(true);
 expect(roomCasualOptions(x,dm.room)).toBeUndefined();
 expect(x.chat!.firstLeft).toBe(2);
 s.day++;
 expect(roomCasualOptions(s,dm.room)).toBeUndefined();
});

it('어제 못 답한 카메라 안부는 수리 소식으로 닫고 이미 답했거나 뒤에 다른 대화가 있으면 보내지 않는다',()=>{
 for(const mode of ['missed','answered','later']){
  const s=setup();
  const at=s.day*1440+s.minute;
  const ch=s.chat!;
  ch.threads=[{id:'old',room:'T01',members:['T01'],tpl:'casual:p01',kind:'member',at,turn:-1,status:'read',read:false,chosen:[],vars:{casual:'p01'},lines:[{from:'T01',text:'카메라',at}]}];
  ch.used['casual:p01']=s.day;
  if(mode==='answered')expect(answerCasual(s,'old',0)).toBe(true);
  if(mode==='later')ch.threads.push({...ch.threads[0]!,id:'new',at:at+1,vars:{}});
  s.day++;s.minute=660;s.phase='morning';
  pulseCasual(s);pulseCasual(s);
  const ends=ch.threads.filter(t=>t.vars.casual==='end:p01');
  expect(ends.length).toBe(mode==='missed'?1:0);
  if(ends.length)expect(casualOptions(s,'T01')).toBeUndefined();
 }
});

it('8주가 지나도 못 나온 안부가 이어서 오고 답할 수 있다',()=>{
 for(const d of [56,57,120,755]){
  const s=setup(d);pulseCasual(s);
  const got=s.chat!.threads.filter(t=>t.vars.casual);
  expect(got.some(t=>t.room==='group')).toBe(true);
  const dm=got.find(t=>t.room!=='group')!;
  expect(answerCasual(s,dm.id,0)).toBe(true);
 }
 // 8주 안에 이미 온 안부는 다시 오지 않는다
 const s=setup(60),kept=bank.find(r=>r.id==='g07')!;
 for(const r of bank)if(r.id!=='g07')s.chat!.used['casual:'+r.id]=20;
 pulseCasual(s);
 expect(s.chat!.threads.filter(t=>t.vars.casual).map(t=>t.vars.casual)).toEqual([kept.id]);
});
it('데뷔 전이라야 맞는 두 안부는 데뷔한 뒤에 오지 않는다',()=>{
 for(const [debutDay,want] of [[undefined,true],[90,true],[60,false]] as const){
  const s=setup(60);
  if(debutDay)s.company.debutDay=debutDay;
  for(const r of bank)if(!['p08','p20'].includes(r.id))s.chat!.used['casual:'+r.id]=20;
  pulseCasual(s);
  expect(s.chat!.threads.some(t=>t.vars.casual)).toBe(want);
 }
});
it('답할 LINK를 기다리는 전화는 안부를 막지 않고, 울리거나 통화 중이면 막는다',()=>{
 for(const [status,waiting,want] of [['ring',true,true],['ring',false,false],['live',false,false]] as const){
  const s=setup();
  s.chat!.call={script:'lk:phone02',member:'T02',status,at:s.day*1440+600,node:0,lines:[],...(waiting?{waitingForLink:true}:{})} as never;
  pulseCasual(s);
  expect(s.chat!.threads.some(t=>t.vars.casual),status+waiting).toBe(want);
 }
});

it('상태 기반 가드: 데뷔 연장·데뷔 후 경과일·공계 이력·팬덤·보류·이탈 멤버를 정확히 거른다',()=>{
 const postRow:CasualRow={
  id:'test_ops',room:'group',lines:[['T01','올렸어요'],['T20','어']],
  era:'post',postDays:[84,280],requiresPublic:true,minFans:100,axis:'ops'
 };
 // 1) 데뷔 연장(day 90이지만 아직 미데뷔) → 발동 불가
 const ext=setup(90);
 expect(casualStateFits(ext,postRow)).toBe(false);
 ext.company.debutDay=100;
 expect(casualStateFits(ext,postRow)).toBe(false);

 // 2) 데뷔 직후(경과일 부족) 및 공계 게시 이력 없음 → 발동 불가
 const post=setup(100);
 post.company.debutDay=84; // 경과 16일 < 84일
 post.group.fandom=200;
 (post as {feed?:{posts:unknown[]}}).feed={posts:[{id:'p1'}]};
 expect(casualStateFits(post,postRow)).toBe(false);

 // 3) 경과일·공계 이력·팬덤 충족 → 통과, 단 공계 없거나 팬덤 부족이면 차단
 post.day=180; // 경과 96일 (84~280 범위)
 expect(casualStateFits(post,postRow)).toBe(true);
 post.group.fandom=50;
 expect(casualStateFits(post,postRow)).toBe(false);
 post.group.fandom=200;
 (post as {feed?:{posts:unknown[]}}).feed={posts:[]};
 expect(casualStateFits(post,postRow)).toBe(false);

 // 4) 이탈 멤버가 화자에 포함되면 차단
 (post as {feed?:{posts:unknown[]}}).feed={posts:[{id:'p1'}]};
 post.members=post.members.filter(m=>m.id!=='T20');
 expect(casualStateFits(post,postRow)).toBe(false);

 // 5) hold · merge_candidate 상태는 무조건 차단
 const alive=setup(180);
 alive.company.debutDay=84;
 alive.group.fandom=200;
 (alive as {feed?:{posts:unknown[]}}).feed={posts:[{id:'p1'}]};
 expect(casualStateFits(alive,{...postRow,status:'hold'})).toBe(false);
 expect(casualStateFits(alive,{...postRow,status:'merge_candidate'})).toBe(false);
});
