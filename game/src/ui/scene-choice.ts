import { gutBand } from '../core/homeview';
import type { GameState } from '../core/model';
import { R } from '../game';

const labels:Record<string,string> = {
  stamina:'체력',rapport:'호감도',popularity:'인지도',chemi:'케미',energy:'기력',
  mental:'멘탈',guard:'경계심',conscience:'양심',motivation:'의욕',trust:'신임',
  loyal:'충성도',opinion:'여론',crack:'갈등',battle:'경쟁',combi:'호흡',fandom:'팬덤',balance:'자금'
};
const STATE=new Set(['stamina','mental','motivation']);
const MGR=new Set(['rapport','chemi','guard']);
/** 이미 끝(0 · 100 · 포텐 천장)에 닿아 실제로 안 움직일 효과를 뺀다 — 선택지에 거짓 ↑ · ↓가 뜨지 않게. 모르는 키는 그대로 둠. */
export function liveEffects(s:GameState, effects:Record<string,number>|undefined, members:string[]){
  if(!effects)return effects;
  const all=s.members.map(m=>m.id);
  const out:Record<string,number>={};
  for(const [key,value] of Object.entries(effects)){
    const [scope,stat='']=key.split('.');
    const ids=scope==='m'?members:scope==='all'?all:scope==='others'?all.filter(id=>!members.includes(id)):null;
    const read=(id:string):[number,number]|null=>{
      const m=s.members.find(x=>x.id===id);
      if(STATE.has(stat))return m?[m.state[stat as 'mental'],100]:null;
      if(MGR.has(stat)){const r=s.rel.mgr[id];return r?[r[stat as 'rapport'],100]:null;}
      if(stat==='loyal'){const v=s.rel.loyal[id];return v===undefined?null:[v,100];}
      if(stat.startsWith('grow@')&&m){const k=stat.slice(5) as keyof typeof m.skills;return [m.skills[k],Math.min(100,m.potential.ceiling[k])];}
      return null;
    };
    const vals=ids?ids.map(read):[];
    const stuck=!!ids&&vals.length>0&&vals.every(v=>v&&(value>0?v[0]>=v[1]:v[0]<=0));
    if(!stuck)out[key]=value;
  }
  return out;
}
const difficulty = {high:'유리',fair:'해볼 만함',shaky:'불리',hard:'어려움'};
export function choiceInfo(effects:Record<string,number>|undefined, reward:string, skill:string, p:number|null){
  const changes:string[]=[];
  for(const [key,value] of Object.entries(effects??{})){
    const [scope,stat]=key.split('.');
    if(!value||!stat||!labels[stat])continue;
    const who=scope==='all'?'전원 ':scope==='others'?'다른 멤버 ':'';
    changes.push(who+labels[stat]+(value>0?' ↑':' ↓'));
  }
  if(p!==null)return [skill+' 판정 '+difficulty[gutBand(p,R)],reward||(changes.length?'성공 시 '+changes.slice(0,2).join(' · '):'')].filter(Boolean).join('  ·  ');
  return [reward,...changes].filter(Boolean).slice(0,3).join('  ·  ');
}
