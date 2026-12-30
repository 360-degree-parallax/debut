// DEC-374 연습실 라이브: 끝난 하루의 실제 결과만, 카드의 한두 사람만, 그 사람의 그림만 쓰는지. 게임의 값은 하나도 바꾸지 않는지.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {serialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';
import {CARD_TEXT,dayCards,methodNo} from '../src/core/morning-card';
import {confirmMorning,setPick,visitsOn} from '../src/core/morning-detail';
import {liveLines,lineMs,beats,cutSet,liveParts,PACE,practicePath,resultArt,shotsOf,watched,type Cue} from '../src/ui/practice-live';
import {points} from '../src/core/points';
import {SCENE_FOCUS} from '../src/ui/scene-focus';
import CARD from '../data/morning-card.json';
import NOTES from '../data/practice-lines.json';
import type {GameState} from '../src/core/model';

const files=Object.keys(import.meta.glob('../public/art/practice/*.webp',{query:'?url'})).map(p=>p.replace('../public/',''));
const has=(p:string)=>files.includes(p);
const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  for(let i=0;i<40;i++){const t=tutPick(s,R,s.phase==='night'?'night':'morning');if(!t)break;act.tut.done(s,t.id)}
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
function day(id:string,seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=70;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  for(const m of s.members)m.state.stamina=90;
  ensureHand(s,R);quiet(s);
  const r=assignBlock(s,draft(s,R),R,0,id);expect(r.error,id).toBe('');s.studio=r.next;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  return s;
}
function finish(s:GameState,seenIds=new Set<string>()){
  for(let i=0;i<10&&s.phase!=='night';i++){quiet(s);act.week.run(s,()=>true,{morning:true})}
  expect(s.phase).toBe('night');
  return liveParts(s,seenIds,has);
}

describe('그림 고르기',()=>{
  const cue=(c:Partial<Cue>):Cue=>({act:'practice',...c});
  it('받은 그림은 모두 자리표에 있고 이름이 사람 · 묶음 · 단계로 풀린다',()=>{
    expect(files).toHaveLength(570);
    for(const p of files){expect(p).toMatch(/^art\/practice\/T(01|02|03|20)-[a-z]+(\d\d)?-(mid|good|bad)\.webp$/);expect(SCENE_FOCUS[p],p).toBeDefined()}
  });
  it('연습하는 그림이 있으면 성공 · 실패 그림도 꼭 있다. 없는 것은 같은 사람의 같은 종목에서 빌린다(DEC-444)',()=>{
    const lent:string[]=[];
    for(const p of files.filter(x=>x.endsWith('-mid.webp'))){
      const set=p.slice('art/practice/'.length,-'-mid.webp'.length);
      if(/-(clinic|leave|lead)$/.test(set))continue;
      for(const st of ['good','bad'] as const){
        const src=resultArt(set,st,has);
        expect(src,set+' '+st).toBeDefined();
        expect(src!.startsWith('art/practice/'+set.slice(0,4)),src).toBe(true);
        expect(src!.endsWith('-'+st+'.webp'),src).toBe(true);
        if(src!==practicePath(set,st)){lent.push(set+' '+st);expect(resultArt(set,st,has)).toBe(src)}
        else expect(has(src)).toBe(true);
      }
    }
    expect(lent.length).toBeGreaterThan(0);
    expect(resultArt('T01-clinic','bad',p=>p.includes('-dance-'))).toBeUndefined();
  });
  it('고른 연습의 그림 → 그 종목 → 같은 종목의 다른 연습 차례이고, 다른 사람 그림은 쓰지 않는다',()=>{
    const only=(...sets:string[])=>(p:string)=>sets.some(x=>p===practicePath(x,'mid'));
    const n=methodNo('dance','동작 정리'),no='T01-dance'+String(n).padStart(2,'0');
    expect(n).toBeGreaterThan(0);
    expect(cutSet('T01',cue({focus:'dance',method:'동작 정리'}),only(no,'T01-dance'))).toBe(no);
    expect(cutSet('T01',cue({focus:'dance',method:'동작 정리'}),only('T01-dance'))).toBe('T01-dance');
    expect(cutSet('T01',cue({focus:'dance',method:'동작 정리'}),only('T01-dance09'))).toBe('T01-dance09');
    expect(cutSet('T01',cue({focus:'dance',method:'동작 정리'}),only('T02-dance','T01-vocal'))).toBeUndefined();
    expect(cutSet('T01',cue({act:'mock',focus:'dance'}),only('T01-mock','T01-dance'))).toBe('T01-mock');
    expect(cutSet('T01',cue({}),()=>true)).toBeUndefined();
  });
  it('보여 주는 사람은 둘까지이고 그림이 있는 사람이 먼저다',()=>{
    const four=['T01','T02','T03','T20'],only=(p:string)=>/^art\/practice\/T(03|20)-dance-mid/.test(p);
    expect(watched(four,()=>cue({focus:'dance'}),only)).toEqual(['T03','T20']);
    expect(watched(four,()=>cue({focus:'dance'}),()=>false)).toEqual(['T01','T02']);
    expect(watched(['T20'],()=>cue({focus:'dance'}),()=>false)).toEqual(['T20']);
  });
  it('한 사람의 연습은 그림 한 장(DEC-434)이고, 결과 그림은 연습이 다 끝난 뒤 그 사람의 성공 · 실패에 맞는 것만',()=>{
    const r=shotsOf(['T01','T02'],()=>cue({focus:'dance'}),id=>id==='T01',p=>/-dance-/.test(p));
    expect(r.before.map(x=>x.who+x.stage)).toEqual(['T01mid','T02mid']);
    expect(r.after.map(x=>x.who+x.stage)).toEqual(['T01good','T02bad']);
    expect(shotsOf(['T01'],()=>cue({focus:'dance'}),()=>undefined,()=>true).after).toEqual([]);
  });
});

