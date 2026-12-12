import settings from '../../config/rules.json';
import { SKILL_LABEL } from './labels';
import type { SkillId } from './model';
import type { Effects } from './effects';

// 저장과 판정은 원래 단위. 두 표시값의 차이가 획득 점수다.
export const points=(v:number)=>Math.round(v*settings.studio.value.pointScale);
export const gain=(before:number,after:number)=>points(after)-points(before);
export const displayChange=(c:{from?:number;by:number})=>c.from===undefined?c.by:points(c.by);

export function rewardHint(o:{check?:unknown;effects?:Effects;success?:Effects;fail?:Effects}){
  const describe=(eff:Effects={})=>{
    const names=new Set<string>();
    for(const [k,v] of Object.entries(eff)){
      if(v<=0||!k.includes('.grow'))continue;
      const axis=k.split('@')[1];
      names.add(axis?SKILL_LABEL[axis as SkillId]:'개인 실력');
    }
    return [...names].map(n=>n+' ↑').join(' · ');
  };
  if(!o.check)return describe(o.effects);
  const yes=describe(o.success),no=describe(o.fail);
  if(yes===no)return yes;
  return [yes&&'성공 시 '+yes,no&&'실패 시 '+no].filter(Boolean).join(' / ');
}
