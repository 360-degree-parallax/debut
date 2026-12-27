import {availableReplies,casualTemplates} from './chat';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {isDailyPing} from './link-daily';
import {freeLink} from './link-memory';
import {dayStop} from './incidents';
import {ranDay} from './live-clock';

// 한 사건의 여러 답은 한 자리. 읽음과 회신을 구분하고 같은 날 다시 열어도 순서를 유지한다.
type Ticket={id:string;at:number;due:number;fixed:boolean;urgent?:boolean};
const key=(t:ChatThread)=>'link:'+t.id;
export function queued(s:GameState,id:string){
  const q=s.chat?.delivery;
  if(!freeLink(s)||!q?.wait.includes(id))return false;
  // 답해야 하루가 이어지는 일은 차례를 기다리게 숨기지 않는다. 숨기면 빈 편지함에 갇힌다(DEC-395)
  const stop=id.startsWith('post:inc:')?dayStop(s):undefined;
  return !stop||id!=='post:inc:'+stop.uid;
}
export function syncContacts(s:GameState){
  const ch=s.chat;
  if(!ch)return;
  const call=ch.call;
  const free=freeLink(s);
  // 유료 구간에도 시리즈 전화는 그 멤버에게 답할 LINK를 기다린다. 기존 POST와 LINK 순서는 유지.
  if(!free&&!call?.waitingForLink&&!(call?.status==='ring'&&call.script.startsWith('lk:phone')))return;
  const start=s.day*1440,now=start+s.minute,night=s.phase==='night';
  // 하루를 한 번에 끝낸 날의 밤: 「지금」(연습 끝 시각)으로 밀거나 당기지 않는다. 연락은 정한 시각에, 연습 중에 답해 풀린 것은 답한 뒤에
  const ran=night&&ranDay(s),floor=ch.live?.day===s.day?ch.live.floor??start:start;
  const old=ch.delivery;
  const q=free&&old?.day===s.day?old:{day:s.day,active:'',wait:[] as string[],last:-1440,slots:{} as Record<string,number>};
  if(free)ch.delivery=q;
  const previous=new Set(q.wait);
  const list:Ticket[]=[];
  const callbacks=new Map<string,ChatThread>();
  const eve=s.studio?.eve;
  for(const t of ch.threads){
    if(t.kind==='call'||t.kind==='first'||t.heldForReply)continue; // 내가 먼저 보낸 대화는 받을 차례를 기다리지 않는다(DEC-414)
    if(t.tpl.startsWith('ev:'))continue; // 새 이벤트는 같은 방이 비었을 때만 오므로 차례를 따로 세우지 않는다. 다른 방이면 함께 온다
    const plan=eve?.chat===t.id&&eve.day===s.day&&eve.pick===undefined&&night;
    if(!plan&&(t.status!=='wait'||(t.vars.card&&t.turn===1)))continue;
    if(!plan&&!availableReplies(s,t).length)continue;
    // 후속 선연락은 POST와 별도로 답한다. 같은 방의 다른 질문은 답을 마칠 때까지 보류한다.
    if(isDailyPing(t)){ callbacks.set(t.room,t); continue; }
    const card=t.vars.card?s.hand?.cards.find(c=>c.uid===t.vars.card):undefined;
    const fixed=t.kind==='life'||!!card||plan||!!t.vars.page||t.tpl.startsWith('lk:');
    list.push({id:key(t),at:t.at,due:card?.expires??s.day,fixed,urgent:!!card});
  }
  // 일반 연락 간격은 LINK끼리만 적용한다. 마지막 답의 같은 틱에서 수신을 연다.
  const due=(at:number)=>at<=now||(night&&at<start+1440);
  if(call?.status==='ring'&&due(call.at)){
    // 전화와 LINK는 따로 온다. 거는 멤버에게 답할 말이 남았을 때만 이야기가 어긋나지 않게 기다린다
    const asked=new Set(ch.threads.filter(t=>t.room===call.member).map(key)),mine=callbacks.get(call.member);
    if(list.some(x=>asked.has(x.id)&&(due(x.at)||x.id===q.active))||mine&&due(mine.at)){
      call.waitingForLink=true;
    }else if(call.waitingForLink){
      delete call.waitingForLink;
      call.at=now;
      ch.callDay=s.day;
    }
  }
  if(!free)return;
  // POST는 메일함이라 줄을 서지 않는다. 오는 대로 여럿이 함께 보이고 LINK를 미루지도 않는다
  // 대화방으로 온 사건만 LINK와 한 줄에 선다
  for(const inc of s.incidents){
    if(inc.status!=='open'||inc.blocking)continue;
    const id='post:inc:'+inc.uid;
    const msg=s.inbox.find(m=>m.incident===inc.uid&&(m.channel==='dm'||m.channel==='group'));
    if(msg)list.push({id,at:msg.day*1440+msg.minute,due:Math.floor(inc.deadline/1440),fixed:true});
  }
  // 새 이벤트의 답을 기다리는 방에서는 차례를 기다리던 대화를 마저 숨긴다. 먼저 쌓인 것이라 나오면 답 자리를 가져간다
  const asked=new Set(ch.threads.filter(t=>t.status==='wait'&&t.tpl.startsWith('ev:')).map(t=>t.room));
  const behind=new Set(ch.threads.filter(t=>t.status==='wait' && (asked.has(t.room) || callbacks.has(t.room) && !isDailyPing(t))).map(key));
  if(old&&old.day!==s.day&&list.some(x=>x.id===old.active))q.active=old.active;
  // 이야기 LINK는 답해야 하루가 끝나므로 다른 방의 답을 기다리느라 숨기지 않는다. 같은 방에 먼저 보인 질문이 있을 때만 그 뒤에 선다
  const story=(t:ChatThread)=>t.tpl.startsWith('lk:');
  const held=ch.threads.find(t=>key(t)===q.active&&!story(t)&&list.some(x=>x.id===q.active))?.room;
  for(const t of ch.threads){
    const i=story(t)?list.findIndex(x=>x.id===key(t)):-1;
    if(i<0||behind.has(key(t))||t.room===held||!due(t.at))continue;
    list.splice(i,1);
    if(old?.wait.includes(key(t))&&t.at<start&&!t.read)moveLater(t,now); // 지난 날부터 숨어 있던 이야기는 보인 날 온 것으로 센다
    for(const x of ch.threads)if(x.room===t.room&&list.some(y=>y.id===key(x)))behind.add(key(x));
  }
  // 시간표가 진행되는 동안 새 연락 사이 한 시간. 편성 화면과 밤에는 시계가 멎어 답한 뒤 다음 건을 연다.
  const current=list.find(x=>x.id===q.active && !behind.has(x.id));
  if(!current){
    q.active='';
    list.sort((a,b)=>Number(b.id.startsWith('link:fw.'))-Number(a.id.startsWith('link:fw.'))||Number(!!b.urgent)-Number(!!a.urgent)||a.due-b.due||Number(b.fixed)-Number(a.fixed)||a.at-b.at);
    const next=list.find(x=>!behind.has(x.id)&&(night||x.at<=now)&&(s.phase!=='running'||now-q.last>=60));
    if(next&&!(call?.status==='ring'&&due(call.at)&&!call.waitingForLink)&&call?.status!=='live'){
      q.active=next.id;q.last=now;
      const thread=ch.threads.find(t=>key(t)===next.id);
      if(thread&&thread.at>=start&&!thread.read&&!thread.chosen.length){
        // 이전 답의 마지막 줄보다 뒤에서 새 질문을 시작한다.
        const tail=ch.threads.reduce((end,t)=>t.room===thread.room&&t!==thread&&t.read?
          Math.max(end,t.lines.at(-1)?.at??0):end,ran?floor-1:now-1);
        moveLater(thread,Math.min(start+1439,tail+1));
        // 멈춘 편성 화면에서도 답할 수 있도록 도착 시각은 현재 분까지.
        if(!ran)thread.at=Math.min(now,thread.at);
      }
    }
  }
  q.wait=list.filter(x=>x.id!==q.active).map(x=>x.id);
  const active=ch.threads.find(t=>key(t)===q.active);
  // 밤에는 시각과 상관없이 모든 줄이 보인다. 같은 방의 질문과 답 사이에 다른 안부를 끼우지 않는다.
  for(const t of ch.threads){
    if(t.read||t.status!=='read'||t.at<start||t.at>=start+1440||t.heldForReply)continue;
    if(!(t.tpl.startsWith('ma:cross:')||casualTemplates.has(t.tpl)))continue;
    const question=callbacks.get(t.room) ?? active;
    if(question?.room===t.room && question!==t && (t.at>=question.at||previous.has(key(t)))){
      q.wait.push(key(t));
    }else if(previous.has(key(t))){
      const tail=ch.threads.reduce((end,x)=>x.room===t.room&&x.read?Math.max(end,x.lines.at(-1)?.at??0):end,ran?floor-1:now-1);
      moveLater(t,Math.min(start+1439,tail+1));
    }
  }
  // 선택이 없는 메일과 생활 연락은 같은 시간표의 빈 칸에 놓는다. 이미 보여 준 연락은 옮기지 않는다.
  const busy=new Set(Object.values(q.slots).map(x=>Math.floor(x/60)));
  for(const t of callbacks.values())busy.add(Math.floor(t.at/60));
  for(const item of list)busy.add(Math.floor(item.at/60));
  function slot(id:string,at:number){
    if(q.slots[id]!==undefined)return q.slots[id]!;
    let time=Math.max(at,ran?floor:now);
    while(busy.has(Math.floor(time/60))&&time+60<start+1440)time+=60;
    busy.add(Math.floor(time/60));return q.slots[id]=time;
  }
  for(const t of ch.threads){
    if(t.at<start||t.at>=start+1440||t.read||t.status!=='read'||t.heldForReply||!(t.kind==='junk'||t.kind==='member'&&casualTemplates.has(t.tpl)))continue;
    moveLater(t,slot(key(t),t.at));
  }
  for(const m of s.inbox){
    if(m.day!==s.day||m.read||m.incident||m.channel!=='mail'||!m.id.startsWith('story:'))continue;
    slot('msg:'+m.id,start+m.minute);
  }
}

function moveLater(t:ChatThread,at:number){
  const shift=at-t.at;
  if(shift<=0)return;
  t.at=at;
  for(const l of t.lines)l.at+=shift;
}
