import {weekly,week1Day} from './weekly-prologue';
// 주간 확정 뒤 평일을 하루씩 다시 누르지 않고 이어 간다(09-handoff/weekly-ab.md §2-5).
// 실제 판정 · 사건 · 정산은 기존 일 단위 명령(시작 → 진행 → 하루 마치기)을 그대로 부른다. 여기서는 멈출 때만 정한다.
// 실제 선택이 필요한 순간(급한 사건 · 전화 · 평가 · 보고 · 회의 · 제안 · 목표 고르기 · 단체 인사 촬영 여부)에서 멈추고,
// 선택이 끝나면 같은 함수를 다시 불러 남은 날만 이어 간다. 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState} from './model';
import type {Rules} from './config';
import {morningKinds} from './morning';
import {dayStop} from './incidents';
import {pendingLife} from './life-night';
import {pendingActivity} from './activity';
import {currentField} from './personal-settlement';
import {currentResponse} from './fandom-response';
import {currentPromise} from './fandom-promise';
import {currentRepair} from './fandom-repair';
import {missionPending} from './mission-flow';
import {firstWeekend} from './first-week08';
import {preflight} from './preflight';
import {cameraSlot,dilemma,route,draft,launch,pendingCheckIn,studioDay,rest} from './studio';
import {openDay,keepOffers} from './day-flow';
import {personalDay} from './week-plan';
import {weekendInvite} from './weekend';
import {morningDone} from './morning-detail';
import {firstContact} from './tutorial-b';
import {tutPick} from './tutscene';
import {passQuiet} from './event-run';

export type AutoStop='weekend'|'tutorial'|'unconfirmed'|'choice'|'mission'|'blocked'|'empty'|'event'|'gate'|'limit'|'day'|'morning';
export interface AutoHooks{
  start:(st:GameState)=>void;
  finish:(st:GameState)=>void;
  /** 하루 마치기. 구매 문 등으로 넘어갈 수 없으면 false */
  endDay:(st:GameState)=>boolean;
  /** 하루씩 진행하는 주(DEC-197)는 아침마다 세부를 묻고 「하루 시작」을 기다린다(DEC-319). 화면에서 부를 때만 켬 */
  morning?:true;
}
export interface RunLog{from:number;to:number;stop:AutoStop;before:Snap;seen?:boolean}
export interface Snap{balance:number;fandom:number;popularity:number;members:Record<string,{skills:Record<string,number>;stamina:number;mental:number}>}
export function snap(st:GameState):Snap{
  return {balance:st.company.balance,fandom:st.group.fandom,popularity:st.group.popularity,
    members:Object.fromEntries(st.members.map(m=>[m.id,{skills:{...m.skills},stamina:m.state.stamina,mental:m.state.mental}]))};
}

/** 아침에 플레이어의 선택이 필요한 창이 있으면 그 이유. 없으면 ''. */
export function needsChoice(st:GameState,R?:Rules){
  if(R&&weekendInvite(st,R))return 'invite'; // 금요일 아침 주말 약속 제안: 답하기 전에는 금요일을 시작하지 않는다
  if(morningKinds(st,true).length)return 'morning';
  // 금요일 퇴근 직전, 역 앞 대화를 읽고 나서 주말로 넘긴다.
  if(st.day===74&&st.phase==='night'&&weekly(st)&&st.opening?.flow==='fixed4'&&
    st.opening.t4&&!st.opening.t4.flags?.['main:w11']&&st.members.length===4&&
    ['T01','T02','T03','T20'].every(id=>st.members.some(m=>m.id===id)))return 'scene';
  // 자유 편성 첫날도 퇴근 장면 → 준희 선톡 → 단톡 순서를 유지한다. 선택 대기이지 하루 마감이 아니다.
  if(R&&st.day===0&&st.phase==='night'&&st.firstWeek08?.free&&
     (firstContact(st)||tutPick(st,R,'night')?.id==='d1.leave'||week1Day(st)&&!!tutPick(st,R,'night')))return 'scene';
  if(R&&st.day>0&&weekly(st)){
    const scene=tutPick(st,R,st.phase==='night'?'night':'morning');
    if(scene)return 'scene';
  }
  if(pendingLife(st)||pendingActivity(st)||currentField(st)||currentResponse(st)||currentPromise(st)||currentRepair(st))return 'scene';
  if(st.incidents.some(i=>i.status==='open'&&i.blocking)||dayStop(st))return 'incident';
  return '';
}
/** 이번 주가 자동 진행 대상인가: 평일 계획을 확정했고 · 평일이다. 첫 주도 같다(DEC-178 — 첫 주 안내가 없어져 첫 주도 확정하면 금요일까지 이어 감, 사용자 2026-12-17). */
export function autoReason(st:GameState,R:Rules):AutoStop|''{
  if(firstWeekend(st)||personalDay(st)||studioDay(st)>=5)return 'weekend';
  const w=st.studio;
  if(!w||w.week!==Math.floor(st.day/7)||!w.plan)return 'unconfirmed';
  return '';
}

