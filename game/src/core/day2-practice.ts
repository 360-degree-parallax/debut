import script from '../../data/day2-practice.json';
import {timedLines} from './day1-practice';
import type {GameState} from './model';
import type {Job} from './studio';
import {tutScene} from './tutscene';

// 트레이너 대사는 기존 원고의 문장을 사용한다. 주먹 인사부터는 결과 뒤 VN에 남긴다.
export function secondPracticeLog(s:GameState,start:number){
  const name=s.manager.name;
  const scene=tutScene('d2.practice')!;
  const trainer=(at:number,from:number,to:number)=>({at,lines:scene.lines.slice(from,to).map((l,i)=>{
    const who=from+i===33?'세 사람':l.who==='trainer'?'트레이너':s.members.find(m=>m.id===l.who)?.name;
    const text=from+i===34?'태건이가 없으면 어떡할래?':l.text;
    return who?who+':'+text:text;
  })});
  const answer=s.firstWeek08?.practiceAnswer;
  return timedLines(start,name,[...script.start,
    ...(answer==='yes'?script.film:answer==='no'?script.watch:[]),
    trainer(50,21,32),trainer(72,32,49),...script.break,trainer(169,49,54)
  ],180);
}

export function afternoonLog(s:GameState,job:Job,start:number){
  const lines=job.task==='train_solo'&&job.members.includes('T20')?script.solo
    :job.task==='care_talk'&&job.members.includes('T01')?script.talk
    :job.task==='rest_dorm'||(job.task==='rest_one'&&job.members.includes('T02'))?script.rest
    :job.task.startsWith('co_')?script.office:[];
  return timedLines(start,s.manager.name,lines,12);
}
