// DEC-376 회사 통장 「돈의 흐름」 한 장이 읽는 값. 상태를 읽기만 함. 돈 계산과 규칙 값은 그대로.
import rules from '../../../config/rules.json';
import TEXT from '../../../data/team-record.json';
import TEAM from '../../../data/team-ui.json';
import ART from '../../../data/bank-art.json';
import {facilityCount,type FacilityId} from '../../core/company-growth';
import {cutOptions,ensureOps,FINANCE_IN,fixedPerMonth,nextTier} from '../../core/company';
import {openTiers,ownedSongs} from '../../core/concert';
import {showDates} from '../../core/shows';
import {cashFlow} from '../../core/cash-flow';
import {isDebuted} from '../../core/notebook';
import {cashRows,type CashRow} from '../../core/ledger';
import type {Rules} from '../../core/config';
import type {GameState,SettleSheet} from '../../core/model';

const M=TEXT.money;
/** 만원 단위 글(1,080 · 12.5 · −50) */
export const man=(v:number)=>(v<0?'−':'')+(Math.abs(v)/10000).toLocaleString('ko-KR',{maximumFractionDigits:1});

/** 공연 준비로 갈 수 있을 때(열린 공연장이 있고 곡이 있을 때, 또는 준비 중) — DEC-240에서 남기기로 한 길 */
export const canConcert=(s:GameState,R:Rules)=>!!s.concert?.plan||ownedSongs(s).length>0&&openTiers(s,R).some(t=>showDates(s,R,t).length>0);
export const canInvite=(s:GameState)=>s.career?.rank==='chief'&&!s.ops?.invested&&!s.ops?.offer;
/** 「외부 투자 유치 제안」: 제안을 띄움(답은 대표 장면에서) */
export const invite=(x:GameState)=>{const ops=ensureOps(x);if(x.career?.rank==='chief'&&!ops.invested&&!ops.offer)ops.offer={kind:'invest'};};

// ── 달마다 돈의 흐름 ─────────────────────────────
export interface FlowLine{label:string;value:number}
export interface Flow{
  /** 0 = 첫 달 */
  month:number;
  from:number;to:number;rows:CashRow[];
  income:number;spent:number;ins:FlowLine[];outs:FlowLine[];
  /** 기간 시작 · 끝 잔액(이번 달의 끝 = 지금 잔액) */
  start:number;end:number;
  /** 중간부터 기록된 기간이면 그 주차, 아니면 null */
  since:number|null;
}
export const thisMonth=(s:GameState,R:Rules)=>Math.floor(s.day/R.idol.monthDays);
/** 화살표로 갈 수 있는 첫 달(기록이 시작된 달) */
export const firstMonth=(s:GameState,R:Rules)=>s.cashMonths?.[0]?.m??thisMonth(s,R);

