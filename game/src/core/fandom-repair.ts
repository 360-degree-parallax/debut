import copy from '../../data/fandom-repair.json';
import rules from '../../config/rules.json';
import { RULES } from './config';
import { applyEvent } from './events';
import { appointments } from './fandom-promise';
import type { GameState } from './model';
import { note } from './story-mark';

const rule=rules.notebook.personalSettlement.value.casting.response.promise.repair;
type Choice='apologize'|'skip'|'act'|'stop';
type Plan=ReturnType<typeof appointments>[number];

// 취소할 때 실제로 변한 값만 돌려줄 수 있다. 날짜와 한도는 약속별로 고정한다.
export function repairs(s:GameState,plans=appointments(s)) {
  const records=new Set(s.processed);
  const byKey=new Map(plans.filter(p=>p.closed && p.result==='cancel').map(p=>[p.key,p]));
  const rows=[];
  for(const key of records) {
    if(!key.startsWith('repair:')) continue;
    const [,day,loss,rise,...source]=key.split(':');
    const p=byKey.get(source.join(':'));
    if(!p || ![day,loss,rise].every(n=>Number.isFinite(Number(n)) && Number(n)>=0)) continue;
    const stage=records.has('act:'+key)?'acted':records.has('stop:'+key)?'stopped':
      records.has('skip:'+key)?'skipped':records.has('apologize:'+key)?'asked':'open';
    rows.push({key,day:Number(day),p,stage,closed:records.has('end:'+key),story:copy[p.code],
      rapport:Math.min(rule.rapport,Number(loss)),guard:Math.min(rule.guard,Number(rise)),
      eased:records.has('eased:'+key),restored:records.has('restored:'+key)});
  }
  return rows.sort((a,b)=>a.day-b.day);
}

export function currentRepair(s:GameState) {
  return repairs(s).find(r=>!r.closed && r.day<=s.day);
}

export function chooseRepair(s:GameState,key:string,choice:Choice) {
  const r=currentRepair(s);
  if(!r || r.key!==key) return false;
  const ev='REPAIR/'+r.p.code;
  if(r.stage==='open' && choice==='skip' || r.stage==='asked' && choice==='stop') {
    s.processed.push(choice+':'+key);
    note(s,RULES,ev,choice,r.stage); note(s,RULES,ev);
    return true;
  }
  if(!(r.stage==='open' && choice==='apologize' || r.stage==='asked' && choice==='act')) return false;
  const member=r.p.id;
  const sorry=choice==='apologize';
  const axis=sorry?'guard':'rapport';
  const by=sorry?-r.guard:r.rapport;
  const result=applyEvent(s,{id:choice+':'+key,day:s.day,minute:s.minute,kind:'fandom_repair',
    deltas:[{kind:'mgr',member,axis,by}],contacts:[{kind:'mgr',member,axis:'rapport'}],memories:[],
    log:r.p.name+' · '+r.p.story.title+(sorry?' · 사과':' · 후속 행동')},RULES);
  if(result.applied && result.changed) s.processed.push((sorry?'eased:':'restored:')+key);
  if(result.applied) { note(s,RULES,ev,choice,r.stage); if(!sorry) note(s,RULES,ev); }
  return result.applied;
}

export function dismissRepair(s:GameState,key:string) {
  const r=currentRepair(s);
  if(!r || r.key!==key || r.stage==='open' || r.stage==='asked') return false;
  s.processed.push('end:'+key);
  return true;
}

export function repairMemories(s:GameState,plans:Plan[]) {
  const memories=new Map<string,{result:string;line:string}>();
  for(const r of repairs(s,plans)) {
    if(r.stage==='acted') memories.set(r.p.link,{result:'acted',line:r.story.full});
    if(r.stage==='stopped') memories.set(r.p.link,{result:'stopped',line:r.story.partial});
  }
  return memories;
}
