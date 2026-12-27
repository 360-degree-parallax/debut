import { originalMin } from './original-min';
import {nextStory,followPosts,eligibleStories} from './conditional';
import {rush} from './rush';
import extra from '../../data/conditional-276.json';
import { RULES } from './config';
import type { GameState } from './model';
import { note, open, when } from './story-mark';
import episodes from '../../data/series-154.json';
import pulse from '../../data/series-80.json';

export type Line = [string,string];
export type Episode = {
  id:string; title:string; gate:string; lines:Line[];
  options:{label:string;narration?:boolean;lines:Line[]}[]; end:Line[];
};
export type Reading = {day:number; unlocked?:number; choice?:number; done?:boolean};
export type SeriesState = Record<string,Reading>;
export const scripts = episodes as Episode[];
export const posts = pulse;
export const groups:Record<string,string> = {
  P:'PULSE · POST', A:'앨범 활동', L:'개인 LINK', H:'공백기', F:'팬덤',
  E:'평가', R:'관계', G:'2년 차', C:'대표', Z:'2주년'
};
const team = ['T01','T02','T03','T20'];
const people:Record<string,string> = {T01:'표승재',T02:'진태건',T03:'남도하',T20:'안준희'};
function asLine(row:string[]):Line {
  if(row.length!==2||!row[1]?.trim())throw new Error('Invalid conditional dialogue');
  return [row[0]!,row[1]];
}
export const followScripts:Episode[]=extra.episodes.map(e=>({
  ...e,lines:e.lines.map(asLine),end:e.end.map(asLine),
  options:e.options.map(o=>({...o,lines:o.lines.map(asLine)})),
}));
export const allScripts:Episode[] = [...scripts,...followScripts,...[...posts,...followPosts].map((p):Episode=>({
  id:p.id, title:people[p.member]+' · '+(p.review.length?'POST':'PULSE')+' '+('title' in p?p.title:p.id.slice(-2)),
  gate:p.gate, options:[], end:[],
  lines:[...p.review.map((text,i):Line=>[i?'대조 자료':'검토 전',text]),
    [people[p.member]!,p.text] as Line,...(p.attachment?[['첨부',p.attachment] as Line]:[]),
    ...p.comments.map((c):Line=>c.includes('　')?[c.split('　')[0]!,c.split('　')[1]!]:['댓글',c])]
}))];
export const scriptById = new Map(allScripts.map(x=>[x.id,x]));
export function seriesLines(e:Episode,choice?:number):Line[]{
  const opt=choice==null?undefined:e.options[choice];
  return opt?[...e.lines,[opt.narration?'':'나',opt.label],...opt.lines,...e.end]:e.lines;
}
export function reportLabel(e:Episode,choice?:number,line?:number){
  const branch=choice!=null&&e.options[choice]?' · 선택 '+(choice+1):'';
  return '[콘텐츠 검수 · '+e.id+' · '+e.title+branch+(line?' · '+line+'행':'')+']';
}
export function firstTeam(s:GameState){
  return s.members.length===4 && team.every(id=>s.members.some(m=>m.id===id));
}
// Days since debut. Milestones and recorded outcomes still take precedence.
const earliest:Record<string,number[]> = {
  A:[0,0,0,0,0,0,133,286,0,167,317,488,152,252,362,534,
     0,102,271,460,1,190,372,568,0,0,0,0,8,165,380,558],
  L:[4,0,0,273,462,600,0,138,250,403,523,650,
     24,177,320,444,587,0,61,212,338,492,556,630],
  F:[0,0,68,68,157,157,234,234,322,322,427,427,550,550,644,644],
  C:[10,0,98,182,0,367,504,644],
};
const pairDays=[-1,34,379,0,84,412,-1,151,481,-1,210,525,-1,264,579,-1,313,623];

