import { pinPlan } from './pin-plan';
import {dialogueCut} from '../src/ui/StoryArt';
import {firstCeoCut,type VnLine} from '../src/ui/vn-logic';
import {storyPages} from '../src/ui/short-story';
import {expect,it} from 'vitest';
import {act,enterMain,F,newStoryGame,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {tutView,tutScene} from '../src/core/tutscene';
import {ensureChat} from '../src/core/chat';
import {read} from '../src/core/weekly-scripts';
import script from '../data/first-team-final.json';
pinPlan();

function main(){
 const s=newStoryGame(12345);
 act.tut.nameManager(s,'한결');act.tut.gender(s,'m');
 act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.t4.done(s,false);
 enterMain(s);act.nameGroup(s,'여름소년');ensureChat(s);
 return s;
}
it.each(['yes','no'] as const)('keeps original save positions and choices (%s)',answer=>{
 const s=main();
 s.firstWeek08!.practiceAnswer=answer;
 for(const [day,ids] of [[0,['d1.pro-a','d1.pro-b','d1.door','d1.call','d1.meet','d1.name','d1.named','d1.first-practice','d1.night']],[7,['d1.leave','d2.morning','d2.office','w2.brow','w02.lesson','w02.lyrics','w02.monitor','d2.junhee']],[8,['d3.time-a']],[14,['d1.greet','d3.files']],[21,['d4.morning','w4.intro','b.drama','d2.doha','d4.group']],[32,['d5.office']],[40,['d6.visit']],[48,['d7.exit']],[49,['w8.pay','w08','w8.again']],[63,['w10']]] as const){
 s.day=day; s.opening!.t4!.flags={...(s.opening!.t4!.flags??{}),'d1.greet':answer==='yes'?'A':'B'};
 for(const id of ids){
 const v=tutView(s,R,tutScene(id)!);
 const lines=v.lines.map((l,i):VnLine=>({...l,storyCut:dialogueCut(id,l.text),ceoCut:firstCeoCut(id,i)}));
 for(const option of v.choice?.options??[undefined]){
   const choice=option?[{who:'manager',text:option.label}]:[];
   const reply=option?.lines??[];
   const pages=storyPages(id,lines,choice,reply,v.after,true);
   const full=[...lines,...choice,...reply,...v.after];
   expect(storyPages(id,lines,choice,reply,v.after,false).lines).toEqual(full);
   expect(pages.lines.length).toBeLessThanOrEqual(full.length);
   if(option)expect(pages.lines).toContain(choice[0]);
   // 원문 중 한 상황을 통째로 생략하고 남은 화자와 문장, 순서를 그대로 보존한다.
   if(id==='w8.pay')expect(pages.lines.filter(l=>l.storyCut==='w08').map(l=>l.text)).toEqual(['내 통장에 들어왔다.']);
   if(id==='w02.lesson')expect(pages.lines).toEqual([...lines.slice(0,-36),...lines.slice(-5)]);
   if(id==='w02.monitor')expect(pages.lines).toEqual(lines.slice(0,-14));
   if(id==='w02.lesson')expect(lines).toHaveLength(64);
   // DEC-395: 지도에 있는 장면은 줄이지 않고 다 읽는다
   if(['w2.brow','d4.morning','w4.intro','d2.junhee','w8.pay','w08','w8.again'].includes(id))expect(pages.lines).toEqual(full);
   if(id==='d1.greet')expect(pages.lines.slice(0,47)).toEqual(lines.slice(13,60));
   if(id==='d2.doha')expect(pages.lines.slice(lines.length+choice.length,lines.length+choice.length+reply.length)).toEqual(reply);
   pages.lines.forEach((line,i)=>{
     expect(line.text).toBeDefined();
     expect(line).toBe(full[pages.save(i)!]);
     expect(pages.resume(pages.save(i))).toBe(i);
   });
 }
 }
 }
});
it('keeps the question and both answers at the station',()=>{
 const car=read(script.car);
 expect(storyPages('final.train',car,[],[],[],true).lines.at(-1)).toEqual(car.at(-1));
 for(const opt of script.train){
   const raw=read(['나:'+opt.label,...opt.lines,...script.station.slice(0,11),...script.station.slice(24)]);
   const pages=storyPages('final.train.reply',raw,[],[],[],true);
   expect(pages.lines[0]?.text).toContain(opt.label);
   expect(pages.lines.at(-1)).toEqual(raw.at(-1));
 }
});

it('첫 출근은 원문 한 줄씩 읽고 별도 상황만 건너뛴다',()=>{
 const s=main();
 s.day=0;
 const show=(id:string)=>{
   const v=tutView(s,R,tutScene(id)!);
   const pages=storyPages(id,v.lines,[],[],[],true);
   pages.lines.forEach((line,i)=>expect(line).toBe(v.lines[pages.save(i)!]));
   return pages.lines.map(l=>l.text);
 };
 expect(show('d1.pro-a')[0]).toBe('주소를 잘못 찾아온 줄 알고 계단을 두 번이나 오르내렸다.');
 expect(show('d1.meet')).toContain('아, 매니저님. 저희한테는 말씀 편하게 하셔도 돼요.');
 expect(show('d1.meet')).not.toContain('몇 살 같냐?');
 expect(show('d1.named').at(-1)).toContain('삼십만 원짜리 이면지');
 const practice=tutView(s,R,tutScene('d1.first-practice')!);
 expect(practice.lines.at(-1)?.text).toBe('어땠어요?');
 expect(practice.choice?.options.map(o=>o.lines.at(-1)?.text)).toEqual([
   '나는 이미 찍고 있었다.','아까 프로필 사진에서 봤던 그 표정이 잠깐 나왔다.'
 ]);
});
