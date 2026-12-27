import { pinPlan } from './pin-plan';
import {contactScene} from '../src/core/tutorial-b';
import {deliverStory,answerTaegun,taegunOptions} from '../src/core/story-channels';
import {postRows} from '../src/core/post';
import {scoopList} from '../src/core/scoop';
import {expect,it} from 'vitest';
import {act,enterMain,F,newStoryGame,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {tutPick,tutView,tutScene,editIntro,takeDohaStory,tutFirst} from '../src/core/tutscene';
import {weeklyScenes,weekLabel} from '../src/core/weekly-prologue';
import {needsChoice} from '../src/core/week-auto';
import {ensureChat} from '../src/core/chat';
import {saturday,startLunch,voteLunch,lunchThread} from '../src/core/day6';
import {ticketNarration,answerTicket,deliverTicket,openTicket,ticketThread} from '../src/core/day7';
import {skipDay} from '../src/core/weekend';
import {serialize,deserialize} from '../src/core/save';
import {sceneHeader} from '../src/ui/script-log';
pinPlan();

function main(){
 const s=newStoryGame(12345);
 act.tut.nameManager(s,'한결');act.tut.gender(s,'m');
 act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.t4.done(s,false);
 enterMain(s);act.nameGroup(s,'여름소년');ensureChat(s);
 return s;
}

it('첫 주에 후속 원고·첫 인사·점심·정기권이 새지 않는다',()=>{
 const s=main();
 expect(tutView(s,R,tutScene('d1.meet')!).chapter).toContain('WEEK 01');
 for(let i=1;i<7;i++){
  s.day=i;
  for(const phase of ['morning','night'] as const){
   s.phase=phase;
   expect(tutPick(s,R,phase)).toBeNull();
   editIntro(s,'profile');startLunch(s);deliverTicket(s);
  }
 }
 expect(s.firstWeek08?.draft).toBeUndefined();
 expect(lunchThread(s)).toBeUndefined();expect(ticketThread(s)).toBeUndefined();
});
it.each(['team','history','later'])('본편 49일 회차·선택·저장 복귀 · %s',path=>{
 let s=main();
 const log:string[]=[];
 const a=path==='team';
 const selections:Record<string,string>={'d2.junhee':a?'time':'front','d1.greet':a?'A':'B','d3.files':a?'1':'2','d6.doha':path==='history'?'ask':'later','d6.pick':path,'w04.open':a?'T01':'T03'};
 for(let day=1;day<49;day++){
  s.day=day;
  for(const phase of ['morning','night'] as const){
   s.phase=phase;
   deliverStory(s,R);
   if(day===40&&phase==='morning'){
    const clip=s.chat?.threads.find(t=>t.id==='intro:clip');
    expect(!!clip).toBe(a);
   }
   for(let i=0;i<20;i++){
    const v=tutPick(s,R,phase);
    if(!v)break;
    expect(log).not.toContain(v.id);
    expect(sceneHeader('DAY '+(day+1),v.chapter)[0],v.id).toBe(weekLabel(1+Math.floor(day/7)));
    if(day%7<5)expect(needsChoice(s,R)).toBeTruthy();
    log.push(v.id);
    if(v.choice){
     const opt=selections[v.id]??v.choice.options[0]!.id;
     expect(v.choice.options.map(o=>o.id),v.id).toContain(opt);
     expect(act.tut.choose(s,v.id,opt)).toBe(true);
     s=enterMain(deserialize(serialize(s)));
     expect(tutPick(s,R,phase)?.choice?.picked).toBe(opt);
    }
    if(v.id==='d1.greet')expect(v.lines.some(l=>l.text==='원래대로 했어요.')).toBe(true);
    if(v.id==='d7.exit')expect(v.after.some(l=>l.text.includes('지난달 것도'))).toBe(true);
    expect(act.tut.done(s,v.id),v.id).toBe(true);
   }
   expect(tutPick(s,R,phase)).toBeNull();
   if(day===40&&phase==='morning'){
    startLunch(s);expect(voteLunch(s,saturday.options[Number(a)]!.id)).toBe(true);
    expect(lunchThread(s)?.chosen.length).toBe(1);
   }
   if(day===48&&phase==='morning'){
    expect(ticketThread(s)).toBeUndefined();
    expect(skipDay(s,R,day)).toBe(true);
    expect(ticketThread(s)?.lines[0]?.text).toContain('다음 주에도');
    expect(ticketNarration(s).thought).toContain('유리문');
    openTicket(s);s=deserialize(serialize(s));
    expect(answerTicket(s,a?'seat':'check')).toBe(true);
    expect(answerTicket(s,'seat')).toBe(false);
   }
  }
 }
 for(const id of ['d2.office','d2.junhee',a?'d3.time-a':'d3.front','d1.greet','d3.files','d3.night','d4.morning','d4.group','d5.office','d6.visit','d6.pick','d7.exit'])expect(log).toContain(id);
 expect(log).not.toContain('d5.held');
 expect(log).not.toContain('d7.report');
 expect(s.chat?.threads.filter(t=>t.id==='intro:d5.held')).toHaveLength(1);
 expect(postRows(s,R).some(r=>r.msgs.includes('story:report'))).toBe(true);
 expect(scoopList(s).some(a=>a.message.id==='story:debut-photo')).toBe(false);
 // DEC-395: 2~4주차 글은 장면에서 다 읽는다. 누구에게 먼저 연락할지도 장면에서 고른다
 expect(s.inbox.some(m=>m.id==='story:doha')).toBe(false);
 expect(log).toContain(a?'d4.first-T01':'d4.first-T03');
 expect(s.chat?.threads.filter(t=>t.id==='intro:w04.group')).toHaveLength(1);
 expect(s.chat?.threads.some(t=>t.id==='intro:w02.link')).toBe(true);
 expect(log).toContain('d2.doha');expect(log).not.toContain('b.drama'); // 첫날 거짓말은 d2.doha 앞에 붙여 누구나 읽는다
 s.day=49;expect(weeklyScenes(s,'morning')).toEqual([]);
});

it.each(['yes','no'])('첫 출근 이름과 연습 선택 %s를 작명 전후 복원한다', answer=>{
 let s=newStoryGame(12345);
 act.tut.gender(s,'f');
 act.tut.choose(s,'d1.pro-b','nerve');
 expect(act.tut.finishPrologue(s)).toBe(true);
 beginTutorialB(s,F);
 const view=(id:string)=>tutView(s,R,tutScene(id)!);
 expect(view('d1.call').lines.at(-1)?.text).toContain('성함');
 expect(act.tut.nameManager(s,'한결')).toBeNull();
 expect(view('d1.call-b').lines[0]?.text).toContain('한결');
 act.t4.next(s);
 act.tut.done(s,'d1.meet');
 expect(s.opening?.t4?.intro).toBe('done');
 // DEC-393 전에 이름 화면에서 멈춘 저장(새 판은 월요일 오후에 짓는다, week1-goals.test.ts)
 s.opening!.t4!.intro='name'; delete s.opening!.t4!.flags!['w1.day'];
 s=enterMain(deserialize(serialize(s)));
 expect(s.opening?.t4?.intro).toBe('name');
 expect(view('d1.name').lines.at(-1)?.text).toContain('와이파이');
 expect(act.t4.nameGroup(s,'여름소년')).toBeNull();
 s=enterMain(deserialize(serialize(s)));
 expect(view('d1.named').lines[0]?.text).toContain('여름소년');
 expect(s.opening?.t4?.intro).toBe('name');
 // DEC-391 전에 이름을 짓고 첫 연습 앞에 있던 저장(새 판의 순서는 week1-day.test.ts)
 s.opening!.t4!.flags!['s:d1.named']='1';s.opening!.t4!.intro='greet';
 s=enterMain(deserialize(serialize(s)));
 expect(s.opening?.t4?.intro).toBe('greet');
 act.tut.choose(s,'d1.first-practice',answer);
 s=enterMain(deserialize(serialize(s)));
 expect(view('d1.first-practice').choice?.picked).toBe(answer);
 expect(s.firstWeek08?.practiceAnswer).toBe(answer);
 expect(view('d1.first-practice').lines.length).toBeLessThan(32);
 act.tut.done(s,'d1.first-practice');
 expect(s.inbox.find(m=>m.id==='story:tripod')?.text).toContain('삼각대');
 expect(s.inbox.find(m=>m.id==='story:junhee')?.text).toContain(answer==='yes'?'한 번만 더요':'음악이 다시 시작됐다');
 expect(view('d1.night').lines[0]?.text).toContain('휴대폰');
 act.tut.done(s,'d1.night');
 expect(s.opening?.t4?.intro).toBe('done');
 enterMain(s);
 expect(s.firstWeek08?.free).toBe(true);
 expect(s.manager.name).toBe('한결');
});

it.each(['yes','no'] as const)('두 번째 월요일 인수인계와 첫 연습 회수 %s',answer=>{
 const s=main();
 act.tut.choose(s,'d1.first-practice',answer);
 act.tut.done(s,'d1.first-practice');
 s.phase='night';
 expect(tutPick(s,R,'night')).toBeNull();
 s.day=7;s.phase='morning';
 const log:string[]=[];
 // 월요일 아침은 출근 이야기만. 연습 이야기 넷은 월 · 화 · 수 · 목의 연습 앞뒤(라이브가 없으면 밤, DEC-395)
 for(const [day,ids,slot] of [[7,['d1.leave','d1.dm','d1.group','d2.morning','d2.office'],'morning'],[7,['w2.brow'],'night'],[8,['d3.none'],'morning'],[8,['w02.lesson'],'night'],[9,['w02.lyrics'],'night'],[10,['w02.monitor'],'night']] as const){
  s.day=day;s.phase=slot;
  for(const id of ids){
   const v=tutPick(s,R,slot)!;
   expect(v.id).toBe(id);
   expect(contactScene(s)).toBe(id==='d1.dm'||id==='d1.group'); // LINK 탭 안에서 읽는 두 대화(DEC-354)
   expect(v.chapter).toContain('WEEK 02');
   log.push(...v.lines.map(l=>l.text));
   if(v.choice)act.tut.choose(s,id,'heart');
   expect(act.tut.done(s,id)).toBe(true);
  }
  if(slot==='morning')expect(tutPick(s,R,'morning')).toBeNull();
 }
 expect(log).toContain(answer==='yes'?'열일곱 개를?':'저 어제 집에서 오른발로도 해 봤거든요.');
 expect(log).toContain(answer==='yes'?'저는 세 개면 돼요.':'저 그 바로 뒤에 나오거든요.');
 expect(log).toContain('잘 나온 데 적어 놓는 거요.');
 s.phase='night';
 const office=tutPick(s,R,'night')!;
 expect(office.id).toBe('w02.office');
 // 단톡은 이야기 화면으로 뜨지 않고 LINK에 안 읽은 톡으로 온다(DEC-355)
 expect(office.end).toEqual({go:'group',label:'LINK 열기'});
 expect(act.tut.done(s,'w02.office')).toBe(true);
 expect(tutPick(s,R,'night')).toBeNull();
 const talk=s.chat!.threads.filter(t=>t.id==='intro:w02.link');
 expect(talk).toHaveLength(1);
 expect(talk[0]).toMatchObject({room:'group',read:false});
 expect(talk[0]!.lines.at(-1)!.text).toContain('진짜 일어나기');
});

it('자동 진행으로 월요일을 넘겨도 촬영 전에 태건에게 답할 수 있다',()=>{
 const s=main();s.day=56;s.phase='morning';deliverStory(s,R);
 expect(needsChoice(s,R)).not.toBe('scene');
 s.phase='night';deliverStory(s,R);
 s.day=57;s.phase='morning';
 expect(answerTaegun(s,R,'B')).toBe(true);
 expect(s.chat?.threads.filter(t=>t.id==='intro:w09.answer')).toHaveLength(1);
});
it.each(['A','B'])('WEEK 08~10 본문·분기 저장·야간 LINK 한 번씩 %s',option=>{
 let s=main();
 for(const [day,key] of [[49,'w08'],[56,'w09'],[63,'w10']] as const){
  s.day=day;s.phase='morning';
  deliverStory(s,R);
  if(key==='w09'){
   expect(tutPick(s,R,'morning')).toBeNull();
   expect(taegunOptions(s,R)).toHaveLength(2);
   expect(answerTaegun(s,R,option)).toBe(true);
   s=enterMain(deserialize(serialize(s)));
   expect(answerTaegun(s,R,option)).toBe(false);
   expect(s.opening!.t4!.flags!['c:w09.reply']).toBe(option);
  }else{
  expect(needsChoice(s,R)).toBe('scene');
  // DEC-395: 8주 월요일은 월급(아침) → 노크 · 연습 구경(점심, 라이브가 없으면 밤)
  const slot=key==='w08'?'night':'morning';
  if(key==='w08'){expect(tutPick(s,R,'morning')?.id).toBe('w8.pay');expect(act.tut.done(s,'w8.pay')).toBe(true);expect(tutPick(s,R,'morning')).toBeNull();s.phase='night';deliverStory(s,R);}
  const v=tutPick(s,R,slot)!;
  expect(v.id).toBe(key);
  expect(v.lines.length).toBeLessThan(45);
  expect(act.tut.done(s,key)).toBe(false);
  expect(act.tut.choose(s,key,option)).toBe(true);
  s=enterMain(deserialize(serialize(s)));
  expect(tutPick(s,R,slot)?.choice?.picked).toBe(option);
  expect(act.tut.done(s,key)).toBe(true);
  if(key==='w08'){
   deliverStory(s,R);expect(s.chat?.threads.some(t=>t.id==='intro:w08.link')).toBe(false);
   expect(tutPick(s,R,slot)?.id).toBe('w8.again');expect(act.tut.done(s,'w8.again')).toBe(true);
  }
  expect(tutPick(s,R,slot)).toBeNull();
  }
  s.phase='night';
  deliverStory(s,R);
  s=enterMain(deserialize(serialize(s)));
  expect(needsChoice(s,R)).not.toBe('scene');
  expect(s.chat?.threads.find(t=>t.id==='intro:'+key+'.link')?.read).toBe(false);
  expect(act.tut.done(s,key+'.link')).toBe(false);
  expect(s.chat?.threads.filter(t=>t.id==='intro:'+key+'.link')).toHaveLength(1);
  expect(tutPick(s,R,'night')).toBeNull();
 }
});

for(const greet of ['A','B'])for(const solo of ['1','2'])it('WEEK 03 촬영·개인 영상·LINK '+greet+solo,()=>{
 let s=main();s.phase='night';
 for(const [id,opt,day] of [['d1.greet',greet,14],['w3.files','',15],['d3.files',solo,16]] as const){
   s.day=day;
   if(!opt){expect(tutPick(s,R,'night')?.id).toBe(id);expect(act.tut.done(s,id)).toBe(true);continue;}
   expect(tutPick(s,R,'night')?.id).toBe(id);
   expect(act.tut.choose(s,id,opt)).toBe(true);
   s=enterMain(deserialize(serialize(s)));
   const v=tutPick(s,R,'night')!;
   const path=v.choice!.options.find(o=>o.id===opt)!;
   const text=[...v.lines,...path.lines,...v.after].map(l=>l.text).join(' ');
   if(id==='d1.greet'){
     expect(text.includes('이거 네 폰이잖아.')).toBe(greet==='B');
     expect(text.includes('아깝게.')).toBe(greet==='A');
     expect(text).toContain('원래대로 했어요.');
   }else{
     expect(text.includes('그날 매니저님이 눌러')).toBe(greet==='B');
     expect(text.includes('세 번째 볼 때까지도')).toBe(solo==='1');
     expect(text.includes('딱 육 초짜리')).toBe(solo==='2');
   }
   expect(act.tut.done(s,id)).toBe(true);
 }
 s.day=17;
 const retake=tutPick(s,R,'night')!;
 expect(retake.id).toBe('w3.retake');
 expect(retake.lines.map(l=>l.text)).toEqual(expect.arrayContaining(['어느 부분 필요하세요?','그때 매니저님 보고 웃은 거 맞아요.']));
 expect(act.tut.done(s,retake.id)).toBe(true);
 const v=tutPick(s,R,'night')!;
 expect(v.id).toBe('d3.night');
 expect(v.lines.some(l=>l.text==='어우, 잘한다.')).toBe(true);
 expect(v.lines.at(-1)?.text.split('\n')).toEqual(['남도하','안준희','진태건','표승재'].map(name=>'여름소년_'+name+'.mp4'));
 expect(act.tut.done(s,v.id)).toBe(true);
 expect(s.inbox.some(m=>/^story:(footage|retake|review)$/.test(m.id))).toBe(false);
 const chat=ensureChat(deserialize(serialize(s))).threads.find(t=>t.id==='intro:w03:T01')!;
 expect(chat.lines.at(-1)?.text).toBe('전 이게 더 좋은데요');
 expect(chat.lines.some(l=>l.text==='어우, 잘한다.')).toBe(false);
});

it('5주차 사진 고르기는 이전 게시 여부에 맞는 도입 한 줄만 보여 준다',()=>{
 const s=main();s.day=32;
 const opening=()=>tutView(s,R,tutScene('d5.office')!).lines.slice(0,2).map(l=>l.text);
 for(const [day,start] of [[null,'공식 계정에 처음'],[30,'사진을 한 장']] as const){
   s.feed!.officialDay=day;
   expect(opening()).toEqual([expect.stringMatching('^'+start),expect.stringContaining('자기 얼굴만')]);
 }
});
