import type {GameState} from './model';
import type {Rules} from './config';
import {agenda,phaseGoal} from './weekly-agenda';
import {projectsFor} from './personal-settlement';
import {reportView} from './month-report';

// The notebook reads the same schedules, evaluation and signed reports as play.
export function deskView(s:GameState,R:Rules) {
  const month=Math.floor(s.day/R.idol.monthDays)+1;
  const rows=agenda(s,R);
  const signed=(s.reports??[]).filter(r=>r.submit&&r.day<=s.day).at(-1);
  return {month, goal:phaseGoal(s,R), rows,
    promises:rows.filter(row=>row.title.includes('약속')),
    projects:[month,month+1].flatMap(n=>projectsFor(s,n).map(job=>({...job,month:n}))),
    report:signed&&reportView(signed,R)?.submitted,reportMonth:signed?.month};
}

