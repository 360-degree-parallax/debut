import rules from '../../config/rules.json';
import scenes from '../../data/fandom-attitude.json';
import answers from '../../data/fandom-reply.json';
import type { GameState } from './model';
import { appointments } from './fandom-promise';
import { repairs } from './fandom-repair';

const {historySize}=rules.notebook.personalSettlement.value.casting.response.promise;
type Member=keyof typeof answers.answers;
type Topic=keyof typeof answers.answers[Member];
type Code=keyof typeof scenes;

// 날짜를 바꾼 약속과 늦게 답한 톡도 실제로 마친 순서로 본다.
export function attitude(s:GameState,id:Member) {
  const plans=appointments(s).filter(p=>p.id===id && p.closed && p.result);
  if(plans.length<historySize) return;
  const byKey=new Map(plans.map(p=>['closed:'+p.key,p]));
  const recent=s.processed.flatMap(k=>byKey.get(k)??[]).slice(-historySize);
  if(recent.every(p=>p.result==='keep')) return 'steady';
  const last=recent.at(-1)!;
  if(last.result==='keep'||repairs(s,plans).some(r=>r.p.key===last.key && r.stage==='acted')) return 'rebuilding';
  return 'cautious';
}

// 발송 후 다른 약속이 끝나도 같은 대화의 첫 만남은 바뀌지 않는다.
export function startAttitude(s:GameState,key:string,id:Member,topic:Topic) {
  const option=answers.answers[id][topic].find(o=>'appointment' in o);
  if(!option || !('appointment' in option)) return;
  const mode=attitude(s,id);
  if(!mode) return;
  s.processed.push('attitude:'+mode+':'+key);
  return scenes[option.appointment as Code][mode].link;
}
