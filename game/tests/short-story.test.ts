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
 for(const [day,ids] of [[0,['d1.pro-a','d1.pro-b','d1.door','d1.call','d1.meet','d1.name','d1.named','d1.first-practice','d1.night']],[7,['d1.leave','d2.morning','d2.office','w02.lesson','w02.lyrics','w02.monitor','d2.junhee']],[8,['d3.time-a']],[14,['d1.greet','d3.files']],[21,['d4.morning','b.drama','d2.doha','d4.group']],[32,['d5.office']],[40,['d6.visit']],[48,['d7.exit']],[49,['w08']],[63,['w10']]] as const){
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
   if(['w02.lesson','w02.monitor','d4.morning'].includes(id)){
     expect(pages.lines.length).toBeLessThanOrEqual(17);
     if(answer==='yes')expect(pages.lines.length).toBe(id==='w02.lesson'?12:id==='w02.monitor'?13:9);
   }
   pages.lines.forEach((line,i)=>{
     expect(line.text).toBeDefined();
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
