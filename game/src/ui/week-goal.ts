import type {StudioState} from '../core/studio';

export function nextAction(w:StudioState){
  if(!w.jobs.length)return '주간 일정 편성하기';
  if(w.started!=null||w.receipts.length)return '이번 주 이어하기';
  if(w.day===0&&!w.plan)return '주간 일정 편성하기';
  return w.plan||Object.keys(w.calendar).length||Object.keys(w.afternoons??{}).length?'이번 주 시작':'주간 일정 편성하기';
}
export {targets} from '../core/week-goal';
