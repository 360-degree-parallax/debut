import {recentDailyPing} from './link-daily';
import { calOf,weekday } from './calendar';
import { TEST_FIXTURE,type Rules } from './config';
import type { GameState } from './model';
import type { ChatState } from './chat-model';
import { available,draft,issue,route,dilemma,type Job } from './studio';
import { dayJobs,jobName,replaceJob,timetable } from './week-grid';
import { editCost,saveEdit } from './week-plan';
import { note,when } from './story-mark';
import { condOk,mustSend,settle } from './moved-due';
import copy from '../../data/weekly-link.json';

const id='weekly-vocal:T01';
const vocal:Job={task:'train_solo',approach:'vocal',members:['T01'],half:'am'};
function preview(s:GameState,R:Rules,day:number){
  if(day<s.day||Math.floor(day/7)!==Math.floor(s.day/7)||!available(s,R))return;
  const d=day%7,w=draft(s,R);
  const target=day===s.day?s:{...s,day,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day,cards:[]}:null};
  if(dilemma(target,w,R)||d===3&&route(w)===0)return;
  const am=timetable(dayJobs(w,d),R).filter(r=>r.half==='am');
  const row=am.find(r=>r.job.task===vocal.task&&r.job.approach==='vocal'&&r.job.members[0]==='T01')??am[0];
  const next=replaceJob(w,d,'am',row?.index??-1,vocal,R);
  const cost=editCost(s,w,next,R);
  const error=issue(target,{...next,day,jobs:dayJobs(next,d)},R)||cost.error;
  return {w,next,cost,error,day,from:row?jobName(row.job):'빈칸',token:JSON.stringify([day,dayJobs(w,d),cost.text,w.plan?.edits.length])};
}

// 본격 운영 첫 유효 월~목, 이번 주 금요일에 실제 편성이 가능할 때만 한 번 도착.
export function offerVocal(s:GameState,ch:ChatState,R:Rules){
  if(!(when(s,'LINK/vocal-request',s.day>=7)||mustSend(s,'LINK/vocal-request'))||s.opening?.flow!=='fixed4'||ch.threads.some(t=>t.id===id)||s.processed.includes(id)||!condOk(s,'LINK/vocal-request')||
    !s.members.some(m=>m.id==='T01'))return;
  if(ch.threads.some(t=>t.room==='T01'&&(t.status==='wait'||recentDailyPing(t,s.day*1440+s.minute)))){
    if(mustSend(s,'LINK/vocal-request'))settle(s,'LINK/vocal-request','wait');
    return;
  }
  const offset=4-weekday(s.day,calOf(s,TEST_FIXTURE));
  if(offset<1||offset>4)return;
  const day=s.day+offset, plan=preview(s,R,day);
  if(!plan||plan.error||!plan.cost.changes.length)return;
  const at=s.day*1440+s.minute;
  ch.threads.push({id,kind:'member',room:'T01',tpl:id,members:['T01'],at,lines:[{at,from:'T01',text:copy.request}],
    turn:-1,status:'read',read:false,chosen:[],vars:{day:String(day)}});
  s.processed.push(id);
}
// 금요일이 지나면 보컬 편성 요청을 닫고 다음 주까지 미해결 버튼이 남지 않게 한다.
export function closeVocal(s:GameState){
  const t=s.chat?.threads.find(x=>x.id===id && !x.chosen.length && x.status!=='done');
  if(!t || Number(t.vars.day)>=s.day) return;
  t.status='done';
  if(s.chat?.closed.T01!==undefined || !s.members.some(m=>m.id==='T01')) return;
  t.lines.push({at:s.day*1440+s.minute,from:'T01',text:'금요일에 다시 불러 보고 싶다던 첫 소절이요'});
  t.lines.push({at:s.day*1440+s.minute,from:'T01',text:'일단 제 폰에 두 개 녹음해 뒀어요'});
  t.read=false;
}
export function vocalRequest(s:GameState,R:Rules){
  const t=s.chat?.threads.find(t=>t.id===id&&!t.chosen.length);
  if(t)return preview(s,R,Number(t.vars.day));
}
export function acceptVocal(s:GameState,R:Rules,token:string){
  const t=s.chat?.threads.find(t=>t.id===id&&!t.chosen.length);
  const plan=vocalRequest(s,R);
  if(!t||!plan||plan.token!==token)return '일정이 바뀌었어요. 금요일 오전을 다시 확인해 주세요.';
  const error=plan.error||saveEdit(s,plan.w,plan.next,R);
  if(error)return error;
  t.chosen.push('vocal');
  t.status='done';t.read=true;
  note(s,R,'LINK/vocal-request','vocal','ask');
  t.lines.push({at:s.day*1440+s.minute,from:'manager',text:copy.reply});
  return '';
}
