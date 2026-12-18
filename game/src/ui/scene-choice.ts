import { gutBand } from '../core/homeview';
import { REL_LABEL, STATE_LABEL } from '../core/labels';
import { SKILLS, type GameState, type SkillId } from '../core/model';
import { R } from '../game';

const MEMBER_LABEL = { ...STATE_LABEL, ...REL_LABEL };
const GROUP_LABEL = { popularity:'인지도', opinion:'여론', fandom:'팬덤' };
const COMPANY_LABEL = { balance:'자금', trust:'신임' };
const memberScope = (scope:string) => scope==='m'||scope==='all'||scope==='others';
const hasKey = <T extends object>(table:T, key:string):key is Extract<keyof T,string> => Object.hasOwn(table,key);

function visibleLabel(scope:string,stat:string){
  const labels:Record<string,string>|null=memberScope(scope)?MEMBER_LABEL:scope==='group'?GROUP_LABEL:scope==='co'?COMPANY_LABEL:null;
  return labels&&hasKey(labels,stat)?labels[stat]:undefined;
}

/** 공개 효과만 상한·하한을 검사한다. 다른 키는 cap 검사에서 제외하며 원래대로 둔다. */
export function liveEffects(s:GameState, effects:Record<string,number>|undefined, members:string[]){
  if(!effects)return effects;
  const all=s.members.map(m=>m.id);
  const out:Record<string,number>={};
  for(const [key,value] of Object.entries(effects)){
    const [scope='',stat='',extra]=key.split('.');
    const ids=scope==='m'?members:scope==='all'?all:scope==='others'?all.filter(id=>!members.includes(id)):null;
    const skill=stat.startsWith('grow@')?stat.slice(5) as SkillId:undefined;
    if(extra!==undefined||!ids||(!hasKey(MEMBER_LABEL,stat)&&!(skill&&SKILLS.includes(skill)))){
      out[key]=value;
      continue;
    }
    const read=(id:string):[number,number]|null=>{
      const m=s.members.find(x=>x.id===id);
      if(hasKey(STATE_LABEL,stat))return m?[m.state[stat],100]:null;
      if(hasKey(REL_LABEL,stat)){const r=s.rel.mgr[id];return r?[r[stat],100]:null;}
      if(skill&&m)return [m.skills[skill],Math.min(100,m.potential.ceiling[skill])];
      return null;
    };
    const vals=ids.map(read);
    const stuck=vals.length>0&&vals.every(v=>v&&(value>0?v[0]>=v[1]:v[0]<=0));
    if(!stuck)out[key]=value;
  }
  return out;
}
const difficulty = {high:'유리',fair:'해볼 만함',shaky:'불리',hard:'어려움'};
export function choiceInfo(effects:Record<string,number>|undefined, reward:string, skill:string, p:number|null){
  const changes:string[]=[];
  for(const [key,value] of Object.entries(effects??{})){
    const [scope='',stat='',extra]=key.split('.');
    const label=visibleLabel(scope,stat);
    if(!value||!Number.isFinite(value)||extra!==undefined||!label)continue;
    const who=scope==='all'?'전원 ':scope==='others'?'다른 멤버 ':'';
    changes.push(who+label+(value>0?' ↑':' ↓'));
  }
  if(p!==null)return [skill+' 판정 '+difficulty[gutBand(p,R)],reward||(changes.length?'성공 시 '+changes.slice(0,2).join(' · '):'')].filter(Boolean).join('  ·  ');
  return [reward,...changes].filter(Boolean).slice(0,3).join('  ·  ');
}
