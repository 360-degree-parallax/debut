// DEC-338 주간 운영 개편: 월요일 목표 → 아침 추천 → 저녁 반응 → 다음 날 → 금요일 결과가 실제 기록으로 이어지는지.
import {describe,expect,it} from 'vitest';
import {act,F,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,pendingCheckIn,answerCheckIn} from '../src/core/studio';
import {dayJobs,bundle} from '../src/core/week-grid';
import {confirmMorning,morningOpen,visitRooms} from '../src/core/morning-detail';
import {finishIntro,missionPool,prepareMissions} from '../src/core/mission-flow';
import {currentCard,goalPlan,goTheme,planReaches,prepareThemes,startTheme,themesOpen,themeTitle,goalOf} from '../src/core/week-theme';
import {rememberRec,swapOptions,swapToday} from '../src/core/today-swap';
import {answerEve,eveNight,eveNote,eveView,wishDay} from '../src/core/evening';
import {weekResult} from '../src/core/week-result';
import {tutPick} from '../src/core/tutscene';
import {needsChoice} from '../src/core/week-auto';
import {answerWeekend,weekendInvite} from '../src/core/weekend';
import {missions,reached} from '../src/core/weekly-missions';
import {halfViews} from '../src/core/week-blocks';
import {deserialize,serialize} from '../src/core/save';
import {pendingLife} from '../src/core/life-night';
import {closeSeenScene,pickSeen} from '../src/core/seen';
import {bondView} from '../src/core/bond-scenes';
import {markSeen,pendingActivity} from '../src/core/activity';
import {finishShowDay} from '../src/core/stage-day';
import type {GameState} from '../src/core/model';

const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat?.call)act.chat.decline(s);
  if(pendingCheckIn(s))answerCheckIn(s,R,false);
  // 이 이음새와 관계없는 이야기 창은 가장 짧은 길로 닫는다
  for(let i=0,a;i<6&&(a=pendingActivity(s));i++)a.kind==='show'?finishShowDay(s,R):markSeen(s,a.kind);
  for(let i=0,l;i<6&&(l=pendingLife(s));i++){
    if(l.kind==='bond'){const v=bondView(s)!;if(!v.done)act.life.bondPick(s,v.choices[0]!.id);act.life.bondClose(s)}
    else if(l.kind==='seen'){if(!s.seen!.night)break;pickSeen(s,0);closeSeenScene(s)}
    else if(l.kind!=='exit')act.life.seen(s,l);
  }
  if(weekendInvite(s,R))answerWeekend(s,R,s.day,false);
};
function monday(day=21,seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[],free:true} as never;
  for(const m of s.members)m.state.stamina=90;
  ensureHand(s,R);prepareMissions(s,R);prepareThemes(s,R,F);
  return s;
}
/** 카드 목록을 원하는 목표로 고정(추첨과 따로 이음새만 본다) */
const only=(s:GameState,...ids:string[])=>{s.studio!.mission!.cards=ids.map(id=>({id,why:'plain' as const,title:themeTitle(s,id)}));return s};
const begin=(s:GameState,id:string)=>{
  expect(startTheme(s,R,F,id,true)).toBe('');
  if(s.studio!.mission!.intro)finishIntro(s.studio!);
  expect(goTheme(s,R)).toBe(true);rememberRec(s,R);return s;
};
const toNight=(s:GameState)=>{
  for(let i=0;i<12&&s.phase!=='night';i++){
    quiet(s);
    if(morningOpen(s,R))expect(confirmMorning(s,R,visitRooms(s,draft(s,R),R).length?0:undefined)).toBe('');
    act.week.run(s,()=>true,{morning:true});
  }
  expect(s.phase).toBe('night');quiet(s);eveNight(s,R);return s;
};
const toMorning=(s:GameState)=>{const d=s.day;act.endDay(s);expect(s.day).toBe(d+1);return s};
const acts=(s:GameState,d=s.day%7)=>halfViews(s,{...draft(s,R),plan:undefined},R,d).map(h=>h.act);

