import { startAttitude } from './fandom-attitude';
import rules from '../../config/rules.json';
import scripts from '../../data/fandom-followup.json';
import type { GameState } from './model';

const delay = rules.notebook.personalSettlement.value.casting.response.followupDays;
type Member = keyof typeof scripts;
type Job = keyof typeof scripts[Member]['wait'];
type Action = keyof typeof scripts[Member];

// 선택이 실제 적용된 날을 기준으로 예약한다. 이후 다른 사건이 생겨도 당시 활동과 답을 유지한다.
export function scheduleFollowup(s: GameState, member: Member, job: Job, action: Action) {
  const due = s.day + delay[member];
  s.processed.push(`fandom:link:${due}:${member}:${job}:${action}`);
}

// 일반 진행과 공백기 모두 날짜가 넘어간 아침에 한 번. 대응 시 반영한 효과는 다시 주지 않는다.
export function deliverFollowups(s: GameState) {
  const prefix = 'fandom:link:' + s.day + ':';
  for (const key of s.processed.filter(k=>k.startsWith(prefix))) {
    const [member,job,action] = key.slice(prefix.length).split(':') as [Member,Job,Action];
    const done = 'sent:' + key;
    if (s.processed.includes('answered:'+key) || s.processed.includes(done) || !s.members.some(m=>m.id===member)) continue;
    const story = scripts[member];
    const lines = startAttitude(s,key,member,action==='wait'?job:action) ??
      (action==='wait' ? story.wait[job] : story[action]);
    s.processed.push(done);
    lines.forEach((text,i)=>s.inbox.push({
      id:key+':'+i, day:s.day, minute:s.minute, channel:'dm', from:member, to:'manager', text, read:false,
    }));
  }
}
