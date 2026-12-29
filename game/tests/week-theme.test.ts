import {untilContact} from './contact-turn';
// DEC-338 주간 운영 개편: 월요일 목표 → 아침 추천 → 저녁 반응 → 다음 날 → 금요일 결과가 실제 기록으로 이어지는지.
import {wallTiles} from '../src/ui/road-wall-items';
import {describe,expect,it} from 'vitest';
import {act,F,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,pendingCheckIn,answerCheckIn,weeklyProgress} from '../src/core/studio';
import {dayJobs,bundle} from '../src/core/week-grid';
import {confirmMorning,morningOpen,visitRooms} from '../src/core/morning-detail';
import {finishIntro,missionPool,prepareMissions} from '../src/core/mission-flow';
import {currentCard,goalPlan,goTheme,planReaches,prepareThemes,startTheme,themesOpen,themeTitle,themeLine,goalOf,dayOptions,editWeek,placeToken,planDays,planPeak} from '../src/core/week-theme';
import {openPlan,rememberRec,swapOptions,swapToday} from '../src/core/today-swap';
import {answerEve,eveLink,eveNight,evePlace,eveNote,eveView,wishDay} from '../src/core/evening';
import {weekResult} from '../src/core/week-result';
import {tutPick} from '../src/core/tutscene';
import {needsChoice} from '../src/core/week-auto';
import {answerWeekend,weekendInvite} from '../src/core/weekend';
import {missions,reached} from '../src/core/weekly-missions';
import {previewDay,previewWeek} from '../src/core/week-preview';
import {dayFacts,weekFacts} from '../src/ui/week-delta';
import {byHeight,seats} from '../src/ui/goal-monday-layout';
import {assignBlock,halfViews,tripCost} from '../src/core/week-blocks';
import {deserialize,serialize} from '../src/core/save';
import {pendingLife} from '../src/core/life-night';
import {closeSeenScene,pickSeen} from '../src/core/seen';
import {bondView} from '../src/core/bond-scenes';
import {markSeen,pendingActivity} from '../src/core/activity';
import {finishShowDay} from '../src/core/stage-day';
import {dueOf,forceIncident} from '../src/core/incidents';
import {weekday,calOf} from '../src/core/calendar';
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
const only=(s:GameState,...ids:string[])=>{s.studio!.mission!.cards=ids.map(id=>({id,why:'plain' as const,title:themeTitle(id)}));return s};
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
  expect(s.phase).toBe('night');quiet(s);eveNight(s,R);untilContact(s,s.studio?.eve?.chat);return s;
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
  it('28개 목표 모두 제목 · 조건 · 하루에 하나씩 닷새가 있고 판정은 실제 기록 그대로다',()=>{
    for(const m of missions){const g=goalOf(m.id)!;expect(g,m.id).toBeTruthy();expect(themeTitle(m.id)&&g.done&&themeLine(m.id)&&g.line).toBeTruthy();expect(g.route).toHaveLength(5);expect(g.route.flat().join()).not.toContain('+')}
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

describe('주간 일정: 하루에 한 개',()=>{
  const row=(s:GameState,id:string)=>goalPlan(s,draft(s,R),R,F,{id}).days;
  it('모든 목표의 추천은 요일마다 하루 전체 활동 하나다',()=>{
    const s=monday(21);
    for(const m of missions){const w=draft(s,R),p=goalPlan(s,w,R,F,{id:m.id});if(!p.ok||!goalOf(m.id)!.route.flat().every(t=>!/^(talk|meal|mediate|\*|escort|photo|adshoot)/.test(t)))continue;
      for(const d of p.days)if(d.act!=='lesson')expect(d.halves,m.id+' '+d.name).toBeUndefined()}
    expect(row(s,'group-video').map(d=>d.act)).toEqual(['practice','joint','letter','dorm','live']);
    expect(row(s,'song').map(d=>d.act)).toEqual(['practice','practice','duo','dorm','joint']);
    expect(row(s,'rest').map(d=>d.act)).toEqual(['practice','joint','dorm','trip','free']);
  });
  it('단체 휴가는 넷이 여행을 다녀오면 달성이고, 60만 원을 낼 수 없으면 나오지 않는다',()=>{
    const s=only(monday(21),'rest'),w=draft(s,R),p=goalPlan(s,w,R,F,{id:'rest'});
    expect(themeTitle('rest')).toBe('단체 휴가');expect(p.peak).toBe(3);
    const v=previewWeek(s,p.next,R,F);
    expect(v.after.balance-v.now.balance).toBe(-600_000);expect(v.after.chemi).toBeGreaterThan(v.now.chemi);
    const poor=structuredClone(s);poor.company.balance=R.support.minBalance+500_000;
    expect(goalPlan(poor,draft(poor,R),R,F,{id:'rest'}).ok).toBe(false);
    expect(assignBlock(poor,draft(poor,R),R,3,'trip').error).toBe(R.weekBlocks.text.money);expect(tripCost()).toBe(600_000);
    begin(s,'rest');const money=s.company.balance;
    for(let d=0;d<3;d++){toNight(s);toMorning(s);quiet(s)}
    expect(weekResult(s)!.state).toBe('part');toNight(s);
    expect(weekResult(s)!.state).toBe('done');expect(money-s.company.balance).toBeGreaterThanOrEqual(600_000);
  });
  it('드는 돈은 회사 자금이 실제로 줄어드는 만큼만, 그날 카드와 한 주 합계에 한 번씩 보인다',()=>{
    const s=monday(21),money=(id:string,edits:Parameters<typeof editWeek>[4]=[])=>{const p=goalPlan(s,draft(s,R),R,F,{id}),v=previewWeek(s,editWeek(s,p.next,R,F,edits),R,F);
      return {week:weekFacts({before:v.now,after:v.after},goalOf(id)!,id).main.filter(f=>f.key==='money').map(f=>f.value),days:v.blocks.map(b=>dayFacts(b!).find(f=>f.key==='money')?.value),max:Math.max(...v.blocks.map(b=>dayFacts(b!).length))}};
    // 추천 일정은 레슨비를 넣지 않고, 레슨으로 바꾼 날에만 보인다(05-validation/week-balance-1225)
    expect(money('rap').week).toEqual([]);
    expect(money('rap',[{b:1,id:'lesson'}])).toMatchObject({week:['−15만원'],days:[undefined,'−15만원',undefined,undefined,undefined]});
    expect(money('rest')).toMatchObject({week:['−60만원'],days:[undefined,undefined,undefined,'−60만원',undefined]});
    expect(money('group-video').week).toEqual([]);expect(money('rest').max).toBeLessThanOrEqual(4);
  });
  it('카드가 없는 옛 주의 「회복」은 지금처럼 숙소에서 쉰 이틀로 센다',()=>{
    const m=missions.find(m=>m.id==='rest')!,row=(task:string,day:number)=>({day,task,parallel:{},minutes:0,id:'x',title:'',approach:'',grade:'success',members:[],note:''}) as never;
    const w={week:3,goal:2,receipts:[row('rest_dorm',21),row('rest_dorm',22)],mission:{selected:'rest'}} as never;
    expect(weeklyProgress(w).reached).toBe(true);
    expect(weeklyProgress({...(w as object),mission:{selected:'rest',cards:[]}} as never).reached).toBe(false);
    expect(reached(m,{week:3,receipts:[row('rest_out',21)],mission:{selected:'rest',cards:[]}} as never)).toBe(true);
  });
  it('요일 하나만 셈한 변화는 한 주를 다 셈한 것과 같다(활동 카드의 값)',()=>{
    const s=only(monday(21),'group-video','joint'),p=goalPlan(s,draft(s,R),R,F,{id:'group-video'}),before=serialize(s);
    for(let b=0;b<5;b++)for(const o of dayOptions(s,p,p.next,R,F,b)){
      const w=editWeek(s,p.next,R,F,[{b,id:o.id}]);
      expect(previewDay(s,w,R,F,b),b+' '+o.id).toEqual(previewWeek(s,w,R,F).blocks[b]);
    }
    expect(serialize(s)).toBe(before);
  });
  it('요일을 바꾸면 그날만 바뀌고, 확정할 때 그대로 들어가며 원래 활동으로 되돌릴 수 있다',()=>{
    const s=only(monday(21),'group-video','joint'),w=draft(s,R),p=goalPlan(s,w,R,F,{id:'group-video'}),before=serialize(s);
    for(let b=0;b<5;b++){
      const list=dayOptions(s,p,p.next,R,F,b);
      expect(list.length,String(b)).toBeGreaterThanOrEqual(10); // DEC-394: 넣을 수 있는 활동을 모두
      expect(list[0]).toMatchObject({kind:'rec',on:true});expect(new Set(list.map(o=>o.id)).size).toBe(list.length);
      for(const o of list.slice(1)){
        const next=editWeek(s,p.next,R,F,[{b,id:o.id}]),days=planDays(s,next,R).map(d=>d.act);
        expect(days[b]).toBe(o.id);expect(days.filter((_,i)=>i!==b)).toEqual(p.days.map(d=>d.act).filter((_,i)=>i!==b));
        expect(dayOptions(s,p,next,R,F,b)).toEqual(list.map(x=>({...x,on:x.id===o.id})));
      }
    }
    expect(planPeak('group-video',editWeek(s,p.next,R,F,[{b:4,id:'free'}]),R)).toBe(-1);
    expect(serialize(s)).toBe(before);
    expect(startTheme(s,R,F,'group-video',true,undefined,[{b:1,id:'duo'},{b:1,id:'free'},{b:3,id:'letter'}])).toBe('');
    if(s.studio!.mission!.intro)finishIntro(s.studio!);
    expect(goTheme(s,R)).toBe(true);
    expect([0,1,2,3,4].flatMap(d=>acts(s,d))).toEqual(['practice','practice','free','free','letter','letter','letter','letter','live','live']);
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
    // 밤에 레슨을 약속하는 답에는 드는 돈이 보인다
    expect(eveView(s,R,F)!.options.map(o=>[o.act,o.cost])).toEqual([['lesson',R.support.lesson.cost],['',undefined]]);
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
  it('넷이 연습한 밤의 물음은 숙소 창이 아니라 그 멤버의 LINK로 오고, 거기서 답한다',()=>{
    const s=begin(only(monday(21),'joint'),'joint');expect(swapToday(s,R,'joint')).toBe('');toNight(s);
    const e=s.studio!.eve!,v=eveView(s,R,F)!;
    expect(v).toMatchObject({place:'link',act:'joint',who:e.who});expect(v.options.map(o=>o.act)).toEqual(['duo','joint']);
    const own=()=>s.chat!.threads.filter(t=>t.tpl==='eve:joint');
    expect(own()).toHaveLength(1);expect(own()[0]).toMatchObject({id:e.chat,room:e.who});
    expect(own()[0]!.lines.map(l=>l.text)).toEqual(v.lines);
    // 그 밤에 옛 판으로 저장해 톡이 없던 저장도 한 번만 이어진다
    s.chat!.threads=s.chat!.threads.filter(t=>t.id!==e.chat);delete e.chat;eveLink(s,R,F);eveLink(s,R,F);expect(own()).toHaveLength(1);
    expect(answerEve(s,R,F,'duo')).toBe('');expect(own()[0]!.lines.some(l=>l.from==='manager')).toBe(true);
    toMorning(s);expect(acts(s)).toContain('duo');
  });
  it('묻지 않는 멤버의 말은 읽기만 하는 톡이라 다른 연락을 막지 않는다',()=>{
    for(const act of ['free','dinner','studio','photo'])expect(evePlace(act)).toBe('link');
    const s=begin(only(monday(21),'joint'),'joint');toNight(s);
    s.studio!.eve={day:s.day,act:'free',who:'T02'};eveLink(s,R,F);
    const t=s.chat!.threads.at(-1)!;
    expect(t).toMatchObject({tpl:'eve:free',room:'T02',status:'read',read:false});expect(t.lines).toHaveLength(1);
    expect(s.studio!.eve.chat).toBeUndefined();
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
  it('쉬는 날과 목표 날은 덮지 않고, 넣을 날이 없으면 묻지 않는다',()=>{
    // 단체 휴가: 화요일 합동 연습 뒤는 숙소 휴식 · 근교 여행 · 자유 시간뿐이다
    const r=begin(only(monday(21),'rest'),'rest');
    toNight(r);toMorning(r);quiet(r);expect(acts(r)).toContain('joint');toNight(r);
    expect(r.studio!.eve?.act).toBe('joint');expect(wishDay(r,r.studio!,R,F,{act:'duo'})).toBeUndefined();
    expect(eveView(r,R,F)).toMatchObject({plain:true,options:[],lines:[]});
    // 합동 영상: 내일(수)이 막히면 쉬는 목요일과 찍는 금요일 대신 들어갈 날이 없다
    const g=begin(only(monday(21),'group-video'),'group-video');
    toNight(g);toMorning(g);quiet(g);toNight(g);
    expect(wishDay(g,g.studio!,R,F,{act:'joint'})).toBe(2);
    g.studio!.pinned=['2-am','2-pm'];expect(wishDay(g,g.studio!,R,F,{act:'joint'})).toBeUndefined();
  });
  it('약속한 날이 그사이 쉬는 날이 되면 그날을 지키고 다음 날로 넘긴다',()=>{
    const s=tuesday();expect(answerEve(s,R,F,'joint')).toBe('');expect(s.studio!.eve!.to).toBe(2);
    const next=structuredClone(s);delete next.studio!.wish;toMorning(next);
    const dorm=placeToken(next,openPlan(draft(next,R)),R,2,'dorm');expect(dorm.error).toBe('');
    const [am,pm]=dayJobs(dorm.next,2);s.studio!.calendar[2]=am!;s.studio!.afternoons![2]=pm!;
    toMorning(s);expect(acts(s)).toEqual(['dorm','dorm']);expect(s.studio!.wish?.day).toBe(3);
  });
  it('답이 내일이 아닌 날에 들어가면 「내일」 대신 그 요일로 말한다',()=>{
    const s=tuesday(),w=s.studio!;w.pinned=['2-am','2-pm'];
    expect(eveView(s,R,F)!.options.map(o=>o.label)).toEqual(['목요일에 넷이 맞춰 보자','둘이 한 번 더 해 보자']);
    expect(answerEve(s,R,F,'joint')).toBe('');
    const said=s.chat!.threads.find(t=>t.id===s.studio!.eve!.chat)!.lines.map(l=>l.text);
    expect(said).toContain('목요일에 넷이 맞춰 보자');expect(said.some(t=>t.startsWith('목요일 '))).toBe(true);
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
    toMorning(s);expect(s.goalLog).toHaveLength(1);expect(s.goalLog![0]).toMatchObject({week:3,id:'joint',state:'done',title:'둘의 합'});
    // 지나온 길에 「달성」이 두 번 나오지 않는다
    expect(JSON.stringify(wallTiles(s)).match(/달성/g)).toHaveLength(1);
  });
  it('반만 했으면 부분 진행, 하나도 없으면 미진행',()=>{
    const s=begin(only(monday(21),'practice'),'practice');toNight(s);
    expect(weekResult(s)!.state).toBe('part');
    s.studio!.receipts=[];expect(weekResult(s)!.state).toBe('none');
  });
  it('달성한 둘의 박자 다음 주에는 넷이 잇는 목표가 나온다',()=>{
    const s=monday(28);delete s.studio;s.goalLog=[{week:3,day:25,id:'joint',title:'둘의 합',state:'done',line:''}];
    prepareMissions(s,R);prepareThemes(s,R,F);
    const c=s.studio!.mission!.cards!.find(c=>c.id==='practice');
    expect(c).toMatchObject({why:'follow',title:'단체 연습'});
  });
  it('추천 일정이 닿지 않으면 닿는다고 하지 않는다',()=>{const s=monday(21);expect(planReaches('rest',{...draft(s,R),jobs:[],calendar:{},afternoons:{}},R)).toBe(false)});
});

describe('월요일 포스터의 키',()=>{
  it('머리 높이는 키 순서를 따르고 작은 사람이 앞에 선다',()=>{
    const four=byHeight(seats(4,200,400,50,80),[177,181,185,188]);
    expect(four.map(m=>m.y)).toEqual([...four.map(m=>m.y)].sort((a,b)=>b-a));
    expect(four[3]!.y).toBe(50);expect(four[0]!.y).toBeCloseTo(50+80*.4);
    expect(four.map(m=>m.z)).toEqual([4,3,2,1]);
  });
  it('키를 모르거나 같으면 나란히, 차이가 커도 정해진 만큼만 내려간다',()=>{
    expect(byHeight(seats(2,100,200,40,60),[null,undefined]).map(m=>[m.y,m.z])).toEqual([[40,1],[40,1]]);
    expect(byHeight(seats(2,100,200,40,60),[150,199])[0]!.y).toBeCloseTo(40+60*.4);
  });
});

describe('직접 플레이에서 나온 오류',()=>{
  it('한 주의 체력은 처음과 끝을 보이고, 요일 칸은 그날 값 그대로',()=>{
    const s=monday(21),v=previewWeek(s,goalPlan(s,draft(s,R),R,F,{id:'rest'}).next,R,F),d={before:v.now,after:v.after};
    const avg=(x:{members:{stamina:number}[]})=>Math.round(x.members.reduce((a,m)=>a+m.stamina,0)/x.members.length);
    const f=weekFacts(d,{line:''},'rest'),st=[...f.main,...f.more].find(x=>x.key==='stamina');
    expect(avg(d.before)).not.toBe(avg(d.after));expect(st?.value).toBe(avg(d.before)+' → '+avg(d.after));
    expect(dayFacts(d,9).find(x=>x.key==='mental')?.value).toMatch(/^[+−]/);
  });
  it('일정을 확정하기 전 월요일의 톡도 그날 밤까지 기다린다고 보인다',()=>{
    const s=begin(only(monday(21),'joint'),'joint');s.studio!.week=2;s.studio!.plan!.daily=true;s.incidents=[];
    const i=forceIncident(s,'late_night',[s.members[0]!.id])!;
    expect(dueOf(s,i)).toBe(s.day*1440+1439);
    s.day+=1;expect(dueOf(s,i)).toBe(i.deadline); // 화요일부터는 확정한 주의 규칙을 따른다
  });
  it('이야기 판의 첫날은 월요일',()=>expect([0,4,7,21].map(d=>weekday(d,calOf(monday(21),F)))).toEqual([0,4,0,0]));
});

it('월요일 합동 연습 추천에도 초반 훈련 보너스를 반영하고 체력과 비용은 유지한다',()=>{
  const s=monday(21);
  const plan=goalPlan(s,draft(s,R),R,F,{id:'joint'});
  expect(plan.ok).toBe(true);
  const normal={...R,growth:{...R.growth,earlyTraining:1}};
  const before=previewWeek(s,plan.next,normal,F).after;
  const after=previewWeek(s,plan.next,R,F).after;
  expect(after.average).toBeGreaterThan(before.average);
  expect(after.balance).toBe(before.balance);
  expect(after.members.map(m=>m.stamina)).toEqual(before.members.map(m=>m.stamina));
});
