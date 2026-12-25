import { act } from '../game';
import { currentPromise, decidePromise } from '../core/fandom-promise';
import type { GameState } from '../core/model';
import { LinkStory } from './LinkStory';

type Props={s:GameState;scene:NonNullable<ReturnType<typeof currentPromise>>;run:(f:(s:GameState)=>unknown)=>void};
export function FandomPromise({s,scene,run}:Props) {
  const {story,key,id,name,result,shifted,moving}=scene;
  const after=moving?story.later:result==='keep'?story.kept:result==='cancel'?story.cancel:[];
  const opening=shifted&&!moving&&!result?story.again:scene.opening;
  return <LinkStory s={s} id={id} name={name} label={`DAY ${scene.day+1} · ${shifted?'다시 잡은 약속':'오늘의 약속'}`} title={story.title}
    lines={[...opening,...after]} note={result==='cancel'?'내일 HOME에서 먼저 말을 걸 수 있어요.':undefined}
    result={moving?'약속을 내일로 미뤘어요.':result==='keep'?'약속을 지켰어요 · 신뢰도 ↑ · 호감도 ↑':result==='cancel'?'약속을 취소했어요 · 신뢰도 ↓ · 경계심 ↑':undefined}>
    {result || moving ? <button class="chat-opt lk-chip" onClick={()=>run(x=>act.promiseDone(x,key))}>일정 계속하기</button> : <>
      <button class="chat-opt lk-chip" onClick={()=>run(x=>decidePromise(x,key,'keep'))}>{story.do}</button>
      {!shifted && <button class="chat-opt lk-chip" onClick={()=>run(x=>decidePromise(x,key,'move'))}>양해를 구하고 내일로 미룬다<small>한 번만 미룰 수 있어요.</small></button>}
      <button class="chat-opt lk-chip" onClick={()=>run(x=>decidePromise(x,key,'cancel'))}>미안하다고 말하고 취소한다</button>
    </>}
  </LinkStory>;
}
