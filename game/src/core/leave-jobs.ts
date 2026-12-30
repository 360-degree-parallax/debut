// 팀에서 빠진 멤버가 이미 짜 둔 칸에 남아 그날이 막히는 것을 푼다. 하루를 시작할 때(studio.draft) 남은 날의 칸에서 뺀다.
// 남은 사람으로 할 수 있으면 그대로, 못 하면(여럿이 함께 하는 일 · 빠진 멤버의 일) 칸을 비우고 이유 한 줄을 남긴다. 난수를 쓰지 않음.
import type {GameState} from './model';
import type {Job} from './studio';
import {bundle} from './week-grid';
import {fitMinutes} from './care';

/** 바뀐 것이 없으면 그대로, 남은 사람이 없으면 null. */
function prune(job:Job,here:Set<string>):Job|null{
  const parts=[job,...(job.alongside??[])];
  const stays=parts.filter(x=>x.members.every(id=>here.has(id)));
  const alone=(x:Job)=>!!x.duoSync&&!here.has(x.duoSync.with);
  if(stays.length===parts.length&&!stays.some(alone))return job;
  // 짝이 빠진 둘이 연습과, 한 명이 빠진 반나절의 집중 배율(DEC-319)은 표시를 뗀다
  const kept=stays.map(x=>alone(x)||x.share?{...x,duoSync:alone(x)?undefined:x.duoSync,share:undefined}:x);
  const [first,...rest]=kept;
  if(!first)return null;
  const alongside=rest.length?rest.map(({task,approach,members,shortform,duoSync})=>({task,approach,members,...(shortform?{shortform}:{}),...(duoSync?{duoSync}:{})})):undefined;
  if(stays[0]===job)return fitMinutes({...job,alongside,duoSync:first.duoSync,share:first.share});
  // 대표 일이 빠지면 함께 하던 일 하나가 대표가 됨. 칸(오전 · 오후)과 지켜보기는 그대로.
  return fitMinutes({...first,alongside,...(job.half?{half:job.half}:{}),...(job.watch?{watch:true}:{})});
}

/** w(편집본)의 오늘(from 요일)부터 남은 칸을 정리하고 비운 일의 이름을 돌려줌. */
export function pruneLeft(s:GameState,w:{calendar:Record<number,Job>;afternoons?:Record<number,Job>;evenings?:Record<number,Job>;jobs:Job[]},from:number,current:boolean):Job[]{
  const here=new Set(s.members.map(m=>m.id)),cleared:Job[]=[];
  const fix=(job:Job)=>{
    if(bundle(job).every(x=>x.members.every(id=>here.has(id))&&(!x.duoSync||here.has(x.duoSync.with))))return job;
    const next=prune(job,here);
    if(!next)cleared.push(job);
    return next;
  };
  for(const map of [w.calendar,w.afternoons??{},w.evenings??{}])for(let d=from;d<7;d++){
    const job=map[d];
    if(!job)continue;
    const next=fix(job);
    if(next)map[d]=next;else delete map[d];
  }
  if(current)w.jobs=w.jobs.flatMap(j=>fix(j)??[]);
  return cleared;
}
