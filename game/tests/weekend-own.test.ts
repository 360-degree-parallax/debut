// 네 사람이 따로 보내는 주말(주말 1안 「네 칸」). 한 번만 반영 · 같이 가지 않은 세 사람 · 예약 보호 · 저장
import {describe,expect,it} from 'vitest';
import script from '../data/weekend-own.json';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {roomView,storyWeekend} from '../src/core/weekend-room';
import {fourOf,fourOpen,fourView,joinState,planFour,settleFour,wishLine} from '../src/core/life/weekend-own';
import {book} from '../src/core/life/shared';
import {chooseLife,lifeNight} from '../src/core/life/index';
import {visitDays} from '../src/core/life/outing';
import {tutPick} from '../src/core/tutscene';
import {ensureLife} from '../src/core/life';
import {people} from '../src/core/weekend';
import {draft} from '../src/core/studio';
import {DB} from '../src/core/stat';
import type {GameState} from '../src/core/model';
// @ts-ignore 툴의 자료
import {events} from '../tools/event-tool/build.mjs';

const FOUR=['T01','T02','T03','T20'];
function at(day=33){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar={day0Weekday:0,comebacks:[]} as never;s.firstWeek08={personal:[],free:true} as never;
  s.checkpoint.day=300;ensureHand(s,R);
  for(const m of s.members){m.state.stamina=70;m.state.mental=70;m.state.motivation=50}
  return s;
}
const clear=(s:GameState)=>{for(let k=0;k<9;k++){const x=tutPick(s,R,s.phase==='night'?'night':'morning');if(!x)break;act.tut.done(s,x.id)}act.chat.decline(s)};
const open=(s:GameState)=>{act.weekendRoom.open(s);return fourOf(s)!};
const member=(s:GameState,id:string)=>s.members.find(m=>m.id===id)!;
const combi=(s:GameState)=>Object.values(s.rel.pairs).reduce((n,p)=>n+p.combi,0);

