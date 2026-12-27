import scenes from '../../data/fandom-attitude.json';
import stories from '../../data/fandom-promise.json';
import rules from '../../config/rules.json';
import { RULES } from './config';
import { applyEvent } from './events';
import type { GameState } from './model';
import { note } from './story-mark';

const config=rules.notebook.personalSettlement.value.casting.response.promise;
type Story=keyof typeof stories;
export type Decision='keep'|'move'|'cancel';
const prefix='appointment:';
const moved='rescheduled:';
const closed='closed:';

export function promiseStory(answer:object) {
  if ('appointment' in answer && typeof answer.appointment==='string' && Object.hasOwn(stories,answer.appointment))
    return stories[answer.appointment as Story];
}

export function bookPromise(s:GameState,key:string,answer:object) {
  const story=promiseStory(answer);
  if(!story || !('appointment' in answer) || story.member!==key.split(':')[3]) return;
  const day=s.day+(story.when==='tomorrow'?config.nextDays:0);
  s.processed.push(prefix+day+':'+answer.appointment+':'+key);
}

// LINK가 사라져도 사건별 약속과 결과는 남는다. 이월은 같은 사건의 날짜만 바꾼다.
export function appointments(s:GameState) {
  const records=new Set(s.processed);
  const changes=new Map<string,number>();
  for(const r of records) if(r.startsWith(moved)) {
    const cut=r.lastIndexOf(':');
    changes.set(r.slice(moved.length,cut),Number(r.slice(cut+1)));
  }
  const rows=[];
  for(const key of records) {
    if(!key.startsWith(prefix)) continue;
    const [,date,code,...rest]=key.split(':');
    if(!code || !Object.hasOwn(stories,code) || !Number.isInteger(Number(date))) continue;
    const story=stories[code as Story];
    const link=rest.join(':');
    const id=story.member;
    const member=s.members.find(m=>m.id===id);
    if(!member || !s.rel.mgr[id] || !records.has('answered:'+link) || id!==rest[3]) continue;
    const shifted=changes.has(key);
    const day=changes.get(key)??Number(date);
    const moving=!shifted && records.has('move:'+key);
    const result=records.has('keep:'+key)?'keep':records.has('cancel:'+key)?'cancel':undefined;
    rows.push({key,code:code as Story,link,day,id,name:member.name,story,shifted,moving,result,closed:records.has(closed+key)});
  }
  return rows.sort((a,b)=>a.day-b.day);
}

const modes=['steady','rebuilding','cautious'] as const;

function meetingLines(s:GameState,link:string,code:Story) {
  const mode=modes.find(m=>s.processed.includes('attitude:'+m+':'+link));
  return mode && scenes[code][mode].ask;
}

export function currentPromise(s:GameState) {
  const p=appointments(s).find(p=>!p.closed && p.day<=s.day);
  return p && {...p,opening:meetingLines(s,p.link,p.code)??p.story.ask};
}

export function decidePromise(s:GameState,key:string,choice:Decision) {
  const p=currentPromise(s);
  if(!p || p.key!==key || p.result || p.moving) return false;
  if(choice==='move') {
    if(p.shifted) return false;
    s.processed.push('move:'+key);
    note(s,RULES,'PROMISE/'+p.code,choice);
    return true;
  }
  if(choice!=='keep' && choice!=='cancel') return false;
  const member=p.id;
  const {rapport,chemi,guard}=config[choice];
  const rel=s.rel.mgr[member]!;
  const before={rapport:rel.rapport,guard:rel.guard};
  const applied=applyEvent(s,{id:choice+':'+key,day:s.day,minute:s.minute,kind:'fandom_promise',
    deltas:[{kind:'mgr',member,axis:'rapport',by:rapport},{kind:'mgr',member,axis:'chemi',by:chemi},
      {kind:'mgr',member,axis:'guard',by:guard}],
    contacts:[{kind:'mgr',member,axis:'rapport'}],memories:[],
    log:p.name+' · '+p.story.title+(choice==='keep'?' 이행':' 취소')},RULES).applied;
  if(applied && choice==='cancel') {
    const due=s.day+config.repair.days;
    s.processed.push(['repair',due,before.rapport-rel.rapport,rel.guard-before.guard,key].join(':'));
  }
  if(applied) { note(s,RULES,'PROMISE/'+p.code,choice,p.shifted?'again':'main'); note(s,RULES,'PROMISE/'+p.code); }
  return applied;
}

export function dismissPromise(s:GameState,key:string) {
  const p=currentPromise(s);
  if(!p || p.key!==key || (!p.result && !p.moving)) return false;
  if(p.moving) s.processed.push(moved+key+':'+(s.day+config.nextDays));
  else s.processed.push(closed+key);
  return true;
}
