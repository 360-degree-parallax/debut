// DEC-239 회사 통장이 읽는 값: 칸(살 수 있는 것) · 달마다 돈의 흐름. 상태를 읽기만 함. 값과 규칙은 rules 그대로.
import rules from '../../../config/rules.json';
import TEXT from '../../../data/team-record.json';
import TEAM from '../../../data/team-ui.json';
import {dormView} from '../../core/dorm';
import {dormFee,dormLevel,needsApprovalCost} from '../../core/dorm-state';
import {facilityCount,type FacilityId} from '../../core/company-growth';
import {fixedPerMonth,nextTier} from '../../core/company';
import {openTiers,ownedSongs} from '../../core/concert';
import {showDates} from '../../core/shows';
import {lessonFull,plannedSpend,supportOpen} from '../../core/hand';
import {taskDef} from '../../core/tasks';
import {isDebuted} from '../../core/notebook';
import {cashRows,type CashRow} from '../../core/ledger';
import type {Rules} from '../../core/config';
import type {GameState} from '../../core/model';

const M=TEXT.money;
/** 만원 단위 글(1,080 · 12.5 · −50) */
export const man=(v:number)=>(v<0?'−':'')+(Math.abs(v)/10000).toLocaleString('ko-KR',{maximumFractionDigits:1});
export type ShopId='lesson'|'booth'|'practice'|'concert'|'dorm'|'company';
export type ShopState='open'|'short'|'owned'|'met';
export interface ShopCard{
  id:ShopId;name:string;price:number;
  /** 살 수 있으려면 있어야 하는 돈(값 + 산 뒤 남아야 하는 돈) */
  need:number;
  /** 색이 차는 높이 0~1 */
  ratio:number;short:number;state:ShopState;art:string;pos:string;main:boolean;
}
const ART:Record<ShopId,[string,string]>={
  lesson:['activity-cards/T13.webp','60% 40%'],booth:['scene/portrait/recording-booth.webp','40% 50%'],
  practice:['scene/portrait/practice-room.webp','50% 50%'],concert:['art/story/monthly-pass.webp','50% 60%'],
  dorm:['art/story/dorm-pm.webp','50% 50%'],company:['scene/portrait/ceo-office.webp','30% 50%'],
};
const ORDER:ShopId[]=['lesson','booth','practice','concert','dorm','company'];
export const SHOP_MAX=4;

function card(s:GameState,id:ShopId,name:string,price:number,need:number,state?:ShopState):ShopCard{
  const balance=s.company.balance;
  const short=Math.max(0,need-balance);
  const now:ShopState=state??(short?'short':'open');
  const ratio=now==='owned'?1:need<=0?1:Math.max(0,Math.min(1,balance/need));
  return {id,name,price,need,ratio,short,state:now,art:ART[id][0],pos:ART[id][1],main:false};
}

/** 지금 게임에 열려 있는 것만(아직 안 열린 것은 없음). */
export function shopCandidates(s:GameState,R:Rules):ShopCard[]{
  const out:ShopCard[]=[];
  if(supportOpen(s,R)&&!lessonFull(s,R,'lesson_ext')){
    const cost=R.support.lesson.cost;
    out.push(card(s,'lesson',taskDef('lesson_ext')!.name,cost,cost+R.support.minBalance+plannedSpend(s,R)));
  }
  const G=rules.companyGrowth;
  for(const id of ['booth','practice'] as FacilityId[]){
    const price=G.facilities.value[id].price;
    out.push(card(s,id,TEAM.office[id],price,price+G.buyMinBalance.value,facilityCount(s,id)?'owned':undefined));
  }
  const plan=s.concert?.plan;
  const tier=plan?plan.tier:ownedSongs(s).length?openTiers(s,R).find(t=>showDates(s,R,t).length):undefined;
  if(tier){
    const price=R.concert.tiers[tier-1]!.prepCost;
    out.push(card(s,'concert',M.concert,price,price,plan?'owned':undefined));
  }
  if(isDebuted(s)){
    const view=dormView(s,R);
    if(!view.closed){
      if(view.next){
        const fee=dormFee(s,dormLevel(s)+1,R);
        out.push(card(s,'dorm',view.next.name,fee,fee+(needsApprovalCost(s,fee,R)?0:R.support.minBalance)));
      }else out.push(card(s,'dorm',view.now.name,0,0,'owned'));
    }
  }
  // 다음 회사 크기: 사는 것이 아니라 네 조건 가운데 잔고 조건. 잔고 조건이 없는 단계는 넣지 않음
  const to=nextTier(s.company.tier,R.company),rule=R.company.tierUp.find(x=>x.to===to);
  if(to&&rule&&rule.fixedMonths>0){
    const target=fixedPerMonth(s.company.tier,R,s.ops?.cuts)*rule.fixedMonths;
    out.push(card(s,'company',M.company.replace('{name}',to),target,target,s.company.balance>=target?'met':'short'));
  }
  return out;
}

