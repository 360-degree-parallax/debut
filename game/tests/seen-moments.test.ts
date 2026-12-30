import { note } from '../src/core/story-mark';
import {untilContact} from './contact-turn';
// DEC-341 직접 본 장면 · LINK 방문 약속: 같은 판에서 약속 이행 · 다른 방 · 회사 일정 · 읽지 않음을 견주고, 두 번째는 이어지고 세 번째는 없는지 본다.
import {describe,expect,it,vi} from 'vitest';
import * as followup from '../src/core/followup';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {answerCheckIn,draft,pendingCheckIn} from '../src/core/studio';
import type {Job} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {deserialize,serialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';
import {threadOptions} from '../src/core/chat';
import {pendingLife} from '../src/core/life-night';
import {confirmMorning,setPair,visitRooms,type Visit} from '../src/core/morning-detail';
import {morningPromise,sceneWith,seenNight} from '../src/core/seen-night';
import {freshSeen,isSeenThread,nameVars,promiseDay,SEEN,seenView,TEAM,type SLine} from '../src/core/seen';
import {render} from '../src/text/josa';
import type {Focus} from '../src/core/week-blocks';
import type {GameState} from '../src/core/model';

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open'); // 무작위 사건은 따로 시험함
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
/** 그날 두 방: 준희의 짝과 두 방의 종목을 정해 둔다 */
function rooms(s:GameState,day:number,mate:string,mine:Focus,theirs:Focus='rap'){
  if(day===s.day)s.studio=draft(s,R);
  const w=s.studio!,rest=TEAM.filter(x=>x!=='T20'&&x!==mate),pair:Record<string,string>={T20:mate,[mate]:'T20',[rest[0]!]:rest[1]!,[rest[1]!]:rest[0]!};
  const fix=(j:Job)=>{for(const x of [j,...(j.alongside??[])] as Job[]){const id=x.members[0]!;x.approach=id==='T20'||id===mate?mine:theirs;if(x.duoSync)x.duoSync={...x.duoSync,with:pair[id]!}}};
  for(const j of [w.calendar[day%7],w.afternoons?.[day%7],...(day===s.day?w.jobs:[])])if(j)fix(j);
}
function week(monday:number,acts=['duo','duo','duo','duo']){
  const s=newStoryGame(4);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=monday;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  ensureHand(s,R);quiet(s);
  let w=draft(s,R);
  acts.forEach((id,b)=>{const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  for(let d=monday;d<monday+4;d++)if(acts[d-monday]==='duo')rooms(s,d,'T02','rap');
  return s;
}
/** 밤까지. 그날의 장면은 열어 둔 채로 돌려준다 */
function night(s:GameState,who?:string){
  if(who){const i=visitRooms(s,draft(s,R),R).findIndex(r=>r.ids.includes(who));expect(i).toBeGreaterThanOrEqual(0);expect(confirmMorning(s,R,i)).toBe('')}
  // 방문 약속 자체를 검사할 때 무작위 연습 결과 톡이 하루 한 통의 자리를 먼저 쓰지 않도록 한다.
  const draw=vi.spyOn(followup,'followDraw').mockReturnValue([]);
  try{
  for(let i=0;i<9&&s.phase!=='night';i++){quiet(s);if(pendingCheckIn(s))answerCheckIn(s,R,false);act.week.run(s)}
  expect(s.phase).toBe('night');
  act.chat.pulse(s);
  }finally{draw.mockRestore()}
  untilContact(s,s.chat?.threads.find(t=>isSeenThread(t)&&t.status==='wait')?.id);
}
function morning(s:GameState){const d=s.day;for(let i=0;i<6&&s.day===d;i++){quiet(s);clearScene(s);act.endDay(s)}expect([s.day,s.phase]).toEqual([d+1,'morning']);quiet(s)}
const clearScene=(s:GameState,pick=0)=>{if(!seenView(s))return;if(!seenView(s)!.done)expect(act.life.seenPick(s,pick)).toBe(true);expect(act.life.seenClose(s)).toBe(true)};
const link=(s:GameState,key:string)=>s.chat!.threads.find(t=>t.life==='seen:'+key);
const reply=(s:GameState,key:string,i:number)=>{const t=link(s,key)!;return act.chat.reply(s,t.id,'seen'+i)};
/** 월요일 밤에 약속한 판. 화요일 아침부터 */
function promised(){
  const s=week(14);rooms(s,15,'T02','vocal');night(s,'T01');clearScene(s);
  expect(link(s,'offer')?.status).toBe('wait');
  expect(reply(s,'offer',0)).toBe(true);
  expect([s.seen!.promise!.day,s.seen!.promise!.state,promiseDay(s)]).toEqual([15,'set',1]);
  return s;
}
/** 장면이 바꾸면 안 되는 값 */
const numbers=(s:GameState)=>JSON.stringify([s.members.map(m=>[m.skills,m.state]),s.rel,s.group,s.company.balance,s.manager.xp,(s as {rng?:unknown}).rng]);

describe('방문 약속',()=>{
  it('지킴: 약속한 방에 가서 보컬을 하면 그 장면이 나오고 한 번만 인정된다',()=>{
    const s=promised();morning(s);rooms(s,15,'T02','vocal');
    expect(morningPromise(s,R)).toEqual({room:visitRooms(s,draft(s,R),R).findIndex(r=>r.ids.includes('T20'))});
    night(s,'T20');
    expect(s.seen!.promise!.state).toBe('kept');
    expect(pendingLife(s)).toMatchObject({kind:'seen',member:'T20',step:'start',with:'T02'});
    act.chat.pulse(s);seenNight(s,R);
    expect(s.seen!.days.filter(d=>d===15)).toHaveLength(1);
    const v=seenView(s)!;
    expect(v.lines[0]!.text).toContain('진태건 쪽을');
    expect(v.lines[2]!.text).toContain('태건이 보더라');
    expect(v.choices[1]!.label).toBe('태건아, 방금 그다음부터 둘이 해 볼래?');
    expect(act.life.seenClose(s)).toBe(false); // 답을 고르기 전에는 닫히지 않음
    const expected=structuredClone(s);
    note(expected,R,'SEEN/T20-start','1');
    clearScene(s,1);
    expect(numbers(s)).toBe(numbers(expected));
    expect(s.seen!.shots.at(-1)).toMatchObject({key:'t20.look',day:15,ids:expect.arrayContaining(['T02','T20'])});
    expect(link(s,'other')).toBeUndefined();
    expect(seenView(s)).toBeNull();
  });
  it('다른 방: 아침에 미리 알려 주고, 밤 LINK의 두 답이 다음 만남을 다르게 연다',()=>{
    for(const [i,step] of [[0,'start'],[1,'next']] as const){
      const s=promised();morning(s);rooms(s,15,'T02','vocal');
      night(s,'T01');
      expect([s.seen!.promise!.state,link(s,'other')?.status]).toEqual(['other','wait']);
      expect(s.seen!.shots.some(x=>x.member==='T20')).toBe(false);
      expect(reply(s,'other',i)).toBe(true);
      if(i)expect(link(s,'other')!.lines.at(-1)!.text).toBe('제가 끝내자마자 태건이 형이 바로 들어와요');
      morning(s);s.seen!.days=[];rooms(s,16,'T02','vocal');night(s,'T20');
      expect(pendingLife(s)).toMatchObject({kind:'seen',member:'T20',step});
      expect(link(s,'offer')!.at).toBeLessThan(15*1440); // 두 번째 약속은 없음
      expect(s.seen!.promise!.day).toBe(15);
    }
  });
  it('종목이 다르면 「보컬로 바꾸고 만나기」, 그대로 가면 지킨 것이 아니다',()=>{
    const a=promised();morning(a);rooms(a,15,'T02','dance');
    const b=structuredClone(a),p=morningPromise(a,R)!;
    expect(p.change).toBe(true);
    night(a,'T20');
    expect(a.seen!.promise!.state).toBe('other');
    expect(setPair(b,R,visitRooms(b,draft(b,R),R)[p.room!]!.ids,'vocal')).toBe('');
    night(b,'T20');
    expect(b.seen!.promise!.state).toBe('kept');
  });
  it('회사 일정: 같은 주에 한 번만 옮기고, 자리가 없으면 파일로 받는다. 어긴 것으로 치지 않는다',()=>{
    const take=(s:GameState)=>{for(const j of s.studio!.jobs)j.company={label:'회사 일정',time:'10:00'} as never};
    const s=promised();morning(s);s.studio=draft(s,R);take(s);rooms(s,17,'T03','vocal');
    expect(morningPromise(s,R)?.line).toBe(SEEN.promise.moved);
    s.phase='night';s.visits=s.visits!.filter(v=>v.day!==15);
    seenNight(s,R);
    expect(s.seen!.promise).toMatchObject({day:17,with:'T03',state:'set',moved:true});
    expect(link(s,'outside')).toBeUndefined();
    s.day=17;s.phase='morning';s.studio=draft(s,R);take(s);s.phase='night';s.seen!.judged=16;
    seenNight(s,R);
    expect(s.seen!.promise!.state).toBe('outside');
    expect(link(s,'outside')?.lines[0]!.text).toBe(SEEN.links['outside']!.lines[0]);
    expect(link(s,'other')).toBeUndefined();
  });
  it('읽지 않으면 약속도 사진도 생기지 않고, 다음 날부터는 지금 맡기는 답만 남는다',()=>{
    const s=week(14);rooms(s,15,'T02','vocal');night(s,'T01');clearScene(s);
    const t=link(s,'offer')!;
    expect(threadOptions(s,t).map(o=>o.id).slice(0,2)).toEqual(['seen0','seen1']);
    morning(s);
    expect(s.seen!.promise).toBeUndefined();
    expect(threadOptions(s,t).map(o=>o.id)).not.toContain('seen0');
    s.day=28;seenNight(s,R);
    expect([t.status,threadOptions(s,t)]).toEqual(['done',[]]);
    expect(s.seen!.promise).toBeUndefined();
  });
  it('네가 고른 것을 보내 달라고 하면 약속이 없고 내일 그 장면도 나오지 않는다',()=>{
    const s=week(14);rooms(s,15,'T02','vocal');night(s,'T01');clearScene(s);
    expect(reply(s,'offer',1)).toBe(true);
    expect(s.seen!.promise).toBeUndefined();
    morning(s);rooms(s,15,'T02','vocal');
    expect(morningPromise(s,R)).toBeNull();
    night(s,'T20');
    expect(s.seen!.stories.T20?.day).toBeUndefined();
    expect(pendingLife(s)?.kind==='seen'&&seenView(s)!.member==='T20').toBe(false);
  });
});

describe('직접 본 장면',()=>{
  const visit=(x:Partial<Visit>):Visit=>({day:14,half:'day',place:'practice',ids:['T01','T03'],task:'train_solo',focus:'dance',source:'chosen',done:true,...x} as Visit);
  it('실제로 간 곳에서 한 일로만 나온다',()=>{
    expect(sceneWith(visit({}),'T01')).toBe('T03');
    expect(sceneWith(visit({done:undefined}),'T01')).toBe('');
    expect(sceneWith(visit({focus:'rap'}),'T01')).toBe('');
    expect(sceneWith(visit({}),'T02')).toBe('');
    expect(sceneWith(visit({ids:['T02','T20'],focus:'vocal'}),'T20')).toBe('T02');
    expect(sceneWith(visit({ids:['T02','T20'],focus:'dance'}),'T02')).toBe(''); // 한 소절 이야기라 춤 방에는 없음
    expect(sceneWith(visit({ids:[...TEAM],task:'practice_group',source:'usual'}),'T03')).toBe('T01');
    expect(sceneWith(visit({ids:[...TEAM],task:'report',place:'office'}),'T03')).toBe('');
  });
  it('도하의 사진 장면은 연습을 본 날과 촬영을 본 날의 첫 글이 다르다',()=>{
    for(const [step,stories] of [['start',{}],['next',{T03:{day:7,with:'T01',pick:0}}]] as const)for(const [task,place,first] of [['practice_group','practice','연습이 끝'],['train_drill','practice','연습이 끝'],['field_shoot','field','촬영이 끝']] as const){
      const s=week(14);s.phase='night';s.seen={...freshSeen(),stories:structuredClone(stories) as never,night:{member:'T03',step,day:14,with:'T01'}};
      s.visits=[visit({ids:[...TEAM],task,place})];s.visits[0]!.day=14;
      expect(seenView(s)!.lines[0]!.text.startsWith(first)).toBe(true);
    }
  });
  it('두 번째 방문은 고른 답에서 이어지고 세 번째는 다시 나오지 않는다',()=>{
    for(const pick of [0,1]){
      const s=week(14);s.seen=freshSeen();
      for(const id of ['T01','T03','T20'])s.seen.stories[id]={day:7,next:8}; // 진태건만 남김
      const seen:string[]=[];
      for(let d=14;d<18;d++){
        s.seen.days=[];
        night(s,'T02');
        const v=seenView(s);
        if(v)seen.push(`${v.member}:${v.lines.at(-1)!.text}`); // 첫날 밤은 본 이야기가 있어 쉰다
        clearScene(s,pick);
        if(d<17)morning(s);
      }
      const story=SEEN.stories.T02!;
      expect(seen[0]).toContain('십 분만');
      expect(seen[1]).toBe('T02:'+story.next[pick]!.lines.at(-1)![1]);
      expect(seen).toHaveLength(2); // 나흘을 같은 방에 가도
    }
  });
  it('하루 하나 · 한 주 둘을 넘지 않고, 첫 주와 다섯째 주 · 데뷔 뒤에는 없다',()=>{
    const s=week(14,['duo','joint','duo','duo']);
    for(let d=14;d<18;d++){night(s,d===15?undefined:'T01');clearScene(s);if(d<17)morning(s)}
    expect(s.seen!.days.length).toBeLessThanOrEqual(2);
    expect(new Set(s.seen!.days).size).toBe(s.seen!.days.length);
    for(const x of [{day:4},{day:28},{day:14,debut:3}]){
      const g=week(14);g.day=x.day;g.phase='night';if(x.debut)g.company.debutDay=x.debut;
      g.visits=[visit({day:x.day})];
      seenNight(g,R);
      expect(g.seen).toBeUndefined();
    }
  });
  it('저장했다 열어도 그대로이고, 지난 판에는 기록이 없을 뿐 소급하지 않는다',()=>{
    const s=promised(),back=deserialize(serialize(s));
    expect(back.seen).toEqual(s.seen);
    const old=JSON.parse(serialize(week(14)));
    const raw=old.state??old;delete raw.seen;
    expect(deserialize(JSON.stringify({...old,version:34})).seen).toBeUndefined();
  });
});

describe('글',()=>{
  const each=(f:(line:SLine,id:string)=>void)=>{for(const [id,st] of Object.entries(SEEN.stories))for(const p of [st.start,...st.next])for(const l of [...p.lines,...(p.choices??[]).flatMap(c=>c.lines)])f(l,id)};
  it('누가 짝이어도 이름과 조사가 채워진다',()=>{
    const s=week(14);
    for(const id of TEAM){
      const vars=nameVars(s,id);
      each(([,text])=>{for(const t of typeof text==='string'?[text]:Object.values(text))expect(render(t,vars)??'{',t).not.toMatch(/[{}]/)});
      for(const l of [...Object.values(SEEN.links),...Object.values(SEEN.ends)])for(const t of [...l.lines,...l.choices.flatMap(c=>[c.text,...c.reply])])expect(render(t,vars)??'{',t).not.toMatch(/[{}]/);
    }
    expect([nameVars(s,'T02'),nameVars(s,'T03')]).toEqual([{짝:'진태건',부름:'태건이',형:'태건이 형',야:'태건아',부르는이:'태건이 형이'},{짝:'남도하',부름:'도하',형:'도하 형',야:'도하야',부르는이:'도하가'}]);
  });
  it('공개되는 글(PULSE)에 이 일들이 새지 않는다',()=>{
    const s=promised();morning(s);rooms(s,15,'T02','vocal');night(s,'T20');clearScene(s);
    const feed=JSON.stringify(s.feed??{});
    each(([,t])=>{if(typeof t==='string'&&t.length>8)expect(feed).not.toContain(t)});
    expect(feed).not.toMatch(/녹음 두 개|엎어 둔|손 내린 다음/);
    expect(s.chat!.threads.filter(isSeenThread).every(t=>t.room==='T20')).toBe(true);
  });
});
