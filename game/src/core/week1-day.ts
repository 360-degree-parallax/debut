// 첫 주 이야기를 하루 중간중간에 나눠 보여 준다(DEC-391). 본문은 원고 그대로이고, 여기서는 자리와 자르는 곳만 정한다.
import reviewed from '../../data/week1-review.json';
import plan from '../../data/week1-day.json';
import one from '../../data/day1-practice.json';
import type {GameState} from './model';
import type {TutLine,TutScene} from './tutscene';
import {laterBeats} from './week-beats';
import {firstRehearsal,rehearsalLines} from './first-rehearsal';

export type Spot='start'|'noon'|'end';
export const WEEK1_FLAG='w1.day';
type Days=Record<string,string[]>;
const at=(spot:'morning'|'night'|Spot,day:number)=>(plan[spot] as Days)[day]??[];
const ids=new Set((['morning','start','noon','end','night'] as const).flatMap(k=>Object.values(plan[k] as Days).flat()));

/** 이 저장이 새 순서로 첫 주를 시작했는가. 그 전에 시작한 저장은 옛 순서(2주차 월요일)를 끝까지 따른다 */
export const week1Day=(s:GameState)=>!!s.opening?.t4?.flags?.[WEEK1_FLAG];
export const beatIds=(s:GameState,spot:Spot):string[]=>s.day<7?week1Day(s)?at(spot,s.day):[]:laterBeats(s,spot);
/** 새로 고쳐 연습실 라이브가 사라졌으면 못 본 이야기를 밤에 순서대로 읽는다 */
export const week1Scenes=(s:GameState,slot:string):string[]=>
  slot==='night'?[...at('start',s.day),...at('noon',s.day),...at('end',s.day),...at('night',s.day)]:at('morning',s.day);

const tell=(text:string):TutLine=>({who:'',text});
const first=firstRehearsal.lines;
const turn=first.findIndex(l=>l.text==='저 또 안 나와요.');
const pages=(lines:string[]):TutLine[]=>rehearsalLines([{at:0,lines}]).map(l=>l.who==='대표'?{...l,who:'ceo-text'}:l);
const made=(id:string,lines:TutLine[]):TutScene=>({id,slot:'intro',art:'tut/practice',chapter:'',lines});
const extra:Record<string,TutScene>={
  'w1.first':made('w1.first',[...first.slice(0,turn),...pages(reviewed.turn)]),
  'w1.fall':made('w1.fall',pages(reviewed.fall)),
  'w1.wrong':made('w1.wrong',rehearsalLines(one.afternoon.slice(1,5)))
};
export const week1Scene=(id:string):TutScene|undefined=>extra[id];
/** 첫 주 자리에 맞게 자르고 제목 · 시각을 붙인다. 해당 없는 장면은 undefined */
export function week1Copy(s:GameState,sc:TutScene):TutScene|undefined{
  if(!week1Day(s)||!ids.has(sc.id))return;
  const id=sc.id,[title,time]=(plan.titles as Record<string,string[]>)[id]??[];
  if(id==='d1.first-practice'&&sc.choice){
    const choice={...sc.choice,options:sc.choice.options.map(o=>{
      const [pick,...lines]=pages(o.id==='yes'?reviewed.yes:reviewed.no);
      return {...o,label:pick!.text,lines};
    })};
    return {...sc,choice,lines:pages(reviewed.question),time,chapter:'WEEK 01 · '+title,after:[],end:undefined};
  }
  const from=id==='d1.night'?2:id==='d2.office'?61:id==='b.mirror'?9:0;
  const edits=(plan.edits as Record<string,Record<string,string>>)[id]??{};
  const fix=(l:TutLine):TutLine=>({...l,when:undefined,text:(edits[l.text]??l.text).replace('내 옆에 앉아 진태건이 잘 보이네 마네 하던','벽에 바짝 붙어 제 발이 나오네 마네 하던').replace('그건 그렇네...','그건 그렇네…….')});
  const until=id==='d2.office'?sc.lines.length-2:undefined;
  return {...sc,when:undefined,time,chapter:'WEEK 01 · '+(title??'LINK'),
    lines:[...((plan.lead as Days)[id]??[]).map(tell),...sc.lines.slice(from,until).map(fix),...((plan.tail as Days)[id]??[]).map(tell)],
    after:id==='d1.first-practice'?[]:sc.after,end:id==='d1.dm'||id==='d1.group'?sc.end:undefined};
}
/** 둘째 주부터의 글에서, 첫 연습과 인수인계가 첫 주로 옮겨져 맞지 않게 된 말 */
export const laterCopy=(s:GameState,sc:TutScene):TutScene=>!week1Day(s)?sc:{...sc,
  lines:sc.lines.map(l=>({...l,text:Object.entries(plan.later).reduce((t,[a,b])=>t.replace(a,b),l.text)}))};
