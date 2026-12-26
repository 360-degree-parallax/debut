import THEMES from '../../data/week-themes.json';
import {greetingDay} from './weekly-prologue';
import type {GameState} from './model';
import {RULES, type Fixture} from './config';
import {weekday} from './calendar';
import type {Job,StudioState} from './studio';

export interface FirstWeek08 {
 free?: boolean;
 edition?: 'B';
 day3?:'request'|'files'|'plan'|'retry';
 day2?:'training'|'result'|'junhee'|'plan'|'afternoon';
 practiceAnswer?:'yes'|'no';
 reference?:'full'|'face';
 video?: boolean;
 draft?: 'team'|'profile';
 review?: 'requested'|'team'|'name';
 decision?: 'keep'|'posted';
 personal: string[];
 weekend?: import('./weekend').WeekendState;
}
export function beginWeek08(s:GameState,F:Fixture,edition?:"B"){
 if(s.day!==0 || s.firstWeek08 || !s.opening?.t4?.script)return;
 s.firstWeek08={personal:[],edition};
 s.calendar={...structuredClone(F.calendar),day0Weekday:0};
 for(const m of s.members)m.state.stamina=THEMES.first.stamina; // 1주차는 체력을 가득 채우고 시작(DEC-393)
}
export function placeJoint(s:GameState,w:StudioState,joint:Job,half:'am'|'pm'){
 if(!s.firstWeek08 || w.day!==s.day || s.day>1 || w.started===s.day)return w;
 if(half==='am'&&!w.jobs.length)return {...w,jobs:[{...joint,half}]};
 // 오후 합동은 추가 제안을 소비하지 않는다. 첫 카드의 배치와 실제 훈련 기록은 각각 유지한다.
 if(half==='pm'&&s.day===0&&w.jobs.length===1&&w.jobs[0]?.card===joint.card)
   return {...w,jobs:[...w.jobs,{...joint,half,card:undefined}]};
 return w;
}

/** 데뷔 준비 주간(첫 주부터 · 데뷔 전. DEC-237): 주말은 매니저 개인 일정이라 멤버 연습이 없는 시기. 평일 성장 보전 배율이 붙음. */
export function prepSeason(s:GameState){
 return !!s.firstWeek08 && s.company.debutDay==null && s.mode==='active';
}
export function firstWeekend(s:GameState,day=s.day){
 return !!s.firstWeek08 && day<7 && !!s.calendar && weekday(day,s.calendar)>=5;
}

// 팀 확인 전에만 이름 밑에 배역을 병기한다. 승인한 게시물에는 본명만 남긴다.
export function introRole(w:FirstWeek08,member:string){
 return member==='T03' && w.draft && (!w.review||w.review==='requested') ? '임재하' : null;
}
export function introCopy(s:GameState){
 const w=s.firstWeek08!;
 const greeting=w.review==='name' ? `${s.group.name} 남도하입니다.` : `안녕하세요, ${s.group.name}입니다!`;
 if(!w.free||s.day!==greetingDay(s)||!w.draft)return greeting;
 return greeting+'\n'+(w.draft==='team'?'처음으로 넷이 같이 맞춰 본 연습 영상을 올려요.':'한 명씩 인사드릴게요. 오늘은 네 사람의 프로필을 가져왔어요.');
}
export function materialLabel(s:GameState){
 return s.firstWeek08?.draft==='team'?'단체 연습 영상':'프로필 4장';
}
export function introReady(s:GameState){
 const w=s.firstWeek08;
 return !!w?.draft && (w.review==='team'||w.review==='name') && w.decision!=='posted' &&
   (w.draft==='profile'||!!w.video) && s.day>=greetingDay(s) && !firstWeekend(s);
}

/** 새 첫 주는 둘째 날 오전 합동과 준희 대화 뒤 자료 선택부터. 이전 판은 오전 분할이 없다. */
export function pulseLock(s:GameState): 'day2' | 'practice' | null {
 const w=s.firstWeek08,o=s.opening;
 if(!w||o?.stage!=='play'||o.skipTips||o.t4?.skipped||o.t4?.coachOff||s.day>1)return null;
 if(w.reference||w.draft||w.review||w.decision)return null;
 if(s.day===0)return 'day2';
 if(w.edition!=='B'||w.day2==='plan'||w.day2==='afternoon'||s.phase==='night')return null;
 return 'practice';
}

// 첫날은 두 칸 모두 고정, 둘째 날은 오전 합동 연습을 넣어야 외부 제안을 받을 수 있다.
export function postLock(s: GameState): 'day2' | 'joint' | null {
 const o=s.opening;
 if(!s.firstWeek08 || o?.skipTips || o?.t4?.skipped || o?.t4?.coachOff) return null;
 if(s.day===0) return 'day2';
 if(s.day===1 && !(s.studio?.day===s.day && s.studio.jobs[0]?.task===RULES.opening.fixed4.jointTask)) return 'joint';
 return null;
}

// 합동 연습이 3시간 만에 끝나도 다음 제안은 주간표의 오후 칸에 표시한다.
export function afterJoint(s: GameState, job: Job): Job {
 const first=s.studio?.jobs[0];
 return s.firstWeek08 && s.day===1 && s.studio?.day===s.day &&
   first?.task===RULES.opening.fixed4.jointTask && first.half==='am'
   ? {...job,half:'pm'} : job;
}
