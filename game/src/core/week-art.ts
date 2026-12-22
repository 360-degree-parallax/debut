// 하루 화면 그림 고르기(data/week-art.json). 화면 · DOM 없음: 파일이 있는지는 has로 받는다.
import table from '../../data/week-art.json';
import {activityArt} from './activity-art';

type Has=(p:string)=>boolean;
const DAY=table.day as unknown as Record<string,string[]>&{tasks:Record<string,string>};

/** 월요일 목표 카드: 한 화면의 카드끼리 배경이 겹치지 않게 순서대로 고른다. */
export function goalArt(list:{id:string;category:string}[],has:Has):string[]{
  const used=new Set<string>();
  const mission=table.goal.mission as Record<string,string>,category=table.goal.category as Record<string,string>;
  // 지정 그림이 있는 목표가 먼저 자리를 잡는다
  const out=list.map(m=>{const p=mission[m.id];if(p&&has(p)){used.add(p);return p}return ''});
  return out.map((p,i)=>{
    if(p)return p;
    const next=[category[list[i]!.category]!,...table.goal.spare,...Object.values(mission)].find(x=>x&&has(x)&&!used.has(x))??'';
    used.add(next);return next;
  });
}

export interface DayJobArt{task:string;approach?:string;shoot?:boolean}
/**
 * 평일 다섯 날의 그림. 그날 첫 업무의 종류에 맞는 것을 고르고 한 주 안에서 되풀이하지 않는다.
 * 빈 날(여유)은 숙소. 표에 없는 업무는 활동 카드 그림, 그것도 없으면 넷이 나온 연습 그림.
 */
export function weekArt(days:(DayJobArt|undefined)[],has:Has):string[]{
  const used=new Set<string>();
  return days.map(job=>{
    const key=!job?'rest':job.shoot?'shoot':DAY.tasks[job.task+':'+(job.approach??'')]??DAY.tasks[job.task];
    const card=job&&!key?activityArt(job.task,job.approach,has):null;
    const list=[...(card?[card]:[]),...(key?DAY[key]!:[]),...DAY.group!];
    const pick=list.find(x=>has(x)&&!used.has(x))??list.find(has)??'';
    used.add(pick);return pick;
  });
}
