// 기획 #372 「멤버가 고른 연습」: 끝낸 연습만 근거가 되고, 고른 길은 정말 마친 날에만 뒤가 열린다. 성장 · 비용 · 주간 요청은 손으로 넣은 것과 같다.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock,clearBlock,practiceFocus} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {endDay,completeOrder} from '../src/core/day';
import {serialize,deserialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';
import {confirmMorning,morningOpen,roomsOf,setPair,setSolo} from '../src/core/morning-detail';
import {bundle,timetable} from '../src/core/week-grid';
import {carryLine,choosePractice,keepWeek,morningNote,offerLine,palName,pickOffer,planned,practiceMoment,practiceMonday,practiceNight,recentPractice,recordPractice,targetOf,type PracticeDone,type Preset} from '../src/core/member-practice';
import {weeklyAsks} from '../src/core/raising';
import type {GameState} from '../src/core/model';

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
const done=(day:number,who:string,focus:string,more:Partial<PracticeDone>={}):PracticeDone=>({id:day+who+focus+(more.id??''),day,who,focus:focus as never,way:'solo',...more});
/** 5주차 뒤 어느 월요일 아침. 끝낸 연습 기록만 넣고 제안은 엔진이 고른다 */
function monday(day:number,log:PracticeDone[]){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  ensureHand(s,R);quiet(s);
  s.memberPractice={log,asked:{},last:{}};
  practiceMonday(s,R);
  return s;
}
const JUN=[done(29,'T20','vocal'),done(31,'T20','vocal')];
/** 편성 화면이 하는 일 그대로: 제안의 날에 넣고 고른 것을 남김 */
function put(s:GameState,to:Preset){
  const w=draft(s,R),r=to.way==='pair'?assignBlock(s,w,R,to.block,'duo',undefined,to.plan):assignBlock(s,w,R,to.block,'practice',undefined,undefined,to.foci);
  expect(r.error).toBe('');
  s.studio=r.next;choosePractice(s,r.next,to.block);
}
function fill(s:GameState,acts:Record<number,string>){
  let w=draft(s,R);
  for(const [b,id] of Object.entries(acts)){const r=assignBlock(s,w,R,Number(b),id);expect(r.error,id).toBe('');w=r.next}
  s.studio=w;
}
const confirm=(s:GameState)=>expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
function toNight(s:GameState){for(let i=0;i<10&&s.phase!=='night';i++){quiet(s);act.week.run(s,()=>true,{morning:true})}expect(s.phase).toBe('night')}
function nextMorning(s:GameState){const day=s.day;endDay(s,R,F);quiet(s);expect(s.day).toBe(day+1)}
const thread=(s:GameState)=>(s.chat?.threads??[]).filter(t=>t.tpl.startsWith('practice:'));

describe('월요일에 권할 한 사람',()=>{
  it('같은 종목을 서로 다른 이틀 마친 멤버만. 같은 날 오전 · 오후는 하루다',()=>{
    expect(monday(35,JUN).memberPractice!.offer).toMatchObject({who:'T20',focus:'vocal',basis:[29,31]});
    expect(monday(35,[done(29,'T20','vocal'),done(29,'T20','vocal',{id:'pm'})]).memberPractice!.offer).toBeUndefined();
    expect(monday(35,[done(29,'T20','vocal'),done(31,'T20','dance')]).memberPractice!.offer).toBeUndefined();
  });
  it('14일 경계: 14일 전은 들고 15일 전은 빠진다',()=>{
    expect(monday(35,[done(21,'T20','vocal'),done(31,'T20','vocal')]).memberPractice!.offer?.who).toBe('T20');
    expect(monday(35,[done(20,'T20','vocal'),done(31,'T20','vocal')]).memberPractice!.offer).toBeUndefined();
  });
  it('첫 4주에는 없고, 원고가 없는 종목은 이름만 끼워 넣지 않는다',()=>{
    expect(monday(21,[done(15,'T20','vocal'),done(17,'T20','vocal')]).memberPractice!.offer).toBeUndefined();
    expect(monday(35,[done(29,'T20','dance'),done(31,'T20','dance')]).memberPractice!.offer).toBeUndefined();
  });
  it('2주 연속 같은 사람도, 지난번과 같은 이틀도 아니다. 새 근거가 생기면 다시 나온다',()=>{
    const s=monday(35,JUN);
    s.day=42;s.memberPractice!.log.push(done(38,'T20','vocal'),done(39,'T20','vocal'));
    practiceMonday(s,R);expect(s.memberPractice!.offer).toBeUndefined();
    s.day=49;practiceMonday(s,R);expect(s.memberPractice!.offer).toMatchObject({who:'T20',basis:[38,39]});
    const t=monday(35,[done(33,'T20','vocal'),done(34,'T20','vocal')]);
    t.day=49;t.memberPractice!.log.forEach(x=>{x.day+=2});t.memberPractice!.asked.T20!.basis=[35,36];
    practiceMonday(t,R);expect(t.memberPractice!.offer).toBeUndefined();
  });
  it('여럿이면 주간 요청과 맞는 사람 → 오래 없던 사람 → 팀 순서',()=>{
    const log=[...JUN,done(29,'T02','vocal'),done(31,'T02','vocal')];
    const s=monday(35,log);
    const order=s.members.findIndex(m=>m.id==='T02')<s.members.findIndex(m=>m.id==='T20')?'T02':'T20',other=order==='T02'?'T20':'T02';
    s.memberPractice!.asked={};s.raising={fam:{},...(s.raising as object),asks:undefined} as never;
    expect(pickOffer(s,R)?.who).toBe(order);
    const kind=R.raising.asks.kinds.find(k=>k.who.includes('member')&&k.approaches?.includes('vocal'))!;
    s.raising={fam:{},...(s.raising as object),asks:{start:35,end:42,void:false,last:[],seen:true,list:[{id:'a',who:other,kind:kind.id,need:1,done:0}]}} as never;
    expect(weeklyAsks(s)).toHaveLength(1);
    expect(pickOffer(s,R)?.who).toBe(other);
    // 4주 동안 제안이 없던 사람이 먼저
    s.memberPractice!.asked={[other]:{week:3,basis:[1,2]}};
    expect(pickOffer(s,R)?.who).toBe(order);
  });
  it('답을 기다리는 멤버 부탁이 있으면 새 말을 미루고, 그 부탁은 건드리지 않는다',()=>{
    const s=monday(35,JUN);
    delete s.memberPractice!.offer;s.memberPractice!.asked={};
    s.studio=draft(s,R);s.studio.requests=[{id:'T01',day:33}];
    practiceMonday(s,R);
    expect(s.memberPractice!.offer).toBeUndefined();
    expect(s.studio.requests).toEqual([{id:'T01',day:33}]);
  });
});

describe('편성기로 이어지기',()=>{
  it('두 길 모두 이번 주에 넣을 수 있는 날을 연다. 넣으면 숨고, 비우면 다시 나온다',()=>{
    const s=monday(35,JUN),o=offerLine(s,draft(s,R),R)!;
    expect(Object.keys(o.ways)).toEqual(['solo','pair']);
    expect(o.ways.solo!.foci!.T20).toBe('vocal');
    put(s,o.ways.solo!);
    expect(s.memberPractice!.offer!.choice).toBe('solo');
    expect(offerLine(s,draft(s,R),R)).toBeNull();
    s.studio=clearBlock(s,draft(s,R),R,o.ways.solo!.block).next;
    expect(offerLine(s,draft(s,R),R)?.who).toBe('T20');
  });
  it('이번 주는 그대로 · 뒤로 가기 · 다른 것을 넣기는 약속도 실패도 남기지 않는다',()=>{
    const s=monday(35,JUN);
    keepWeek(s);expect(offerLine(s,draft(s,R),R)).toBeNull();
    fill(s,{0:'joint'});confirm(s);
    expect(s.memberPractice!.last).toEqual({});
    const t=monday(35,JUN);
    fill(t,{0:'joint'});choosePractice(t,t.studio!,0);
    expect(t.memberPractice!.offer!.choice).toBeUndefined();
  });
  it('고른 뒤 비우고 확정하면 고르지 않은 것으로 닫힌다',()=>{
    const s=monday(35,JUN),to=offerLine(s,draft(s,R),R)!.ways.solo!;
    put(s,to);s.studio=clearBlock(s,draft(s,R),R,to.block).next;
    fill(s,{1:'joint'});confirm(s);
    expect(s.memberPractice!.offer!.choice).toBeUndefined();
  });
  it('모든 날이 회사 일정이면 묻지 않는다. 한 날만 비어 있으면 그날을 연다',()=>{
    const s=monday(35,JUN);let w=draft(s,R);
    for(const b of [0,1,2,4]){const r=assignBlock(s,w,R,b,'joint');w=r.next}
    s.studio=w;
    expect(targetOf(s,w,R,{who:'T20',focus:'vocal'},'solo')!.block).toBe(3);
  });
  it('멤버가 팀에 없으면 제안이 사라진다',()=>{
    const s=monday(35,JUN);
    s.members=s.members.filter(m=>m.id!=='T20');
    expect(offerLine(s,draft(s,R),R)).toBeNull();
  });
});

describe('끝낸 날에만 뒤가 열린다',()=>{
  const plays=(way:'solo'|'pair')=>{const s=monday(35,JUN);put(s,offerLine(s,draft(s,R),R)!.ways[way]!);confirm(s);return s};
  it('혼자 다듬은 날 밤 준희가 한 통만 보낸다. TEAM에는 방법과 날이 남는다',()=>{
    const s=plays('solo');
    expect(thread(s)).toHaveLength(0);
    confirmMorning(s,R);toNight(s);
    practiceNight(s);practiceNight(s);
    const [t,...rest]=thread(s);
    expect(rest).toEqual([]);
    expect(t!.lines.map(l=>l.text)).toEqual(['매니저님 저 오늘 제가 세고 들어갔어요','소리 내서 세면 맞는데','속으로 세면 또 빨라져요']);
    expect(t!.room).toBe('T20');
    expect(recentPractice(s,'T20')).toEqual({text:'보컬 · 혼자 다듬었어요',day:35});
    expect(practiceMoment(s)).toBeUndefined();
  });
  it('둘이 맞춘 자리에 있었으면 본 장면, 사무실에 있었으면 사실 한 줄만',()=>{
    const seen=plays('pair'),away=structuredClone(seen),pal=seen.memberPractice!.offer!.with!;
    confirmMorning(seen,R);toNight(seen);practiceNight(seen);
    expect(practiceMoment(seen)?.text).toBe('준희 “형, 이번엔 제가 셀게요. 형은 제 거 듣고 들어오세요.”');
    expect(thread(seen)).toHaveLength(0);
    confirmMorning(away,R);away.visits=away.visits!.map(v=>({...v,place:'office' as const,ids:[]}));
    toNight(away);practiceNight(away);
    expect(practiceMoment(away)).toBeUndefined();
    expect(thread(away).map(t=>t.lines.map(l=>l.text))).toEqual([['오늘 '+palName(away,'T20',pal)+(palName(away,'T20',pal).endsWith('형')?'이랑':'랑')+' 끝까지 맞췄어요']]);
    // 보러 간 곳만 다르고 성장 · 기록은 같다
    expect(away.members).toEqual(seen.members);
    expect(away.memberPractice!.log).toEqual(seen.memberPractice!.log);
    expect(recentPractice(seen,'T20')!.text).toMatch(/^보컬 · 진태건과 맞췄어요$|^보컬 · (남도하|표승재)와 맞췄어요$/);
  });
  it('아침에 종목을 바꾸면 그날은 한 줄만 남고, 같은 주 다른 날 채우면 한 번 인정한다',()=>{
    const s=plays('solo');
    expect(morningNote(s,R)).toBe('');
    const foci={...practiceFocus(s,R),T20:'rap' as const};
    for(const half of ['am','pm'] as const)expect(setSolo(s,R,half,null,foci)).toBe('');
    expect(morningNote(s,R)).toBe('오늘은 준희가 말한 보컬 연습을 하지 않아요.');
    confirmMorning(s,R);toNight(s);practiceNight(s);
    expect(s.memberPractice!.offer!.done).toBeUndefined();
    expect(thread(s)).toHaveLength(0);
    expect(s.memberPractice!.log.at(-1)!.focus).not.toBe('vocal');
    nextMorning(s);
    const vocal={uid:'x',task:'train_solo',approach:'vocal',members:['T20'],minutes:60};
    recordPractice(s,vocal as never,'e1',R);
    expect(s.memberPractice!.offer!.done).toBe(36);
  });
  it('짝이 바뀌거나 둘이 종목을 바꾸면 채워지지 않는다',()=>{
    const s=plays('pair'),o=s.memberPractice!.offer!,other=s.members.map(m=>m.id).find(id=>id!=='T20'&&id!==o.with)!;
    const duo=(id:string,approach='vocal')=>({uid:'d',task:'train_solo',approach,members:['T20'],minutes:60,duoSync:{with:id}});
    recordPractice(s,duo(other) as never,'e1',R);recordPractice(s,duo(o.with!,'rap') as never,'e2',R);
    expect(o.done).toBeUndefined();
    const rooms=bundle(timetable(draft(s,R).jobs,R)[0]!.job).filter(j=>j.members[0]==='T20')[0]!;
    expect(setPair(s,R,s.members.map(m=>m.id).filter(id=>id==='T20'||id===rooms.duoSync!.with),'rap')).toBe('');
    expect(morningNote(s,R)).toMatch(/보컬 연습을 하지 않아요/);
    recordPractice(s,duo(o.with!) as never,'e3',R);
    expect(o.done).toBe(35);
  });
  it('같은 완료 사건이 다시 와도 한 번. 면담 · 휴식 · 합동 · 영상 · 일정 전 30분은 적지 않는다',()=>{
    const s=monday(35,[]),o={uid:'x',task:'train_solo',approach:'vocal',members:['T20'],minutes:60};
    recordPractice(s,o as never,'e1',R);recordPractice(s,o as never,'e1',R);
    for(const [i,x] of [{task:'care_talk',approach:'vocal'},{task:'rest_dorm',approach:''},{task:'train_joint',members:['T20','T01']},{approach:'weak'},{urgentHalf:true},{duoSync:{with:'T01',video:true}}].entries())recordPractice(s,{...o,...x} as never,'n'+i,R);
    expect(s.memberPractice!.log.map(x=>x.id)).toEqual(['e1']);
  });
  it('채우지 못한 주는 조용히 닫히고 다음 주에 불러올 것도 없다',()=>{
    const s=plays('solo');
    s.day=42;practiceMonday(s,R);
    expect(s.memberPractice!.offer).toBeUndefined();
    expect(s.memberPractice!.carry).toBeUndefined();
    expect(thread(s)).toHaveLength(0);
  });
  it('마친 다음 주에만 같은 짝 · 종목을 불러올 수 있다',()=>{
    const s=plays('pair');confirmMorning(s,R);toNight(s);
    const pal=s.memberPractice!.offer!.with!;
    s.day=42;s.phase='morning';s.studio=null as never;practiceMonday(s,R);
    const c=carryLine(s,draft(s,R),R)!;
    expect(c.label).toMatch(/^준희 · .+ 보컬 넣기$/);
    put(s,c.to);
    expect(planned(s,draft(s,R),{who:'T20',focus:'vocal',with:pal,way:'pair'})).toBe(true);
    expect(carryLine(s,draft(s,R),R)).toBeNull();
    s.day=49;practiceMonday(s,R);
    expect(s.memberPractice!.carry).toBeUndefined();
  });
  it('같은 연습을 되풀이해도 같은 말은 한 시즌에 한 번. 제안과 기록은 그대로 이어진다',()=>{
    const s=plays('solo');confirmMorning(s,R);toNight(s);practiceNight(s);
    const again=(day:number)=>{
      const n=structuredClone(s);n.day=day;n.phase='morning';n.studio=null as never;n.hand=null;n.minute=R.dayStartMinute;ensureHand(n,R);quiet(n);
      n.chat!.threads=[];n.memberPractice!.log.push(done(day-6,'T20','vocal'),done(day-4,'T20','vocal'));
      delete n.memberPractice!.offer;practiceMonday(n,R);
      const o=offerLine(n,draft(n,R),R)!;
      put(n,o.ways.solo!);confirm(n);confirmMorning(n,R);toNight(n);practiceNight(n);
      return {text:o.text,sent:thread(n).length,last:recentPractice(n,'T20')?.day};
    };
    expect(again(49)).toEqual({text:'보컬',sent:0,last:49});
    expect(again(35+R.memberPractice.lineDays)).toEqual({text:'저 들어가는 데만 다시 해도 돼요? 누가 세 주면 맞는데 혼자 하면 빨라요.',sent:1,last:35+R.memberPractice.lineDays});
  });
});

describe('성장 · 비용은 손으로 넣은 것과 같고, 옛 저장은 빈 기록에서 시작한다',()=>{
  it('같은 편성이면 제안으로 넣든 직접 넣든 능력 · 돈 · 주간 요청이 같다',()=>{
    for(const way of ['solo','pair'] as const){
      const a=monday(35,JUN),b=structuredClone(a),to=offerLine(a,draft(a,R),R)!.ways[way]!;
      put(a,to);
      delete b.memberPractice;
      const r=way==='pair'?assignBlock(b,draft(b,R),R,to.block,'duo',undefined,to.plan):assignBlock(b,draft(b,R),R,to.block,'practice',undefined,undefined,to.foci);
      b.studio=r.next;
      for(const s of [a,b]){confirm(s);const go=way==='pair'?roomsOf(s,draft(s,R),R)[0]!.ids.join('|'):'T01';expect(confirmMorning(s,R,{am:go,pm:go})).toBe('');toNight(s)} // 같은 곳에 가야 호흡도 같다(DEC-338 포토카드)
      expect(a.members,way).toEqual(b.members);
      expect(a.company).toEqual(b.company);
      expect(a.raising).toEqual(b.raising);
      expect(a.duoSync).toEqual(b.duoSync);
    }
  });
  it.each([34,35])('%i판 저장을 열면 기록이 비어 있고 제안도 없다. 새 기록은 저장을 지나도 남는다',(version)=>{
    const s=monday(35,JUN);
    const raw=JSON.parse(serialize(s)),box=raw.state??raw;
    box.version=version;delete box.memberPractice;
    const old=deserialize(JSON.stringify(raw));
    expect(old.memberPractice).toBeUndefined();
    practiceMonday(old,R);
    expect(offerLine(old,draft(old,R),R)).toBeNull();
    expect(deserialize(serialize(s)).memberPractice).toEqual(s.memberPractice);
  });
  it('실제 업무가 끝나는 길(completeOrder)에서 기록된다',()=>{
    const s=monday(35,[]);
    completeOrder(s,{uid:'q1',task:'train_solo',approach:'vocal',members:['T20'],minutes:120} as never,R);
    expect(s.memberPractice!.log).toMatchObject([{day:35,who:'T20',focus:'vocal',way:'solo'}]);
    expect(morningOpen(s,R)).toBe(false);
  });
});

describe('부르는 말',()=>{
  it('형은 형으로, 동생은 이름으로',()=>{
    const s=monday(35,[]);
    expect([['T20','T02'],['T20','T03'],['T03','T01'],['T01','T03'],['T02','T01']].map(([a,b])=>palName(s,a!,b!))).toEqual(['태건이 형','도하 형','승재 형','도하','승재']);
  });
});
