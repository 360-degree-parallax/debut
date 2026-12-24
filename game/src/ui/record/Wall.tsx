// 연습실 벽: 모은 포스터가 걸린 화면.
import type {GameState} from '../../core/model';
import {earnedPosters} from '../../core/team-record';
import {T,img,nameOf,color,Back} from './common';

export function Wall({s,back}:{s:GameState;back:()=>void}){
  const list=earnedPosters(s);
  return <div class="tr-page tr-wall" data-tr="wall">
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c2466,#120c24b8),${img('scene/portrait/practice-room.webp')}`}}/>
    <Back back={back} title={T.wall.title}/>
    {!list.length?<p class="tr-empty">{T.wall.empty}</p>:<ul class="tr-hang">
      {list.map((e,i)=><li key={e.id} style={{'--c':color(e.member),transform:`rotate(${i%2?1.5:-1.5}deg)`}}>
        <i style={{background:img(e.art,'50% 25%')}}/>
        <b>{nameOf(s,e.member)}</b>
      </li>)}
    </ul>}
  </div>;
}
