import { cssUrl } from './Face';
import { act } from '../game';
import { currentPromise, decidePromise } from '../core/fandom-promise';
import type { GameState } from '../core/model';
import { Pfp } from './Pfp';
import './monthreport.css';
import { shortName } from './pulse/short-name';
import './pulse/choice-cards.css';

export function PromiseLines({lines,id,name}:{lines:{who:string;text:string}[];id:string;name:string}) {
  const face=lines.findIndex(l=>l.who==='member');
  return <>
    {lines.map(({who,text},i)=>who==='member' && i===face ?
      <div class="rv-field-member" key={i}><Pfp who={id} size={48}/>
        <div><b>{name}</b><p>{text}</p></div>
      </div> :
      <p key={i}>{who && <b>{who==='manager'?'나':name}　</b>}{text}</p>)}
  </>;
}

type Props={scene:NonNullable<ReturnType<typeof currentPromise>>;run:(f:(s:GameState)=>unknown)=>void};
export function FandomPromise({scene,run}:Props) {
  const {story,key,id,name,result,shifted,moving}=scene;
  const lines=moving?story.later:result==='keep'?story.kept:result==='cancel'?story.cancel:shifted?story.again:scene.opening;
  return <section class="rv-field pu-scene" style={{'--pu-art':cssUrl('scene/portrait/practice-room.webp')}} aria-label="멤버와의 약속">
    <small class="pc-top"><b>LINK</b>DAY {scene.day+1} · {shifted?'다시 잡은 약속':'오늘의 약속'}</small>
    <div class="pc-left"><h2>{story.title}</h2>
    <PromiseLines lines={lines} id={id} name={shortName(name)}/></div>
    {result || moving ? <div class="pc-done" role="status">
      <p>{moving?'내일 다시 만나기로 했어요':result==='keep'?'약속을 지켰어요 · 신뢰도 ↑ · 호감도 ↑':'약속을 취소했어요 · 신뢰도 ↓ · 경계심 ↑'}</p>
      {result==='cancel' && <small>내일 홈에서 먼저 말을 걸 수 있어요.</small>}
      <button class="primary wide" onClick={()=>run(s=>act.promiseDone(s,key))}>일정 계속하기</button>
    </div> : <div class="rv-intervene pu-cards">
      <button onClick={()=>run(s=>decidePromise(s,key,'keep'))}>{story.do}</button>
      {!shifted && <button onClick={()=>run(s=>decidePromise(s,key,'move'))}>양해를 구하고 내일로 미룬다 <small>한 번만</small></button>}
      <button onClick={()=>run(s=>decidePromise(s,key,'cancel'))}>미안하다고 말하고 취소한다 </button>
    </div>}
  </section>;
}
