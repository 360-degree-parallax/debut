import { linkContact } from './link-contacts';
import {useLayoutEffect,useRef,useState,useEffect} from 'preact/hooks';
import type {GameState} from '../core/model';
import {callOptions,liveCall,ringing,roomName,type ChatCall} from '../core/chat';
import {callReplyHint,callSkill} from '../core/hint';
import {isTutCall} from '../core/tutscene';
import {earlyAnswer,onPause,scriptId,question,workLine} from '../core/call-work';
import {R,act} from '../game';
import {portraitUrl,MemberFace} from './Face';
import {useStillArt} from './Illust';
import {Fx} from './Fx';
import './call.css';

type Props={s:GameState;run:(f:(s:GameState)=>unknown)=>void;onEnd?:(id:string)=>void;onNote?:()=>void};
const icons={
 phone:'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 1Q5 18 3 6Q2 3 4 3Z',
 off:'M2 15v-3q10-9 20 0v3l-5 1-1-4q-4-2-8 0l-1 4Z',
 ear:'M6 9a6 6 0 1 1 11 4q-3 2-4 5a4 4 0 0 1-8-1M10 11a2.5 2.5 0 1 1 4-2',
 clock:'M12 7v5l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 book:'M5 3h15v18H5zM3 7h4M3 12h4M3 17h4M10 8h6',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM6 11a6 6 0 0 0 12 0M12 17v4'
};
function Icon({id}:{id:keyof typeof icons}){
 return <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={icons[id]}/></svg>;
}
const pad=(n:number)=>String(n).padStart(2,'0');
function duration(t:number){return pad(Math.floor(t/60))+':'+pad(t%60)}
function Wave({pause}:{pause:boolean}){
 return <div class="ph-wave" aria-hidden="true">{Array.from({length:86},(_,i)=>{
  const size=Math.max(5,100*(Math.sin(i/86*17)**4*.78+.17)*(Math.sin(i*12.73)+1.4)*.38);
  return <i key={i} style={{height:(pause&&i>48?5:size)+'%',animationDelay:-(i%13)/8+'s'}}/>;
 })}</div>;
}

