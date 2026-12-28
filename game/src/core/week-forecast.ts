import {amount,economicIndex,investStart,reliefStart,reserve} from './economy';
import type {GameState} from './model';
import type {Rules} from './config';
import {weeklyProgress,jobCost,participants,dilemma,route,type StudioState} from './studio';
import {dayJobs,timetable} from './week-grid';
import {currentMission} from './mission-flow';
import {preflight} from './preflight';

export function forecast(s:GameState,w:StudioState,R:Rules){
 const warnings:{day:number;index:number;text:string}[]=[];
 const preview={...w,receipts:[...w.receipts]};
 let cost=0;
 for(let day=s.day%7;day<5;day++){
   const jobs=dayJobs(w,day);
   if(!jobs.length)continue;
   const abs=w.week*7+day;
   const state=abs===s.day?s:{...s,day:abs,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day:abs,cards:[]}:null};
   const fixed=dilemma(state,w,R)||day===3&&route(w)===0;
   const plan=preflight(state,{...w,day:abs,jobs},R);
   const who=(id:string)=>s.members.find(m=>m.id===id)?.name??'';
   const warn=(index:number,text:string)=>{
     if(!fixed)warnings.push({day,index,text:'월화수목금'[day]+' '+(plan.rows.find(r=>r.index===index)?.half==='pm'?'오후':'오전')+' · '+text});
   };
   if(plan.reason)warn(plan.edit?.index??0,plan.off?who(plan.off)+' 휴가와 겹쳐요':plan.reason);
   for(const m of plan.low){
     const row=plan.rows.find(r=>r.ids.includes(m.id)&&!r.job.task.startsWith('rest')&&r.job.task!=='care_leave');
     if(row)warn(row.index,who(m.id)+' 현재 체력 낮음');
   }
   for(const {job,index} of plan.rows){
     const i=economicIndex(job.task);
     const investment=i>=investStart&&i<reliefStart;
     // 실행 시 잔액이 모자라면 결제만 건너뛴다. 하루 진행 자체를 막지 않는다.
     const price=investment?-amount(state,i):jobCost(state,job,R);
     cost+=price;
     if(investment&&s.company.balance-cost<reserve(state))warn(index,'최소 잔액이 부족하면 결제하지 않아요');
     else if(price&&s.company.balance-cost<R.support.minBalance)warn(index,'예정 지출을 감당하기 어려워요');
     if(!plan.reason)preview.receipts.push({day:abs,task:job.task,approach:job.approach,members:participants(s,job),
       note:'',grade:'success',parallel:{},minutes:0,id:'preview-'+day+'-'+index,title:''});
   }
 }
 const objective=!currentMission(w)&&w.mission?'자유 편성':weeklyProgress(w).reached?'이미 달성':
   weeklyProgress(preview).reached?'일정 조건 충족 예정':'추가 일정 또는 현장 결과 필요';
 return {objective,warnings,cost,balance:s.company.balance-cost};
}
