import final from '../../data/first-team-final.json';
import third from '../../data/week03-additions.json';
import type {TutLine,TutScene} from './tutscene';
import type {GameState} from './model';
import one from '../../data/day1-practice.json';
import two from '../../data/day2-practice.json';
import additions from '../../data/week02-additions.json';
import script from '../../data/weekly-scripts.json';
import {timedLines} from './day1-practice';

const roles:Record<string,string>={나:'manager',대표:'ceo',표승재:'T01',진태건:'T02',남도하:'T03',안준희:'T20'};
export function read(rows:string[]):TutLine[]{
 return rows.map(row=>{
  const match=/^(나|대표|실장|사진가|친구|직원|표승재|진태건|남도하|안준희):([\s\S]*)$/.exec(row);
  if(!match)return {who:'',text:row};
  const [,name='',text='']=match;
  return roles[name]?{who:roles[name]!,text}:{who:'guest',name,text};
 });
}
const practice=(blocks:typeof two.start)=>timedLines(0,'나',blocks,420).map(({who,text})=>({who:roles[who??'']??'',text}));
function scene(id:string,title:string,lines:TutLine[],art='tut/practice'):TutScene{
 return {id,chapter:'WEEK '+id.slice(1,3)+' · '+title,slot:id.endsWith('.link')?'night':'morning',lines,art};
}
const extra:Record<string,TutScene>={
 'w02.lesson':scene('w02.lesson','거울을 가리면',[]),
 'w02.lyrics':scene('w02.lyrics','나름대로 최선을 다했어',[
   ...practice(one.morning.slice(0,3)),...read(additions.lyrics),...practice(one.morning.slice(3))]),
 'w02.monitor':scene('w02.monitor','저는 세 개면 돼요',practice(one.noon)),
 // 퇴근 장면 끝에서 단톡으로 넘어간다. 단톡은 LINK 방에서 한 줄씩 읽는다(DEC-355).
 'w02.office':{...scene('w02.office','당사 담당자',read(additions.office),'tut/office'),end:{go:'group',label:'LINK 열기'}},
 'w02.link':scene('w02.link','LINK · {그룹}',read(additions.group),'tut/office')
};
for(const key of ['w08','w09','w10'] as const){
 const chapter=script[key];
 extra[key]={...scene(key,chapter.title,read(chapter.lines),key==='w08'?'tut/practice':'tut/office'),
  choice:{id:'reply',options:chapter.options.map((o,i)=>({id:i?'B':'A',label:o.label,lines:read(o.lines)}))},
  after:read(chapter.after)};
 extra[key+'.link']=scene(key+'.link','LINK · '+(key==='w08'?'표승재':'진태건'),read(chapter.link),'tut/office');
}
export const scriptScene=(id:string):TutScene|undefined=>extra[id];
export function adaptWeekly(s:GameState,sc:TutScene,lesson:TutScene):TutScene{
 if(s.day>=21){const four=fourth(s,sc);if(four!==sc)return four;}
 const answer=s.firstWeek08?.practiceAnswer;
 const id=sc.id;
 if(s.day===7&&['d1.leave','d1.dm','d1.group'].includes(id)){
   const lines=[...sc.lines];
   if(id==='d1.leave'){
     lines[0]={who:'',text:lines[0]!.text};
     lines.splice(1,0,{who:'',text:'지난주 금요일.'});
   }
   if(id==='d1.dm')lines.unshift({who:'',text:'그날 밤.'});
   return {...sc,chapter:'WEEK 02 · 인수인계',lines};
 }
 if(id==='d2.office')return {...sc,lines:sc.lines.slice(0,-2).map(l=>({...l,text:l.text==='아'?'아.':l.text.replace('그건 그렇네...','그건 그렇네…….').replace('지난 금요일는','지난 금요일에는') }))};
 if(id==='w02.lesson'){
   const trainer=lesson.lines.slice(21,54).map((l,i)=>({...l,
     ...(i===12?{name:'세 사람'}:{}),when:undefined,text:l.text.replace('태건이 없으면','태건이가 없으면')
       .replace('어제 연습','지난 금요일 연습').replace('어제와','지난주와').replace('어제도','지난주에도')}));
   const start=practice(two.start).map(l=>({...l,text:l.text.replace('어제와','지난주와').replace('이틀째 출근해서','입사한 지 일주일 만에')}));
   return {...sc,lines:[...start,...practice(answer==='yes'?two.film:answer==='no'?two.watch:[]),
     ...trainer.slice(0,28),{who:'',text:'쉬는 시간.'},...practice(two.break).map(l=>({...l,text:l.text.replace('저거 어제','저거 금요일에')})),...trainer.slice(28)]};
 }
 if(id==='w02.monitor'){
   const reply=practice(answer==='yes'?one.filmReturn:answer==='no'?one.watchReturn:[]);
   if(answer==='yes')reply.splice(reply.findIndex(l=>l.text==='열일곱 개.'),0,{who:'',text:'지난주에 찍어 뒀던 것까지 따로 모아 둔 폴더가 있었다.'});
   return {...sc,lines:[...sc.lines,...reply,...practice(one.afternoon.slice(0,1)),...read(additions.monitor),...practice(one.afternoon.slice(5,6))]};
 }
 if(id==='d2.junhee')return {...sc,lines:[...read(additions.ac),...sc.lines]};
 if(id==='d3.time-a')return {...sc,after:[...sc.after??[],...read(additions.early)]};
 if(id==='d3.front')return {...sc,lines:sc.lines.map(l=>l.text==='내가 알아서 할게.'?{...l,text:'제가 알아서 할게요.'}:l)};
 if(id==='d1.greet'&&sc.choice){
   const lines=[...sc.lines];
   lines.splice(6,0,...read(third.before));
   const options=sc.choice.options.map(o=>o.id==='A'?{...o,lines:[...o.lines??[],...read(third.stand)]}:o);
   return {...sc,chapter:'WEEK 03 · 한 명이 없는데요',
     lines:[...(s.opening?.t4?.flags?.['s:w1.wrong']?[]:practice(one.afternoon.slice(1,5))),...read(third.practice),...lines],
     choice:{...sc.choice,options},after:[...sc.after??[],
       ...read(third.film).map(l=>({...l,when:'f:d1.greet=B'})),
       ...read(third.live).map(l=>({...l,when:'f:d1.greet=A'}))]};
 }
 if(id==='d3.files'&&sc.choice){
   const lines=[...sc.lines];
   lines.splice(16,0,...read(third.missing));
   lines.splice(11,0,...read(third.song));
   lines.splice(6,0,...read(third.ice));
   const options=sc.choice.options.map(o=>({...o,lines:o.id==='1'
     ?[...read(third.best),...o.lines??[],...read(third.cut)]
     :[...o.lines??[],...read(third.zoom)]}));
   return {...sc,art:'tut/practice',lines,choice:{...sc.choice,options},after:read(third.four)};
 }
 if(id==='d3.night'){
   const messages=read(third.night).map(l=>l.who&&l.text!=='어우, 잘한다.'?{...l,page:'link'}:l);
   return {...sc,chapter:'WEEK 03 · 퇴근',lines:[...messages,...sc.lines,
     {who:'',kind:'note',text:third.files.join('\n')}]};
 }
 if(id==='w02.link')return {...sc,chapter:'WEEK 02 · LINK · '+s.group.name};
 if(id==='d5.office')return {...sc,lines:[...sc.lines.slice(0,9),...sc.lines.slice(26,28)]};
 if(id==='d6.visit')return {...sc,lines:[...sc.lines.slice(0,11),...sc.lines.slice(22)]};
 if(id==='w10')return {...sc,lines:[...sc.lines.slice(54,66),...sc.lines.slice(115)],after:sc.after?.slice(15,36)};
 if(id==='w08'){
   const ticket=s.chat?.threads.find(t=>t.id==='intro:d7.ticket');
   const choice=ticket?.chosen[0];
   const lines=[sc.lines[0]!,sc.lines[3]!,...sc.lines.slice(13,22),...sc.lines.slice(28,30),...sc.lines.slice(33)];
   const at=lines.findIndex(l=>l.text==='지금?');
   const photo=ticket?.lines.find(l=>l.kind==='photo');
   lines.splice(at,0,...(photo?[{who:'',text:photo.text}]:[]),...read(script.ticket[choice==='seat'||choice==='check'?choice:'none']));
   const after=sc.after!;
   return {...sc,lines,after:[...after.slice(0,2),...after.slice(25,38)]};
 }
 if(id==='w09'&&sc.choice&&s.chat?.threads.some(t=>t.lines.some(l=>l.from==='T02'&&/그만둔 (사람들은|연습생들은)/.test(l.text)))){
   return {...sc,lines:[...sc.lines.slice(0,-1),{who:'T02',text:'저번에 그만둔 애들 다 뭐 하고 사냐고 여쭤봤잖아요. 쟤한테는 제가 못 물어보겠더라고요.'}],
   choice:{...sc.choice,options:sc.choice.options.map(o=>o.id==='A'?{...o,label:'나는 전에 같이 일하던 사람이 가끔 연락해. 자기네 사람 더 뽑는다고.'}:o)}};
 }
 return sc;
}


