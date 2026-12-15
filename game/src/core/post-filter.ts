import type {PostRow} from './post';

export const labels={approval:'승인 필요',week:'이번 주 마감',conflict:'일정 충돌'};
export type Focus=keyof typeof labels;
export function postGroups(rows:PostRow[],day:number,conflict:(id:string)=>boolean){
 const need=rows.filter(r=>r.bucket==='need');
 const end=(day-day%7+7)*1440;
 return {
   approval:need.filter(r=>r.id.startsWith('rv:')||r.id.startsWith('msg:personal:')),
   week:need.filter(r=>r.deadline!=null&&r.deadline>=day*1440&&r.deadline<end),
   conflict:need.filter(r=>r.kind==='offer'&&conflict(r.id)),
   done:rows.filter(r=>r.state==='done'||r.state==='booked'||r.state==='declined'),
   need,all:rows
 };
}
