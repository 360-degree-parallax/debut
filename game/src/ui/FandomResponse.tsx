import { cssUrl } from './Face';
import { act } from '../game';
import { actions, currentResponse, respond } from '../core/fandom-response';
import type { GameState } from '../core/model';
import copy from '../../data/fandom-response.json';
import { PulseFace } from './pulse/PulseFace';
import { memberHandle } from './pulse/ids';
import { fanRecord } from '../core/pulseStories';
import './monthreport.css';
import UI from '../../data/pulse-ui.json';
import { commentFans } from './pulse/Desks';
import { shortName } from './pulse/short-name';
import './pulse/choice-cards.css';

type Props = { scene: NonNullable<ReturnType<typeof currentResponse>>; s:GameState; run:(f:(s:GameState)=>unknown)=>void };
export function FandomResponse({scene,s,run}:Props) {
  const {choice,key,name,id} = scene;
  const fans = commentFans(s);
  return <section class="rv-field pu-scene pxp" style={{'--pu-art':cssUrl('scene/portrait/practice-room.webp')}} aria-label="팬덤 갈등 대응">
    <small class="pc-top"><b>PULSE</b>어제의 분량 논쟁</small>
    <div class="pc-left">
      <h2>{scene.headline}</h2>
      {choice && <p class="rv-advice">{copy.actions[choice].result}</p>}
      {!choice && scene.lines.map((text,i)=>{const fan=fans[(i+2)%Math.max(1,fans.length)], at=fan&&fanRecord(fan.id)?.handle;
        return <div class="pc-say" key={i}><PulseFace who={{kind:'fan',id:fan?.id??null,name:fan?.nick??'?'}}/><div><b>{fan?.nick??UI.anonName}</b>{at&&<small class="pu-at">@{at}</small>}<p>{text}</p></div></div>;})}
      <div class="rv-field-member">
        <PulseFace who={{kind:'member',id}}/>
        <div><b class="pu-name" data-m={id}>{shortName(name)}</b><small class="pu-at">@{memberHandle(id)}</small><p>{choice ? scene.reply[0] : scene.ask}</p></div>
      </div>
      {scene.memory && <>
        <p>{scene.memory.beat}</p>
        <div class="rv-field-member"><div><b>{shortName(name)}</b><small class="pu-at">@{memberHandle(id)}</small><p>{scene.memory.now}</p></div></div>
      </>}
      {choice && <>
        <p>{scene.beat}</p>
        <div class="rv-field-member"><div><b>{shortName(name)}</b><small class="pu-at">@{memberHandle(id)}</small><p>{scene.reply[1]}</p></div></div>
      </>}
    </div>
    {choice ? <div class="pc-done" role="status">
      <button class="primary wide" onClick={()=>run(s=>act.responseDone(s,key))}>일정 계속하기</button>
    </div> : <div class="rv-intervene pu-cards" role="group" aria-label="매니저 대응 선택">
      {actions.map(a=><button key={a} disabled={!scene.open && (a==='notice'||a==='team')}
        onClick={()=>run(s=>respond(s,key,a))}>
        {copy.actions[a].label}<small>{(a==='notice'||a==='team') && <>{copy.actions[a].hint}<br /></>}{UI.response.desc[a]}</small>
      </button>)}
      <details class="rv-story"><summary>공식 게시물 미리 보기</summary>
        <b>회사 입장</b><p>{scene.notice}</p>
        <b>단체 사진</b><p>{copy.team.text}</p>
      </details>
    </div>}
  </section>;
}
