import { startAttitude } from './fandom-attitude';
import { bookPromise } from './fandom-promise';
import { rememberReply } from './fandom-memory';
import rules from '../../config/rules.json';
import scripts from '../../data/fandom-reply.json';
import followups from '../../data/fandom-followup.json';
import { addResult, ensureChat, isClosed, roomTail } from './chat';
import type { ChatThread } from './chat-model';
import { RULES } from './config';
import type { GameState } from './model';
import { note } from './story-mark';
import { payTalk } from './talk';

const response = rules.notebook.personalSettlement.value.casting.response;
type Member = keyof typeof scripts.answers;
type Job = keyof typeof scripts.early;
type Action = keyof typeof followups[Member];
type Effect = keyof typeof response.reply;
export const replyHints: Record<Effect,string> = {
  trust:'신뢰도 ↑', warm:'호감도 ↑', ease:'호감도 ↑ · 신뢰도 ↑ · 경계심 ↓',
  guard:'신뢰도 ↓ · 경계심 ↑', early:'신뢰도 ↑ · 경계심 ↓',
};

// 각 사건의 마지막 말풍선에만 선택지를 붙인다. 같은 방에 여러 건이 쌓여도 키를 섞지 않는다.
export function fandomReplies(s:GameState, room:string) {
  if (!Object.hasOwn(scripts.answers,room) || isClosed(s,room) || !s.members.some(m=>m.id===room) || !s.rel.mgr[room]) return [];
  const member = room as Member;
  const records = new Set(s.processed);
  const arrivals = new Set(s.inbox.filter(m=>m.from===member && m.channel==='dm' && m.to==='manager' &&
    m.day*1440+m.minute<=s.day*1440+s.minute).map(m=>m.id));
  const rows = [];
  for (const key of records) {
    if (!key.startsWith('fandom:link:') || records.has('answered:'+key)) continue;
    const [, ,due,id,job,action] = key.split(':') as [string,string,string,string,Job,Action];
    if (id!==member || !Object.hasOwn(scripts.early,job) || !Object.hasOwn(followups[member],action)) continue;
    if (Number(due)>s.day) {
      // 당일 대면에서 남긴 질문을 먼저 잇는 선택. 다음 아침에는 기다렸다는 톡을 보내지 않는다.
      if (member==='T01' && action==='wait' && Number(due)===s.day+response.followupDays.T01)
        rows.push({key,anchor:null,options:[scripts.early[job]]});
      continue;
    }
    if (!records.has('sent:'+key)) continue;
    const script = followups[member];
    const lines = action==='wait' ? script.wait[job] : script[action];
    const anchor = key+':'+(lines.length-1);
    if (!arrivals.has(anchor)) continue;
    rows.push({key,anchor,options:scripts.answers[member][action==='wait'?job:action]});
  }
  return rows;
}

export function answerFandom(s:GameState, room:string, key:string, index:number, early:boolean) {
  const row = fandomReplies(s,room).find(r=>r.key===key && (r.anchor===null)===early);
  const answer = row?.options[index];
  if (!answer || !Number.isInteger(index)) return false;
  const effect = answer.effect as Effect;
  const id = 'answered:'+key;
  s.processed.push(id);
  rememberReply(s,key,early,index);
  if(early && 'appointment' in answer) startAttitude(s,key,'T01',key.split(':')[4] as Job);
  bookPromise(s,key,answer);
  const at = s.day*1440+s.minute;
  const sent = Math.max(at,roomTail(s,room)+1);
  const thread: ChatThread = {
    id, room, at, kind:'member', tpl:'fandom-reply', members:[room], read:true, status:'done',
    chosen:[String(index)], vars:{}, turn:-1,
    lines:[{at:sent,from:'manager',text:answer.text},...answer.reply.map(text=>({at:sent,from:room,text}))],
  };
  const result = payTalk(s,RULES,{key:id,talkId:id,label:answer.text,targets:[room],
    meta:{skill:effect==='trust'?'coord':effect==='early'?'mediate':'mind',rel:response.reply[effect],reason:'분량 논쟁 후일담',check:false}});
  addResult(thread,sent,result);
  ensureChat(s).threads.push(thread);
  const [, , , , job, action] = key.split(':'), ev = `REPLY/${room}/${action==='wait'?job:action}`;
  note(s,RULES,ev,early?'early':String(index),early?'early':'main'); note(s,RULES,ev);
  return true;
}
