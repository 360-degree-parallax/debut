// 「연습 중에도 LINK가 정한 시각에 온다」(사용자 2026-12-27). 하루는 지금처럼 한 번에 끝내고, 온 시각 · 대기 · 답의 효과만 확인한다.
import {afterAll,beforeEach,describe,expect,it} from 'vitest';
import days from '../data/event-days.json';
import {act,newStoryGame,R} from '../src/game';
import {arrived,ensureChat,replyChat,threadOptions,type ChatThread} from '../src/core/chat';
import {queued,syncContacts} from '../src/core/contact-queue';
import {deliverEvents,type Place} from '../src/core/event-run';
import {liveAct,liveLinks,markRang,rang} from '../src/core/live-link';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {deserialize,serialize} from '../src/core/save';
import {DB,type Cmd,type EventDef} from '../src/core/stat';
import {tutPick} from '../src/core/tutscene';
import {liveParts} from '../src/ui/practice-live';
import type {GameState} from '../src/core/model';

const table=days.scenes as Record<string,Place>,was=structuredClone(DB),wasTable=structuredClone(table);
const put=(to:object,from:object)=>{for(const k of Object.keys(to))delete (to as Record<string,unknown>)[k];Object.assign(to,from)};
beforeEach(()=>{put(DB.events,{});put(DB.marks,{});put(table,{})});
afterAll(()=>{put(DB.events,was.events);put(DB.marks,was.marks);put(table,wasTable)});

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat?.call)act.chat.decline(s);
};
/** 2주차 뒤의 평일 아침. 확정만 하고 아직 시작 전 */
function morning(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=35;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={personal:[],free:true} as never;
  for(const m of s.members)m.state.stamina=90;
  ensureHand(s,R);quiet(s);
  const r=assignBlock(s,draft(s,R),R,0,'duo');expect(r.error).toBe('');s.studio=r.next;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  ensureChat(s).threads=[]; // 여기서는 시험이 넣은 연락만 본다
  return s;
}
const redraw=(s:GameState)=>{deliverEvents(s,R);syncContacts(s)};
/** 화면의 「하루 시작」처럼: 하루를 끝까지 돌리고 한 번 다시 그림 */
function run(s:GameState){
  for(let i=0;i<10&&s.phase!=='night';i++){quiet(s);act.week.run(s)}
  expect(s.phase).toBe('night');
  ensureChat(s).threads=s.chat!.threads.filter(t=>t.tpl.startsWith('ev:'));
  redraw(s);
  return Math.max(...liveParts(s).map(p=>p.end));
}
const ask:Cmd={c:'ask',opts:[{id:'y',label:'그래요',fx:[{stat:'chemi',who:'T01',op:'+',a:5}]}]};
const link=(who:string,text:string):EventDef=>({title:text,kind:'LINK',who:[who],cmds:[{c:'say',who,text},ask]});
function place(id:string,who:string,time:string,order:number){
  DB.events[id]=link(who,id);table[id]={day:35,spot:'start',time,title:id,order};
}
const hm=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3));
const at=(t:string)=>35*1440+hm(t);
const ev=(s:GameState,id:string)=>s.chat!.threads.find(t=>t.tpl==='ev:'+id)!;
const rooms=(s:GameState,clock:string,end:number)=>liveLinks(s,R,hm(clock),end).map(l=>l.room+' '+l.text);

