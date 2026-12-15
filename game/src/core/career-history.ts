import type { GameState, MonthReport } from './model';
import { sumOf } from './ledger';

export function monthSnapshot(s:GameState,from:number) {
  // 마감 아침의 평가는 이번 보고서에, 마감 이후의 거래는 다음 장부에 속한다.
  const exam=s.opening?.evals?.find(e=>e.day===s.day);
  const weeks=Array.from({length:Math.ceil((s.day-from)/7)},(_,i)=>({day:from+7*i,practice:0}));
  for (const id of s.processed) {
    const m=/^d(\d+):(?:practice_group|train_solo|train_team4|train_joint|train_drill|song_rehearsal)\./.exec(id);
    if(!m || +m[1]!<from || +m[1]!>=s.day)continue;
    weeks[Math.floor((+m[1]!-from)/7)]!.practice++;
  }
  return {weeks, popularity:Math.round(s.group.popularity), fandom:Math.round(s.group.fandom),
    evaluation:exam && {name:exam.name, pass:exam.pass, extension:exam.extension?.days}};
}

export function cashCheck(book:MonthReport['book']){
  const net=sumOf(book.in)-sumOf(book.out);
  return {net,difference:book.end-book.start-net};
}
