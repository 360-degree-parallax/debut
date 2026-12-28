import type {GameState} from './model';
import type {Rules} from './config';
import type {StudioState} from './studio';
import {arrange,board,describe} from './week-ac';
import {ECON,amount,businessOffers,contractActive,economicId,economicIndex,economicTasks,investStart,reliefStart,series,unavailable} from './economy';

export function scheduleBusiness(s:GameState,w:StudioState,R:Rules,i:number,accept=(next:StudioState,key:number)=>true){
  const cells=board(s,w,R);
  const used=cells.filter(c=>c.job&&economicIndex(c.job.task)>=0);
  const indexes=used.map(c=>economicIndex(c.job!.task));
  const income=indexes.filter(k=>k<investStart);
  const failure=(error:string)=>({next:w,error,label:''});
  const why=unavailable(s,i);
  if(why)return failure(why);
  if(!businessOffers(s).includes(i))return failure('이번 주 제안이 아니에요.');
  if(indexes.includes(i)||s.processed.includes('business:'+w.week+':'+i))return failure('이번 주에 이미 잡은 일이에요.');
  if(i<investStart){
    const minutes=income.reduce((n,k)=>n+economicTasks[k]!.minutes,contractActive(s)?180:0);
    if(income.length>=ECON.maxJobs||minutes+economicTasks[i]!.minutes>ECON.minutes)return failure('이번 주 외부 업무 한도를 채웠어요.');
    if(series(i)&&income.some(series))return failure('계약은 한 건만 진행할 수 있어요.');
  }else if(indexes.some(k=>k>=investStart&&(k>=reliefStart)===(i>=reliefStart)))return failure('같은 종류의 일정이 있어요.');
  const bundled=used.some(c=>c.job?.approach==='bundle');
  const pack=(c:typeof cells[number])=>!!(c.job?.alongside?.length||c.job?.watch);
  const rank=(c:typeof cells[number])=>Number(pack(c))*100+Number(!!c.job)*10+c.day;
  for(const c of cells.sort((a,b)=>rank(a)-rank(b))){
    const j=c.job;
    if(c.fixed||c.past||j?.card||j?.ending||j?.company||w.personal?.[c.day+'-'+c.half]||used.some(x=>x.day===c.day)||pack(c)&&bundled)continue;
    const r=arrange(s,w,R,[c.key],{task:economicId(i),approach:pack(c)?'bundle':'work',members:[]});
    if(!r.error&&accept(r.next,c.key))return {next:r.next,error:'',label:c.label+(j?' · '+describe(s,j)+' 교체':'')+(r.cost?' · '+r.cost:'')};
  }
  return failure('이번 주에 바꿀 수 있는 칸이 없어요.');
}
export function recommendBusiness(s:GameState,w:StudioState,R:Rules,accept?:(next:StudioState,key:number)=>boolean){
  if(!w.week||s.company.balance>=1_000_000||s.day%7>=5)return w;
  const jobs=businessOffers(s).filter(i=>i<investStart&&amount(s,i)>0).sort((a,b)=>amount(s,b)-amount(s,a));
  for(const i of jobs){
    const r=scheduleBusiness(s,w,R,i,accept);
    if(!r.error)return r.next;
  }
  return w;
}