/**
 * 평일을 이어 간다. phase가 morning · running · night 어디서 불러도 같은 위치에서 이어진다(재접속 · 사건 뒤 재시작).
 * 하루의 시작 · 판정 · 정산은 hooks(기존 act 명령)가 하므로 보상 · 비용 · 구매 문은 평소와 같은 경로로 한 번씩만 처리된다.
 */
export function runWeekdays(st:GameState,R:Rules,h:AutoHooks,maxDays=5):{stop:AutoStop;days:number}{
  let days=0;
  for(let guard=0;guard<maxDays*3+3;guard++){
    if(st.phase==='running'){
      // A restored run may already be sitting on a decision. Do not tick it again.
      if(pendingCheckIn(st))return {stop:'choice',days};
      h.finish(st);
      if(st.phase==='running')return {stop:pendingCheckIn(st)?'choice':'event',days};
    }
    if(st.phase==='night'){
      passQuiet(st,R); // 화면을 거치지 않고 이어 가는 날
      if(needsChoice(st,R))return {stop:'choice',days};
      if(st.studio?.plan?.daily&&st.studio.week===Math.floor(st.day/7))return {stop:'day',days}; // DEC-197: 마감(endDay) 직전에서 멈춤
      const before=st.day;
      if(!h.endDay(st)||st.day===before)return {stop:'gate',days};
      days++;
      if(days>=maxDays)return {stop:'limit',days};
      continue;
    }
    if(st.phase!=='morning'&&st.phase!=='queue')return {stop:'event',days};
    const why=autoReason(st,R);
    if(why)return {stop:why,days};
    if(needsChoice(st,R))return {stop:'choice',days};
    const w=draft(st,R);
    if(missionPending(w))return {stop:'mission',days};
    if(cameraSlot(st,w,R)||dilemma(st,w,R)&&route(w)<0)return {stop:'choice',days}; // 단체 인사 촬영 여부 · 녹음 날 승재 답
    // DEC-197: 확정 때 비워 둔 금요일(여유)은 쉬는 날로 지나간다
    // 빈 금요일에 엔진이 넣는 기본 연습(routine)은 쓰지 않음. 직접 넣은 일 · 고정 일정(card)은 그대로
    if(w.plan?.daily&&st.day%7===4&&!w.calendar[4]&&!w.afternoons?.[4]&&!w.jobs.some(j=>j.card||j.company)){w.jobs=[rest()];st.studio=w}
    if(!w.jobs.length)return {stop:'empty',days};
    if(h.morning&&w.plan?.daily&&!morningDone(w,st)){st.studio=w;return {stop:'morning',days}}
    if(w.plan?.daily){openDay(st);keepOffers(st)}
    if(preflight(st,w,R).state==='blocked'||!launch(st,w,R,true))return {stop:'blocked',days};
    h.start(st);
  }
  return {stop:'limit',days};
}

/**
 * DEC-197: 「○요일로」. 보고 있는 날(from)의 밤에서만 한 번 마감하고 다음 평일을 실행해 그날 밤에서 다시 멈춤.
 * 버튼을 연달아 누르거나 새로고침 뒤 다시 눌러도 from이 지난 날이면 아무것도 하지 않음(정산 · 보상은 한 번).
 */
export function nextDay(st:GameState,R:Rules,h:AutoHooks,from:number):{stop:AutoStop;days:number}|null{
  if(st.day!==from||st.phase!=='night'||needsChoice(st,R))return null;
  if(!h.endDay(st)||st.day===from)return {stop:'gate',days:0};
  const r=runWeekdays(st,R,h);
  return {stop:r.stop,days:r.days+1};
}
