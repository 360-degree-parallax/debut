import { pinPlan } from './pin-plan';
import {expect,it} from 'vitest';
import {act,enterMain,F,newStoryGame,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {tutPick,tutTask,tutSeen} from '../src/core/tutscene';
import {needsChoice} from '../src/core/week-auto';
import {serialize,deserialize} from '../src/core/save';
import scenes from '../data/rival-week8.json';
import { dialogueCut, storyPath } from '../src/ui/StoryArt';
import { isScene } from '../src/ui/scene-focus';
pinPlan();

function start(){
 const s=newStoryGame(12345);
 act.tut.nameManager(s,'한결');act.tut.gender(s,'m');
 act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.t4.done(s,false);
 enterMain(s);act.nameGroup(s,'여름소년');
 s.phase='night';
 return s;
}

it.each([0,1])('연습 후 인사와 선택을 저장하고 8주 안에 회수한다 %i',i=>{
 let s=start();
 function play(day:number,id:string){
   s.day=day;
   expect(needsChoice(s,R)).toBeTruthy();
   const v=tutPick(s,R,'night')!;
   expect(v?.id).toBe(id);
   if(v.choice){
     expect(act.tut.done(s,id)).toBe(false);
     const opt=v.choice.options[i]!;
     expect(act.tut.choose(s,id,opt.id)).toBe(true);
     s=enterMain(deserialize(serialize(s)));
     expect(tutPick(s,R,'night')?.choice?.picked).toBe(opt.id);
   }
   expect(act.tut.done(s,id)).toBe(true);
   expect(tutSeen(s,id)).toBe(true);
   expect(tutPick(s,R,'night')).toBeNull();
   return v.lines.map(l=>l.text).join(' ');
 }
 s.day=28;tutTask(s,'lesson_ext',['T20']);play(28,'w05.side-train');
 s.day=35;tutTask(s,'train_team4',['T01','T02','T03','T20']);play(35,'w06.side-bill');
 expect(play(43,'w07.side-route')).toContain(i?'버스':'먼저 찍고');
 play(50,'w08.side-stage');play(51,'w08.side-wedding');
 const end=play(52,'w08.side-receipt');
 expect(end).toContain(i?'대표님':'확인서');
 expect(end).toContain(i?'뽀로로':'신랑');
});
it('참여하지 않은 준희나 지나간 주차에 만남을 만들지 않는다',()=>{
 const s=start();
 for(const day of [28,35]){
   s.day=day;
   tutTask(s,'lesson_ext',['T01']);tutTask(s,'rest_one',['T20']);
   expect(tutPick(s,R,'night')).toBeNull();
 }
 for(const day of [43,52,57]){
   s.day=day;expect(tutPick(s,R,'night')).toBeNull();
 }
 for(const sc of scenes) expect(Number(sc.id.slice(1,3))).toBeLessThanOrEqual(8);
});

it('금요일은 공개하지 않고 네 명이 다시 인사한다',()=>{
 const s=start();s.day=53;
 const v=tutPick(s,R,'night')!;
 expect(v.lines.some(l=>l.text.includes('여름소년'))).toBe(true);
 expect(v.lines.some(l=>l.text.includes('초인종'))).toBe(false);
 expect(v.lines.some(l=>l.text.includes('면접 메일'))).toBe(false);
 expect(v.lines.at(-1)?.text).toContain('살려 봐');
 expect(act.tut.done(s,v.id)).toBe(true);
 expect(tutPick(deserialize(serialize(s)),R,'night')).toBeNull();
});

it('보충 후보에 경쟁 팀이 섞이지 않고 기존 고정 팀 저장에서도 제거된다',()=>{
 const s=start(),p=s.opening!.pools;
 expect(Object.values(p).map(ids=>ids.length)).toEqual([2,2,2]);
 const six=['T11','T12','T15','T16','T19','T22'];
 expect(Object.values(p).flat().sort()).toEqual(six);
 p.street.push('T06','T08','T18','T13');
 expect(Object.values(deserialize(serialize(s)).opening!.pools).flat().sort()).toEqual(six);
});

it('승재의 메모와 커버를 직접 본 경우만 두 기억을 꺼낸다',()=>{
 const s=start();
 s.day=10;s.phase='morning';
 expect(act.tut.done(s,'w02.monitor')).toBe(true);
 s.day=14;expect(act.tut.done(s,'d3.files')).toBe(true);
 s.day=15;s.phase='night';
 expect(tutPick(s,R,'night')?.id).toBe('w03.side-cover');
 expect(act.tut.done(s,'w03.side-cover')).toBe(true);
 s.day=53;
 const end=tutPick(deserialize(serialize(s)),R,'night')!;
 expect(end.lines.some(l=>l.text.includes('초인종'))).toBe(true);
 expect(end.lines.at(-1)?.text).toContain('적어 놓잖아');
});

it('대면과 통화는 발화 단위로 끝내고 문자와 댓글은 원래 표기를 쓴다',()=>{
 for(const sc of scenes){
   const turns=[...sc.lines,...(sc.choice?.options.flatMap(o=>o.lines)??[])];
   for(const line of turns){
     if(!line.who)continue;
     if(sc.id==='w07.side-route'&&line===sc.lines.at(-1))continue;
     if(sc.id==='w08.side-receipt'&&'when' in line&&line.when){
       if(!line.when.endsWith('=call')||line.who==='T20')continue;
     }
     expect(line.text,sc.id).toMatch(/[.!?]$/);
   }
 }
 expect(scenes.find(x=>x.id==='w08.side-stage')?.lines.some(l=>l.text.endsWith('ㅋㅋ〉'))).toBe(true);
});
it('여준서의 커버 영상과 사무실에 온 태건은 그 대목에서만 그림이 나온다(DEC-366)',()=>{
 const cut=(id:string)=>scenes.find(x=>x.id===id)!.lines.map(l=>dialogueCut(id,l.text));
 const at=(id:string,key:string)=>cut(id).flatMap((x,i)=>x===key?[i]:[]);
 expect(at('w03.side-cover','w03-cover')).toEqual([1,2,3,22,23]);
 expect(at('w08.side-stage','w08-stage')).toEqual([18,19,20,21,22,23]);
 for(const key of ['w03-cover','w08-stage'])expect(isScene(storyPath(key)),key).toBe(true);
});
