// 첫날 안내와 오후만 고르는 날의 주간표. 나머지 날은 요일 고르기(WeekBlocks)가 맡는다(DEC-340에서 칸별 편집 · 반복 편성을 없앰).
import {ForecastTag} from './Signpost';
import {missionName} from '../core/mission-flow';
import type {ComponentChildren} from 'preact';
import type {GameState} from '../core/model';
import type {StudioState,Job} from '../core/studio';
import {category} from '../core/week-ac';
import type {Half} from '../core/week-grid';
import type {forecast} from '../core/week-forecast';
import {PxFace} from './pixel';
import {artOf} from './StudioWeek';
import {portraitUrl} from './Face';
import {money} from './num';
import './week-ac.css';
import { ROOM_ART } from './new-art';

const background=(path:string)=>'url("'+new URL(portraitUrl(path,.33),document.baseURI).href+'")';
const picture=(j:Job)=>artOf(j)??[ROOM_ART.day!,ROOM_ART.tv!,ROOM_ART.dorm!,ROOM_ART.office!][category(j)]!;
// 첫 주와 본편의 배정 칸은 같은 활동 그림과 대체 배경을 쓴다.
export function slotArt(job?:Job){
 return job?{'--week-art':background(picture(job))}:undefined;
}

// HOME 첫 화면. 주차별 편성 규칙은 호출부에 두고 화면 구조는 공유한다.
export function WeekOverview({s,w,viewRef,assignedCount,fixedCount,weekForecast,who,select,goalControl,
 tools,toolsLabel,slot,blocked,report,start,disabled,first,hint,startLabel='오늘 일정 시작',reportDisabled,notice}:{
 s:GameState;w:StudioState;viewRef:import('preact').Ref<HTMLDivElement>;assignedCount:number;fixedCount:number;
 weekForecast:ReturnType<typeof forecast>;who?:string;select:(id:string)=>void;goalControl?:ComponentChildren;
 tools:()=>void;toolsLabel?:string;slot:(day:number,half:Half)=>ComponentChildren;blocked:string;report:()=>void;start:()=>void;
 disabled:boolean;first?:boolean;hint?:string;startLabel?:string;reportDisabled?:boolean;
 /** 머리 줄과 시간표 사이 한 줄(F5 팬 반응 제안) */ notice?:ComponentChildren;
}){
 return <div class="wg wac week-a-overview" ref={viewRef} data-first={first||undefined}>
  <div class="wa-head"><span class="wa-count"><b>{w.week+1}주차</b>　<strong>{assignedCount}<small>/10</small></strong><ForecastTag s={s}/></span>
   {hint&&<small class="wa-hint">{hint}</small>}
   <div>{goalControl??(w.mission?.selected&&<button class="wa-quiet" onClick={()=>tools()}>{missionName(w)}　›</button>)}
   <details class="wa-castmenu"><summary>멤버 체력</summary><div class="wk-cast" aria-label="멤버별 체력">{s.members.map(p=><button key={p.id} aria-pressed={who===p.id} onClick={()=>select(p.id)}><PxFace id={p.id}/><span>{p.name} <b>{Math.floor(p.state.stamina)}</b></span></button>)}</div></details>
   {toolsLabel&&<button class="wa-quiet" onClick={()=>tools()}>{toolsLabel}　›</button>}</div>
  </div>
  {notice}
  <div class="wa-grid wk-grid" aria-label="이번 주 시간표">
   <div class="wg-row wg-label"><span/><span class="wa-time">오전</span><span class="wa-time">오후</span></div>
   {[...'월화수목금'].map((n,d)=><div class={'wg-row '+(s.day%7===d?'current':'')} data-col={d} key={d}>
    <b class={'wa-day'+(s.day%7===d?' today':'')} aria-current={s.day%7===d?'date':undefined}>{n} <small>{s.day%7===d?'오늘':String(w.week*7+d+1).padStart(2,'0')}</small></b>
    {(['am','pm'] as const).map(h=><div key={h}>{slot(d,h)}</div>)}
   </div>)}
  </div>
  <div class="wa-footer">
   <div class="wa-summary"><span>예정 지출 <b>{money(weekForecast.cost)}</b></span>{fixedCount>0&&<span>고정 {fixedCount}칸</span>}{weekForecast.warnings.length>0&&<button class="wa-quiet wa-warn" onClick={()=>tools()}>주의 {weekForecast.warnings.length}건　›</button>}</div>
   <div class="wa-actions">{blocked&&<small role="status">{blocked}</small>}
    <button disabled={reportDisabled} onClick={report}>예상 성적표</button><button class="wa-primary st-go" disabled={disabled} onClick={start}>{startLabel}　›</button></div>
  </div>
 </div>;
}
