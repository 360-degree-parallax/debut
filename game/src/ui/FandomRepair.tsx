import { act } from '../game';
import { chooseRepair, currentRepair } from '../core/fandom-repair';
import type { GameState } from '../core/model';
import { LinkStory } from './LinkStory';

type Props={s:GameState;scene:NonNullable<ReturnType<typeof currentRepair>>;run:(f:(s:GameState)=>unknown)=>void};
export function FandomRepair({s,scene,run}:Props) {
  const {p,key,stage,story,eased,restored}=scene;
  const asked=[...story.opening,{who:'manager',text:story.sorry},...story.reply];
  const lines=stage==='open'?story.opening:stage==='asked'?asked:stage==='acted'?[...asked,...story.done]:
    stage==='stopped'?[...asked,{who:'manager',text:story.stop}]:[...story.opening,{who:'manager',text:story.skip}];
  const effect=[eased?'경계심 ↓':'',restored?'신뢰도 ↑':''].filter(Boolean).join(' · ');
  const done=stage!=='open'&&stage!=='asked';
  return <LinkStory s={s} id={p.id} name={p.name} label={`DAY ${scene.day+1} · 못다 한 얘기`} title={p.story.title} lines={lines}
    note={stage==='asked'&&eased?'경계심 ↓':undefined}
    result={done?(stage==='skipped'?'대화를 마쳤어요.':effect || '관계 수치 변화 없음'):undefined}>
    {stage==='open'? <>
      <button class="chat-opt lk-chip" onClick={()=>run(x=>chooseRepair(x,key,'apologize'))}>{story.sorry}</button>
      <button class="chat-opt lk-chip" onClick={()=>run(x=>chooseRepair(x,key,'skip'))}>{story.skip}<small>사과하지 않고 대화를 마친다</small></button>
    </> : stage==='asked'? <>
      <button class="chat-opt lk-chip" onClick={()=>run(x=>chooseRepair(x,key,'act'))}>{story.action}</button>
      <button class="chat-opt lk-chip" onClick={()=>run(x=>chooseRepair(x,key,'stop'))}>{story.stop}<small>여기까지 이야기한다</small></button>
    </> : <button class="chat-opt lk-chip" onClick={()=>run(x=>act.repairDone(x,key))}>일정 계속하기</button>}
  </LinkStory>;
}