describe('툴로 배치한 LINK',()=>{
  it('정한 시각에 오고, 밤 시각은 밤에 남는다',()=>{
    place('e.a','T01','10:30',10);place('e.n','T02','19:00',20);
    const s=morning(),end=run(s);
    expect(ev(s,'e.a').at).toBe(at('10:30'));
    expect(ev(s,'e.n').at).toBe(at('19:00'));
    expect(rooms(s,'10:29',end)).toEqual([]);
    expect(rooms(s,'10:30',end)).toEqual(['T01 e.a']);
    expect(rooms(s,'23:59',end)).toEqual(['T01 e.a']);
  });
  it('같은 방은 답해야 다음이 오고, 다른 방은 함께 온다. 답한 뒤 정한 시각이 남았으면 그 시각',()=>{
    place('e.a','T01','09:00',10);place('e.b','T01','11:00',20);place('e.c','T02','09:00',30);
    const s=morning(),end=run(s);
    expect(ev(s,'e.b')).toBeUndefined();
    expect(rooms(s,'09:00',end)).toEqual(['T01 e.a','T02 e.c']);
    expect(rooms(s,'11:59',end)).toEqual(['T01 e.a','T02 e.c']);
    liveAct(s,R,hm('09:20'),()=>{expect(replyChat(s,ev(s,'e.a').id,'y',R)).toBe(true)});
    redraw(s);
    expect(ev(s,'e.a').lines.slice(1).every(l=>l.at>=at('09:20')&&l.at<at('09:30'))).toBe(true);
    expect(ev(s,'e.b').at).toBe(at('11:00'));
    expect(rooms(s,'10:59',end)).toEqual(['T02 e.c']);
    expect(rooms(s,'11:00',end)).toEqual(['T02 e.c','T01 e.b']);
    expect([s.phase,s.minute]).toEqual(['night',end]);
  });
  it('정한 시각이 지난 뒤에 답하면 답한 시각에 바로 온다',()=>{
    place('e.a','T01','09:00',10);place('e.b','T01','09:30',20);
    const s=morning(),end=run(s);
    liveAct(s,R,hm('10:40'),()=>{replyChat(s,ev(s,'e.a').id,'y',R)});
    redraw(s);
    expect(ev(s,'e.b').at).toBe(at('10:40'));
    expect(ev(s,'e.b').lines[0]!.at).toBeGreaterThanOrEqual(ev(s,'e.a').lines.at(-1)!.at);
    expect(rooms(s,'10:40',end)).toEqual(['T01 e.b']);
  });
  it('연습 중 답은 한 번만 들어가고 그날 연습 결과는 그대로다',()=>{
    place('e.a','T01','09:00',10);
    const s=morning();run(s);
    const receipts=structuredClone(s.studio!.receipts),results=structuredClone(s.results),skills=s.members.map(m=>({...m.skills})),chemi=s.rel.mgr['T01']!.chemi;
    const answer=()=>liveAct(s,R,hm('09:30'),()=>{replyChat(s,ev(s,'e.a').id,'y',R)});
    answer();redraw(s);
    const once=s.rel.mgr['T01']!.chemi;
    expect(once).toBeGreaterThan(chemi);
    answer();redraw(s);
    expect(s.rel.mgr['T01']!.chemi).toBe(once);
    expect(ev(s,'e.a').chosen).toEqual(['y']);
    expect([s.studio!.receipts,s.results,s.members.map(m=>({...m.skills}))]).toEqual([receipts,results,skills]);
  });
  it('저장했다 열어도 · 건너뛰어 다시 그려도 연락은 한 번이고, 띄운 알림은 다시 띄우지 않는다',()=>{
    place('e.a','T01','09:00',10);
    let s=morning();const end=run(s);
    markRang(s,liveLinks(s,R,hm('09:00'),end)[0]!.key);
    s=deserialize(serialize(s));redraw(s);redraw(s);
    expect(s.chat!.threads.filter(t=>t.tpl==='ev:e.a')).toHaveLength(1);
    const [l]=liveLinks(s,R,hm('12:00'),end);
    expect(rang(s,l!.key)).toBe(true);
    expect(arrived(s,ev(s,'e.a'))).toBe(true); // 안 눌렀으면 끝난 뒤 LINK에서 답한다
    // 새 칸이 없는 옛 저장
    delete s.chat!.live;
    expect(rang(deserialize(serialize(s)),l!.key)).toBe(false);
  });
});

describe('원래 게임의 LINK',()=>{
  const row=(id:string,room:string,time:string,wait=false):ChatThread=>({id,tpl:'x',room,at:at(time),kind:'member',members:[room],
    lines:[{at:at(time),from:room,text:id}],turn:wait?0:-1,status:wait?'wait':'read',read:false,chosen:[],vars:{상대:'표승재'}});
  const real=(id:string,room:string,time:string):ChatThread=>({...row(id,room,time,true),tpl:'pr_combi_duet'});
  function night(threads:ChatThread[]){
    const s=morning(),end=run(s);
    s.incidents=[];s.inbox=[];s.hand=null;s.post=undefined;
    ensureChat(s).threads=threads;delete s.chat!.delivery;syncContacts(s);
    return {s,end};
  }
  it('이미 정해진 시각 그대로 연습 중에 오고, 하루 전에 와 있던 것과 연습 뒤의 것은 알리지 않는다',()=>{
    const {s,end}=night([row('아침','T01','08:00'),row('낮','T02','09:14'),row('밤','T03','22:30')]);
    expect(s.chat!.threads.map(t=>t.at)).toEqual([at('08:00'),at('09:14'),at('22:30')]);
    expect(rooms(s,'23:59',end)).toEqual(['T02 낮']);
  });
  it('답할 것은 지금처럼 하나씩이고, 차례가 된 것은 시각이 당겨지거나 밀리지 않는다',()=>{
    const {s,end}=night([real('첫','T01','09:00'),real('둘','T02','09:30')]);
    const [a,b]=s.chat!.threads as [ChatThread,ChatThread];
    expect([a.at,queued(s,'link:'+b.id)]).toEqual([at('09:00'),true]);
    expect(liveLinks(s,R,hm('11:00'),end).map(l=>l.key)).toEqual(['첫']);
    liveAct(s,R,hm('10:10'),()=>{expect(replyChat(s,'첫',threadOptions(s,a)[0]!.id,R)).toBe(true)});
    syncContacts(s);
    // 다음 것은 답한 뒤에 온다
    expect(queued(s,'link:'+b.id)).toBe(false);
    expect(b.at).toBeGreaterThanOrEqual(at('10:10'));
    expect(b.at).toBeLessThan(at('10:20'));
  });
  it('하루를 한 번에 끝낸 날이 아니면 예전처럼 지금 시각으로 옮긴다',()=>{
    const s=morning();s.phase='night';s.minute=720;s.incidents=[];s.inbox=[];s.hand=null;s.post=undefined;
    ensureChat(s).threads=[real('첫','T01','09:00')];syncContacts(s);
    expect(s.chat!.threads[0]!.at).toBe(at('12:00'));
  });
});

it('쉬는 날은 라이브가 없고 연락은 지금처럼 지금 시각으로 LINK에 있다',()=>{
  place('e.a','T01','09:00',10);
  const s=morning();s.phase='night';s.minute=720; // 시작한 일정이 없는 날
  s.incidents=[];
  redraw(s);
  expect(liveParts(s)).toEqual([]);
  expect(ev(s,'e.a').at).toBe(at('12:00'));
  expect(arrived(s,ev(s,'e.a'))).toBe(true);
});
