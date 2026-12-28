import budget from '../../config/economy.json';
import type {GameState} from './model';
import type {Rules} from './config';
import type {TaskDef} from './tasks';
import {applyEvent,type Delta} from './events';
import {hashStr} from './rng';

export const ECON=budget;
const won=10000;
const week=(s:GameState)=>Math.floor(s.day/7);
const phase=(s:GameState)=>week(s)<8?0:week(s)<12?1:s.company.debutDay==null?2:3;
export const reserve=(s:GameState)=>budget.reserves[phase(s)]!*won;
const tier=(s:GameState)=>budget.tiers.filter(n=>s.company.balance>=n*won).length;
const roll=(s:GameState,key:string,w=week(s))=>hashStr(key+'|'+s.manager.name+'|'+w+'|'+s.group.name)/4294967296;
const mark=(s:GameState,key:string)=>s.processed.includes(key);
const recent=(s:GameState,key:string,gap:number)=>Array.from({length:gap},(_,i)=>mark(s,key+(week(s)-i))).some(Boolean);
export const canBuy=(s:GameState,cost:number)=>week(s)>=4&&!recent(s,'purchase:',budget.purchaseGap)&&s.company.balance-cost>=reserve(s);
const activity=budget.income as [string,number,number,number][];
const purchases=budget.investments as [string,number,number,string][];
const relief=budget.relief as [string,number][];
export const weekendJobs=budget.weekend as [string,string,number][];
export const investStart=activity.length;
export const reliefStart=investStart+purchases.length;
export const economicId=(i:number)=>'business_'+i;
export const economicIndex=(task:string)=>task.startsWith('business_')?Number(task.slice(9)):-1;
export const economicTasks:TaskDef[]=[...activity,...purchases,...relief.map(([n])=>[n,120] as const)].map(([name,minutes],i)=>({
  id:economicId(i),name,minutes,area:'대외',arity:0,skill:'plan',apt:'talk',nocheck:true,
  success:{},fail:{},approaches:['work','bundle'].map(id=>({id,label:name,mod:0,xp:0})),
  text:{success:name,great:name,fail:name,botch:name}
}));
export const series=(i:number)=>[10,13,18].includes(i);
const performer=(i:number)=>(i>=5&&i<=9)||[14,15,16].includes(i);
const strongest=(s:GameState)=>[...s.members].sort((a,b)=>b.state.stamina-a.state.stamina)[0];
export const contractActive=(s:GameState)=>recent(s,'series:',3);
const debt=(s:GameState)=>s.pressure?.debtDays??0;
export function amount(s:GameState,i:number){
  if(i>=reliefStart)return relief[i-reliefStart]![1]*won;
  if(i>=investStart)return -purchases[i-investStart]![2]*won;
  const [,,low,high]=activity[i]!;
  return Math.round((low+(high-low)*roll(s,'price'+i))*budget.rates[phase(s)]!*won);
}
export function unavailable(s:GameState,i:number):string{
  if(week(s)<1||s.day%7>=5||!economicTasks[i])return '이번 주에는 진행할 수 없어요.';
  if(i<investStart){
    const completed=activity.map((_,j)=>j).filter(j=>mark(s,'business:'+week(s)+':'+j));
    const minutes=completed.reduce((total,j)=>total+economicTasks[j]!.minutes,0);
    if(completed.length>=budget.maxJobs||minutes+economicTasks[i]!.minutes>budget.minutes)return '이번 주 외부 업무 한도를 채웠어요.';
  }
  if(i>=reliefStart){
    if(debt(s)<5||s.company.balance>=0||recent(s,'relief:',budget.reliefGap))return '연속 적자 5일부터 3주에 한 번 가능해요.';
    if(i===reliefStart+4&&!s.members.some(m=>(s.rel.mgr[m.id]?.rapport??0)>=50))return '멤버 신뢰도 50 이상이 필요해요.';
  }else if(i>=investStart){
    if(week(s)<4||i===investStart+3&&week(s)<8)return '아직 진행할 수 없어요.';
    if(i===investStart+3&&mark(s,'business:mv'))return '이미 촬영했어요.';
    if(recent(s,'purchase:',budget.purchaseGap))return '투자는 3주에 한 번 가능해요.';
    if(!canBuy(s,-amount(s,i)))return '결제 후 '+reserve(s)/won+'만 원 이상 남겨 주세요.';
  }else{
    if(series(i)&&contractActive(s))return '진행 중인 계약이 있어요.';
    if(i>=10&&i<=14&&week(s)<4||i===12&&s.group.popularity<15||i===14&&s.company.debutDay==null)return '아직 제안 조건에 맞지 않아요.';
    if(performer(i)&&(strongest(s)?.state.stamina??0)<40)return '체력 40 이상인 멤버가 필요해요.';
  }
  return '';
}
export function details(i:number){
  if(i>=reliefStart)return ['2주 뒤 상환','긴급 업무','2주 뒤 상환','전원 체력 −6','신뢰도 50 이상'][i-reliefStart];
  if(i>=investStart)return purchases[i-investStart]![3];
  if(series(i))return i===18?'다음 2주 매주 3만 원 절감':'3주간 매주 정산';
  if(i===15)return '인지도 +2 · 체력 −6';
  return performer(i)?'체력이 가장 높은 멤버 −'+(i===8?12:6):'';
}
export function businessOffers(s:GameState){
  if(week(s)<1||s.day%7>=5)return [];
  const rank=(i:number,w:number)=>roll(s,'offer'+i,w);
  const order=(w:number)=>activity.map((_,i)=>i).sort((a,b)=>rank(a,w)-rank(b,w));
  const previous=order(week(s)-1).slice(0,4);
  const base=budget.offers[tier(s)]!;
  const blank=!s.cashHistory?.some(e=>e.day>=s.day-7&&e.by>0&&!['대출','투자','아낀 돈'].includes(e.label));
  const count=Math.min(5,Math.floor(base+roll(s,'count'))+Number(debt(s)>=2)+Number(blank));
  const pool=order(week(s)).filter(i=>!previous.includes(i)&&!unavailable(s,i));
  const ids=pool.slice(0,count);
  if(!ids.some(i=>amount(s,i)>0)){
    const paid=pool.find(i=>amount(s,i)>0);
    if(paid!=null)ids.splice(0,1,paid);
  }
  if(week(s)>=4)purchases.forEach((_,j)=>{if(j!==3||week(s)>=8)ids.push(investStart+j)});
  if(debt(s)>=5&&!recent(s,'relief:',budget.reliefGap))relief.forEach((_,j)=>ids.push(reliefStart+j));
  return ids;
}
function settle(s:GameState,R:Rules,id:string,cat:string,value:number,deltas:Delta[]=[]){
  if(value)deltas.push({kind:'company',key:'balance',cat,by:value});
  return applyEvent(s,{id,day:s.day,minute:s.minute,kind:'business',deltas,contacts:[],memories:[]},R).applied;
}
export function runBusiness(s:GameState,R:Rules,i:number){
  const why=unavailable(s,i);
  if(why)return why;
  const w=week(s),n=economicTasks[i]!.name,v=amount(s,i),ds:Delta[]=[];
  if(i>=investStart&&i<reliefStart){
    const j=i-investStart;
    if(j<3)for(const m of s.members)ds.push({kind:'skill',member:m.id,skill:j===0?'dance':j===1?'vocal':'allure',by:j===2?1:2});
    if(j>=2)ds.push({kind:'group',key:'popularity',by:j===2?2:5});
  }
  if(performer(i))ds.push({kind:'state',member:strongest(s)!.id,stat:'stamina',by:i===8?-12:-6});
  if(i===15)ds.push({kind:'group',key:'popularity',by:2});
  if(i===reliefStart+3)for(const m of s.members)ds.push({kind:'state',member:m.id,stat:'stamina',by:-6});
  // 비용 절감과 상환할 자금이 회사 매출이나 승급 조건에 잡히지 않게 한다.
  const category=i===reliefStart||i===reliefStart+2?'대출':
    i===11||i===reliefStart+3?'아낀 돈':i===reliefStart+4?'투자':n;
  if(!settle(s,R,'business:'+w+':'+i,category,v,ds))return '이미 정산했어요.';
  if(i>=reliefStart){
    s.processed.push('relief:'+w);
    if([reliefStart,reliefStart+2].includes(i))s.processed.push('due:'+(s.day+14)+':'+i+':'+(-v));
  }else if(i>=investStart){
    s.processed.push('purchase:'+w);
    if(i===investStart+3)s.processed.push('business:mv');
  }else if(series(i)){
    s.processed.push('series:'+w);
    for(const k of [1,2])s.processed.push('due:'+((w+k)*7)+':'+i+':'+(i===18?30000:v));
  }
  return v?(v>0?'+':'')+v.toLocaleString('ko-KR')+'원':details(i)??'';
}
export function closeBusiness(s:GameState,R:Rules){
  for(const key of s.processed.filter(k=>k.startsWith('due:'+s.day+':'))){
    const [,,index,value]=key.split(':'),task=economicTasks[Number(index)];
    if(task&&Number.isFinite(Number(value)))settle(s,R,'paid:'+key,Number(index)===18?'아낀 돈':task.name+(Number(value)<0?' 상환':' 정산'),Number(value));
  }
  const w=week(s);
  if(s.firstWeek08&&w>0&&s.day%7===Math.floor(roll(s,'arrival')*5)&&roll(s,'weekend')<budget.weekendChance[tier(s)]!&&!mark(s,'offer:'+w))s.processed.push('offer:'+w);
}
export function weekendOffer(s:GameState){
  const w=week(s);
  if(!mark(s,'offer:'+w))return;
  return weekendJobs[(hashStr(s.manager.name+s.group.name)+w)%weekendJobs.length]!;
}
export function weekendOptions(s:GameState){
  const now=s.weekendRoom?.now;
  if(s.day<7||s.day%7!==5||now?.week!==week(s)||now.stage!=='news'||now.busy||now.drill||now.practice||now.pick.startsWith('meet-')||s.studio?.week===week(s)&&(s.studio.personal?.['5-am']||s.studio.personal?.['5-pm']))return;
  const job=weekendOffer(s),trip=canBuy(s,budget.trip*won);
  if(job||trip)return {job,trip};
}
export function spendWeekend(s:GameState,R:Rules,trip:boolean){
  const options=weekendOptions(s),job=options?.job,ds:Delta[]=[];
  if(!options||(trip?!options.trip:!job))return false;
  if(trip)for(const m of s.members)ds.push({kind:'state',member:m.id,stat:'mental',by:10},{kind:'mgr',member:m.id,axis:'rapport',by:3});
  else ds.push({kind:'xp',skill:job![1],by:.4});
  if(!settle(s,R,'saturday:'+week(s),trip?'멤버 여행':'주말 외주',won*(trip?-budget.trip:job![2]),ds))return false;
  if(trip)s.processed.push('purchase:'+week(s));
  const now=s.weekendRoom!.now!;
  now.stage='night';now.pick='';delete now.story;
  return true;
}
