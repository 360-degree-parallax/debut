// 기획 #374 「둘이 정한 연습」: 같은 짝 · 종목 이틀 → 월요일 제안 → 맡기거나 짚어 주기 → 다음 주 불러오기나 메모. 성장 · 호흡은 둘이 연습 그대로다.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock,clearBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {endDay} from '../src/core/day';
import {serialize,deserialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';
import {duoSplits,planWith} from '../src/core/duo-practice';
import {confirmMorning,setPair,visitRooms} from '../src/core/morning-detail';
import {offerLine,planned,practiceMonday,recentPractice,recordPractice} from '../src/core/member-practice';
import {PAIR_TEXT,choosePair,loadLabel,memoOf,minePair,pairLine,pairMoment,pairMonday,pairMorning,pairNight,pairSeen,recordPair,setPairWay} from '../src/core/pair-practice';
import {nightExtra} from '../src/core/night-rhythm';
import {pairKey,type GameState} from '../src/core/model';
import type {Focus} from '../src/core/week-blocks';

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
const both=(day:number,a:string,b:string,focus:string,tag='')=>[[a,b],[b,a]].map(([who,pal])=>({id:day+who!+focus+tag,day,who:who!,focus:focus as Focus,way:'duo' as const,with:pal!}));
function base(day:number){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  ensureHand(s,R);quiet(s);
  return s;
}
const wake=(s:GameState)=>{pairMonday(s,R);practiceMonday(s,R)};
function monday(day:number,log:ReturnType<typeof both>){
  const s=base(day);
  s.memberPractice={log:structuredClone(log),asked:{},last:{}};
  wake(s);
  return s;
}
const JUN=[...both(24,'T01','T20','dance'),...both(31,'T01','T20','dance')];
const line=(s:GameState)=>pairLine(s,draft(s,R),R);
/** 편성 화면이 하는 일 그대로 */
function put(s:GameState){
  const to=line(s)!.to!,r=assignBlock(s,draft(s,R),R,to.block,'duo',undefined,to.plan);
  expect(r.error).toBe('');s.studio=r.next;choosePair(s,r.next);
  return to;
}
const confirm=(s:GameState)=>expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
function toNight(s:GameState){for(let i=0;i<10&&s.phase!=='night';i++){quiet(s);act.week.run(s,()=>true,{morning:true})}expect(s.phase).toBe('night');pairNight(s,R);pairNight(s,R)}
const go=(s:GameState,key=pairKey('T01','T20'))=>{const rooms=visitRooms(s,draft(s,R),R),i=rooms.findIndex(r=>pairKey(...r.ids)===key);expect(confirmMorning(s,R,rooms.length?i:undefined)).toBe('')};
const other=(s:GameState,key:string)=>{const rooms=visitRooms(s,draft(s,R),R);expect(confirmMorning(s,R,rooms.findIndex(r=>pairKey(...r.ids)!==key))).toBe('')};
const links=(s:GameState)=>(s.chat?.threads??[]).filter(t=>t.tpl.startsWith('pair:'));
const next=(s:GameState,day:number)=>{s.day=day;s.phase='morning';s.studio=null as never;wake(s)};
const PAIRS=PAIR_TEXT.pairs as unknown as {ids:[string,string];focus:Focus;own:string[][];again:string[][];missedOwn:string[];missedCheck:string[];memo:{who:string;name:string}}[];

describe('월요일 제안',()=>{
  it('같은 짝 · 종목을 28일 안의 서로 다른 이틀 마쳐야 한다. 같은 날 두 번은 하루다',()=>{
    expect(monday(35,JUN).memberPractice!.pairs!.offer).toMatchObject({key:pairKey('T01','T20'),basis:[24,31]});
    expect(monday(35,[...both(31,'T01','T20','dance'),...both(31,'T01','T20','dance','pm')]).memberPractice!.pairs?.offer).toBeUndefined();
    expect(monday(42,[...both(13,'T01','T20','dance'),...both(31,'T01','T20','dance')]).memberPractice!.pairs?.offer).toBeUndefined();
    expect(monday(42,[...both(14,'T01','T20','dance'),...both(31,'T01','T20','dance')]).memberPractice!.pairs?.offer).toBeDefined();
    expect(monday(35,[...both(24,'T01','T20','vocal'),...both(31,'T01','T20','dance')]).memberPractice!.pairs?.offer).toBeUndefined();
  });
  it('한 사람만 마친 날은 세지 않고, 첫 4주에는 묻지 않는다',()=>{
    expect(monday(35,[...both(24,'T01','T20','dance'),both(31,'T01','T20','dance')[0]!]).memberPractice!.pairs?.offer).toBeUndefined();
    expect(monday(21,[...both(15,'T01','T20','dance'),...both(16,'T01','T20','dance')]).memberPractice!.pairs?.offer).toBeUndefined();
  });
  it('T1과 같은 주에 겹치면 짝 하나만 권한다',()=>{
    const s=monday(35,[...both(29,'T02','T20','vocal'),...both(31,'T02','T20','vocal')]);
    expect(line(s)?.name).toBe('태건 · 준희');
    expect(offerLine(s,draft(s,R),R)).toBeNull();
    expect(s.memberPractice!.asked).toEqual({});
  });
  it('두 짝이 같이 되면 제안이 오래된 쪽, 그다음은 짝 이름 순서. 같은 근거로는 다시 묻지 않는다',()=>{
    const log=[...JUN,...both(24,'T02','T03','vocal'),...both(31,'T02','T03','vocal')],s=monday(35,log);
    const first=[pairKey('T01','T20'),pairKey('T02','T03')].sort()[0]!;
    expect(s.memberPractice!.pairs!.offer!.key).toBe(first);
    next(s,42);
    expect(s.memberPractice!.pairs!.offer!.key).not.toBe(first);
    next(s,49);
    expect(s.memberPractice!.pairs!.offer).toBeUndefined();
  });
  it('내가 편성하기는 그 주에 숨고 아무것도 남기지 않는다. 뒤로 가기만 하면 그대로 있다',()=>{
    const s=monday(35,JUN);
    expect(line(s)).toMatchObject({kind:'offer',name:'승재 · 준희'});
    minePair(s);expect(line(s)).toBeNull();
    s.studio=assignBlock(s,draft(s,R),R,0,'joint').next;confirm(s);
    expect(s.memberPractice!.pairs!.past).toEqual({});
  });
  it('다른 짝의 종목은 추천 그대로. 비우면 다시 나온다',()=>{
    const s=monday(35,JUN),to=put(s);
    expect(to.plan).toEqual(planWith(s,R,'T01','dance','T20'));
    expect(line(s)).toBeNull();
    s.studio=clearBlock(s,draft(s,R),R,to.block).next;
    expect(line(s)).not.toBeNull();
    choosePair(s,s.studio);
    expect(s.memberPractice!.pairs!.offer!.choice).toBeUndefined();
  });
  it('한 명이 없거나 같이 쓸 날이 없으면 넣을 곳이 없다고 닫힌다',()=>{
    const s=monday(35,JUN);
    s.members.find(m=>m.id==='T02')!.state.stamina=0;
    expect(line(s)!.to).toBeNull();
    s.members=s.members.filter(m=>m.id!=='T20');
    expect(line(s)).toBeNull();
  });
});

describe('맡기기 · 짚어 주기',()=>{
  const ready=(log=JUN)=>{const s=monday(35,log);put(s);confirm(s);return s};
  it('아침에 몇 번이든 바꿀 수 있고, 하루를 시작하면 바뀌지 않는다',()=>{
    const s=ready();
    expect(pairMorning(s,R)).toMatchObject({how:'own',memo:'두 번째 발 바꾸기'});
    setPairWay(s,R,'check');setPairWay(s,R,'own');setPairWay(s,R,'check');
    expect(pairMorning(s,R)!.how).toBe('check');
    go(s);
    expect(setPairWay(s,R,'own')).not.toBe('');
    expect(s.memberPractice!.pairs!.offer!.how).toBe('check');
  });
  it('같은 저장에서 맡기기와 짚어 주기: 성장 · 호흡 · 돈은 같고 남는 것이 다르다',()=>{
    const a=ready(),b=structuredClone(a);
    setPairWay(b,R,'check');
    for(const s of [a,b]){go(s);toNight(s)}
    expect(a.members).toEqual(b.members);expect(a.duoSync).toEqual(b.duoSync);
    expect(pairMoment(a,R)!.text).toBe('준희 “형, 뒤에서 보니까 어디가 제일 걸려요?”');
    // UX1과 함께: 다른 연락이 온 밤에도 그날만 볼 수 있는 둘의 장면은 남는다
    const busy=structuredClone(a);busy.chat!.used['scene:day']=busy.day;
    expect(nightExtra(busy,R,false).moment?.text).toBe(pairMoment(a,R)!.text);
    expect(pairMoment(b,R)!.text).toBe('두 번째 발 바꾸기');
    for(const s of [a,b])next(s,42);
    expect(loadLabel(a,line(a)!)).toBe('승재 · 준희 댄스 넣기');
    expect(memoOf(a,'T20','dance',draft(a,R))).toBe('');
    expect(line(b)).toBeNull();
    expect(memoOf(b,'T20','dance',draft(b,R))).toBe('두 번째 발 바꾸기');
    expect(memoOf(b,'T20','vocal',draft(b,R))).toBe('');
    expect(recentPractice(a,'T20')!.text).toBe('댄스 · 표승재와 맞췄어요');
  });
  it('두 방 가운데 어디를 가도 기록 · 성장은 같고 호흡은 찾아간 짝만 더 오르며, 못 본 날은 연락으로만 안다',()=>{
    for(const how of ['own','check'] as const){
      const a=ready(),key=pairKey('T01','T20');setPairWay(a,R,how);
      expect(visitRooms(a,draft(a,R),R)).toHaveLength(2);
      const b=structuredClone(a);
      go(a);other(b,key);toNight(a);toNight(b);
      expect(a.members).toEqual(b.members);
      const rest=Object.keys(a.duoSync!).find(k=>k!==key&&a.duoSync![k]!.day===a.day)!,up=2*R.morningCard.sync; // 온종일 한 방 = 두 번(DEC-338 포토카드)
      expect(a.duoSync![key]!.n-b.duoSync![key]!.n).toBe(up);expect(b.duoSync![rest]!.n-a.duoSync![rest]!.n).toBe(up);
      expect(a.memberPractice!.log).toEqual(b.memberPractice!.log);
      expect(links(a)).toHaveLength(0);
      expect([pairSeen(a),pairSeen(b)]).toEqual([true,false]); // 본 날 밤에만 새 이야기보다 먼저
      expect(links(b).map(t=>t.lines.map(l=>l.text))).toEqual([[how==='own'?'매니저님 저 오늘 한 번도 안 끊고 했어요':'두 번째 발 바꾸는 데만 따로 했어요']]);
      expect(pairMoment(b,R)?.text??'').not.toMatch(/형, 뒤에서|거울/);
    }
  });
  it('승재 · 준희의 「끝까지」 대화는 바로 앞 연습을 짚어 줬을 때만',()=>{
    const s=ready();
    s.memberPractice!.pairs!.past[pairKey('T01','T20')]={day:31,how:'check'};
    const t=structuredClone(s);t.memberPractice!.pairs!.past[pairKey('T01','T20')]!.day=24;
    for(const x of [s,t]){go(x);toNight(x)}
    expect(pairMoment(s,R)!.text.split('\n')).toHaveLength(5);
    expect(pairMoment(t,R)!.text.split('\n')).toHaveLength(1);
  });
  it('승재 · 도하는 첫 대화를 본 판에서만 「한 뼘」을 다시 꺼낸다',()=>{
    const s=ready([...both(24,'T01','T03','dance'),...both(31,'T01','T03','dance')]),t=structuredClone(s),key=pairKey('T01','T03');
    s.memberPractice!.pairs!.seen[key]=31;
    for(const x of [s,t]){go(x,key);toNight(x)}
    expect(pairMoment(s,R)!.text).toContain('한 뼘');expect(pairMoment(t,R)!.text).not.toContain('한 뼘');
  });
  it('아침에 종목을 바꾸면 고르기도 방 묻기도 사라지고, 끝난 것으로 치지 않는다',()=>{
    const s=ready(),ids=visitRooms(s,draft(s,R),R).find(r=>pairKey(...r.ids)===pairKey('T01','T20'))!.ids;
    expect(setPair(s,R,ids,'vocal')).toBe('');
    expect(pairMorning(s,R)).toBeNull();expect(visitRooms(s,draft(s,R),R)).toEqual([]);
    expect(setPair(s,R,ids,'dance')).toBe('');expect(pairMorning(s,R)).not.toBeNull();
    expect(setPair(s,R,ids,'vocal')).toBe('');go(s);toNight(s);
    expect(s.memberPractice!.pairs!.offer!.done).toBeUndefined();expect(links(s)).toEqual([]);
  });
  it('같은 완료가 다시 와도 한 번. 호흡이 차서 처음으로 돌아가도 기록은 남는다',()=>{
    const s=ready();go(s);toNight(s);
    const before=JSON.stringify(s.memberPractice);
    recordPair(s,'T01');recordPair(s,'T20');
    expect(JSON.stringify(s.memberPractice)).toBe(before);
    s.duoSync={};
    expect(s.memberPractice!.log.filter(x=>x.with)).not.toEqual([]);
    next(s,42);expect(line(s)?.kind).toBe('load');
  });
});

describe('다음 주',()=>{
  const done=(how:'own'|'check')=>{const s=monday(35,JUN);put(s);confirm(s);setPairWay(s,R,how);go(s);toNight(s);next(s,42);return s};
  it('불러온 순서는 한 번. 넣은 날 다시 만난 대화가 나오고 그 주가 지나면 사라진다',()=>{
    const s=done('own');put(s);confirm(s);
    expect(pairMorning(s,R)).toBeNull();
    for(let i=0;i<4&&!planned(s,draft(s,R),{who:'T01',focus:'dance',with:'T20',way:'pair'});i++)endDay(s,R,F);
    const day=s.memberPractice!.pairs!.load!;expect(day.placed).toBe(true);
    const o={uid:'x',task:'train_solo',approach:'dance',minutes:60};
    for(const [a,b] of [['T01','T20'],['T20','T01']]){recordPractice(s,{...o,members:[a],duoSync:{with:b}} as never,'z'+a,R);recordPair(s,a)}
    s.visits=[{day:s.day,half:'day',place:'practice',ids:s.members.map(m=>m.id),task:'train_solo',source:'usual',done:true}];s.phase='night';
    expect(pairMoment(s,R)!.text).toBe('승재 “오늘도 뒤로 가면 돼?”\n준희 “아뇨. 오늘은 옆에서 같이 해 주세요.”');
    next(s,49);
    expect(s.memberPractice!.pairs!.load).toBeUndefined();
  });
  it('안 넣고 다음 주가 지나면 조용히 사라진다. 이미 짠 주를 덮자고 하지 않는다',()=>{
    const s=done('own');
    let w=draft(s,R);for(const b of [0,1,2,3,4])w=assignBlock(s,w,R,b,'practice').next;
    expect(pairLine(s,w,R)).toBeNull();
    next(s,49);expect(line(s)?.kind).not.toBe('load');
  });
  it('몇 주를 되풀이해도 같은 말은 한 시즌에 한 번: 맡긴 날 → 다시 만난 말 → 대사 없는 밤. 못 본 날 LINK도 한 통뿐',()=>{
    const key=pairKey('T01','T20'),round=(old:GameState|null,day:number,see:boolean)=>{
      const s=base(day),kept=structuredClone(old?.memberPractice)??{log:[],asked:{},last:{}};
      if(kept.pairs){delete kept.pairs.offer;delete kept.pairs.load}
      kept.log=[...both(day-6,'T01','T20','dance'),...both(day-4,'T01','T20','dance')];s.memberPractice=kept;wake(s);
      expect(line(s)?.kind,String(day)).toBe('offer');
      put(s);confirm(s);setPairWay(s,R,'own');if(see)go(s,key);else other(s,key);toNight(s);return s;
    };
    const one=round(null,35,true),two=round(one,49,true),three=round(two,63,true),later=round(three,35+R.memberPractice.lineDays,true);
    expect([one,two,three,later].map(s=>pairMoment(s,R)?.text.split('\n')[0])).toEqual(['준희 “형, 뒤에서 보니까 어디가 제일 걸려요?”','승재 “오늘도 뒤로 가면 돼?”',undefined,'준희 “형, 뒤에서 보니까 어디가 제일 걸려요?”']);
    expect([two,three].map(s=>pairSeen(s))).toEqual([true,false]); // 보여 줄 말이 없으면 새 이야기를 미루지 않는다
    expect(three.memberPractice!.pairs!.offer!.done).toBe(63);
    const a=round(null,35,false),b=round(a,49,false);
    expect([a,b].map(s=>links(s).length)).toEqual([1,0]);
  });
  it('짚어 준 곳은 다른 짝과 같은 종목을 할 때 한 번 이어진다',()=>{
    const s=done('check');
    s.day=44;
    const o={uid:'x',task:'train_solo',approach:'dance',minutes:60};
    const play=(a:string,b:string)=>{for(const [x,y] of [[a,b],[b,a]]){recordPractice(s,{...o,members:[x],duoSync:{with:y}} as never,s.day+x!+y,R);recordPair(s,x)}};
    play('T01','T20');expect(s.memberPractice!.pairs!.memo!.done).toBeUndefined();
    s.day=45;play('T20','T03');
    s.visits=[{day:45,half:'day',place:'practice',ids:['T03','T20'],task:'train_solo',source:'usual',done:true}];s.phase='night';
    expect(pairMoment(s,R)).toEqual({title:'준희 · 도하 댄스',text:'준희 “저 발 바꾸는 데부터 해도 돼요?”'});
    expect(memoOf(s,'T20','dance',draft(s,R))).toBe('');
  });
  it('저장을 지나도 이어진다. 옛 저장에는 없는 채로 열린다',()=>{
    const s=done('own'),t=deserialize(serialize(s));
    expect(t.memberPractice).toEqual(s.memberPractice);expect(line(t)).toEqual(line(s));
    const raw=JSON.parse(serialize(s)),box=raw.state??raw;box.version=34;delete box.memberPractice;
    const old=deserialize(JSON.stringify(raw));expect(line(old)).toBeNull();expect(pairMoment(old,R)).toBeUndefined();
  });
});

describe('여섯 짝',()=>{
  it('세 가지 나누기의 여섯 짝이 모두 제안 → 맡기기 · 짚어 주기 → 다음 주로 이어진다',()=>{
    const s0=base(35);
    expect(duoSplits(s0).flat().map(p=>pairKey(...p)).sort()).toEqual(PAIRS.map(p=>pairKey(...p.ids)).sort());
    for(const p of PAIRS)for(const how of ['own','check'] as const){
      const [a,b]=p.ids,key=pairKey(a,b),s=monday(35,[...both(24,a,b,p.focus),...both(31,a,b,p.focus)]);
      put(s);confirm(s);setPairWay(s,R,how);
      const seen=structuredClone(s);
      go(seen,key);toNight(seen);
      expect(pairMoment(seen,R)!.text,key).toContain(how==='own'?p.own[0]![1]!:p.memo.name);
      other(s,key);toNight(s);
      const said=how==='own'?p.missedOwn:p.missedCheck;
      expect(links(s).map(t=>[t.room,...t.lines.map(l=>l.text)]),key).toEqual([said]);
      next(s,42);
      if(how==='own')expect(line(s)?.kind,key).toBe('load');else expect(memoOf(s,p.memo.who,p.focus,draft(s,R)),key).toBe(p.memo.name);
    }
  });
  it('첫 대화는 5주차부터 곁에서 본 날 한 번. 못 본 날에는 나오지 않는다',()=>{
    const s=base(36);s.memberPractice={log:both(36,'T02','T03','vocal'),asked:{},last:{}};
    s.visits=[{day:36,half:'day',place:'practice',ids:s.members.map(m=>m.id),task:'train_solo',source:'usual',done:true}];s.phase='night';
    const away=structuredClone(s);away.visits![0]!.place='office';
    pairNight(s,R);pairNight(away,R);
    expect(pairMoment(s,R)!.text).toBe('태건 “도하야, 나 어디서 쉬어?”\n도하 “쉬세요? 저 형 따라서 쉬었는데요.”');
    expect(pairMoment(away,R)).toBeUndefined();
    s.day=37;s.memberPractice.log.push(...both(37,'T02','T03','vocal'));s.visits!.push({...s.visits![0]!,day:37});
    pairNight(s,R);expect(pairMoment(s,R)).toBeUndefined();
    const busy=structuredClone(away);busy.visits![0]!.place='practice';busy.duo=[{id:'승01',day:36,event:'e',gains:[]}];
    expect(pairMoment(busy,R)).toBeUndefined();
  });
});
