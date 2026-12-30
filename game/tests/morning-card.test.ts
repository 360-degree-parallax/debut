// DEC-338 아침 포토카드: 고른 카드 = 매니저가 가는 곳. 오르는 것은 관계뿐이고, 한 사람에게서 일주일에 오르는 횟수가 막혀 있다.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {actOf,assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {serialize,deserialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';
import {pairKey} from '../src/core/model';
import {syncOf} from '../src/core/duo-practice';
import {eveNight} from '../src/core/evening';
import {cardVisits,dayCards,defaultPicks,gainsOn,gainsThisWeek,settleVisit,togetherLook,type HalfCards} from '../src/core/morning-card';
import {swapToday} from '../src/core/today-swap';
import {liveParts} from '../src/ui/practice-live';
import {confirmMorning,morningOpen,picksNow,setPick,visitsOn,type Visit} from '../src/core/morning-detail';
import {recentSupport} from '../src/core/budget';
import {recordWeekGoal} from '../src/core/week-result';
import type {GameState} from '../src/core/model';

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
function week(monday:number,acts:string[],seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=monday;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  for(const m of s.members)m.state.stamina=90;
  ensureHand(s,R);quiet(s);
  let w=draft(s,R);
  acts.forEach((id,b)=>{const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  return s;
}
const run=(s:GameState)=>act.week.run(s,()=>true,{morning:true});
function toNight(s:GameState){run(s);for(let i=0;i<8&&s.phase!=='night';i++){quiet(s);run(s)}}
const cards=(s:GameState,p={})=>dayCards(s,draft(s,R),R,p);
const rel=(s:GameState,id:string)=>({rapport:s.rel.mgr[id]!.rapport,chemi:s.rel.mgr[id]!.chemi});
const FIVE=['practice','duo','joint','practice','practice'];

describe('아침 포토카드',()=>{
  it('혼자 연습 · 둘이 연습 · 단체 연습마다 카드는 셋까지이고, 셋을 합치면 넷이 모두 나온다',()=>{
    for(const id of ['practice','joint','duo']){
      const list=cards(week(70,[id]));
      expect(list.map(h=>h.half)).toEqual(['am','pm']);
      for(const h of list){
        expect(h.kind,id).toBe('pick');
        expect(h.cards.length,id).toBeGreaterThanOrEqual(2);expect(h.cards.length,id).toBeLessThanOrEqual(3);
        expect(new Set(h.cards.map(c=>c.id)).size).toBe(h.cards.length);
        for(const c of h.cards)expect(c.who.length===2?c.rel:['rapport','chemi'].includes(c.rel!)).toBe(c.who.length===2?'sync':true);
      }
      expect(new Set(list.flatMap(h=>h.cards.flatMap(c=>c.who))).size,id).toBe(4);
    }
  });
  it('넷이 함께하는 날(DEC-407)도 오전 · 오후마다 두 사람 카드를 고르고, 다녀온 짝의 호흡이 오른다',()=>{
    for(const id of ['letter','camera','fanlive','dinner','trip']){
      const s=week(70,['practice']);s.company.balance=9_000_000;
      expect(swapToday(s,R,id),id).toBe('');
      const [am,pm]=cards(s) as [HalfCards,HalfCards];
      for(const h of [am,pm]){
        expect([h.kind,h.name],id).toEqual(['pick',actOf(id)!.name]);
        expect(h.cards).toHaveLength(3);
        for(const c of h.cards){expect(c.rel).toBe('sync');expect(togetherLook(c.name),c.name).toBeTruthy()}
      }
      const names=[...am.cards,...pm.cards].map(c=>c.name);
      expect(new Set(names).size,id).toBe(6);
      expect(new Set(am.cards.flatMap(c=>c.who)).size).toBe(4);
      const pick=am.cards[1]!,[a,b]=pick.who as [string,string],was=syncOf(s,R,a,b);
      expect(confirmMorning(s,R,{am:pick.id,pm:pm.cards.find(c=>c.id!==pick.id)!.id})).toBe('');
      toNight(s);
      expect(visitsOn(s,70).map(v=>[v.half,v.source,v.done]),id).toEqual([['am','chosen',true],['pm','chosen',true]]);
      if(pick.gain)expect(syncOf(s,R,a,b),id).toBe(was+R.morningCard.sync);
      const live=liveParts(s);
      expect(live.map(p=>p.half),id).toEqual(['am','pm']);
      expect(live[0]!.title).toBe(pick.name);expect(live[0]!.people).toEqual(pick.who);
      expect(live.every(p=>p.before.some(x=>x.src)&&p.notes.length>0),id).toBe(true);
    }
  });
  it('자체 콘텐츠는 듀엣 영상이 열려 있어도 제 이름으로 나온다',()=>{
    const s=week(70,['letter']);for(const x of Object.values(s.duoSync??={}))x.n=R.duoPractice.max;
    s.duoSync['T01|T02']={n:R.duoPractice.max,day:-1};
    expect(cards(s).map(h=>h.name)).toEqual(['자체 콘텐츠','자체 콘텐츠']);
  });
  it('쉬는 날도 오전 · 오후가 따로 있고 매니저는 가지 않는다',()=>{
    const s=week(70,['dorm']),list=cards(s);
    expect(list.map(h=>[h.half,h.kind])).toEqual([['am','none'],['pm','none']]);
  });
  it('한 화면 안에서 같은 연습 이름은 두 번 나오지 않는다',()=>{
    for(let day=70;day<98;day+=7)for(const id of ['practice','joint']){
      const names=cards(week(day,[id])).flatMap(h=>h.cards.map(c=>c.name));
      expect(new Set(names).size,id+day).toBe(names.length);
    }
  });
  it('쉬는 칸에는 카드가 없고 찾아가지도 않는다',()=>{
    const s=week(70,['dorm']),list=cards(s);
    expect(list.some(h=>h.kind==='none')).toBe(true);
    for(const h of list.filter(h=>h.kind==='none'))expect(h.cards).toEqual([]);
    expect(cardVisits(s,draft(s,R),R,defaultPicks(s,list)).some(v=>list.find(h=>h.half===v.half)?.kind==='none')).toBe(false);
  });
  it('카드를 바꿔 골라도 카드 목록은 그대로다',()=>{
    const s=week(70,['practice']),a=cards(s),id=a[0]!.cards[1]!.id;
    expect(setPick(s,R,'am',id)).toBe('');
    expect(cards(s,{am:id}).map(h=>h.cards.map(c=>[c.id,c.name]))).toEqual(a.map(h=>h.cards.map(c=>[c.id,c.name])));
    // 활동을 바꿔 없어진 카드를 들고 있으면 처음 골라 두는 카드로 돌아가고, 없는 카드로는 시작하지 못한다
    setPick(s,R,'am','없는 카드');
    expect(picksNow(s,draft(s,R),R,a).am).toBe(defaultPicks(s,a).am);
    expect(confirmMorning(s,R,{am:'없는 카드'})).not.toBe('');expect(morningOpen(s,R)).toBe(true);
  });
});

describe('찾아가면 오르는 것',()=>{
  it('고른 두 사람만 신뢰도나 호감도가 오르고, 능력치는 어디로 가든 같다',()=>{
    const a=week(70,['practice']),b=structuredClone(a),list=cards(a);
    const pa={am:list[0]!.cards[0]!.id,pm:list[1]!.cards[0]!.id},pb={am:list[0]!.cards[1]!.id,pm:list[1]!.cards[1]!.id};
    expect(pa).not.toEqual(pb);
    for(const [s,p] of [[a,pa],[b,pb]] as const){
      const before=Object.fromEntries(s.members.map(m=>[m.id,rel(s,m.id)])),want=cards(s,p).map((h)=>h.cards.find(c=>c.id===(p as Record<string,string>)[h.half])!);
      expect(confirmMorning(s,R,p)).toBe('');toNight(s);
      expect(visitsOn(s,s.day).map(v=>v.done)).toEqual([true,true]);
      expect(gainsOn(s,s.day)).toEqual(want.map(c=>({who:c.who,rel:c.rel})));
      for(const c of want){
        const axis=c.rel as 'rapport'|'chemi',id=c.who[0]!;
        expect(rel(s,id)[axis]).toBeGreaterThan(before[id]![axis]);
      }
    }
    expect(b.members.map(m=>m.skills)).toEqual(a.members.map(m=>m.skills));
  });
  it('카드에 적힌 다녀온 뒤의 값과 실제로 오른 값이 같다',()=>{
    const s=week(70,['practice']),p=defaultPicks(s,cards(s)),want=cards(s,p)[0]!.cards.find(c=>c.id===p.am)!;
    const v:Visit={day:s.day,half:'am',place:'practice',ids:want.room,task:want.task,source:'chosen',rel:want.rel} as Visit;
    (s.visits??=[]).push(v);settleVisit(s,R,v,{members:[]});
    expect(v.gain).toBe(true);
    expect(rel(s,want.who[0]!)[want.rel as 'rapport'|'chemi']).toBeCloseTo(want.to,5);
    settleVisit(s,R,v,{members:[]}); // 두 번 불러도 한 번만
    expect(rel(s,want.who[0]!)[want.rel as 'rapport'|'chemi']).toBeCloseTo(want.to,5);
  });
  it('한 사람에게서 일주일에 정한 횟수까지만 오르고, 다음 주에 다시 열린다',()=>{
    const s=week(70,['practice']),who=s.members[0]!.id;
    const visit=(day:number,half:'am'|'pm')=>{s.day=day;const v={day,half,place:'practice',ids:[who],task:'train_solo',source:'chosen',rel:'chemi'} as Visit;(s.visits??=[]).push(v);settleVisit(s,R,v,{members:[]});return v.gain};
    expect([visit(70,'am'),visit(70,'pm'),visit(71,'am'),visit(72,'pm')]).toEqual([true,true,false,false]);
    expect(gainsThisWeek(s,who)).toBe(R.morningCard.perWeek);
    expect(visit(77,'am')).toBe(true);
  });
  it('두 사람 카드는 호흡이 오르되 마지막 한 칸은 남긴다. 둘 가운데 한 사람이 다 찼으면 오르지 않는다',()=>{
    const s=week(70,['joint']),[a,b,c]=s.members.map(m=>m.id) as [string,string,string],max=R.duoPractice.max;
    const visit=(half:'am'|'pm',ids:string[])=>{const v={day:s.day,half,place:'practice',ids:s.members.map(m=>m.id),who:ids,task:'practice_group',source:'chosen',rel:'sync'} as Visit;(s.visits??=[]).push(v);settleVisit(s,R,v,{members:[]});return v.gain};
    (s.duoSync??={})[pairKey(a,b)]={n:max-1,day:-1};
    expect(visit('am',[a,b])).toBe(false);expect(syncOf(s,R,a,b)).toBe(max-1);
    s.duoSync![pairKey(a,b)]={n:1,day:-1};
    expect(visit('am',[a,b])).toBe(true);expect(syncOf(s,R,a,b)).toBe(2);
    expect(visit('pm',[a,c])).toBe(true);
    s.day++;
    expect(visit('am',[a,b])).toBe(false); // a가 이번 주 두 번을 다 채움
  });
  it('고르는 중에도 저장이 이어지고, 확정한 뒤 다시 열어도 같은 곳에 간다',()=>{
    let s=week(70,FIVE);const id=cards(s)[1]!.cards[2]!.id;
    expect(setPick(s,R,'pm',id)).toBe('');
    s=deserialize(serialize(s)) as GameState;
    expect(draft(s,R).detail?.picks?.pm).toBe(id);
    const p={...defaultPicks(s,cards(s)),pm:id};
    expect(confirmMorning(s,R,p)).toBe('');expect(morningOpen(s,R)).toBe(false);
    const c=deserialize(serialize(s)) as GameState;
    for(const x of [s,c])toNight(x);
    expect(visitsOn(c,c.day)).toEqual(visitsOn(s,s.day));
    expect(c.rel.mgr).toEqual(s.rel.mgr);
  });
});

describe('안 간 사람의 밤 LINK',()=>{
  it('둘이 연습한 날 한 방에만 있었으면, 가지 않은 짝이 연락한다',()=>{
    let seen=0;
    for(let seed=1;seed<=6;seed++){
      const s=week(70,['duo'],seed),h=cards(s)[0]!,p={am:h.cards[0]!.id,pm:h.cards[0]!.id};
      expect(confirmMorning(s,R,p)).toBe('');toNight(s);eveNight(s,R);
      const e=s.studio!.eve;
      if(e?.act!=='duo'||e.day!==s.day)continue;
      seen++;expect(h.cards[0]!.who).not.toContain(e.who);
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('사무실 일이 옮겨 간 곳',()=>{
  it('금요일 결과에서 보고서를 낸 것으로 치고, 회사 신임은 한 주에 한 번만 오른다',()=>{
    const s=week(70,FIVE);s.day=74;s.studio!.receipts.push({id:'x',day:73,task:'train_solo',approach:'vocal',members:[],minute:0} as never);
    const before=s.company!.trust=50;
    expect(recentSupport(s,R).report).toBe(false);
    recordWeekGoal(s,R);recordWeekGoal(s,R);
    expect(s.company!.trust).toBe(before+R.weekDaily.report.trust);
    expect(recentSupport(s,R).report).toBe(true);
  });
  it('평일이나 아무 일도 하지 않은 주에는 보고서가 없다',()=>{
    const s=week(70,FIVE);s.studio!.receipts=[];
    const before=s.company!.trust;
    for(const day of [71,74]){s.day=day;recordWeekGoal(s,R)}
    expect(s.company!.trust).toBe(before);
  });
});