extra['w04.open']={...scene('w04.open','제일 먼저 연락한 사람',read(final.link),'tut/office'),slot:'night',
 // DEC-395: 누구에게 먼저 연락할지 여기서 고른다. 고른 멤버와의 톡이 이어진다
 choice:{id:'reply',options:([['T01','승재'],['T02','태건'],['T03','도하'],['T20','준희']] as const).map(([id,name])=>({id,label:name+'에게 먼저 연락하기',lines:[],set:{'d4.first':id}}))}};

const promises=['d4.junhee','d4.junhee-a','d4.junhee-a2','d4.junhee-b','d4.junhee-c','d4.junhee-d','d4.junhee-e'];
function fourth(s:GameState,sc:TutScene):TutScene{
 const id=sc.id;
 const replace=(rows:string[])=>({...sc,lines:read(rows),after:[]});
 const branch=(rows:string[],answers:string[][],after:string[])=>({
   ...sc,lines:read(rows),after:read(after),
   choice:sc.choice&&{...sc.choice,options:sc.choice.options.map((o,i)=>({...o,
     label:id==='d2.doha'&&i===2?'근데 너 진짜 첫날부터 그게 궁금했어?':o.label,lines:read(answers[i]!)}))}
 });
 const promise=promises.indexOf(id);
 if(promise>=0)return replace(final.thanks[promise]!);
 switch(id){
   case 'd4.morning':return replace(final.morning);
   case 'b.drama':return replace(final.flash);
   case 'd2.doha':return branch(final.drama,final.answers,final.last);
   case 'd4.first-T01':return s.opening?.t4?.flags?.['s:d3.files']||s.chat?.threads.some(t=>t.id==='intro:files')
     ?branch([...final.sj,...final.clip],final.clips,final.common)
     :{...replace([...final.sj,...final.missing,...final.common]),choice:undefined};
   case 'd4.first-T02':return {...sc,lines:read(final.tae).map((l,i)=>i===3||i===4?{...l,when:i===3?'ansA':'!ansA'}:l),after:[]};
   case 'd4.first-T03':return replace(final.doha);
   case 'd4.first-T20':return replace(final.jun);
   case 'd4.group':return replace(final.group);
   default:return sc;
 }
}