function conditions(s:GameState){
  const day=s.day, debut=s.company.debutDay, age=debut==null?-1:day-debut;
  // Public broadcasts only. A completed live stage is not a prerecording.
  const now=day*1440+s.minute, history=s.afterBroadcast;
  const prerec=(history?.aired.prerec??Infinity)<=now;
  const onAir=(history?.aired.live??Infinity)<=now;
  const act=s.activity, records=act?.records??[], recent=records.at(-1);
  const live=act?.phase==='live', gap=age>=0&&act?.phase==='gap';
  const fans=(live?act?.fansigns??0:0)+records.reduce((v,r)=>v+r.fansigns,0);
  const shows=(live?act?.shows??0:0)+records.reduce((v,r)=>v+r.shows,0);
  const albums=(s.albumShelf??[]).filter(x=>x.kind!=='member');
  const album=albums.at(-1),previous=albums.at(-2);
  const tests=(s.opening?.evals??[]).filter(x=>x.debut&&x.seen);
  const failed=tests.filter(x=>!x.pass),test=failed.at(-1);
  const done=(id:string)=>!!s.series?.[id]?.done;
  const elapsed=(id:string)=>day-(s.series?.[id]?.day??day);
  const work=(task:string)=>s.results.some(x=>x.work?.task===task)||!!s.studio?.receipts.some(x=>x.task===task);
  const concept=s.team?.plans.at(-1)?.album??album;
  const concert=work('concert_door')||work('fan_meeting');
  const stage=concert||shows>0, shoot=work('field_shoot'), record=work('song_rehearsal');
  const reports=s.reports?.filter(x=>x.closed)??[];
  return (e:Episode)=>{
    const id=e.id, n=Number(id.slice(1));
    // 날 판정만 감싼다. 툴에서 옮긴 편은 그 날짜 문턱 대신 옮긴 때를 본다(데뷔 · 앞 편 조건은 그대로).
    const due=(orig:boolean)=>when(s,'SERIES/'+id,orig);
    if(id.startsWith('Z')){
      const b=s.oneSong;
      if(!b?.done||!b.seat)return false;
      return n===1||n===2&&b.venue==='small'||n===3&&b.venue==='large'||
        n===4&&b.memory==='yes'||n===5&&b.memory==='no'||n===6&&b.memory==='unknown'||
        n===7&&b.seat==='seat'||n===8&&b.seat==='wing';
    }
    if(id[0]==='E'){
      if(!test)return false;
      if(n===8)return age>=0&&debut!=null&&debut>=test.day;
      if(age>=0)return false;
      return [false, test.avg>=test.target&&test.stage?.pass===false&&s.firstWeek08?.decision==='posted',
        test.avg<test.target&&test.stage?.pass===true,failed.length===1,
        test.stage?.pass===false&&!!s.hand?.cards.some(c=>c.kind==='chance'&&c.expires>=day),done('L02'),day>test.day,!!s.hand?.cards.some(c=>c.kind==='chance'&&c.expires>=day)][n];
    }
    if(id==='L02')return due(day>=21);
    if(id[0]==='R'){
      const after=pairDays[n-1]!;
      return (after<0?due(day>=10+(n-1)*4):age>=0&&due(age>=after)) && (n===2?stage:n===4?shoot:n===12?shows>0:true);
    }
    if(age<0||!due(age>=(earliest[id[0]!]?.[n-1]??0)))return false;
    switch(id[0]){
      case 'A':
        if(n<=4)return [false,concept?.theme==='첫사랑',previous?.center==='T01'&&album?.center==='T20',concept?.theme==='편지',concept?.theme==='우정'][n];
        if(n<=8)return (record||!!album)&&(n===5?concept?.sound==='댄스 팝':n===6?concept?.sound==='팝록':true);
        if(n<=16)return (shoot||!!album)&&(n!==9||albums.length>=2);
        if(n===17)return shows>0&&prerec;
        if(n===18)return shows>0&&(onAir||prerec);
        if(n===19)return prerec&&(history?.aired.prerec??-1)>=day*1440;
        if(n===20)return (onAir&&(history?.aired.live??-1)>=day*1440)||(prerec&&(history?.aired.prerec??-1)>=day*1440);
        if(n<=24)return fans>0;
        if(n<=28)return !!recent && [false,albums.length>=2&&shows>0,true,recent.opinion==='up',recent.opinion==='down'][n-24];
        return gap&&!!recent;
      case 'H':{
        // Keep the final two inside the last gap even after a delayed debut. H03 waits for payment.
        if(!gap||!due(age>=(n===24?578:n===23?570:12+(n-1)*26)))return false;
        return (n!==3||reports.some(r=>r.sheets?.some(x=>x.member==='T02'&&x.done&&x.paid>0)));
      }
      case 'L':{
        if(n===7&&!s.team?.roles.T02?.leader)return false;
        if(n===18)return done('L13')&&elapsed('L13')>=7;
        if(n===3)return previous?.center==='T01'&&album?.center!=='T01'&&!!album?.center;
        if([6,21].includes(n)&&!stage||n===15&&!fans||n===7&&!reports.length)return false;
        const who=team[Math.floor((n-1)/6)]!, rel=s.rel.mgr[who]?.rapport??0;
        const min=originalMin(s,'SERIES/'+id,who,'rapport',n===13?25:40);
        return due(age>=((n-1)%6)*24+Math.floor((n-1)/6)*4) && ((n!==13 && n%6!==0)||rel>=min);
      }
      case 'F':
        if(n%2===0&&(!done('F'+String(n-1).padStart(2,'0'))||elapsed('F'+String(n-1).padStart(2,'0'))<1))return false;
        if(n<=2)return fans>=n;
        if(n<=4)return stage;
        if(n<=6)return shows>0&&prerec;
        if(n===10)return shows>0&&onAir;
        if(n<=9)return due(age>=21);
        if(n<=12)return due(age>=120);
        if(n<=14)return due(age>=336);
        return n===15?due(age>=644):!!s.oneSong?.done;
      case 'G':return (n!==6||!!history?.repeated)&&due(age>=336+((n-1)%4)*84+Math.floor((n-1)/4)*21) &&
        (n===2?albums.length>1:n===13?record||!!album:true);
      case 'C':return [false,true,s.company.balance<0,due(age>=42),due(age>=21),
        s.memberWorks?.works.some(w=>w.stage==='done')||s.albumShelf?.some(a=>a.kind==='member'),due(age>=56),
        reports.filter(r=>r.book.end>r.book.start).length>=2,due(age>=644&&age<672)][n];
    }
    return false;
  };
}
export function libraryFor(s:GameState){
  if(!firstTeam(s))return [];
  const match=conditions(s);
  const lastHome=Math.max(-Infinity,...Object.entries(s.series??{}).filter(([id])=>id.startsWith('H')).map(([,r])=>r.unlocked??r.day));
  let homeAvailable=s.day-lastHome>=5;
  // 공백기 자리는 5일에 하나다. 기간을 정해 옮긴 편이 기다리면 그 편(276편 쪽 포함)에 자리를 남긴다
  const wait=(id:string)=>rush('SERIES/'+id);
  const first=homeAvailable?Math.min(1e9,
    ...scripts.filter(e=>e.id[0]==='H'&&!s.series?.[e.id]&&wait(e.id)<1e9&&match(e)&&open(s,'SERIES/'+e.id)).map(e=>wait(e.id)),
    ...eligibleStories(s).filter(e=>e.id[0]==='H').map(e=>wait(e.id))):1e9;
  const prior=scripts.filter(e=>{
    if(e.id[0]!=='Z'&&s.series?.[e.id])return true;
    if(!match(e)||!s.series?.[e.id]&&!open(s,'SERIES/'+e.id))return false;
    if(e.id[0]!=='H')return true;
    if(!homeAvailable||wait(e.id)>first)return false;
    homeAvailable=false;
    return true;
  });
  const next=nextStory(s,homeAvailable);
  return prior.concat(followScripts.filter(e=>s.series?.[e.id]||e.id===next?.id));
}
// Snapshot optional unlocked scenes when active play advances, including short windows.
export function retainSeries(s:GameState){
  if(!firstTeam(s)||s.day<7)return;
  for(const e of libraryFor(s)){
    (s.series??={})[e.id]??={day:s.day};
  }
}
export function readSeries(s:GameState,id:string,choice?:number){
  const e=libraryFor(s).find(x=>x.id===id);
  if(!e||s.series?.[id]?.done)return;
  if(e.options.length&&(choice===undefined||!e.options[choice]))return;
  (s.series??={})[id]={day:s.day,unlocked:s.series?.[id]?.day??s.day,done:true,...(e.options.length?{choice}:{})};
  if(e.options.length)note(s,RULES,'SERIES/'+id,String(choice));
  note(s,RULES,'SERIES/'+id);
}
