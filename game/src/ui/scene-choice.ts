import { gutBand } from '../core/homeview';
import { R } from '../game';

const labels:Record<string,string> = {
  stamina:'체력',rapport:'호감도',popularity:'인지도',chemi:'케미',energy:'기력',
  mental:'멘탈',guard:'경계심',conscience:'양심',motivation:'의욕',trust:'신임',
  loyal:'충성도',opinion:'여론',crack:'갈등',battle:'경쟁',combi:'호흡',fandom:'팬덤',balance:'자금'
};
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
