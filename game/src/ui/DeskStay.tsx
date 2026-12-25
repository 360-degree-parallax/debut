// DEC-340 「사무실에 남기」: 매니저가 따로 갈 곳이 없는 날 아침, 하루 시작 단추 곁에 둔다. 보고서와 모니터링 중 하나.
// 멤버의 일정은 그대로라 확정한 주를 풀지 않는다(core/week-plan.ts stayAtDesk).
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {draft} from '../core/studio';
import {deskNow,deskOptions,stayAtDesk} from '../core/week-plan';
import {DESK} from '../core/care';
import {scheduleName} from '../core/week-ac';
import {Sheet} from './kit';
import {UI,say} from './week-lights';

const T=UI.desk;
type Task=typeof DESK[number]['task'];
const nameOf=(task:Task)=>scheduleName({...DESK.find(d=>d.task===task)!,members:[]});
/** 오늘 남을 수 있거나 이미 남기로 한 날인지 */
export const canStay=(s:GameState)=>{const w=draft(s,R);return !!w.plan&&s.phase==='morning'&&(!!deskNow(w)||deskOptions(s,w,R).length>0)};
export function DeskStay({s,run,class:cls=''}:{s:GameState;run:(f:(x:GameState)=>void)=>void;class?:string}){
  const [open,setOpen]=useState(false);
  const [error,setError]=useState('');
  if(!canStay(s))return null;
  const w=draft(s,R),now=deskNow(w),list=now?[]:deskOptions(s,w,R);
  const stay=(task:Task|null)=>{let e='';run(x=>{e=stayAtDesk(x,R,task)});setError(e);if(!e)setOpen(false)};
  return <>
    <button type="button" class={'desk-stay '+cls} data-desk-stay={now??''} aria-pressed={!!now} aria-haspopup={!now&&list.length>1?'dialog':undefined}
      onClick={()=>now?stay(null):list.length===1?stay(list[0]!):setOpen(true)}>{now?say(T.now,{일정:nameOf(now)}):T.stay}</button>
    {open&&<Sheet class="sun-sheet desk-sheet" label={T.stay} onDismiss={()=>setOpen(false)}>
      <header><b>{T.stay}</b><button type="button" onClick={()=>setOpen(false)}>{T.close}</button></header>
      <p>{T.note}</p>
      <ul>{list.map(task=><li key={task}><button type="button" data-desk={task} onClick={()=>stay(task)}><b>{nameOf(task)}</b><small>{T[task]}</small></button></li>)}</ul>
      {error&&<p role="alert">{error}</p>}
    </Sheet>}
  </>;
}
