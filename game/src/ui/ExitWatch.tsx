// 이탈 신호 알림(#457 시안 A, 07-ideation/exit-early): 아침 위쪽 한 줄 → 「요즘 ○○」 → 챙기기.
// 있었던 일만 시간 순서로 보이고, 이탈 가능성 · 남은 날 · 맞는 답은 보이지 않는다. 열어도 시간이 가지 않는다.
import {useMemo} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {careRoom,currentSigns,type MemberSigns,type Sign} from '../core/exit-watch';
import {DIAL} from './day-dial-view';
import W from '../../data/exit-watch-ui.json';
import {Back,given,say,stander} from './week-lights';
import {portraitUrl} from './Face';
import {art} from './WeekBlocks';
import {PX_FACES,PxFace} from './pixel';
import {useBack} from './navigation';
import './exit-watch.css';

/** 전해진 때. 톡은 그 밤, 나머지는 다음 날 아침 */
export function signWhen(s:GameState,x:Sign):string{
  if(x.night===undefined)return '';
  const night=x.kind==='chat',day=night?x.night:x.night+1,ago=s.day-day,week='월화수목금토일'[day%7]!;
  if(ago>6)return say(W.when.ago,{n:ago});
  return night?ago<=1?W.when.lastNight:say(W.when.night,{날:week}):ago<=0?W.when.today:say(W.when.morning,{날:week});
}
export function signLine(s:GameState,signs:readonly MemberSigns[]):string{
  const [a,b]=signs,이름=given(s,a!.id),x=a!.signs.at(-1)!;
  if(signs.length>2)return say(W.line.many,{이름,n:signs.length-1});
  if(b)return say(W.line.two,{이름A:이름,이름B:given(s,b.id)});
  if(x.kind==='chat')return x.word?say(W.line.chat,{이름,문:x.word}):say(W.line.chatPlain,{이름});
  return say(x.kind==='practice'&&x.night===s.day-1?W.line.practiceToday:W.line[x.kind],{이름});
}
export function SignLine({s,signs,open}:{s:GameState;signs:readonly MemberSigns[];open:()=>void}){
  return <button type="button" class="md-line md-sign" data-exit-sign={signs.map(x=>x.id).join(' ')} onClick={open}>
    {signs.slice(0,2).map(x=><Sd key={x.id} id={x.id}/>)}<span>{signLine(s,signs)}</span><i aria-hidden="true">›</i>
  </button>;
}

/** 색 칸 없는 SD 얼굴. 그림이 없는 멤버는 지금 얼굴 칸 */
const Sd=({id}:{id:string})=>PX_FACES.includes(id)?<img class="xw-sd" src={`${import.meta.env.BASE_URL}ui/px-face-${id}.webp`} alt="" draggable={false}/>:<PxFace id={id}/>;
function Portrait({id}:{id:string}){
  const a=(W.art as Record<string,{src:string;x:number}|undefined>)[id];
  if(a)return <div class="xw-art" style={{backgroundImage:art(a.src),backgroundPosition:a.x+'% 0'}} aria-hidden="true"/>;
  const p=stander(id);
  return <div class="xw-art is-stand" aria-hidden="true">{p?<img src={portraitUrl(p.src)} alt="" draggable={false}/>:<PxFace id={id}/>}</div>;
}
export function ExitWatch({s,id,pick,care,close}:{s:GameState;id:string;pick:(id:string)=>void;care:()=>void;close:()=>void}){
  useBack('today',close,3);
  const all=currentSigns(s),me=all.find(x=>x.id===id),이름=given(s,id);
  const room=useMemo(()=>careRoom(s,R,id),[s.day,id,JSON.stringify([s.studio?.jobs,s.studio?.afternoons])]);
  const 칸=room?room.half==='eve'?DIAL.slot.eve:W.half[room.half]:'';
  return <section class="arc xw" data-exit-watch={id} aria-label={say(W.title,{이름})}>
    <Portrait key={id} id={id}/>
    <header class="xw-head"><button type="button" class="xw-back" aria-label={W.back} onClick={close}><Back/></button><h2>{say(W.title,{이름})}</h2></header>
    {all.length>1&&<div class="xw-people" role="group" aria-label={W.people}>{all.map(x=><button key={x.id} type="button" data-who={x.id} aria-pressed={x.id===id} onClick={()=>pick(x.id)}><Sd id={x.id}/><span>{given(s,x.id)}</span></button>)}</div>}
    <div class="xw-body">
      <ol>{me?.signs.map(x=>{
        const note=x.kind==='chat'?x.ask&&say(W.note.chat,{문:x.ask}):x.kind==='practice'?W.note.practice:'';
        return <li key={x.kind} data-sign={x.kind}><small>{[signWhen(s,x),W.from[x.kind]].filter(Boolean).join(' · ')}</small>
          <b>{x.kind==='chat'&&!x.word?W.fact.chatPlain:say(W.fact[x.kind],{이름,문:x.word??''})}</b>{note&&<span>{note}</span>}</li>;
      })}</ol>
      <p class="xw-plan">{room?room.name?<><span>{say(W.plan.swap,{칸,일정:room.name})}</span><span>{W.plan.swapNote}</span></>:<span>{say(W.plan.empty,{칸})}</span>:<><span>{W.plan.none}</span><span>{W.plan.noneNote}</span></>}</p>
      <div class="xw-go">
        {room&&<button type="button" class="is-main" data-exit-care onClick={care}><b>{say(W.care,{칸})}</b><small>{W.careNote}</small></button>}
        <button type="button" data-exit-keep onClick={close}><b>{W.keep}</b></button>
      </div>
    </div>
  </section>;
}
