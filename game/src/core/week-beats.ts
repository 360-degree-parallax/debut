// 2~8주차 이야기를 하루 중간중간에 나눠 보여 준다(DEC-395). 자리 · 제목 · 시각과 자르는 곳만 정하고, 본문은 원고(weekly-scripts)에서 그대로 가져온다.
import plan from '../../data/week2-8-day.json';
import weekly from '../../data/weekly-prologue.json';
import final from '../../data/first-team-final.json';
import type {GameState} from './model';
import type {TutLine,TutScene} from './tutscene';

type Days=Record<string,string[]>;
/** 나눠 낸 조각 → 원래 장면. 원래 id는 저장 · 고르기 열쇠라 답이 있는 쪽에 남긴다 */
const parts:Record<string,string>={'w2.brow':'w02.lesson','w3.files':'d3.files','w3.retake':'d3.files','w4.intro':'d4.morning','w8.pay':'w08','w8.again':'w08'};
export const WEEK4_FLAG='w4.day',WEEK8_FLAG='w8.day';
const flag=(s:GameState,k:string)=>s.opening?.t4?.flags?.[k];
const seen=(s:GameState,id:string)=>flag(s,'s:'+id)==='1';
/** 이 저장이 그 장면을 나눠 읽는가. 나누기 전에 통째로 읽은 저장은 다시 읽지 않는다 */
function split(s:GameState,source:string){
  if(!seen(s,source))return true;
  if(source==='w08')return !!flag(s,WEEK8_FLAG);
  return source==='d4.morning'?!!flag(s,WEEK4_FLAG):seen(s,source==='d3.files'?'w3.files':'w2.brow');
}
export function sceneOpen(s:GameState,id:string):boolean{
  if(id==='w08'||parts[id]==='w08')return (!!s.opening?.t4?.script||!!s.firstWeek08?.edition)&&(id!=='w8.pay'||!seen(s,'w08'))&&split(s,'w08');
  if(id==='w07.side-route')return seen(s,'w05.side-train');
  if(parts[id])return split(s,parts[id]!);
  if(id==='d3.front')return flag(s,'junhee.ans')==='front';
  if(id==='d2.doha')return !!flag(s,WEEK4_FLAG)||flag(s,'b.doha')==='yes';
  return true;
}
export const laterBeats=(s:GameState,spot:'start'|'noon'|'end'):string[]=>
  s.firstWeek08?.free?((plan[spot] as Days)[s.day]??[]).filter(id=>sceneOpen(s,id)):[];
/** 라이브가 없는 날 · 새로 고친 날은 밤에 순서대로 읽는다 */
export const nightBeats=(s:GameState):string[]=>(['start','noon','end'] as const).flatMap(k=>laterBeats(s,k));

export const partSource=(id:string):string|undefined=>parts[id];
export const partScene=(id:string):TutScene|undefined=>parts[id]?{id,slot:'morning',art:['w4.intro','w8.pay'].includes(id)?'tut/office':'tut/practice',chapter:'',lines:[]}:undefined;

const tell=(text:string):TutLine=>({who:'',text});
/** 원래 장면을 이 자리에 맞게 자르고 제목 · 시각을 붙인다. id = 지금 읽는 조각 */
export function beatCopy(s:GameState,id:string,sc:TutScene):TutScene{
  const [title,time]=(plan.titles as Days)[id]??[],source=parts[id]??id;
  // 제목은 원래대로 두고 밤 시각만 맞춘다
  const late=(plan.nights as Record<string,string>)[id.replace(/^(d4\.(?:junhee|first)).*/,'$1')];
  if(!title)return late&&s.day>=7?{...sc,time:late}:sc;
  const {lines}=sc,c=plan.cuts;
  const find=(text:string,from=0)=>lines.findIndex((l,i)=>i>=from&&l.text===text);
  let out:TutScene={...sc,id};
  if(split(s,source)){
    if(source==='w02.lesson'){
      const k=find(c.lesson);
      out.lines=id==='w2.brow'?lines.slice(0,k):lines.slice(k);
    }else if(source==='d3.files'){
      const k=find(c.filesAfter)+2;
      if(id==='w3.files')out={...out,lines:lines.slice(0,k),choice:undefined,after:[]};
      else if(id==='w3.retake')out={...out,lines:sc.after??[],choice:undefined,after:[]};
      else out={...out,lines:lines.slice(k),after:[]};
    }else if(source==='w08'){
      const k=find(c.pay),after=sc.after??[],m=after.findIndex(l=>l.text===c.again);
      if(id==='w8.pay')out={...out,art:'tut/practice',lines:lines.slice(0,k),choice:undefined,after:[]};
      else if(id==='w8.again')out={...out,art:'tut/practice',lines:after.slice(m),choice:undefined,after:[]};
      else out={...out,lines:lines.slice(k),after:after.slice(0,m)};
    }else if(source==='d4.morning'){
      // 소개 숙제 이야기 → 나란히 앉아 톡 하는 둘 → 「형이라고 불러도 돼요?」 순서. 빠지는 줄은 없다
      const a=find(c.chat),b=find(c.notice),d=find(c.brother)-2;
      out.lines=id==='w4.intro'?[...lines.slice(b,d),...lines.slice(a,b),...lines.slice(d)]:lines.slice(0,a);
      out.end=undefined;
    }
  }
  if(id==='d2.doha'&&flag(s,WEEK4_FLAG))out.lines=[...sceneFlash,tell(plan.bridge),...lines];
  const edits=(plan.edits as Record<string,Record<string,string>>)[id]??{};
  const fix=(l:TutLine):TutLine=>edits[l.text]?{...l,text:edits[l.text]!}:l;
  // 배경의 낮과 밤은 적힌 시각을 따른다
  return {...out,time,slot:time!<'18:00'?'morning':'night',chapter:`WEEK ${String(weekOf(id)).padStart(2,'0')} · ${title}`,
    lines:[...split(s,source)?((plan.lead as Days)[id]??[]).map(tell):[],...out.lines.map(fix)]};
}
/** 제목 앞의 주차 = 편성표에 놓인 날. 옮겨도 따라간다 */
const tables=()=>[plan.start,plan.noon,plan.end,weekly.morning,weekly.night] as Days[];
const weekOf=(id:string)=>{for(const days of tables())for(const [d,ids] of Object.entries(days))if(+d>=7&&ids.includes(id))return Math.floor(+d/7)+1;return 4;};
const names:Record<string,string>={나:'manager',표승재:'T01',진태건:'T02',남도하:'T03',안준희:'T20'};
const sceneFlash:TutLine[]=final.flash.map(row=>{
  const m=/^(나|표승재|진태건|남도하|안준희):(.*)$/.exec(row);
  return m?{who:names[m[1]!]!,text:m[2]!}:tell(row);
});