describe('연습하는 그림이 아직 없는 결과 그림(DEC-445)',()=>{
  const cue=(c:Partial<Cue>):Cue=>({act:'practice',...c});
  it('고른 연습의 성공 · 실패 그림이 있으면 연습하는 그림을 빌렸어도 그 결과를 보여 준다',()=>{
    const n='T02-dance'+String(methodNo('dance','실수 후 복귀')).padStart(2,'0');
    // 이 연습의 그림이 채워져(DEC-457), 연습하는 그림만 없는 것으로 두고 살핀다
    const no=practicePath(n,'mid'),part=(p:string)=>p!==no&&has(p);
    expect(has(practicePath(n,'good'))&&has(practicePath(n,'bad'))).toBe(true);
    for(const [good,stage] of [[true,'good'],[false,'bad']] as const){
      const r=shotsOf(['T02'],()=>cue({focus:'dance',method:'실수 후 복귀'}),()=>good,part);
      expect(r.before[0]!.src).toBe(practicePath('T02-dance','mid'));
      expect(r.after[0]!.src).toBe(practicePath(n,stage));
    }
  });
  it('앞에서 이끄는 그림은 넷이 함께하는 연습에서만 나온다',()=>{
    const c={focus:'dance' as const,method:'대형 맞추기'};
    expect(shotsOf(['T03','T02'],()=>cue({act:'joint',...c}),()=>true,has)).toMatchObject({before:[{src:practicePath('T03-lead','mid')},{}],after:[{},{src:practicePath('T02-lead','good')}]});
    expect(shotsOf(['T01'],()=>cue({act:'joint',...c}),()=>true,has).after[0]!.src).toBe(practicePath('T01-lead','good'));
    for(const id of ['T01','T02','T03'])for(const x of Object.values(shotsOf([id],()=>cue(c),()=>true,has)).flat())expect(x.src).not.toContain('-lead');
  });
  it('거울 없이 하는 날은 종목에 상관없이 그 그림의 결과가 나온다(DEC-450)',()=>{
    for(const focus of ['dance','charm'] as const)for(const [good,stage] of [[true,'good'],[false,'bad']] as const)
      expect(shotsOf(['T02'],()=>cue({focus,method:'거울 없이 진행'}),()=>good,has)).toMatchObject({before:[{src:practicePath('T02-team','mid')}],after:[{src:practicePath('T02-team',stage)}]});
  });
  it('받은 결과 그림은 하나도 빠짐없이 어딘가에서 나온다',()=>{
    const seen=new Set<string>();
    for(const id of ['T01','T02','T03','T20'])for(const act of ['practice','mock','live','rehearsal','clinic','leave','joint'])
      for(const [focus,names] of Object.entries(CARD.solo))for(const method of [undefined,'거울 없이 진행',...names.map(x=>x.name)])for(const good of [true,false]){
        const r=shotsOf([id],()=>cue({act,focus:focus as Cue['focus'],method}),()=>good,has);
        for(const x of [...r.before,...r.after])if(x.src)seen.add(x.src);
      }
    expect(files.filter(p=>!seen.has(p))).toEqual([]);
  });
});