describe('네 칸 주말',()=>{
  it('토요일에 넷의 할 일이 정해지고 다시 열어도 같다',()=>{
    const s=at(),four=open(s);
    expect(storyWeekend(s)).toBe(false);expect(fourOpen(s)).toBe(true);
    expect(four.rows.map(r=>r.id).sort()).toEqual([...FOUR].sort());
    expect(four.rows.filter(r=>r.with)).toHaveLength(2);
    const [i,j]=four.rows.flatMap((r,k)=>r.with?[k]:[]);expect(j).toBe(i!+1);
    const t=deserialize(serialize(s));act.weekendRoom.open(t);expect(fourOf(t)).toEqual(four);
    expect(planFour(s,R)).toEqual(planFour(t,R));
  });
  it('같이 가면 그 사람과 나머지 셋이 한 번씩만 반영된다',()=>{
    const s=at(),four=open(s),id=four.rows.find(r=>r.kind==='taste')!.id,chemi=s.rel.mgr[id]!.chemi,xp=s.manager.xp.mind??0,pairs=combi(s);
    expect(act.weekendRoom.choose(s,id)).toBe(true);
    expect(s.rel.mgr[id]!.chemi).toBeGreaterThan(chemi);
    expect((s.manager.xp.mind??0)-xp).toBeCloseTo(R.weekendRoom.xp.outing);
    expect(combi(s)-pairs).toBe(R.worldWeekend.pair);
    for(const r of fourOf(s)!.rows)if(!r.with)expect(r.got?.motivation).toBe(R.worldWeekend.effects.taste.motivation);
    const once=serialize(s);
    for(const again of [id,'T01','solo'])expect(act.weekendRoom.choose(s,again)).toBe(false);
    expect(settleFour(s,R)).toBe(false);expect(act.weekendRoom.go(s)).toBe(false);expect(act.weekendRoom.answer(s,-1)).toBe(false);
    expect(serialize(s)).toBe(once);
  });
  it('토요일 밤에 둘이 보낸 시간과 직접 방문이 다시 들어가지 않는다',()=>{
    const s=at(),id=open(s).rows.find(r=>!r.with)!.id;act.weekendRoom.choose(s,id);
    const pairs=combi(s),rel=structuredClone(s.rel.mgr[id]);s.phase='night';
    expect(chooseLife(s,id,'visit',R)).toBe(false);lifeNight(s,R);
    expect(combi(s)).toBe(pairs);expect(s.rel.mgr[id]).toEqual(rel);expect(visitDays(s,id,R)).toEqual([s.day]);
  });
  it('누구와 가면 그 주의 주말 사건은 다음 차례에 그대로 온다',()=>{
    const s=at(),id=open(s).rows.find(r=>!r.with)!.id,pick=s.weekendRoom!.now!.pick;
    act.weekendRoom.choose(s,id);expect(roomView(s)!.a).toBeUndefined();
    s.day+=7;s.phase='morning';act.weekendRoom.open(s);expect(s.weekendRoom!.now!.pick).toBe(pick);
  });
  it('둘이 나가려던 사람과 가면 남은 사람은 자기 취미로 보낸다',()=>{
    const s=at(),r=open(s).rows.find(x=>x.with)!,pairs=combi(s);
    act.weekendRoom.choose(s,r.id);
    expect(fourOf(s)!.rows.every(x=>!x.with)).toBe(true);expect(fourOf(s)!.rows.find(x=>x.id===r.with)!.kind).toBe('taste');
    expect(combi(s)).toBe(pairs);
  });
  it('혼자 쉬면 원래 있던 주말 사건이 열리고, 끝나면 넷의 결과가 나온다',()=>{
    const s=at(75);open(s);const pick=s.weekendRoom!.now!.pick;expect(pick).toBe('out-0');
    act.weekendRoom.choose(s,'solo');expect(act.weekendRoom.go(s)).toBe(true);
    expect(roomView(s)!.answers).toHaveLength(2);expect(fourOf(s)!.done).toBeUndefined();
    act.weekendRoom.answer(s,1);act.weekendRoom.night(s);expect(fourOf(s)!.done).toBe(true);
    expect(fourOf(s)!.choice).toBe('solo');expect(s.weekendRoom!.now!.gain).toBeTruthy();
  });
  it('고르지 않고 넘겨도 넷의 주말은 지나가고 월요일 소식에 한 줄이 남는다',()=>{
    const s=at();open(s);clear(s);
    let r='';for(let i=0;i<4&&r!=='monday';i++){r=act.weekendRoom.leave(s);if(r==='choice')clear(s)}
    expect(r).toBe('monday');expect(fourOf(s)).toBeUndefined();
    const w=s.weekendRoom!.wish!;expect(s.briefing).toContain(script.members[w.member as 'T01'].wish[w.skill]);
  });
});
describe('잡힌 일정과 상태가 먼저',()=>{
  it('급한 일정이 있는 멤버는 데려가거나 둘이 내보내지 않는다',()=>{
    const s=at();s.urgentBooked=[{card:{uid:'x',task:'train_team4',approach:null,members:['T03'],kind:'urgent',expires:40} as never,approach:'plain',day:s.day}];
    const row=open(s).rows.find(r=>r.id==='T03')!;
    expect(row).toEqual({id:'T03',kind:'job'});expect(joinState(s,'T03',R)).toBe('booked');
    expect(act.weekendRoom.choose(s,'T03')).toBe(false);expect(fourOpen(s)).toBe(true);
    act.weekendRoom.choose(s,'T01');expect(fourOf(s)!.rows.find(r=>r.id==='T03')!.got).toBeUndefined();
  });
  it('약속한 멤버와 가면 약속을 지킨 것이 되고 한 번만 센다',()=>{
    const s=at(),b=book(s);b.numbers.dueT02=s.day;b.numbers.byLinkT02=1;
    expect(open(s).rows.find(r=>r.id==='T02')!.kind).toBe('promise');
    act.weekendRoom.choose(s,'T02');
    expect(fourView(s).find(v=>v.id==='T02')).toMatchObject({with:undefined,art:script.members.T02.walk.art,tag:'promise',joined:true});
    expect(b.numbers.dueT02).toBeUndefined();expect(b.numbers.keptT02).toBe(1);expect(s.rel.mgr.T02!.promisesKept).toBe(1);
    expect(b.memos!.filter(m=>m.member==='T02'&&m.kind==='kept')).toHaveLength(1);
    s.phase='night';expect(chooseLife(s,'T02','keep',R)).toBe(false);lifeNight(s,R);expect(b.memos!.some(m=>m.kind==='broken')).toBe(false);
  });
  it('금요일에 받아 둔 약속이 있으면 매니저는 멤버와 가지 않는다',()=>{
    const s=at(),w=draft(s,R);w.personal={'5-am':people[0]!.name};s.studio=w;open(s);
    expect(s.weekendRoom!.now!.pick).toBe('meet-0');
    for(const id of FOUR)expect(act.weekendRoom.choose(s,id)).toBe(false);
    expect(act.weekendRoom.choose(s,'solo')).toBe(true);expect(s.weekendRoom!.now!.pick).toBe('meet-0');
  });
  it('지친 멤버는 쉬고, 마음이 힘든 멤버와 풀지 못한 일이 있는 멤버는 혼자 걷는다',()=>{
    const s=at();member(s,'T01').state.stamina=20;member(s,'T02').state.mental=20;
    ensureLife(s).rifts=[{member:'T03',day:s.day-3,reason:'x'}];
    const rows=open(s).rows,kind=(id:string)=>rows.find(r=>r.id===id)!;
    expect(kind('T01').kind).toBe('rest');expect(kind('T02').kind).toBe('walk');expect(kind('T03')).toEqual({id:'T03',kind:'walk',why:'trace'});
    act.weekendRoom.choose(s,'solo');act.weekendRoom.leave(s);
    expect(rows.every(r=>!r.with)).toBe(true);
  });
  it('사이가 틀어진 둘은 같이 나가지 않는다',()=>{
    const s=at();for(const p of Object.values(s.rel.pairs))p.crack=60;
    expect(open(s).rows.every(r=>r.kind==='taste')).toBe(true);
  });
  it('이번 주에 자주 만난 멤버는 고를 수 없다',()=>{
    const s=at();book(s).text.visitDaysT01=[1,2,3,4].map(n=>s.day-n).join(',');open(s);expect(joinState(s,'T01',R)).toBe('often');
  });
});
describe('월요일로 이어지는 일',()=>{
  it('바란 연습을 해 줬는지에 따라 다음 주말이 달라진다',()=>{
    for(const kept of [true,false]){
      const s=at(),id=open(s).rows.find(r=>!r.with)!.id;act.weekendRoom.choose(s,id);
      const w=s.weekendRoom!.wish!;expect(w.member).toBe(id);expect(wishLine(s)).not.toBe('');
      if(kept)member(s,id).skills[w.skill]+=2;
      const t=deserialize(serialize(s));t.day+=7;t.phase='morning';
      const four=open(t),row=four.rows.find(r=>r.id===id)!;
      if(kept)expect([four.met,row.why]).toEqual([w.skill,'met']);else expect(row).toEqual({id,kind:'practice',key:w.skill});
    }
  });
  it('본 주말과 답을 이벤트맵의 id로 적는다',()=>{
    const s=at(),four=open(s),row=four.rows.find(r=>r.kind==='taste')!,pair=four.rows.find(r=>r.with)!;
    act.weekendRoom.choose(s,row.id);
    const seen=s.story!.seen,ids=new Set((events as {id:string;beats:{id:string}[]}[]).flatMap(e=>[e.id,...e.beats.map(b=>e.id+'#'+b.id)]));
    expect(seen['WEEKEND/own-'+row.id+'#'+row.key+'=join']).toBe(s.day);
    expect(Object.keys(seen).some(k=>k.startsWith('WEEKEND/duo-')&&k.includes(pair.key!))).toBe(true);
    const wrote=Object.keys(seen).filter(k=>/^WEEKEND\/(own|duo)-/.test(k));
    for(const k of wrote)expect([...ids],k).toContain(k.replace(/=.*$/,'').replace(/#main$/,''));
    // 넷 가운데 하나는 답이 있고, 다시 결산해도 더 적지 않는다
    const n=JSON.stringify(seen);settleFour(s,R);expect(JSON.stringify(s.story!.seen)).toBe(n);
  });
  it('이벤트맵에서 닫은 취미와 둘의 주말은 고르지 않는다',()=>{
    const s=at(),four=planFour(s,R),row=four.rows.find(r=>r.kind==='taste')!,pair=four.rows.find(r=>r.with)!,was=structuredClone(DB.marks);
    const duo=Object.keys(script.pairs).find(k=>k.includes(pair.id)&&k.includes(pair.with!))!,shut={if:{ev:'없음/x'}} as never;
    try{
      DB.marks['WEEKEND/own-'+row.id+'#'+row.key]=shut;DB.marks['WEEKEND/duo-'+duo+'#main']=shut;
      const next=planFour(s,R);
      expect(next.rows.find(r=>r.id===row.id)).not.toMatchObject({kind:'taste',key:row.key});
      expect(next.rows.find(r=>r.id===pair.id)?.with).not.toBe(pair.with);
      expect(next.rows).toHaveLength(4);
    }finally{for(const k of Object.keys(DB.marks))if(!(k in was))delete DB.marks[k];Object.assign(DB.marks,was)}
  });
  it('네 칸이 없던 저장도 그대로 이어진다',()=>{
    const s=at();s.weekendRoom={turn:2,visits:{},items:[],now:{week:Math.floor(s.day/7),pick:'out-2',stage:'news'}};
    const t=deserialize(serialize(s));act.weekendRoom.open(t);expect(fourOf(t)).toBeUndefined();expect(act.weekendRoom.go(t)).toBe(true);
    t.phase='night';const pairs=combi(t);lifeNight(t,R);expect(combi(t)-pairs).toBe(3);
  });
});
it('원고에 네 사람 · 여섯 짝이 모두 있고 그림이 있다',()=>{
  const files=Object.keys(import.meta.glob('../public/art/day/*.webp'));
  expect(Object.keys(script.members)).toEqual(FOUR);expect(Object.keys(script.pairs)).toHaveLength(6);
  const arts=[...Object.values(script.members).flatMap(m=>[m.rest,m.walk,...m.taste,m.practice].map(x=>x.art)),...Object.values(script.pairs).flat().map(x=>x.art),...FOUR.map(id=>'escort-'+id)];
  for(const a of arts)expect(files,a).toContain('../public/art/day/'+a+'.webp');
});
