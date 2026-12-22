import { act } from '../game';
import { actions, currentResponse, respond } from '../core/fandom-response';
import type { GameState } from '../core/model';
import copy from '../../data/fandom-response.json';
import { Pfp } from './Pfp';
import './monthreport.css';
import './pulse/choice-cards.css';

type Props = { scene: NonNullable<ReturnType<typeof currentResponse>>; run:(f:(s:GameState)=>unknown)=>void };
export function FandomResponse({scene,run}:Props) {
  const {choice,key,name,id} = scene;
  return <section class="rv-field" aria-label="팬덤 갈등 대응">
    <small>PULSE　/　어제의 분량 논쟁</small>
    <h2>{scene.headline}</h2>
    {choice && <p class="rv-advice">{copy.actions[choice].result}</p>}
    <div class="rv-field-member">
      <Pfp who={id} size={48}/>
      <div><b>{name}</b><p>{choice ? scene.reply[0] : scene.ask}</p></div>
    </div>
    {scene.memory && <>
      <p>{scene.memory.beat}</p>
      <div class="rv-field-member"><div><b>{name}</b><p>{scene.memory.now}</p></div></div>
    </>}
    {choice && <>
      <p>{scene.beat}</p>
      <div class="rv-field-member"><div><b>{name}</b><p>{scene.reply[1]}</p></div></div>
    </>}
    {choice ? <div role="status">
      <button class="primary wide" onClick={()=>run(s=>act.responseDone(s,key))}>일정 계속하기</button>
    </div> : <>
      <details class="rv-story"><summary>공식 계정에 올릴 글 미리 보기</summary>
        <b>회사 입장</b><p>{scene.notice}</p>
        <b>단체 사진</b><p>{copy.team.text}</p>
      </details>
      <div class="rv-intervene pu-cards" role="group" aria-label="매니저 대응 선택">
        {actions.map(a=><button key={a} disabled={!scene.open && (a==='notice'||a==='team')}
          onClick={()=>run(s=>respond(s,key,a))}>
          {copy.actions[a].label}
        </button>)}
      </div>
    </>}
  </section>;
}