describe('끝난 하루',()=>{
  it('혼자 연습: 고른 카드의 사람과 연습이 오전 · 오후로 나오고 결과가 정산과 같다',()=>{
    const s=day('practice'),w=draft(s,R),list=dayCards(s,w,R),pick=list[0]!.cards.find(c=>c.who.length===1)!;
    s.studio=w;expect(setPick(s,R,'am',pick.id)).toBe('');confirmMorning(s,R);
    const parts=finish(s),am=parts.find(p=>p.half==='am')!;
    expect(visitsOn(s,70).find(v=>v.half==='am')!.name).toBe(pick.name);
    expect(am.title).toBe(pick.name);expect(am.people).toEqual(pick.who);
    expect(parts.length).toBe(2);
    for(const p of parts){
      expect(p.people.length).toBeLessThanOrEqual(2);
      for(const x of [...p.before,...p.after]){expect(p.people).toContain(x.who);if(x.src){expect(has(x.src)).toBe(true);expect(x.src).toContain('/'+x.who+'-')}}
      for(const r of p.result){
        const rc=s.studio!.receipts.find(x=>x.day===70&&x.members.includes(r.id)&&s.results.find(c=>c.id===x.id)!.minute<=p.end&&s.results.find(c=>c.id===x.id)!.minute-x.minutes>=p.start)!;
        expect(r.good).toBe(['great','success'].includes(rc.grade));
      }
      // 하루에 오른 만큼을 모두 더한 값이 지금 실력을 넘지 않는다
      for(const g of p.gains)expect(g.from+g.by).toBeLessThanOrEqual(points(100,R));
    }
  });
  it('지문과 발화를 2~4줄로 나누고 매니저가 방문한 방의 인물만 말한다',()=>{
    for(const scripts of Object.values(NOTES))for(const lines of scripts){
      expect(lines.length).toBeGreaterThanOrEqual(2);
      expect(lines.length).toBeLessThanOrEqual(4);
      for(const line of lines)expect(line).toMatch(/[.?!]$/);
    }
    let good=0,bad=0;
    for(const id of ['practice','duo','joint'])for(let seed=1;seed<=6;seed++){
      const s=day(id,seed);s.studio=draft(s,R);confirmMorning(s,R);
      for(const p of finish(s)){
        expect(new Set(p.notes.map(n=>n.text)).size).toBe(p.notes.length);
        expect(p.notes.length).toBeGreaterThanOrEqual(2);
        for(const n of p.notes)if(n.id)expect(p.people).toContain(n.id);
        for(const r of p.result){
          const end=p.after.find(b=>b.who===r.id);
          if(end)expect(end.stage).toBe(r.good?'good':'bad');
          r.good?good++:bad++;
        }
        expect(beats([p]).find(b=>b.done)!.at).toBeGreaterThanOrEqual(p.notes.reduce((a,n)=>a+lineMs(n.text),0));
      }
    }
    expect(good).toBeGreaterThan(0);expect(bad).toBeGreaterThan(0);
  });
  it('페어 대사는 순서에 무관하게 실제 화자에게, 없는 새벽 연락은 쓰지 않는다',()=>{
    const s=day('duo'),ids=['T20','T01'];
    const lines=liveLines(s,ids,ids,'발 위치 맞추기','train_joint','댄스','am');
    expect(lines.map(n=>n.id)).toEqual(['T20','','T20','T01']);
    expect(lines[1]!.text).toContain('표승재');
    expect(liveLines(s,['T02'],['T02'],'집중 레슨','lesson_ext','보컬','am').some(n=>n.text.includes('새벽'))).toBe(false);
    expect(liveLines(s,['T01'],['T01'],'대형 맞추기','train_team4','댄스','am').some(n=>n.text.includes('남도하'))).toBe(false);
  });
  it('호흡은 끝난 뒤의 칸을 보이고, 같은 짝이 오후에 더 올랐으면 오전에는 그만큼 뺀다(DEC-412)',()=>{
    const s=day('practice'),label=CARD_TEXT.sync;
    confirmMorning(s,R);finish(s);
    const v=visitsOn(s,s.day).filter(x=>x.place!=='office');
    expect(v.length).toBe(2);
    for(const x of v)Object.assign(x,{gain:true,rel:'sync',ids:['T02','T20'],who:['T02','T20']});
    const show=(n:number)=>{s.duoSync={'T02|T20':{n,day:s.day}} as never;return liveParts(s,new Set(),has).flatMap(p=>p.rel?.label===label?[p.rel.meter]:[])};
    const max=R.duoPractice.max;
    expect(show(4)).toEqual([{to:3,max},{to:4,max}]);
    expect(show(1).at(-1)).toEqual({to:1,max});
  });
  it('숙소 휴식에는 연습 결과나 성장을 만들지 않고 이미 본 일정은 다시 재생하지 않는다',()=>{
    const rest=day('dorm');rest.studio=draft(rest,R);confirmMorning(rest,R);
    const idle=finish(rest).filter(p=>p.task==='rest_dorm');
    expect(idle.length).toBeGreaterThan(0);
    for(const p of idle){expect(p.gains).toEqual([]);expect(p.result).toEqual([]);expect(p.notes.length).toBeGreaterThanOrEqual(2)}
    const s=day('duo');s.studio=draft(s,R);confirmMorning(s,R);
    const parts=finish(s),was=serialize(s);
    expect(parts.length).toBeGreaterThan(0);
    liveParts(s,new Set(),has);expect(serialize(s)).toBe(was);
    expect(liveParts(s,new Set(s.studio!.receipts.map(r=>r.id)),has)).toEqual([]);
  });
  it('차례표는 빈틈없이 이어지고 한 칸은 너무 빨리 지나가지 않는다',()=>{
    const s=day('duo');s.studio=draft(s,R);confirmMorning(s,R);
    const parts=finish(s),list=beats(parts);
    let at=0;for(const b of list){expect(b.at).toBeCloseTo(at);at+=b.ms}
    parts.forEach((_,i)=>{const own=list.filter(b=>b.part===i);expect(own.reduce((n,b)=>n+b.ms,0)).toBeGreaterThanOrEqual(PACE.minPart-1);expect(own.at(-1)!.done).toBe(true);expect(own[0]!.done).toBe(false)});
    expect(at).toBeLessThan(40000);
  });
});
