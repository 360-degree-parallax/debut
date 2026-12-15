import type { GameState, MonthReport } from './model';
import { sumOf } from './ledger';

export function monthSnapshot(s:GameState,from:number) {
  // 마감 아침의 평가는 이번 보고서에, 마감 이후의 거래는 다음 장부에 속한다.
  const exam=s.opening?.evals?.find(e=>e.day===s.day);
  const weeks=Array.from({length:Math.ceil((s.day-from)/7)},(_,i)=>({day:from+7*i,practice:0}));
  for (const id of s.processed) {
    const m=/^d(\d+):(?:practice_group|train_solo|train_team4|train_joint|train_drill|song_rehearsal)\./.exec(id);
    if(!m || +m[1]!<from || +m[1]!>=s.day)continue;
    weeks[Math.floor((+m[1]!-from)/7)]!.practice++;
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
