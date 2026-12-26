// 다른 연락이 먼저 왔으면 실제 답장을 보내고 다음 차례로 넘어간다.
import {syncContacts} from '../src/core/contact-queue';
import {replyChat,threadOptions} from '../src/core/chat';
import {answerEve,eveView} from '../src/core/evening';
import {sendReply} from '../src/core/post';
import {F,R} from '../src/game';
import type {GameState} from '../src/core/model';
export function untilContact(s:GameState,id?:string,channel='link'){
  if(!id)return;
  syncContacts(s);
  for(let i=0;i<60;i++){
    const q=s.chat?.delivery;
    if(!q?.active||!q.wait.includes(channel+':'+id))return;
    if(q.active.startsWith('post:')){
      if(!sendReply(s,R,q.active.slice(5),{kind:'hold'}).ok)return;
      continue;
    }
    const t=s.chat!.threads.find(t=>'link:'+t.id===q.active);
    if(!t)return;
    const choices=threadOptions(s,t),a=choices.find(x=>x.id==='no')??choices[0];
    if(a){if(!replyChat(s,t.id,a.id,R))return;}
    else{
      const options=eveView(s,R,F)?.options;
      const opt=options?.find(o=>o.act==='duo')??options?.[0];
      if(!opt||answerEve(s,R,F,opt.act))return;
    }
  }
}
