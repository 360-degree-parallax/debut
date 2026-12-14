import type {GameState} from './model';
import type {Rules} from './config';
import {postRows,sortRows} from './post';
import {availableSources,recorded} from './wordReview';
import {seenByDay} from './replay';
import {tutView,tutScene} from './tutscene';

export function dueToday(s:GameState,R:Rules){
  return sortRows(postRows(s,R)).filter(r=>r.bucket==='need'&&r.deadline!==null&&Math.floor(r.deadline/1440)===s.day);
}
export function knownSources(s:GameState){
  return availableSources(s).filter(x=>recorded(s,x.id)).map(x=>({
    ...x,day:s.book!.notes.find(n=>n.key==='review:'+x.id)!.day
  })).sort((a,b)=>b.day-a.day);
}
// 원고 전체 대신 실제로 본 장면과 이미 확정한 선택의 대사만 읽는다.
export function pastScenes(s:GameState,R:Rules,people:string[]=[]){
  return seenByDay(s).reverse().flatMap(d=>[...d.ids].reverse().flatMap(id=>{
    const scene=tutScene(id);
    if(!scene)return [];
    const v=tutView(s,R,scene);
    const answers=v.choice?.options.find(o=>o.id===v.choice?.picked)?.lines??[];
    const lines=[...v.lines,...answers,...v.after];
    if(!people.every(p=>lines.some(l=>l.who===p)))return [];
    const quote=lines.find(l=>l.text&&(!people.length||people.includes(l.who)));
    return [{id,day:d.day,title:v.chapter||id,quote:quote?.text,who:quote?.name,time:v.time}];
  }));
}