export function IncomingCall(props:Props){
 const s=props.s, c=ringing(s)??liveCall(s)??(s.chat?.call?.receipt?s.chat.call:null);
 return c?<Phone key={c.id} {...props} c={c}/>:null;
}
function Phone({s,c,run,onEnd,onNote}:Props&{c:ChatCall}){
 const box=useRef<HTMLDialogElement>(null);
 const [sec,tick]=useState(c.seconds??0);
 const [selected,select]=useState<{id:string;label:string}|null>(null);
 const [failed,fail]=useState(false);
 const still=useStillArt();
 const ring=c.status==='ring',done=c.status==='done',scripted=isTutCall(c.script);
 const name=roomName(s,c.member);
 const thread=s.chat?.threads.find(t=>t.id===c.thread);
 const lines=thread?.lines.filter(l=>l.kind!=='note'&&l.kind!=='result')??[];
 const index=Math.min(c.cursor??0,Math.max(0,lines.length-1));
 const current=lines[index],last=index>=lines.length-1;

 const doha=c.script===scriptId;
 const work=doha?question(s):undefined;
 const options=callOptions(s,R);
 const redial=scripted&&options.some(o=>o.id==='ride');
 const interject=options.find(o=>o.id==='listen');
 const pause=(onPause(c)||!!interject)&&!last;
 const answerAt=lines.map(l=>l.from).lastIndexOf('manager');
 const reply=done?lines.slice(answerAt+1).map(l=>l.text).join(' '):'';
 const stamp=(thread?.at??c.at)%1440;
 const title=ring?(c.urgent?'긴급 전화':'전화가 왔어요'):done?'통화 종료':selected||current?.from==='manager'?'내가 할 말':'통화 중';
 const text=ring?name:done?reply||'통화를 마쳤어요.':selected?.label??current?.text??'통화 중';
 useLayoutEffect(()=>{
   const dialog=box.current!;
   dialog.showModal();
   return ()=>dialog.close();
 },[]);
 useLayoutEffect(()=>{
   const root=box.current!;
   root.querySelector<HTMLElement>('.ph-scroll')!.scrollTop=0;
   root.focus({preventScroll:true});
 },[index,c.status,selected]);
 useEffect(()=>{
   if(c.status!=='live')return;
   const id=setInterval(()=>{if(!document.hidden)tick(n=>n+1)},1000);
   return ()=>clearInterval(id);
 },[c.status]);
 function advance(){
   run(x=>{
     const live=liveCall(x);
     if(live?.id!==c.id||last||(live.cursor??0)!==index)return;
     live.cursor=index+1;live.seconds=sec;
   });
 }
 function commit(id:string){
   run(x=>{
     const live=liveCall(x);
     if(live?.id!==c.id||!act.chat.callChoose(x,id))return;
     if(scripted&&redial)return;
     if(scripted)onEnd?.(live.member);
     else {live.receipt=true;live.seconds=sec;}
   });
   select(null);
 }
 function close(note=false){
   run(x=>{if(x.chat?.call?.id===c.id)delete x.chat.call.receipt});
   if(note)onNote?.();
 }
 const pic=linkContact(c.member) ?? (['T01','T02','T03','T20'].includes(c.member)?'art/link-live/'+c.member+'.webp':undefined);
 const skill=selected&&selected.id!==earlyAnswer.id?callSkill(s,selected.id,R):'';
 return <dialog class="call-modal ph-phone" ref={box} aria-label={name+' 전화'} onCancel={e=>{e.preventDefault();if(done)close();else select(null)}}>
   <div class="ph-screen" data-moving={!still&&!done&&!pause&&!selected?'yes':'no'}>
    <header><Icon id="phone"/> DEBUT　/　CALL <time>{pad(Math.floor(stamp/60))}:{pad(stamp%60)}</time><span aria-hidden="true">▂▄▆█</span></header>
    <aside><div class="ph-disc">
     {pic&&!failed?<img alt="" src={portraitUrl(pic)} onError={()=>fail(true)}/>:<MemberFace id={c.member} size={86}/>}
    </div><strong>{name}</strong><small>{ring?'MOBILE':duration(sec)}</small></aside>
    <div class="ph-scroll">
     <div class="ph-content">
      <div class="ph-state">{title}<small>{ring?'수신':done?'통화 기록':selected||current?.from==='manager'?'매니저':current?.from==='system'?'':name}</small></div>
      {!done&&<Wave pause={pause}/>}
      <div class="ph-line" aria-live="polite">{text}</div>
      <div class="ph-sub">{ring?(scripted?'멤버 전화':'다음 일정 시작 전까지 다시 걸 수 있어요.'):
       done?(work?'수첩에 기록 · '+workLine(s,work):thread?.lines.find(l=>l.kind==='result')?.text):
       selected?(selected.id===earlyAnswer.id?'':<><Fx text={callReplyHint(s,selected.id,R)}/>{skill}</>):
       redial?'스피커 너머로 누가 작게 웃는다.':pause?'잠깐 말이 끊겼다.':!last?'계속 듣기　'+(index+1)+' / '+lines.length:scripted?'':'답변을 고르면 할 말을 확인할 수 있어요.'}</div>
      <div class="ph-actions" data-many={!ring&&!selected&&last&&options.length>2?'yes':'no'}>
       {ring?<>
         <button data-phone="answer" class="ph-mint" onClick={()=>run(x=>act.chat.answer(x))}><Icon id="phone"/>받기</button>
         {!scripted&&<><button onClick={()=>run(x=>act.chat.later(x))}><Icon id="clock"/>나중에 걸기</button>
          <button data-phone="decline" class="ph-pink" onClick={()=>run(x=>act.chat.decline(x))}><Icon id="off"/>안 받기</button></>}
       </>:done?<>
          <button data-phone="close" onClick={()=>close()}>닫기</button>
          {work&&onNote&&<button class="ph-mint" onClick={()=>close(true)}><Icon id="book"/>TEAM에서 확인</button>}
       </>:selected?<>
         <button data-phone="send" class="ph-mint" onClick={()=>commit(selected.id)}><Icon id="mic"/>이렇게 말하기</button>
         <button onClick={()=>select(null)}>다시 생각하기</button>
       </>:redial?options.map(o=><button key={o.id} data-phone="choice" onClick={()=>select(o)}><Icon id="mic"/>{o.label}</button>):!last?<>
         {interject&&<button onClick={()=>select(interject)}><Icon id="mic"/>{interject.label}</button>}
         {onPause(c)&&<button onClick={()=>select(earlyAnswer)}><Icon id="mic"/>고글 챙겨 준다고 말하기</button>}
         <button data-phone="next" class="ph-mint" onClick={advance}><Icon id="ear"/>{pause?'조금 더 듣기':'계속 듣기'}</button>
       </>:scripted?<button class="ph-pink" data-phone="end" onClick={()=>commit('end')}><Icon id="off"/>통화 종료</button>:
       options.map(o=><button key={o.id} data-phone="choice" onClick={()=>select(o)}><Icon id="mic"/>{doha?(o.id==='1'?'작가에게 순서 묻기':'도하가 직접 소개하기'):o.label}</button>)}
      </div>
     </div>
    </div>
   </div>
 </dialog>;
}
