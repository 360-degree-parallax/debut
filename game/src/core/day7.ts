import { RULES } from './config';
import { note } from './story-mark';
import {weekly,ticketDay} from './weekly-prologue';
import copy from '../../data/event-copy.json';
import script from '../../data/day7.json';
import type {GameState} from './model';
import {shortIntro} from './tutorial-b';
import {firstWeekend} from './first-week08';
import {ensureChat} from './chat';

export const sunday=script;
export const ticketNarration=(s:GameState)=>weekly(s)&&s.opening?.t4?.flags?.['s:d7.exit']
  ? copy.ticket:sunday;
export const ticketId='intro:d7.ticket';
export const ticketThread=(s:GameState)=>s.chat?.threads.find(t=>t.id===ticketId);
export const firstSunday=(s:GameState)=>s.day===ticketDay(s) && s.mode==='active' && (weekly(s)||(firstWeekend(s)&&shortIntro(s)));

export function sundayEvening(s:GameState){
  const w=s.firstWeek08?.weekend;
  return firstSunday(s) && w?.day===s.day && !!w.pm;
}

// 휴무에는 활동 칸으로 시간을 표시한다. 실제 시계나 답장 제한은 변경하지 않는다.
export function deliverTicket(s:GameState){
  if(!sundayEvening(s)||ticketThread(s))return;
  const at=s.day*1440+s.minute;
  // 이미 준희와 다음 주 출근 얘기를 나눴다면 정기권만 이어서 보낸다.
  const flags=s.opening?.t4?.flags;
  const follow=!!(flags?.['s:d7.call']||flags?.['s:d7.link']);
  ensureChat(s).threads.push({
    id:ticketId,tpl:ticketId,room:'T20',members:['T20'],kind:'member',at,
    lines:[{from:'T20',text:follow?script.intro.at(-1)!.text:script.question,at}],
    turn:-1,status:'done',chosen:[],read:false,vars:follow?{follow:'1'}:{}
  });
}

export function openTicket(s:GameState){
  const t=ticketThread(s);
  if(!sundayEvening(s)||!t||t.lines.length!==1)return;
  t.read=true;
  t.lines.push(...(t.vars.follow?[]:script.intro.map(l=>({...l,at:t.at}))),
    {from:'T20',kind:'photo',text:script.photo,at:t.at});
}

export function answerTicket(s:GameState,id:string){
  const t=ticketThread(s),answer=script.answers.find(a=>a.id===id);
  if(!sundayEvening(s)||!t||!answer||t.chosen.length||t.lines.at(-1)?.kind!=='photo')return false;
  t.chosen.push(id);
  note(s,RULES,'FIRST/day7',id,'4');
  t.lines.push({from:'manager',at:t.at,text:answer.label},
    ...answer.lines.map(l=>({...l,at:t.at})));
  return true;
}
