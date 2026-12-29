import {adjustment} from './recovery';
// 판정: 기술 단계 + 자질 (+ 관계) → 성공 가능성(%) · d100 · 4단계. 식은 가안, 공개는 DEC-073.
import type { Rules } from './config';
import { broadcastEffect } from './broadcast';
import { skillLevel, SKILL_NAME, APT_NAME } from './manager';
import type { GameState, Grade, Roll } from './model';
import type { Rng } from './rng';

export interface CheckSpec { partner?:string; task?:string; broadcast?:string; skill: string | null; apt?: string; mod?: number; members?: string[] }

function factors(st:GameState,c:CheckSpec,R:Rules) {
  const J=R.judge;
  const parts:[string,number][]=[['기본',J.base],['진행 방식',c.mod??0]];
  if(c.skill) parts.push(['매니저 '+(SKILL_NAME[c.skill]??c.skill),skillLevel(st,c.skill,R)*J.perLevel]);
  if(c.apt) parts.push(['적성 '+(APT_NAME[c.apt]??c.apt),((st.manager.apt[c.apt]??50)-50)*J.aptWeight]);
  if(c.members?.length){
    const avg=c.members.reduce((a,id)=>a+(st.rel.mgr[id]?.rapport??50),0)/c.members.length;
    parts.push(['관계',(avg-50)*J.relWeight]);
    if(c.broadcast){
      const fx=broadcastEffect(st,c.members[0]!,c.broadcast,R);
      if(fx.personal) parts.push(['방송 경험',fx.personal]);
      if(fx.team) parts.push(['팀 준비',fx.team]);
    }
  }
  if(c.task){
    const {team,personal}=c.partner?adjustment(st,'train_joint',[...(c.members??[]),c.partner])
      :adjustment(st,c.task,c.members??[]);
    if(team)parts.push(['팀 방침',team]);
    if(personal)parts.push(['후속 준비',personal]);
  }
  const total=parts.reduce((sum,[,by])=>sum+by,0);
  const target=Math.round(Math.max(J.min,Math.min(J.max,total)));
  return {parts,total,target};
}
export function chance(st: GameState, c: CheckSpec, R: Rules): number {
  return factors(st,c,R).target;
}

export function gradeOf(target: number, roll: number, R: Rules): Grade {
  const J = R.judge;
  if (roll <= Math.max(1, Math.round(target * J.greatShare))) return 'great';
  if (roll <= target) return 'success';
  if (roll > 100 - Math.max(1, Math.round((100 - target) * J.botchShare))) return 'botch';
  return 'fail';
}

export function rollCheck(st: GameState, c: CheckSpec, rng: Rng, R: Rules): Roll {
  const {target,parts,total}=factors(st,c,R);
  const roll = rng.int(1, 100);
  const grade=gradeOf(target,roll,R);
  const result:Roll={target,roll,grade,skill:c.skill};
  if(grade==='fail'||grade==='botch'){
    const names=st.members.filter(m=>c.members?.includes(m.id)).map(m=>m.name);
    result.review=[
      [...names,'성공 기준 '+target+' 이하','추첨 '+roll+' / 100'].join(' · '),
      parts.map(([label,n])=>label+' '+(n>0?'+':'')+Number(n.toFixed(2))).join(' · ')+' (%p)',
      ...(Math.round(total)!==target?['성공률 제한 적용']:[]),
      ...(!parts.some(([,n])=>n<0)?['감점 없이 확률 판정에서 실패했어요.']:[])
    ];
  }
  return result;
}

export const GRADE_NAME: Record<Grade, string> = { great: '대성공', success: '성공', fail: '실패', botch: '대실패' };
