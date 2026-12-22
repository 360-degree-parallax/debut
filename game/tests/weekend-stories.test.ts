import {it,expect} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {selectActivity,doActivity,answerWeekendStory,finishWeekendStory,weekendShelf,pendingWeekendScene,weekendStage,weekendInvite,answerWeekend} from '../src/core/weekend';
import {draft} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import type {GameState} from '../src/core/model';
import { SAVE_VERSION } from '../src/core/model';
import data from '../data/weekend-scenes.json';

function setup(day=12){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  s.calendar={...structuredClone(F.calendar),day0Weekday:0};
  s.firstWeek08={personal:[]};s.day=day;s.phase='morning';s.mode='active';
  s.studio=draft(s,R);
  return s;
}
const reload=(s:GameState)=>deserialize(serialize(s));
function visit(s:GameState,id:string){
  expect(selectActivity(s,s.day,'am',id)).toBe(true);
  expect(doActivity(s,R,s.day,'am',id)).toBe(true);
}
for(const [id,script] of Object.entries(data.stories))for(const index of [0,1] as const){
  it(id+' remembers only choice '+index+' across saves, Sunday and the second visit',()=>{
    let s=setup();
    visit(s,id);
    const xp=JSON.stringify(s.manager.xp);
    s=reload(s);
    const first=pendingWeekendScene(s)!;
    expect(first.answers).toHaveLength(2);
    if(id==='out-0')expect(first.answers![0]).toContain('온새미라고');
    expect(JSON.stringify(first)).not.toContain('{그룹}');
    expect(finishWeekendStory(s,id,12)).toBe(false);
    expect(answerWeekendStory(s,id,12,2)).toBe(false);
    expect(answerWeekendStory(s,id,12,index)).toBe(true);
    expect(answerWeekendStory(s,id,12,1-index)).toBe(false);
    s=reload(s);
    expect(pendingWeekendScene(s)?.answers).toBeUndefined();
    expect(pendingWeekendScene(s)?.lines[0]?.text).toBe(first.answers![index]);
    expect(doActivity(s,R,12,'am',id)).toBe(false);
    expect(JSON.stringify(s.manager.xp)).toBe(xp);
    expect(finishWeekendStory(s,id,12)).toBe(true);
    expect(weekendShelf(s)).toHaveLength(0);
    s.day=13;
    expect(weekendShelf(s)).toHaveLength(0);
    s.phase='night';
    expect(weekendShelf(s)[0]?.item).toBe(script.item);
    expect(weekendShelf(s)[0]?.again).toHaveLength(0);
    s.day=19;s.phase='morning';s.studio=draft(s,R);
    visit(s,id);
    s=reload(s);
    const again=pendingWeekendScene(s)!;
    expect(again.lines.map(l=>l.text)).toEqual(script.paths[index]!.again.map(t=>t.split('　').at(-1)!.replaceAll('{그룹}이라고','온새미라고').replaceAll('{그룹}',s.group.name)));
    expect(again.answers).toBeUndefined();
    expect(finishWeekendStory(s,id,19)).toBe(true);
    expect(weekendShelf(reload(s))[0]?.again).toEqual(again.lines);
    expect(weekendStage(s,id)).toBeUndefined();
  });
}
it('keeps the tutorial and old saves untouched',()=>{
 const s=setup(5);
 for(const id of Object.keys(data.stories))expect(weekendStage(s,id)).toBeUndefined();
 const old=setup();
 visit(old,'out-1');
 delete old.pendingScene!.stage;
 const saved=deserialize(JSON.stringify({...old,version:22}));
 expect(pendingWeekendScene(saved)?.answers).toBeUndefined();
 expect(weekendShelf(saved)).toEqual([]);
 expect(finishWeekendStory(saved,'out-1',12)).toBe(true);
});
it('preserves the pending weekend reply and broadcast history from a version 23 save',()=>{
 const old=setup();
 visit(old,'out-1');
 expect(answerWeekendStory(old,'out-1',12,1)).toBe(true);
 old.afterBroadcast={
   aired:{radio:9},seen:{'radio:9':9},visits:{shop:8},radioDay:9,
   moment:{day:9,kind:'radio',id:'radio:9',lines:['방송국에서 연락 왔어요.']},
 };
 const saved=deserialize(JSON.stringify({...old,version:23}));
 expect(saved.version).toBe(SAVE_VERSION);
 expect(saved.pendingScene).toEqual(old.pendingScene);
 expect(saved.afterBroadcast).toEqual(old.afterBroadcast);
 expect(pendingWeekendScene(saved)?.lines).toEqual(pendingWeekendScene(old)?.lines);
 expect(finishWeekendStory(saved,'out-1',12)).toBe(true);
});
it('all four invitations reach the corresponding Saturday story',()=>{
 const ids=[];
 for(const day of [11,18,25,32]){
   const s=setup(day),person=weekendInvite(s,R)!;
   ids.push(person.id);
   answerWeekend(s,R,day,true,true);
   s.day++;
   expect(doActivity(s,R,s.day,'am',person.id)).toBe(true);
   expect(pendingWeekendScene(s)?.answers).toHaveLength(2);
 }
 expect(new Set(ids).size).toBe(4);
});
it('does not claim pre-debut after debut or invent an absent member',()=>{
 const s=setup();s.company.debutDay=10;
 expect(weekendStage(s,'out-0')).toBeUndefined();
 expect(weekendStage(s,'meet-0')).toBeUndefined();
 s.members=s.members.filter(m=>m.id!=='T20');
 expect(weekendStage(s,'meet-2')).toBeUndefined();
});
