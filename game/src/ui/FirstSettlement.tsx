import {useLayoutEffect,useEffect,useRef,useState} from 'preact/hooks';
import type {GameState,Incident,Message,MonthReport} from '../core/model';
import {roomName} from '../core/chat';
import {Room} from './Chat';
import {portraitUrl} from './Face';
import {storyPath,firstTeam} from './StoryArt';
import {useStillArt} from './Illust';
import {useBack} from './navigation';
import {play} from './sfx';
import './first-settlement.css';

export type SettlementProps={
  s:GameState; rep:MonthReport;
  run:(f:(x:GameState)=>unknown)=>void;
  choose:(inc:Incident,opt:string)=>void;
};
const shown=new WeakSet<Message>();
const picture=(id:string)=>portraitUrl(storyPath('paid-'+id));

export function FirstSettlement(props:SettlementProps){
  const {s,rep}=props;
  const msg=s.inbox.find(m=>m.channel==='group'&&m.id==='m'+rep.month+':settle:team');
  if(!msg||!rep.sheets?.every(row=>row.done)||!firstTeam(rep.sheets.map(r=>r.member)))return null;
  return <Celebration {...props} key={msg.id} msg={msg}/>;
}
function Celebration({s,msg,run,choose}:SettlementProps & {msg:Message}){
  const still=useStillArt();
  const [stage,set]=useState<'strip'|'grid'|'chat'|'closed'>(()=>msg.read||shown.has(msg)?'closed':still?'grid':'strip');
  const ref=useRef<HTMLDialogElement>(null);
  const back=()=>set(stage==='chat'?'grid':'closed');
  useBack('overlay',stage==='closed'?undefined:back,15);
  useLayoutEffect(()=>{
    if(stage==='closed')return;
    shown.add(msg);
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[stage==='closed']);
  useEffect(()=>{
    if(stage!=='strip')return;
    if(still){set('grid');return}
    play('reward');
    const timer=setTimeout(()=>set('grid'),3400);
    return ()=>clearTimeout(timer);
  },[stage,still]);
  if(stage==='closed')return <button class="first-pay-again" onClick={()=>set(still?'grid':'strip')}>멤버 전원 첫 정산　다시 보기</button>;
  const strip=stage==='strip';
  const sender=s.members.find(m=>m.id===msg.from);
  return <dialog ref={ref} class="first-pay" data-stage={stage} data-still={still?'yes':'no'} aria-label="멤버 전원 첫 정산"
    onCancel={e=>{e.preventDefault();e.stopPropagation();back()}}>
    {stage==='chat'?<Room s={s} room="group" run={run} choose={choose} back={back} openCard={()=>{}}/>:<>
      {strip&&<h2>멤버 전원 첫 정산</h2>}
      <div class="pay-portraits" key={stage}>
        {['T01','T02','T03','T20'].map((id,i)=>
          <div key={id} style={{animationDelay:i*(strip?230:240)+'ms'}}>
            <img src={picture(id)} alt=""/>
            <span>{s.members.find(m=>m.id===id)?.name}<i aria-label="수령 완료">✓</i></span>
          </div>)}
      </div>
      {strip?<button class="pay-next" onClick={()=>set('grid')}><b>LINK</b>{msg.text}　›</button>:
        <div class="pay-side">
          <div><b>LINK</b>　{roomName(s,'group')}</div>
          <h2>멤버 전원 첫 정산<small>4명 모두 정산을 받았어요.</small></h2>
          <div class="pay-from">{sender&&<img src={picture(sender.id)} alt=""/>}{sender?.name??roomName(s,'group')}</div>
          <div class="pay-note">{msg.text}</div>
          <button class="pay-open" onClick={()=>set('chat')}>단체방 열기</button>
        </div>}
      <button class="pay-close" aria-label="보고서로 돌아가기" onClick={back}>×</button>
    </>}
  </dialog>;
}
