import {CORE_SKILLS,type GameState} from './model';
import type {Rules} from './config';
import {points} from './points';
import {levelView} from './group-level';

function snapshot(s:GameState,R:Rules){
  const xp=levelView(s,R).xp;
  return {day:s.day,turns:s.groupLevel?.turns,cash:s.company.balance,xp,bonus:s.groupLevel?.bonus??0,
    fans:s.company.debutDay==null?null:s.group.fandom,
    members:s.members.map(m=>({id:m.id,name:m.name,
      score:points(CORE_SKILLS.reduce((n,k)=>n+m.skills[k],0)/CORE_SKILLS.length,R)}))};
}
type Snap=ReturnType<typeof snapshot>;
interface Row {before?:Snap;after:Snap;work:string[]}
export interface WeeklyRecord {start?:Snap; rows:Row[]}

// 같은 시점(아침→다음 아침)끼리 비교한다. 구버전의 첫날 시작값은 추정하지 않는다.
export function recordMorning(s:GameState,R:Rules){
  const book=s.weeklyRecord??={rows:[]};
  if(book.start?.day===s.day)return;
  const after=snapshot(s,R);
  book.rows=book.rows.filter(r=>r.after.day>s.day-21);
  book.rows.push({before:book.start?.day===s.day-1?book.start:undefined,after,
    work:s.results.filter(c=>c.day===s.day-1).map(c=>c.title)});
  book.start=after;
}

export function report(s:GameState,start:number,R:Rules){
  const rows=s.weeklyRecord?.rows.filter(r=>r.after.day>start&&r.after.day<=start+7)??[];
  const first=rows[0]?.before,last=rows.at(-1)?.after;
  if(!first||!last||first.day!==start||last.day-start!==rows.length)return {rows};
  const xp=last.xp-first.xp;
  const bonus=rows.reduce((sum,r)=>{
    const a=r.before,b=r.after;
    if(!a)return sum;
    const earned=b.xp-a.xp;
    // 상한에 닿으면 실제로 오른 양만 기본 → 성과 순으로 잡는다.
    const base=a.turns==null||b.turns==null?0:(b.turns-a.turns)*R.groupLevel.base;
    return sum+Math.max(0,Math.min(b.bonus-a.bonus,earned-base));
  },0);
  return {rows,days:rows.length,cash:last.cash-first.cash,
    fans:first.fans==null||last.fans==null?null:last.fans-first.fans,
    base:xp-bonus,bonus,
    members:last.members.map(m=>{
      const old=first.members.find(x=>x.id===m.id);
      return {...m,gain:old?m.score-old.score:null};
    })};
}
