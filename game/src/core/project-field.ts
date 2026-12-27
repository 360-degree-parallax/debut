import scripts from '../../data/project-field.json';
import rules from '../../config/rules.json';
import type { GameState, SkillId } from './model';
import { applyEvent, type Delta } from './events';
import { RULES } from './config';
import { note } from './story-mark';

const casting=rules.notebook.personalSettlement.value.casting;
const effects=casting.field;
export const fieldChoices=['take','learn','trust'] as const;
export type FieldChoice=typeof fieldChoices[number];
type Job={id:string;member:string;day:number;name:string;title:string};
const key=(day:number)=>'personal:field:'+day+':';
const finished=(day:number)=>'personal:fieldDone:'+day;
const selected=(s:GameState,day:number)=>fieldChoices.find(c=>s.processed.includes(key(day)+c));

export function fieldScore(s:GameState,day:number) {
  const choice=selected(s,day);
  return choice?effects[choice].score:0;
}

export function fieldScene(s:GameState,job:Job|undefined){
  if(!job || job.day!==s.day || s.processed.includes(finished(s.day)) ||
     s.processed.includes('personal:work:'+s.day)) return;
  const id=job.id as keyof typeof scripts;
  const script=scripts[id];
  if(!script || !Object.hasOwn(script.members,job.member)) return;
  const lines=script.members[job.member as keyof typeof script.members];
  const member=s.members.find(m=>m.id===job.member);
  if(!member) return;
  const skill=casting.performanceSkill[id] as SkillId;
  return {job,script,lines,skill,choice:selected(s,s.day),
    canTake:member.state.stamina>=-effects.take.stamina,
    canGrow:member.skills[skill]<member.potential.ceiling[skill]};
}

export function respondField(s:GameState,scene:ReturnType<typeof fieldScene>,choice:FieldChoice){
  if(!scene || scene.choice || scene.job.day!==s.day || selected(s,s.day) ||
      !fieldChoices.includes(choice) || (choice==='take'&&!scene.canTake)) return false;
  const member=scene.job.member;
  const deltas:Delta[]=[];
  if(choice==='take') deltas.push({kind:'state',member,stat:'stamina',by:effects.take.stamina});
  if(choice==='learn' && scene.canGrow) deltas.push({kind:'skill',member,skill:scene.skill,by:effects.learn.skill});
  if(choice==='trust') deltas.push({kind:'mgr',member,axis:'rapport',by:effects.trust.rapport});
  const ok=applyEvent(s,{id:key(s.day)+choice,day:s.day,minute:s.minute,kind:'personal_field',
    deltas,contacts:choice==='trust'?[{kind:'mgr',member,axis:'rapport'}]:[],memories:[],
    log:scene.job.name+' · '+scene.script.title+' — '+scene.script.choices[choice]},RULES).applied;
  if(ok) { note(s,RULES,`JOB/${scene.job.id}/field`,choice,member); note(s,RULES,`JOB/${scene.job.id}/field`); }
  return ok;
}

export function dismissField(s:GameState,day:number){
  if(day!==s.day || !selected(s,day) || s.processed.includes(finished(day))) return false;
  s.processed.push(finished(day));
  return true;
}
