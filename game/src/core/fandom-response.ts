import { recallFandom } from './fandom-memory';
import { scheduleFollowup } from './fandom-followup';
import rules from '../../config/rules.json';
import copy from '../../data/fandom-response.json';
import reactions from '../../data/project-fandom.json';
import { RULES } from './config';
import { applyEvent, type Contact, type Delta } from './events';
import { feedOpen, feedResponse } from './feed';
import type { GameState } from './model';
import { note } from './story-mark';

const impact = rules.notebook.personalSettlement.value.casting.response;
export const actions = ['notice','team','protect','wait'] as const;
type Action = typeof actions[number];
type MemberId = keyof typeof copy.replies;
type Job = keyof typeof copy.topics;

// 전날 마감에 실제로 공개된 논쟁만 불러온다. 팬 계정의 휴식 여부와 관계없이 BUZZ 제목이 남는다.
export function currentResponse(s: GameState) {
  const prefix = 'published:personal:fandom:' + (s.day-1) + ':';
  const source = s.processed.find(k => k.startsWith(prefix) && k.endsWith(':split'));
  if (!source) return;
  const [job,id] = source.slice(prefix.length).split(':') as [Job,MemberId];
  const member = s.members.find(m=>m.id===id);
  if (!member || !Object.hasOwn(copy.replies,id) || !Object.hasOwn(copy.topics,job)) return;
  const key = 'response:' + source;
  if (s.processed.includes(key+':done')) return;
  const choice = actions.find(a=>s.processed.includes(key+':'+a));
  const topic = copy.topics[job];
  const memory = choice ? undefined : recallFandom(s,id,job);
  return { key, id, job, name:member.name, choice, memory, ask:memory?.opening ?? topic.ask[id], notice:topic.notice,
    headline:reactions[job].split.buzz.replaceAll('{이름}',()=>member.name),
    beat:choice ? copy.beats[id][choice] : null,
    reply:choice ? copy.replies[id][choice] : [], lines:reactions[job].split.lines.map(l=>l.replaceAll('{이름}',()=>member.name)), open:feedOpen(s,RULES) };
}

export function respond(s: GameState, key: string, action: Action) {
  const scene = currentResponse(s);
  if (!scene || scene.key!==key || scene.choice || !actions.includes(action)) return false;
  const deltas: Delta[] = [];
  const contacts: Contact[] = [];
  const member = scene.id;
  if (action==='notice' || action==='team') {
    if (!scene.open) return false;
    deltas.push({kind:'group',key:'opinion',by:impact[action].opinion});
    if (action==='team') {
      deltas.push({kind:'group',key:'fandom',by:impact.team.fandom});
      for (const other of s.members) {
        if (other.id===member) continue;
        const pair = {kind:'pair',a:member,b:other.id,axis:'combi'} as const;
        deltas.push({...pair,by:impact.team.combi});
        contacts.push(pair);
      }
    }
  } else {
    const trust = {kind:'mgr',member,axis:'rapport'} as const;
    deltas.push({...trust,by:impact[action].rapport});
    contacts.push(trust);
    if (action==='protect') deltas.push({kind:'state',member,stat:'mental',by:impact.protect.mental});
  }
  const applied = applyEvent(s,{id:key+':'+action, day:s.day, minute:s.minute, kind:'fandom_response',
    deltas, contacts, memories:[], log:scene.name+' · '+copy.actions[action].result},RULES).applied;
  if (!applied) return false;
  const ev = `JOB/${scene.job}/reply`;
  note(s,RULES,ev,action,member); note(s,RULES,ev);
  if (scene.memory) s.processed.push('recalled:'+scene.memory.key);
  scheduleFollowup(s,member,scene.job,action);
  if (action==='notice') feedResponse(s,RULES,scene.notice,null,copy.noticeLines,impact.notice.likes);
  if (action==='team') feedResponse(s,RULES,copy.team.text,copy.team.photo,copy.team.lines,impact.team.likes);
  return true;
}

export function dismissResponse(s: GameState, key: string) {
  const scene = currentResponse(s);
  if (!scene?.choice || scene.key!==key) return false;
  s.processed.push(key+':done');
  return true;
}
