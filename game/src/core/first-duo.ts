// DEC-214 첫 주 배우기: 수요일 하루만 「둘이 연습」(rules duoPractice.firstWeekDay).
// 오전은 원래 일정(없으면 연습 맡기기)을 두고 오후 칸에 둘이 연습을 넣음 — 첫 주 촬영 장면(cameraSlot)이 그대로 이어짐.
// 성장은 첫 주 비율(growth.firstWeek), 호흡은 평소처럼 하루 1칸(duo-practice duoDone).
import type {GameState} from './model';
import type {Rules} from './config';
import type {Job,StudioState} from './studio';
import {draft,issue} from './studio';
import {duoActOf,duoJob,duoLock,recommendDuo,type DuoPlan} from './duo-practice';

export const isFirstDuoDay=(s:GameState,R:Rules)=>!!s.firstWeek08&&s.day===R.duoPractice.firstWeekDay;
/** 지금 고를 수 있는가: 그날 아침, 하루를 시작하기 전, DAY 3 영상 확인을 끝낸 뒤. */
export function firstDuoOpen(s:GameState,R:Rules):boolean{
  const step=s.firstWeek08?.day3;
  return isFirstDuoDay(s,R)&&s.phase==='morning'&&s.studio?.started!==s.day&&(!step||step==='plan')&&!duoLock(s);
}
/** 오늘 일정에 이미 둘이 연습이 들어 있는가. */
export const firstDuoPlaced=(s:GameState)=>s.studio?.day===s.day&&s.studio.jobs.some(j=>duoActOf(j)==='duo');
/** 오늘 일정에 둘이 연습을 넣은 편집본(저장은 부르는 쪽: s.studio=next). plan 생략 = 추천 짝 · 종목. */
export function putFirstDuo(s:GameState,R:Rules,plan?:DuoPlan):{next:StudioState;error:string;skipped:string[]}{
  const w=draft(s,R),p=plan??recommendDuo(s,R),job=p&&duoJob(s,p);
  const fail=(error:string)=>({next:w,error,skipped:[] as string[]});
  if(!firstDuoOpen(s,R)||!job)return fail(duoLock(s)||R.weekBlocks.text.closed);
  const am=w.jobs.find(j=>j.half!=='pm'&&!duoActOf(j))??{task:'practice_group',approach:'routine',members:[]} as Job;
  const next={...w,jobs:[{...am,half:'am' as const},{...job,half:'pm' as const}]};
  const error=issue(s,next,R);
  return error?fail(error):{next,error:'',skipped:[]};
}
