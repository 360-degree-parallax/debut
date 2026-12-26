import type { GameState, MonthReport } from './model';
import { sumOf } from './ledger';
import finale from '../../data/finale.json';

export function monthSnapshot(s:GameState,from:number) {
  // 마감 아침의 평가는 이번 보고서에, 마감 이후의 거래는 다음 장부에 속한다.
  const exam=s.opening?.evals?.find(e=>e.day===s.day);
  const weeks=Array.from({length:Math.ceil((s.day-from)/7)},(_,i)=>({day:from+7*i,practice:0,promotions:0}));
  for (const id of s.processed) {
    const m=/^d(\d+):(?:practice_group|train_solo|train_team4|train_joint|train_drill|song_rehearsal)\./.exec(id);
    if(!m)continue;
    const day=Number(m[1]);
    if(day>=from&&day<s.day)weeks[Math.floor((day-from)/7)]!.practice++;
  }
  for(const b of Object.values(s.firstTakes??{})){
    if(!b)continue;
    for(const p of [...b.promotions,...(b.later??[])]){
      if(p.day>=from&&p.day<s.day)weeks[Math.floor((p.day-from)/7)]!.promotions++;
    }
  }
  return {weeks, popularity:Math.round(s.group.popularity), fandom:Math.round(s.group.fandom),
    evaluation:exam && {name:exam.name, pass:exam.pass, extension:exam.extension?.days}};
}

export function cashCheck(book:MonthReport['book']){
  const net=sumOf(book.in)-sumOf(book.out);
  return {net,difference:book.end-book.start-net};
}

import {gameYearDays} from './calendar';
import type {Rules} from './config';
export interface Annual {
  day:number; name:string; net:number|null; best:number|null;
  firsts:{name:string;day:number;title:string}[];
  prizes:string[]; read:boolean;
}

export function closeYear(s:GameState,R:Rules,fans:number){
  const debut=s.company.debutDay;
  if(debut==null || s.annual || s.day+1!==debut+gameYearDays(R))return;
  const a=s.activity;
  if(!a)return;
  const day=s.day+1;
  const inside=(n:number)=>n>=debut&&n<day;
  const ranks=[...a.records.filter(r=>inside(r.comeback)&&inside(r.end)&&r.bestRank!=null).map(r=>r.bestRank!),
    ...a.ranks.filter(r=>inside(r.day)).map(r=>r.rank)];
  const firsts=s.members.flatMap(m=>{
    const b=s.firstTakes?.[m.id];
    const moments=[['첫 연습',b?.practice],['첫 공개 무대',b?.stage],['첫 등급 상승',b?.promotions[0]]] as const;
    return moments.flatMap(([title,p])=>p&&inside(p.day)?[{name:m.name,title,day:p.day}]:[]);
  }).sort((x,y)=>x.day-y.day);
  s.annual={day,name:s.group.name,net:a.debutFans==null?null:fans-a.debutFans,
    best:ranks.length?Math.min(...ranks):null,firsts,read:false,
    prizes:a.awards.filter(r=>inside(r.day)&&r.prize).map(r=>r.award+' · '+r.prize)};
}
export const annualDue=(s:GameState)=>!!s.annual&&!s.annual.read&&s.day>=s.annual.day;

export interface MemoryRow {key:string;day:number;label:string;script?:string;photo?:string}
export function timeline(s:GameState,media:MemoryRow[]=[]){
  const end=Math.min(s.day,s.groupLevel?.graduation?.day??s.day);
  const rows:MemoryRow[]=[...media];
  const debut=s.company.debutDay;
  if(debut!=null && (s.opening||debut>0||s.checkpoint.done))rows.push({day:debut,key:'debut',label:'데뷔'});
  for(const e of s.opening?.evals??[]){
    if(!e.debut||!e.pass)rows.push({day:e.day,key:'exam:'+e.day,label:e.name+(e.pass?' · 통과':e.extension?' · 연장':' · 미달')});
  }
  for(const m of s.members){
    const b=s.firstTakes?.[m.id];
    for(const [name,p] of [['첫 연습',b?.practice],['첫 공개 무대',b?.stage],['첫 등급 상승',b?.promotions[0]]] as const){
      if(p)rows.push({key:m.id+name,day:p.day,label:m.name+' · '+name});
    }
  }
  for(const r of s.activity?.records??[])rows.push({key:'cycle:'+r.end,day:r.end,
    label:(r.debut?'데뷔':'컴백')+' 활동 종료 · 무대 '+r.shows+'회'+(r.bestRank?' · 최고 '+r.bestRank+'위':'')});
  for(const a of s.activity?.awards??[])if(a.prize)rows.push({key:a.award+a.day,day:a.day,label:a.award+' · '+a.prize});
  if(s.annual?.read)rows.push({key:'first',day:s.annual.day,label:'데뷔 1주년'});
  const g=s.groupLevel?.graduation;
  if(g)rows.push({key:'second',day:g.day,label:'2주년 졸업 공연 · '+(g.venue==='large'?'대형 공연장':'소극장')+(s.finale?.photo?' · '+finale.photo.record[s.finale.photo]:'')});
  return [...new Map(rows.filter(r=>r.day>=0&&r.day<=end).map(r=>[r.key,r])).values()].sort((a,b)=>a.day-b.day);
}