/** 네 칸: 살 수 있는 것 → 가까운 것 → 이미 있는 것, 마지막 자리는 다음 회사 크기. 보이는 순서는 늘 같음. */
export function shopCards(s:GameState,R:Rules):ShopCard[]{
  const all=shopCandidates(s,R);
  const company=all.find(c=>c.id==='company');
  const rank={open:0,short:1,owned:2,met:3};
  const picked=all.filter(c=>c.id!=='company')
    .sort((a,b)=>rank[a.state]-rank[b.state]||(a.state==='open'?a.price-b.price:a.short-b.short))
    .slice(0,SHOP_MAX-(company?1:0));
  if(company)picked.push(company);
  // 민트 테두리: 지금 열 수 있는 방 · 공연 가운데 가장 큰 것(한 번 쓰는 레슨은 뺌)
  const main=picked.filter(c=>c.state==='open'&&c.id!=='lesson').sort((a,b)=>b.price-a.price)[0];
  if(main)main.main=true;
  return picked.sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id));
}

// ── 돈의 흐름: 최근 4주 · 월별 ───────────────────────
export interface FlowLine{label:string;value:number}
export interface Flow{
  /** 월별이면 0 = 첫 달, 최근 4주면 null */
  month:number|null;
  from:number;to:number;rows:CashRow[];
  income:number;spent:number;ins:FlowLine[];outs:FlowLine[];
  /** 기간 시작 · 끝 잔액(이번 달 · 최근 4주의 끝 = 지금 잔액) */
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
function sides(rows:CashRow[],sign:1|-1):[string,number][]{
  const sum=new Map<string,number>();
  for(const r of rows)if(r.by*sign>0)sum.set(r.label,(sum.get(r.label)??0)+r.by*sign);
  return [...sum];
}
const total=(l:[string,number][])=>l.reduce((n,x)=>n+x[1],0);
const sinceWeek=(s:GameState,from:number,to:number)=>{const b=s.cashFrom??0;return b>0&&b>=from&&b<=to?Math.floor(b/7)+1:null;};
function open(s:GameState,month:number|null,from:number,to:number):Flow{
  const rows=cashRows(s,from,to),ins=sides(rows,1),outs=sides(rows,-1),income=total(ins),spent=total(outs);
  const end=s.company.balance;
  return {month,from,to,rows,income,spent,ins:lines(ins),outs:lines(outs),start:end-income+spent,end,since:sinceWeek(s,from,to)};
}
/** 이번 주와 앞 3주(최근 거래 목록만 읽어 두 번 세지 않음) */
export const recentFlow=(s:GameState):Flow=>open(s,null,Math.max(0,s.day-s.day%7-21),s.day);
/** 닫힌 달은 묶음을 그대로 읽고, 이번 달은 최근 목록에서 */
export function monthFlow(s:GameState,R:Rules,month=thisMonth(s,R)):Flow{
  const days=R.idol.monthDays,from=month*days,to=from+days-1;
  const done=month<thisMonth(s,R)?s.cashMonths?.find(x=>x.m===month):undefined;
  if(!done)return open(s,month,from,to);
  const name=(n:number)=>s.cashLabels?.[n]??'기타';
  const named=(l:[number,number][]):[string,number][]=>l.map(([n,v])=>[name(n),v]);
  const ins=named(done.in),outs=named(done.out);
  return {month,from,to,rows:done.rows.map(([day,n,by])=>({day,label:name(n),by})),income:total(ins),spent:total(outs),
    ins:lines(ins),outs:lines(outs),start:done.start,end:done.end,since:sinceWeek(s,from,to)};
}
