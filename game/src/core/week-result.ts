import { earn } from './exchange';
// 금요일의 주간 목표 결과(DEC-338): 실제로 끝난 기록으로 달성 · 부분 진행 · 미진행을 가리고, 한 주에 한 번만 남긴다.
// 성공 판정 · 목표 보상은 바꾸지 않는다. 보고서도 이때 함께 낸다.
import type {GameState} from './model';
import {currentMission,goalViews,missionEvidence} from './mission-flow';
import {missions,pairWork,reached} from './weekly-missions';
import {currentCard,goalOf,themeTitle,THEME_TEXT,type GoalLog} from './week-theme';
import type {StudioState} from './studio';
import type {Rules} from './config';
import {applyEvent} from './events';

/** 조건을 다 채우지는 못했지만 목표 쪽으로 끝낸 일이 있는가 */
function started(w:StudioState,id:string):boolean{
  const m=missions.find(x=>x.id===id)!,rows=w.receipts.filter(r=>Math.floor(r.day/7)===w.week);
  if(id==='rest')return rows.some(r=>r.task==='rest_dorm'||r.task==='rest_out');
  if(id==='song')return rows.some(r=>r.task==='train_solo'&&r.approach==='vocal'||r.task==='practice_group'||r.task==='train_team4');
  if(id==='group-video')return rows.some(r=>r.task==='practice_group'||['준희가 잘린 영상','세 명 연습본'].includes(r.note));
  if(id==='joint')return rows.some(pairWork);
  return !!m.task&&rows.some(r=>r.task===m.task&&(!m.approach||r.approach===m.approach));
}
export interface WeekResult{id:string;title:string;state:GoalLog['state'];label:string;line:string}
/** 고른 목표마다 하나(둘까지) */
export const weekResults=(s:GameState):WeekResult[]=>s.studio?goalViews(s.studio).flatMap(w=>resultOf(w)??[]):[];
export const weekResult=(s:GameState):WeekResult|null=>weekResults(s)[0]??null;
function resultOf(w:StudioState):WeekResult|null{
  const m=currentMission(w),c=currentCard(w);
  if(!m||!c)return null;
  const state=reached(m,w)?'done':started(w,m.id)?'part':'none';
  return {id:m.id,title:c.title??themeTitle(m.id),state,label:THEME_TEXT.result[state],line:state==='none'?goalOf(m.id)?.done??'':missionEvidence(w).replace(/　/g,' ')};
}
/** 그 주의 보고서(DEC-338): 금요일 결과를 보면 낸 것으로 친다. 회사 신임이 오르고, 결재 때 「최근 보고서」로 세어진다(budget.ts recentSupport) */
function fileReport(s:GameState,R:Rules):void{
  if(s.day%7!==4||s.day<7||s.studio?.week!==Math.floor(s.day/7)||!s.studio.receipts.length)return;
  if(applyEvent(s,{id:`d${s.day}:co_report.week`,day:s.day,minute:s.minute,kind:'week_report',deltas:[{kind:'company',key:'trust',by:R.weekDaily.report.trust}],contacts:[],memories:[]},R).applied) earn(s,'ceo','work');
}
/** 금요일을 마칠 때 한 번(day.ts endDay). 같은 주를 두 번 적지 않는다. 달성 · 부분 진행 글자는 state로 화면에서 붙이므로 line에 넣지 않는다. */
export function recordWeekGoal(s:GameState,R:Rules):void{
  fileReport(s,R);
  if(s.day%7!==4||s.studio?.week!==Math.floor(s.day/7))return;
  const list=weekResults(s),week=s.studio.week;
  if(!list.length||s.goalLog?.some(x=>x.week===week))return;
  s.goalLog=[...(s.goalLog??[]),...list.map(r=>({week,day:s.day,id:r.id,title:r.title,state:r.state,line:r.line}))];
}