/** 한쪽 네 줄까지: 넘으면 큰 것 셋 + 그 밖에 */
export function lines(sums:[string,number][]):FlowLine[]{
  const all=sums.map(([label,value])=>({label,value})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  if(all.length<=4)return all;
  return [...all.slice(0,3),{label:M.rest,value:all.slice(3).reduce((n,x)=>n+x.value,0)}];
}
/** 흐름의 줄 이름: 날마다 나가는 고정비 분류는 「고정비」, 개인 활동 · 경비는 일 이름을 떼고 한 줄 */
export function lineName(label:string,R:Rules):string{
  if(Object.values(R.notebook.fixedCostPerDay).some(t=>label in t))return M.fixed;
  const head=label.split(' · ')[0]!;
  return head===M.personalIn||head===M.personalOut?head:label;
}
function sides(rows:CashRow[],sign:1|-1,R:Rules):[string,number][]{
  const sum=new Map<string,number>();
  for(const r of rows)if(r.by*sign>0){const n=lineName(r.label,R);sum.set(n,(sum.get(n)??0)+r.by*sign);}
  return [...sum];
}
const total=(l:[string,number][])=>l.reduce((n,x)=>n+x[1],0);
/** 닫힌 달은 묶음을 그대로 읽고, 이번 달은 최근 목록에서 */
export function monthFlow(s:GameState,R:Rules,month=thisMonth(s,R)):Flow{
  const days=R.idol.monthDays,from=month*days,to=from+days-1;
  const done=month<thisMonth(s,R)?s.cashMonths?.find(x=>x.m===month):undefined;
  const name=(n:number)=>s.cashLabels?.[n]??'기타';
  const rows=done?done.rows.map(([day,n,by])=>({day,label:name(n),by})):cashRows(s,from,to);
  const ins=sides(rows,1,R),outs=sides(rows,-1,R),income=total(ins),spent=total(outs);
  const end=done?done.end:s.company.balance;
  const b=s.cashFrom??0;
  return {month,from,to,rows,income,spent,ins:lines(ins),outs:lines(outs),start:done?done.start:end-income+spent,end,
    since:b>0&&b>=from&&b<=to?Math.floor(b/7)+1:null};
}
/** 손익 = 번 돈 − 나간 돈. 빌린 돈 · 투자금은 번 돈이 아님(회사 월 손익과 같은 규칙) */
export const netOf=(rows:CashRow[])=>rows.reduce((n,r)=>n+(r.by>0&&FINANCE_IN.includes(r.label)?0:r.by),0);

// ── 흐름 모양 ─────────────────────────────────────
export interface Part{kind:'prev'|'in'|'lack'|'debt'|'out'|'left';label:string;value:number;art?:{card:string;pos:string}}
/** 왼쪽 = 가진 돈 + 번 돈(+ 모자란 돈), 오른쪽 = 나간 돈 + 남은 돈(+ 지난달 빚). 두 합은 늘 같음. */
export function flowParts(f:Pick<Flow,'month'|'ins'|'outs'|'start'|'end'>):{sources:Part[];sinks:Part[]}{
  const art=(label:string)=>{const a=(ART.labels as Record<string,string[]>)[label];return a?{art:{card:a[0]!,pos:a[1]!}}:{};};
  const sources:Part[]=[],sinks:Part[]=[];
  if(f.start>0)sources.push({kind:'prev',label:f.month===0?M.seed:M.carried,value:f.start});
  for(const l of f.ins)sources.push({kind:'in',label:l.label,value:l.value,...art(l.label)});
  if(f.end<0)sources.push({kind:'lack',label:M.short,value:-f.end});
  if(f.start<0)sinks.push({kind:'debt',label:M.debt,value:-f.start});
  for(const l of f.outs)sinks.push({kind:'out',label:l.label,value:l.value});
  if(f.end>0)sinks.push({kind:'left',label:M.left,value:f.end});
  return {sources,sinks};
}
export type Row=Part&{
  /** 가운데 기둥에서의 굵기와 자리 */
  t:number;c:number;
  /** 바깥 끝: 위 · 굵기, 줄이 차지하는 칸 */
  y:number;h:number;slot:number;top:number;
};
export interface Shape{k:number;pillar:{y:number;h:number};left:Row[];right:Row[]}
/** 시안 좌표(993×459). 굵기 = 금액 × k. 그림 줄은 얼굴이 읽히는 칸 높이를 두고 가운데로 좁아짐. */
export function flowShape(sources:Part[],sinks:Part[]):Shape{
  const sum=(l:Part[])=>l.reduce((n,x)=>n+x.value,0);
  const total=Math.max(sum(sources),sum(sinks));
  const n=sources.length,artMin=n>5?48:n>4?50:56,gap=n>5?4:n>4?5:n>3?8:14;
  const slotOf=(p:Part,k:number)=>Math.max(p.value*k,p.art?artMin:p.kind==='prev'?44:34);
  const leftNeed=(k:number)=>sources.reduce((a,p)=>a+slotOf(p,k),0)+gap*Math.max(0,n-1);
  const rightNeed=(k:number)=>sinks.reduce((a,p)=>a+(p.kind==='left'?p.value*k:Math.max(p.value*k,12)+14),8);
  let k=total?236/total:0;
  for(let i=0;i<200&&(leftNeed(k)>280||rightNeed(k)>262);i++)k*=.95;
  const H=total*k,cy=78+(236-H)/2;
  let top=58+Math.max(0,280-leftNeed(k))/2,c=cy;
  const left=sources.map((p):Row=>{
    const t=p.value*k,slot=slotOf(p,k),h=p.art?Math.max(slot*.8,t):Math.max(t,3);
    const row={...p,t,c,slot,top,h,y:top+(slot-h)/2};
    top+=slot+gap;c+=t;
    return row;
  });
  let y=sinks.length<3?86:70;c=cy;
  const right=sinks.map((p):Row=>{
    const t=p.value*k,h=Math.max(t,3);
    const at=p.kind==='left'?Math.min(Math.max(y+8,314-t),340-t):y;
    const row={...p,t,c,slot:h,top:at,h,y:at};
    y+=Math.max(t,12)+14;c+=t;
    return row;
  });
  return {k,pillar:{y:cy,h:H},left,right};
}

// ── 목표 · 아래 줄 ───────────────────────────────
export interface Goal{
  id:'booth'|'practice'|'company'|'top';
  name:string;
  /** 있어야 하는 돈(잔고 조건이 없으면 null) */
  price:number|null;short:number;ratio:number;art:string;pos:string;
}
const GOAL_ART={booth:['scene/portrait/recording-booth.webp','40% 45%'],practice:['scene/portrait/practice-room.webp','50% 50%'],
  company:['scene/portrait/ceo-office.webp','30% 50%'],top:['scene/portrait/ceo-office.webp','30% 50%']} as const;
/** 다음 회사: 잔고 조건 금액만 */
export function nextCompany(s:GameState,R:Rules):{name:string;need:number|null}|null{
  const to=nextTier(s.company.tier,R.company),rule=R.company.tierUp.find(x=>x.to===to);
  if(!to||!rule)return null;
  return {name:M.company.replace('{name}',to),need:rule.fixedMonths>0?fixedPerMonth(s.company.tier,R,s.ops?.cuts)*rule.fixedMonths:null};
}
/** 아직 안 산 것: 녹음 부스 → 전용 연습실 → 다음 회사 */
export function nextGoal(s:GameState,R:Rules):Goal{
  const balance=s.company.balance,G=rules.companyGrowth;
  const goal=(id:Goal['id'],name:string,price:number|null,need:number|null):Goal=>({id,name,price,
    short:need===null?0:Math.max(0,need-balance),ratio:need===null||need<=0?1:Math.max(0,Math.min(1,balance/need)),art:GOAL_ART[id][0],pos:GOAL_ART[id][1]});
  for(const id of ['booth','practice'] as FacilityId[])if(!facilityCount(s,id)){
    const price=G.facilities.value[id].price;
    return goal(id as 'booth'|'practice',TEAM.office[id],price,price+G.buyMinBalance.value);
  }
  const next=nextCompany(s,R);
  return next?goal('company',next.name,next.need,next.need):goal('top','',null,null);
}
/** 수입 없이 버틸 주 수. 고정비가 없으면 null */
export function runway(s:GameState,R:Rules):number|null{
  const week=7*Object.entries(R.notebook.fixedCostPerDay[s.company.tier]??{}).reduce((n,[k,v])=>n+Math.round(v*(s.ops?.cuts?.[k]??1)),0);
  return week>0?Math.max(0,Math.floor(s.company.balance/week)):null;
}
export interface Bar{key:number;label:string;value:number;month:number|null;on:boolean}
/** 달마다 남긴 돈(최근 다섯 달, 고른 달이 앞이면 그 달부터). 닫힌 달이 없는 첫 달만 주 막대 */
export function bars(s:GameState,R:Rules,sel:number):Bar[]{
  const last=thisMonth(s,R),first=firstMonth(s,R);
  if(first===last){
    const f=monthFlow(s,R,last),now=Math.floor((s.day-f.from)/7);
    const start=f.since===null?0:Math.floor(((s.cashFrom??0)-f.from)/7);
    return Array.from({length:now-start+1},(_,i)=>{
      const w=start+i,from=f.from+w*7;
      return {key:w,label:w===now?M.thisWeek:M.week.replace('{n}',String(w+1)),value:netOf(f.rows.filter(r=>r.day>=from&&r.day<from+7)),month:null,on:w===now};
    });
  }
  const begin=Math.max(first,Math.min(sel,last-4));
  return Array.from({length:Math.min(5,last-begin+1)},(_,i)=>{
    const m=begin+i;
    return {key:m,label:M.barMonth.replace('{n}',String(m+1)),value:netOf(monthFlow(s,R,m).rows),month:m,on:m===sel};
  });
}
/** 멤버 정산: 지난 달을 보면 그 달, 이번 달이면 가장 최근에 마감한 달 */
export function settleRows(s:GameState,R:Rules,month:number):{member:string;value:number}[]{
  const closed=(s.reports??[]).filter(r=>r.closed&&r.sheets?.length);
  const report=month===thisMonth(s,R)?closed.at(-1):closed.find(r=>r.month===month+1);
  return (report?.sheets??[]).map((x:SettleSheet)=>({member:x.member,value:x.result<0?x.result:x.paid}));
}

/** 화면 한 장이 읽는 것 */
export function bankView(s:GameState,R:Rules,pick:number|null){
  const last=thisMonth(s,R),first=firstMonth(s,R),month=Math.max(first,Math.min(last,pick??last)),current=month===last;
  const flow=monthFlow(s,R,month),ops=s.ops;
  return {
    month,first,last,current,flow,...flowParts(flow),
    net:netOf(flow.rows),
    prevNet:month>first?netOf(monthFlow(s,R,month-1).rows):null,
    week:cashFlow(s,R),
    runway:runway(s,R),
    goal:current?nextGoal(s,R):null,
    company:nextCompany(s,R),
    settle:settleRows(s,R,month),
    debuted:isDebuted(s),
    bars:bars(s,R,month),
    loan:ops?.loan??null,
    cuts:cutOptions(R).filter(c=>ops?.cuts?.[c.cat]!==undefined).map(c=>c.label),
    invest:canInvite(s),concert:canConcert(s,R),
  };
}
