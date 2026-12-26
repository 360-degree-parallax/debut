import {availableReplies,casualTemplates} from './chat';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {freeLink} from './link-memory';
import {rawPostRows} from './post';
import {RULES} from './config';

// 한 사건의 여러 답은 한 자리. 읽음과 회신을 구분하고 같은 날 다시 열어도 순서를 유지한다.
type Ticket={id:string;at:number;due:number;fixed:boolean;urgent?:boolean};
const key=(t:ChatThread)=>'link:'+t.id;
export function queued(s:GameState,id:string){
  const q=s.chat?.delivery;
  return freeLink(s)&&!!q?.wait.includes(id);
}
export function syncContacts(s:GameState){
  const ch=s.chat;
  if(!ch||!freeLink(s))return;
  const start=s.day*1440,now=start+s.minute,night=s.phase==='night';
  const old=ch.delivery;
  const q=ch.delivery=old?.day===s.day?old:{day:s.day,active:'',wait:[] as string[],last:-1440,slots:{} as Record<string,number>};
  const list:Ticket[]=[];
  const eve=s.studio?.eve;
  for(const t of ch.threads){
    if(t.kind==='call'||t.heldForReply)continue;
    const plan=eve?.chat===t.id&&eve.day===s.day&&eve.pick===undefined&&night;
    if(!plan&&(t.status!=='wait'||(t.vars.card&&t.turn===1)))continue;
    if(!plan&&!availableReplies(s,t).length)continue;
    const card=t.vars.card?s.hand?.cards.find(c=>c.uid===t.vars.card):undefined;
    const fixed=t.kind==='life'||!!card||plan||!!t.vars.page||t.tpl.startsWith('lk:');
    list.push({id:key(t),at:t.at,due:card?.expires??s.day,fixed,urgent:!!card});
  }
  for(const row of rawPostRows(s,RULES)){
    if(row.state!=='need')continue;
    list.push({id:'post:'+row.id,at:row.kind==='casting'?now:row.at,due:Math.floor((row.deadline??now)/1440),fixed:row.kind!=='offer'});
  }
  // 대화방 사건과 POST에 함께 연결된 일은 하나로 센다.
  for(const inc of s.incidents){
    if(inc.status!=='open'||inc.blocking)continue;
    const id='post:inc:'+inc.uid;
    if(list.some(x=>x.id===id))continue;
    const msg=s.inbox.find(m=>m.incident===inc.uid&&(m.channel==='dm'||m.channel==='group'));
    if(msg)list.push({id,at:msg.day*1440+msg.minute,due:Math.floor(inc.deadline/1440),fixed:true});
  }
  // 시간표가 진행되는 동안 새 연락 사이 한 시간. 편성 화면과 밤에는 시계가 멎어 답한 뒤 다음 건을 연다.
  if(old&&old.day!==s.day&&list.some(x=>x.id===old.active))q.active=old.active;
  const current=list.find(x=>x.id===q.active);
  if(!current){
    q.active='';
    list.sort((a,b)=>Number(b.id.startsWith('link:fw.'))-Number(a.id.startsWith('link:fw.'))||Number(!!b.urgent)-Number(!!a.urgent)||a.due-b.due||Number(b.fixed)-Number(a.fixed)||a.at-b.at);
    const next=list.find(x=>(night||x.at<=now)&&(s.phase!=='running'||now-q.last>=60));
    if(next){
      q.active=next.id;q.last=now;
      const thread=ch.threads.find(t=>key(t)===next.id);
      if(thread&&thread.at>=start&&thread.at<now&&!thread.read&&!thread.chosen.length){
        const delta=now-thread.at;thread.at=now;
        for(const l of thread.lines)l.at+=delta;
      }
    }
  }
  q.wait=list.filter(x=>x.id!==q.active).map(x=>x.id);
  // 선택이 없는 메일과 생활 연락은 같은 시간표의 빈 칸에 놓는다. 이미 보여 준 연락은 옮기지 않는다.
  const busy=new Set(Object.values(q.slots).map(x=>Math.floor(x/60)));
  for(const item of list)busy.add(Math.floor(item.at/60));
  function slot(id:string,at:number){
    if(q.slots[id]!==undefined)return q.slots[id]!;
    let time=Math.max(at,now);
    while(busy.has(Math.floor(time/60))&&time+60<start+1440)time+=60;
    busy.add(Math.floor(time/60));return q.slots[id]=time;
  }
  for(const t of ch.threads){
    if(t.at<start||t.at>=start+1440||t.read||t.status!=='read'||t.heldForReply||!(t.kind==='junk'||t.kind==='member'&&casualTemplates.has(t.tpl)))continue;
    const shift=slot(key(t),t.at)-t.at;
    if(shift>0){t.at+=shift;for(const l of t.lines)l.at+=shift;}
  }
  for(const m of s.inbox){
    if(m.day!==s.day||m.read||m.incident||m.channel!=='mail'||!m.id.startsWith('story:'))continue;
    slot('msg:'+m.id,start+m.minute);
  }
}
