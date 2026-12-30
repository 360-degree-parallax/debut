// 연습 불참이 되풀이될 때(#436에서 옮김, 새 저장 fixed4): 지난번 대응을 기억해 메일에 덧붙이고, 면담이나 휴식을 끝내면 28일 동안 불참 보고를 쉰다.
// 해결하는 길은 이미 있는 셋 — 면담 · 휴식 일정(day.ts), LINK 답(link-care.ts). 오르내리는 값은 그 일정 · 답의 것만 쓰고 여기서 더 주지 않는다.
// 기록 칸 이름은 #436 · #454와 같다(teamOps text abs · case, numbers absDay · safe).
import T from '../../data/team-care.json';
import type {GameState} from './model';
import {book,note,val} from './life/shared';
import {render} from '../text/josa';

const A=T.absence,X:Record<string,string>=A.previous;
const nameOf=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name??'';
/** 기억하는 날 안에 또 빠졌다면 지난번 대응에서 이어지는 한 줄 */
export function previous(s:GameState,id:string):string{
  const b=s.teamOps;
  if(!b||s.day-val(b,'absDay'+id)>A.repeatDays)return '';
  return X[b.text['abs'+id]??'']??'';
}
/** 불참 메일을 마쳤을 때(답 없이 지난 것 포함). uid = 그 사건 */
export function remember(s:GameState,id:string,answer:string,uid:string):void{
  if(s.opening?.flow!=='fixed4')return;
  const b=book(s),reason=previous(s,id);
  if(reason&&!b.text['case'+id]){b.text['case'+id]=reason;b.text['caseId'+id]=uid;}
  b.text['abs'+id]=answer;b.numbers['absDay'+id]=s.day;
}
export const absenceCase=(s:GameState,id:string):string=>s.teamOps?.text['case'+id]??'';
/** 해결한 뒤 쉬는 기간인가 */
export const absenceSafe=(s:GameState,id:string):boolean=>(s.teamOps?.numbers['safe'+id]??0)>s.day;
/** 되풀이된 불참을 풀었다. 없으면 '' */
export function solveAbsence(s:GameState,id:string,way:'rest'|'talk'):string{
  if(!absenceCase(s,id))return '';
  const b=book(s),line=render(A.solved[way],{이름:nameOf(s,id)})??'';
  for(const k of ['case','caseId','abs'])delete b.text[k+id];
  b.numbers['safe'+id]=s.day+A.safeDays;
  note(s,b,line);
  return line;
}
/** 면담 · 휴식 일정을 끝냈을 때. 단체 휴식처럼 대상을 적지 않은 일정은 모두에게 */
export function absenceTask(s:GameState,task:string,members:readonly string[]):string[]{
  const way=A.talkTasks.includes(task)?'talk':A.restTasks.includes(task)?'rest':undefined;
  if(!way)return [];
  return (members.length?members:s.members.map(m=>m.id)).flatMap(id=>solveAbsence(s,id,way)||[]);
}
/** 오늘 이 멤버의 불참 메일이 이미 왔나 */
export const absentToday=(s:GameState,id:string):boolean=>s.incidents.some(i=>i.id==='skip_practice'&&i.day===s.day&&i.members[0]===id);
/** 오늘 아침에 신호로 전한 불참인가. 같은 날 메일로 또 전하지 않는다 */
export const absenceTold=(s:GameState,id:string):boolean=>s.opening?.flow==='fixed4'&&(s.life?.signals[id]??0)>1&&s.life!.signAt?.[id]?.[1]===s.day-1;
