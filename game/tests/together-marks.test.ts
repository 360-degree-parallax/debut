// 약속 · 비밀 · 개인 목표 LINK의 칸과 답이 이벤트맵의 칸과 답과 같아야, 툴에서 건 조건과 지표가 게임에서 먹는다.
import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {book} from '../src/core/life/shared';
import {chooseLife} from '../src/core/life/index';
import {askOptions,sendAsk} from '../src/core/life/ask';
import {memoOptions,sendMemo} from '../src/core/life/memo';
import {sendStory,storyOptions} from '../src/core/life/story-link';
import {ensureChat} from '../src/core/chat';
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
