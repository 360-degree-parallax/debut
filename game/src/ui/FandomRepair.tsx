import { cssUrl } from './Face';
import { act } from '../game';
import { chooseRepair, currentRepair } from '../core/fandom-repair';
import type { GameState } from '../core/model';
import { PromiseLines } from './FandomPromise';
import { shortName } from './pulse/short-name';

type Props={scene:NonNullable<ReturnType<typeof currentRepair>>;run:(f:(s:GameState)=>unknown)=>void};
export function FandomRepair({scene,run}:Props) {
  const {p,key,stage,story,eased,restored}=scene;
  const lines=stage==='open'?story.opening:stage==='asked'?[{who:'manager',text:story.sorry},...story.reply]:
    stage==='acted'?story.done:[{who:'manager',text:stage==='stopped'?story.stop:story.skip}];
  const effect=[eased?'경계심 ↓':'',restored?'신뢰도 ↑':''].filter(Boolean).join(' · ');
  return <section class="rv-field pu-scene" style={{'--pu-art':cssUrl('scene/portrait/practice-room.webp')}} aria-label="못다 한 얘기">
    <small class="pc-top"><b>LINK</b>DAY {scene.day+1} · {shortName(p.name)} · 못다 한 얘기</small>
    <div class="pc-left"><h2>{p.story.title}</h2>
    <PromiseLines lines={lines} name={shortName(p.name)} id={p.id}/></div>
    {stage==='open'? <div class="rv-intervene pu-cards">
      <button onClick={()=>run(s=>chooseRepair(s,key,'apologize'))}>{story.sorry}</button>
      <button onClick={()=>run(s=>chooseRepair(s,key,'skip'))}>{story.skip}<small>사과하지 않고 대화를 마친다</small></button>
    </div> : stage==='asked'? <>
      <div class="rv-intervene pu-cards">
        {eased && <small class="pc-note">경계심 ↓</small>}
        <button onClick={()=>run(s=>chooseRepair(s,key,'act'))}>{story.action}</button>
        <button onClick={()=>run(s=>chooseRepair(s,key,'stop'))}>{story.stop}<small>여기까지 이야기한다</small></button>
      </div>
    </> : <div class="pc-done" role="status">
      <p>{stage==='skipped'?'대화를 마쳤어요.':effect || '관계 수치 변화 없음'}</p>
      <button class="primary wide" onClick={()=>run(s=>act.repairDone(s,key))}>일정 계속하기</button>
    </div>}
  </section>;
}