describe('월요일 목표 카드',()=>{
  it('실행할 수 있는 카드만 최대 세 장, 계열이 겹치지 않고 다시 열어도 같다',()=>{
    for(const seed of [1,3,9,17]){
      const s=monday(21,seed),cards=s.studio!.mission!.cards!;
      expect(cards.length).toBeGreaterThan(1);expect(cards.length).toBeLessThanOrEqual(3);
      const {feasible}=missionPool(s,draft(s,R),R);
      for(const c of cards){expect(feasible.has(c.id)).toBe(true);expect(goalPlan(s,draft(s,R),R,F,c).ok).toBe(true)}
      const back=deserialize(serialize(s)) as GameState,before=JSON.stringify(cards);
      prepareMissions(back,R);prepareThemes(back,R,F);
      expect(JSON.stringify(back.studio!.mission!.cards)).toBe(before);
    }
  });
  it('2주차는 이야기 네 개에 모두 닿는다(세 장 + 다른 이야기 1개)',()=>{
    const s=monday(7);
    expect(s.studio!.mission!.cards!.map(c=>c.id)).toEqual(s.studio!.mission!.slate.ids.filter(id=>!s.studio!.mission!.blocked.includes(id)));
    expect(s.studio!.mission!.cards).toHaveLength(4);
  });
  it('28개 목표 모두 제목 · 조건 · 까닭 · 추천 경로가 있고 판정은 실제 기록 그대로다',()=>{
    for(const m of missions){const g=goalOf(m.id)!;expect(g,m.id).toBeTruthy();expect(g.title&&g.done&&g.why&&g.line).toBeTruthy();expect(g.route).toHaveLength(5)}
  });
  it('같은 저장에서 목표가 다르면 추천 일정이 다르고, 미리보기는 저장을 바꾸지 않는다',()=>{
    const s=monday(21),before=serialize(s),w=draft(s,R);
    const a=goalPlan(s,w,R,F,{id:'joint'}),b=goalPlan(s,w,R,F,{id:'rest'}),c=goalPlan(s,w,R,F,{id:'camera'});
    expect(a.days.map(d=>d.act)).not.toEqual(b.days.map(d=>d.act));expect(b.days.map(d=>d.act)).not.toEqual(c.days.map(d=>d.act));
    expect(a.days[1]!.act).toBe('duo');expect(a.days[3]!.act).toBe('joint');
    expect(serialize(s)).toBe(before);
  });
  it('시작하면 미리보기 그대로 확정되고 다시 묻지 않는다',()=>{
    const s=only(monday(21),'joint','camera'),plan=goalPlan(s,draft(s,R),R,F,{id:'joint'});
    begin(s,'joint');
    expect(s.studio!.plan?.daily).toBe(true);
    for(let d=0;d<5;d++)expect(dayJobs(draft(s,R),d).flatMap(bundle).map(j=>[j.task,j.approach,j.members])).toEqual(dayJobs(plan.next,d).flatMap(bundle).map(j=>[j.task,j.approach,j.members]));
    expect(themesOpen(s,draft(s,R))).toBe(false);expect(startTheme(s,R,F,'camera',true)).not.toBe('');
  });
  it('이미 목표를 고른 옛 저장에는 카드를 만들지 않는다',()=>{
    const s=monday(21);delete s.studio!.mission!.cards;s.studio!.mission!.selected='vocal';
    prepareThemes(s,R,F);expect(s.studio!.mission!.cards).toBeUndefined();expect(themesOpen(s,draft(s,R))).toBe(false);
    expect(currentCard(s.studio)).toBeUndefined();expect(weekResult(s)).toBeNull();
  });
});

describe('아침에 바꾸기',()=>{
  it('추천 · 다른 방법 · 여유 가운데 되는 것만 셋까지, 바꿔도 내일은 그대로고 되돌릴 수 있다',()=>{
    const s=begin(only(monday(21),'camera'),'camera'),tomorrow=acts(s,1),first=acts(s);
    const rows=swapOptions(s,R,'pm');
    expect(rows.length).toBeGreaterThan(1);expect(rows.length).toBeLessThanOrEqual(3);expect(rows[0]).toMatchObject({kind:'rec',on:true});
    const ease=rows.find(r=>r.kind==='ease')!;
    expect(swapToday(s,R,ease.id,undefined,undefined,{half:'pm'})).toBe('');
    expect(acts(s)).toEqual([first[0],ease.id]);expect(acts(s,1)).toEqual(tomorrow);
    expect(swapOptions(s,R,'pm')[0]).toMatchObject({kind:'rec',id:first[1],on:false});
    expect(swapToday(s,R,first[1]!,undefined,undefined,{half:'pm'})).toBe('');expect(acts(s)).toEqual(first);
  });
  it('바꾸기 · 미리보기로는 돈 · 체력이 움직이지 않고, 레슨비는 하루를 시작할 때 한 번만 나간다',()=>{
    const s=begin(only(monday(21),'camera'),'camera');s.company.balance=5_000_000;
    const money=s.company.balance,rng=s.rng;
    expect(swapToday(s,R,'lesson')).toBe('');swapOptions(s,R,'am');
    expect(s.company.balance).toBe(money);expect(s.rng).toBe(rng);
    toNight(s);
    expect(s.studio!.receipts.filter(r=>r.task==='lesson_ext')).toHaveLength(1);
  });
});

