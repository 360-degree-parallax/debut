// 약속 · 비밀 · 개인 목표 LINK의 칸과 답이 이벤트맵의 칸과 답과 같아야, 툴에서 건 조건과 지표가 게임에서 먹는다.
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {book} from '../src/core/life/shared';
import {chooseLife} from '../src/core/life/index';
import {askOptions,sendAsk} from '../src/core/life/ask';
import {memoOptions,sendMemo} from '../src/core/life/memo';
import {sendStory,storyOptions} from '../src/core/life/story-link';
import {ensureChat,replyChat,threadOptions} from '../src/core/chat';
import {resumeInvite,sendInvite} from '../src/core/life/invite';
import {sendPlaceNext,spotOptions,startVisit,visitOption} from '../src/core/life/place';
import script from '../data/world-place.json';
import {goals} from '../src/core/life/stories';
import {bare,threadKey} from '../src/core/story-mark';
import type {GameState} from '../src/core/model';
// @ts-ignore 툴의 자료
import {events} from '../tools/event-tool/build.mjs';

const IDS=['T01','T02','T03','T20'];
const answers=new Map<string,string[]>(events.flatMap((e:any)=>e.beats.map((b:any)=>[e.id+'#'+b.id,(b.ask??[]).map((o:any)=>o.id)])));
const night=(day:number)=>{
  const s=newStoryGame(7);
  act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve');act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  s.day=day;s.phase='night';s.checkpoint.day=400;for(const m of s.members)m.state.stamina=80;ensureChat(s).threads=[];return s;
};
const same=(s:GameState,options:(s:GameState,t:any,R:any)=>{id:string}[])=>{
  const t=s.chat!.threads.at(-1)!,[ev,beat='main']=threadKey(t)!,key=ev+'#'+beat;
  expect(answers.has(key),key).toBe(true);
  for(const o of options(s,t,R))expect(answers.get(key),key).toContain(bare(o.id));
  return key;
};
it('약속 시간 · 데려다주기 · 대표의 질문',()=>{
  for(const id of IDS){
    let s=night(29);book(s).numbers['due'+id]=30;expect(sendAsk(s,R,['due'])).toBe(true);expect(same(s,askOptions)).toBe(`VOW/due-${id}#main`);
    s=night(29);s.members.find(m=>m.id===id)!.state.stamina=20;expect(sendAsk(s,R,['weary'])).toBe(true);expect(same(s,askOptions)).toBe(`VOW/weary-${id}#main`);
    s=night(29);chooseLife(s,id,'promise',R);chooseLife(s,id,'keep',R);s.day=33;expect(sendAsk(s,R,['boss'])).toBe(true);expect(same(s,askOptions)).toBe(`VOW/boss-${id}#main`);
  }
});
it('지난 일을 꺼내는 네 자리와 네 종류',()=>{
  for(const id of IDS)for(const kind of ['kept','secret','broken','leak'] as const)for(const site of ['eve','absence','goal','quiet']){
    const s=night(60),b=book(s);b.memos=[{id:1,member:id,kind,day:40} as never];
    if(site==='eve')s.checkpoint.day=61;
    if(site==='absence')b.text['case'+id]='x';
    if(site==='goal')b.numbers['story'+id]=4;
    expect(sendMemo(s,R),`${site} ${kind}`).toBe(true);expect(same(s,memoOptions)).toBe(`MEMO/${site}-${id}#${kind}`);
  }
});
it('개인 목표 일곱 장',()=>{
  const seen=new Set<string>();
  for(const id of IDS)for(const path of [0,1])for(const help of [1,2])for(let n=0;n<7;n++){
    const s=night(400),b=book(s);s.company.debutDay=80;
    for(const x of IDS)if(x!==id)b.numbers['story'+x]=7;
    b.numbers['story'+id]=n;b.text['story'+id]=goals[id]![path+1]!;b.numbers['help'+id]=help;
    if(!sendStory(s,R))throw new Error(`${id} ${n}장이 오지 않음`);
    seen.add(same(s,storyOptions));
  }
  expect([...answers.keys()].filter(k=>k.startsWith('DREAM/')&&!seen.has(k))).toEqual([]);
});
it('먼저 청하는 만남 · 만난 곳 · 다음 날 톡',()=>{
  const want=[...answers.keys()].filter(k=>/^(MEET|SPOT)\//.test(k)),seen=new Set<string>();
  const at=(id:string,day:number)=>{const s=night(day);for(const m of s.members)s.rel.mgr[m.id]!.rapport=m.id===id?60:0;return s;};
  for(const id of IDS){
    for(const ctx of ['tired','goal','away','usual']){
      const s=at(id,29),b=book(s);
      if(ctx==='tired')s.members.find(m=>m.id===id)!.state.stamina=20;
      if(ctx==='goal')b.numbers['story'+id]=1;
      if(ctx==='usual')s.rel.mgr[id]!.sharedLast=25;
      expect(sendInvite(s,R),ctx).toBe(true);seen.add(same(s,x=>threadOptions(x,x.chat!.threads.at(-1)!)));
      replyChat(s,s.chat!.threads.at(-1)!.id,'meet-later',R);s.day++;expect(resumeInvite(s)).toBe(true);seen.add(same(s,x=>threadOptions(x,x.chat!.threads.at(-1)!)));
    }
    for(let day=28;day<60;day++)for(const tired of [false,true])for(const keep of [0,1,2]){
      if(day%7>4)continue;
      const s=night(day);if(tired)s.members.find(m=>m.id===id)!.state.stamina=20;
      const b=book(s),o=visitOption(s,id,R)!,list=script.places[o.place as '카페'];
      for(const e of list.filter((_,i)=>i!==keep))b.numbers[`place:${id}:${o.place}:${e.id}`]=day-1;
      startVisit(s,R,id);seen.add(same(s,spotOptions));
    }
    for(const k of ['promise','worry','work','usual']){
      const s=night(30);book(s).text.placeNext=id+'|'+k;book(s).numbers.placeNextDay=30;sendPlaceNext(s,R);seen.add(same(s,()=>[]));
    }
  }
  expect(want.filter(k=>!seen.has(k))).toEqual([]);
});
