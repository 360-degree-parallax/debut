// 연습실 벽: 모은 포스터가 걸린 화면. 홈에 걸기는 사진첩의 「홈 사진」 기능을 그대로 씀.
import type {GameState} from '../../core/model';
import {earnedPosters} from '../../core/team-record';
import {setHomePhoto} from '../gallery-defs';
import {T,img,nameOf,color,Back,type Run} from './common';

export function Wall({s,run,back}:{s:GameState;run:Run;back:()=>void}){
  const list=earnedPosters(s);
  return <div class="tr-page tr-wall" data-tr="wall">
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c2466,#120c24b8),${img('scene/portrait/practice-room.webp')}`}}/>
    <Back back={back} title={T.wall.title}/>
    {!list.length?<p class="tr-empty">{T.wall.empty}</p>:<ul class="tr-hang">
      {list.map((e,i)=>{const on=!!s.gallery?.[e.id]?.home;return <li key={e.id} style={{'--c':color(e.member),transform:`rotate(${i%2?1.5:-1.5}deg)`}}>
        <i style={{background:img(e.art,'50% 25%')}}/>
        <b>{nameOf(s,e.member)}</b>
        <button type="button" class={'tr-btn'+(on?' is-go':'')} data-wall-home={e.id} aria-pressed={on} onClick={()=>run(x=>setHomePhoto(x,e.id))}>{on?T.wall.homeOn:T.wall.home}</button>
      </li>})}
    </ul>}
  </div>;
}
