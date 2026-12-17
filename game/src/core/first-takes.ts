import type { GameState, SkillId } from './model';
import type { GameEvent } from './events';
import type { Rules } from './config';
import { gradeOfScore } from './grade';
import { points } from './points';

import { acquire,collectPractice } from './gallery';
export const RECORD_PHOTO='record:T01';

interface Stamp { event: string; day: number; minute: number; task: string }
export interface Promotion extends Stamp { skill: SkillId; before: number; after: number }
export interface FirstTakes {
  practice?: Stamp;
  stage?: Stamp;
  promotions: Promotion[];
  later?: Promotion[];
}

const practice = new Set(['practice_group','train_solo','train_team4','train_joint','train_drill','train_variety','song_rehearsal']);
const stage = new Set(['act_showcase','act_live','act_prerec','concert_door']);

// Capture once before applying deltas. Multiple deltas on the same axis form one result.
export function captureTakes(s: GameState, ev: GameEvent, R: Rules) {
  const before = new Map<string,Partial<Record<SkillId,number>>>();
  for (const d of ev.deltas) {
    if (d.kind !== 'skill') continue;
    const member = s.members.find(m=>m.id===d.member);
    if (!member) continue;
    const scores = before.get(d.member) ?? {};
    scores[d.skill] = points(member.skills[d.skill],R);
    before.set(d.member,scores);
  }
  const training = practice.has(ev.kind);
  const performing = stage.has(ev.kind);
  const recording=ev.kind==='act_prep_record' && s.members.some(m=>m.id==='T01');
  if (!recording && !before.size && !training && !performing) return;
  const stamp = { event:ev.id, day:ev.day, minute:ev.minute, task:ev.kind };
  const actors = new Set(ev.actors?.length ? ev.actors : ev.deltas.flatMap(d=>'member' in d?[d.member]:[]));
  return () => {
    collectPractice(s,ev.kind,ev.day*1440+ev.minute);
    if (recording) acquire(s, RECORD_PHOTO, ev.day*1440+ev.minute);
    for (const member of s.members) {
      const id = member.id;
      const book = (): FirstTakes => (s.firstTakes ??= {})[id] ??= { promotions:[] };
      if (performing && (!ev.actors?.length || actors.has(id))) book().stage ??= stamp;
      if ((training && actors.has(id)) || (ev.kind==='studio' && before.has(id))) book().practice ??= stamp;
      const scores = before.get(id);
      if (!scores) continue;
      for (const skill of Object.keys(scores) as SkillId[]) {
        const old = scores[skill]!, after = points(member.skills[skill],R);
        const floors = R.notebook.skillGrade;
        if (after<=old || gradeOfScore(old,floors)===gradeOfScore(after,floors)) continue;
        const rows = book().promotions;
        const result={...stamp,skill,before:old,after};
        if (!rows.some(p=>p.skill===skill)) rows.push(result);
        else (book().later??=[]).push(result);
      }
    }
  };
}
