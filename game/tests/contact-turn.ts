// 다른 연락이 먼저 왔으면 실제 답장을 보내고 다음 차례로 넘어간다.
import {syncContacts} from '../src/core/contact-queue';
import {declineCall,replyChat,ringing,threadOptions} from '../src/core/chat';
import {answerEve,eveView} from '../src/core/evening';
import {F,R} from '../src/game';
import type {GameState} from '../src/core/model';
export function untilContact(s:GameState,id?:string,channel='link'){
  if(!id)return;
  syncContacts(s);
  for(let i=0;i<60;i++){
    const q=s.chat?.delivery;
    if(!q?.wait.includes(channel+':'+id))return;
    if(!q.active&&ringing(s)){if(!declineCall(s,R))return;syncContacts(s);continue;} // 울리는 전화를 먼저 처리해야 다음 질문이 열린다
    // 이야기 LINK는 차례를 쥐지 않고 함께 보인다. 같은 방이면 먼저 답해야 뒤의 질문이 열린다
    const room=s.chat!.threads.find(t=>t.id===id)?.room;
    const t=q.active?s.chat!.threads.find(t=>'link:'+t.id===q.active):s.chat!.threads.find(t=>t.room===room&&t.tpl.startsWith('lk:')&&t.status==='wait');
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
