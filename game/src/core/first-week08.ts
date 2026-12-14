import type {GameState} from './model';
import type {Fixture} from './config';
import {weekday} from './calendar';
import type {Job,StudioState} from './studio';

export interface FirstWeek08 {
 reference?:'full'|'face';
 video?: boolean;
 draft?: 'team'|'profile';
 review?: 'requested'|'team'|'name';
 decision?: 'keep'|'posted';
 personal: string[];
}
export function beginWeek08(s:GameState,F:Fixture){
 if(s.day!==0 || s.firstWeek08 || !s.opening?.t4?.script)return;
 s.firstWeek08={personal:[]};
 s.calendar={...structuredClone(F.calendar),day0Weekday:0};
}
export function placeJoint(s:GameState,w:StudioState,joint:Job,half:'am'|'pm'){
 if(!s.firstWeek08 || w.day!==s.day || s.day>1 || w.started===s.day)return w;
 if(half==='am'&&!w.jobs.length)return {...w,jobs:[{...joint,half}]};
 // 오후 합동은 추가 제안을 소비하지 않는다. 첫 카드의 배치와 실제 훈련 기록은 각각 유지한다.
 if(half==='pm'&&s.day===0&&w.jobs.length===1&&w.jobs[0]?.card===joint.card)
   return {...w,jobs:[...w.jobs,{...joint,half,card:undefined}]};
 return w;
}

export function firstWeekend(s:GameState,day=s.day){
 return !!s.firstWeek08 && day<7 && !!s.calendar && weekday(day,s.calendar)>=5;
}

export function introCopy(s:GameState){
 const w=s.firstWeek08!;
 return w.review==='name' ? `${s.group.name} 남도하입니다.` : `안녕하세요, ${s.group.name}입니다!`;
}
export function materialLabel(s:GameState){
 return s.firstWeek08?.draft==='team'?'단체 연습 영상':'프로필 4장';
}
export function introReady(s:GameState){
 const w=s.firstWeek08;
 return !!w?.draft && (w.review==='team'||w.review==='name') && w.decision!=='posted' &&
   (w.draft==='profile'||!!w.video) && s.day>=4 && !firstWeekend(s);
}
