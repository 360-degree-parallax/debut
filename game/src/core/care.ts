// 매니저 자리(DEC-340): 매니저는 하루에 한 곳에만 있을 수 있다. 챙기기(한 사람 곁에)와 사무실에 남기의 공용 규칙.
// 값 · 비용 · 열리는 때는 업무 정의(tasks.json · rules support) 그대로 쓴다. 난수 · 화면을 쓰지 않는다.
import type {Job} from './studio';
import {taskMinutes} from './tasks';
import {bundle} from './week-grid';

/** 요일 고르기의 활동 id → 업무. 방식은 늘 한 가지(중재만 들어온 카드의 방식을 따름) */
export const CARE={
  talk:{task:'care_talk',approach:'listen',n:1},
  clinic:{task:'care_clinic',approach:'together',n:1},
  meal:{task:'rel_meal',approach:'corp',n:2},
  leave:{task:'care_leave',approach:'short',n:1},
  mediate:{task:'rel_mediate',approach:'apart',n:2},
} as const;
export type CareId=keyof typeof CARE;
export const careId=(task:string)=>(Object.keys(CARE) as CareId[]).find(id=>CARE[id].task===task);
export const isCare=(task:string)=>!!careId(task);

/** 매니저가 사무실에서 하던 두 가지 일. 「사무실에 남기」는 없앴고(DEC-338) 옛 저장에 남은 일을 알아보는 데만 쓴다 */
export const DESK=[{task:'co_report',approach:'plain'},{task:'pr_monitor',approach:'quick'}] as const;
export const isDesk=(j:Pick<Job,'task'|'approach'>)=>DESK.some(d=>d.task===j.task&&d.approach===j.approach);

/** 매니저가 따로 가는 일이 있는 칸인가. 휴가는 멤버만 쉬므로 아님. */
export const managerAway=(j:Job)=>!!j.card||isCare(j.task)&&j.task!=='care_leave'||['care_dinner','rest_out'].includes(j.task);

/**
 * 한 칸에 함께 도는 일의 시간. 대표가 끝날 때 모두 정산하므로 가장 긴 일에 맞춘다
 * (면담 60분 + 각자 연습 120분 = 120분). 대표가 이미 가장 길면 표시를 붙이지 않는다.
 */
export function fitMinutes(job:Job):Job{
  const {minutes:_,...j}=job;
  const longest=Math.max(...bundle(j).map(x=>taskMinutes(x)));
  return longest>taskMinutes(j)?{...j,minutes:longest}:j;
}
