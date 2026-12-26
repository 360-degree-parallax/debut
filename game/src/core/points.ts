import type { Rules } from './config';
import { SKILL_LABEL } from './labels';
import type { SkillId } from './model';
import type { Effects } from './effects';
import { crowdGain, crowdLabel } from './crowd';

// 저장과 판정은 원래 단위. 두 표시값의 차이가 획득 점수다.
type Scale=Pick<Rules,'studio'>;
export const points=(v:number,R:Scale)=>Math.round(v*R.studio.pointScale);
export const gain=(before:number,after:number,R:Scale)=>points(after,R)-points(before,R);
/** 결과 줄의 보이는 변화. 인기 · 팬덤은 점수(DEC-411), 앞 값이 없는 옛 기록은 0에서 잰다 */
export const displayChange=(c:{label?:string;from?:number;by:number},R:Scale&Pick<Rules,'recognition'>)=>{
  const crowd=c.label?crowdLabel(c.label):null;
  if(crowd)return crowdGain(c.from??0,c.by,crowd,R);
  return c.from===undefined?c.by:points(c.by,R);
};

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
