import { repairMemories } from './fandom-repair';
import { appointments } from './fandom-promise';
import lines from '../../data/fandom-memory.json';
import replies from '../../data/fandom-reply.json';
import type { GameState } from './model';

type Member = keyof typeof lines;
type Job = keyof typeof replies.early;
type Action = keyof typeof lines[Member]['fallback'];
type Picked = 'early'|'0'|'1';
const prefix = 'fandom:memory:';

// 대화 보관 기간이 끝나도 선택만 남긴다. 관계 수치로 과거 대사를 추측하지 않는다.
export function rememberReply(s:GameState, key:string, early:boolean, index:number) {
  s.processed.push(prefix+key+':'+(early?'early':index));
}

function picked(s:GameState, records:Set<string>, key:string, member:Member, job:Job, action:Action):Picked|undefined {
  if (!records.has('answered:'+key)) return;
  for (const variant of ['early','0','1'] as const) {
    if (records.has(prefix+key+':'+variant)) return variant;
  }
  // 선택 번호 0은 선연락에도 쓰인다. 구분 기록이 없으면 실제 보낸 문장만 대조한다.
  const thread = s.chat?.threads.find(t=>t.id==='answered:'+key && t.room===member);
  const text = thread?.lines.find(l=>l.from==='manager')?.text;
  if (!text) return;
  if (member==='T01' && action==='wait' && replies.early[job].text===text) return 'early';
  const pair = replies.answers[member][action==='wait'?job:action];
  if (pair[0]?.text===text) return '0';
  if (pair[1]?.text===text) return '1';
  // 개고 전 문장도 실제로 보낸 후일담 스레드의 선택과 발송 순서로 복원한다.
  if (thread?.tpl!=='fandom-reply' || thread.status!=='done' || thread.chosen.length!==1) return;
  const index=thread.chosen[0];
  if (records.has('sent:'+key)) return index==='0'||index==='1' ? index : undefined;
  if (member==='T01' && action==='wait' && index==='0' && thread.at<Number(key.split(':')[2])*1440) return 'early';
}

export function recallFandom(s:GameState, member:Member, job:Job) {
  const book = lines[member];
  const records = new Set(s.processed);
  const plans=appointments(s);
  const recovered=repairMemories(s,plans);
  const outcomes=new Map(plans.filter(p=>p.result).map(p=>[p.link,p]));
  let recent: {key:string; opening:string} | undefined;
  // 예약 순서는 실제로 사건을 겪은 순서다. 뒤늦게 답해도 다른 사건의 기억을 덮지 않는다.
  for (let i=s.processed.length-1; i>=0; i--) {
    const key=s.processed[i]!;
    if (!key.startsWith('fandom:link:')) continue;
    const [, , ,who,prior,action]=key.split(':') as [string,string,string,string,Job,Action];
    if (who!==member || !Object.hasOwn(book.now,prior) || !Object.hasOwn(book.fallback,action)) continue;
    const variant = picked(s,records,key,member,prior,action);
    const outcome=outcomes.get(key);
    const repair=recovered.get(key);
    const memoryKey = key+':'+(repair?.result ?? outcome?.result ?? variant ?? 'scene');
    if (records.has('recalled:'+memoryKey)) continue;
    const topic = action==='wait'?prior:action;
    const opening = repair ? repair.line : outcome ? (outcome.result==='keep'?outcome.story.yes:outcome.story.no) :
      variant==='early' ? lines.T01.early[prior] :
      variant===undefined ? book.fallback[action] : book[topic][Number(variant)];
    if (!opening) continue;
    recent ??= {key:memoryKey,opening};
    if (prior===job) {
      recent={key:memoryKey,opening};
      break;
    }
  }
  if (recent) return {...recent,beat:book.beat[job],now:book.now[job]};
}