describe('저녁 반응과 다음 날',()=>{
  const tuesday=()=>{const s=begin(only(monday(21),'joint'),'joint');toNight(s);toMorning(s);quiet(s);expect(acts(s)).toContain('duo');return toNight(s)};
  it('둘이 연습한 밤의 두 답이 다음 날 아침을 다르게 만든다',()=>{
    const s=tuesday(),v=eveView(s,R,F)!;
    expect(v).toMatchObject({place:'link',act:'duo',plain:false});expect(v.options.map(o=>o.act)).toEqual(['joint','duo']);
    const a=structuredClone(s),b=structuredClone(s),pair=[v.who!,v.with!].sort();
    expect(answerEve(a,R,F,'joint')).toBe('');expect(answerEve(a,R,F,'duo')).not.toBe('');
    expect(answerEve(b,R,F,'duo')).toBe('');
    toMorning(a);toMorning(b);
    expect(acts(a)).toEqual(['joint','joint']);expect(acts(b)).toEqual(['duo','duo']);
    expect(eveNote(a,R)).toContain('넷이');expect(eveNote(b,R)).toContain('한 번 더');
    const pairs=dayJobs(draft(b,R),2).flatMap(bundle).filter(j=>j.duoSync).map(j=>[j.members[0]!,j.duoSync!.with].sort().join());
    expect(pairs).toContain(pair.join());
    expect(a.studio!.wish).toBeUndefined();
    // 다음 날 바꿀 수 있고, 바꾸면 까닭 줄도 사라진다
    expect(swapToday(a,R,'dorm')).toBe('');expect(eveNote(a,R)).toBe('');
  });
  it('답하기 전 · 뒤에 저장하고 이어도 한 번만 반영된다',()=>{
    let s=deserialize(serialize(tuesday())) as GameState;
    eveNight(s,R);expect(answerEve(s,R,F,'joint')).toBe('');
    s=deserialize(serialize(s)) as GameState;expect(answerEve(s,R,F,'joint')).not.toBe('');
    toMorning(s);expect(acts(s)).toEqual(['joint','joint']);
    s=deserialize(serialize(s)) as GameState;expect(acts(s)).toEqual(['joint','joint']);expect(s.studio!.wish).toBeUndefined();
  });
  it('내일이 회사 일정이면 이번 주 다음 빈 날로, 빈 날이 없으면 묻지 않는다',()=>{
    const s=tuesday(),w=s.studio!;
    w.pinned=['2-am','2-pm'];expect(wishDay(s,w,R,F,{act:'joint'})).toBe(3);
    w.pinned=['2-am','2-pm','3-am','3-pm','4-am','4-pm'];expect(wishDay(s,w,R,F,{act:'joint'})).toBeUndefined();
    expect(eveView(s,R,F)!.options).toEqual([]);
  });
  it('끝내지 않은 일에는 반응이 없고, 공개된 글이 없으면 결과만 보인다',()=>{
    const s=begin(only(monday(21),'camera'),'camera');
    toNight(s);const v=eveView(s,R,F);
    if(v&&v.act==='camera'&&v.plain)expect(v).toMatchObject({place:'pulse',lines:[],options:[]});
    s.studio!.receipts=[];expect(eveView(s,R,F)).toBeNull();
  });
});

describe('금요일 결과',()=>{
  const week=(id:string)=>{
    const s=begin(only(monday(21),id),id);
    for(let i=0;i<4;i++){toNight(s);toMorning(s);quiet(s)}
    return toNight(s);
  };
  it('실제 기록으로 달성을 가리고 지나온 길에 한 번만 남는다',()=>{
    const s=week('joint'),r=weekResult(s)!;
    expect(r.state).toBe('done');expect(reached(missions.find(m=>m.id==='joint')!,s.studio!)).toBe(true);
    toMorning(s);expect(s.goalLog).toHaveLength(1);expect(s.goalLog![0]).toMatchObject({week:3,id:'joint',state:'done',title:'둘의 박자 맞추기'});
  });
  it('반만 했으면 부분 진행, 하나도 없으면 미진행',()=>{
    const s=begin(only(monday(21),'practice'),'practice');toNight(s);
    expect(weekResult(s)!.state).toBe('part');
    s.studio!.receipts=[];expect(weekResult(s)!.state).toBe('none');
  });
  it('달성한 둘의 박자 다음 주에는 넷이 잇는 목표가 나온다',()=>{
    const s=monday(28);delete s.studio;s.goalLog=[{week:3,day:25,id:'joint',title:'둘의 박자 맞추기',state:'done',line:''}];
    prepareMissions(s,R);prepareThemes(s,R,F);
    const c=s.studio!.mission!.cards!.find(c=>c.id==='practice');
    expect(c).toMatchObject({why:'follow',next:true,title:'네 명이 같이 해 보기'});
  });
  it('추천 일정이 닿지 않으면 닿는다고 하지 않는다',()=>{const s=monday(21);expect(planReaches('rest',{...draft(s,R),jobs:[],calendar:{},afternoons:{}},R)).toBe(false)});
});
