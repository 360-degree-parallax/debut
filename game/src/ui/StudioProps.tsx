import {useState} from 'preact/hooks';
import {portraitUrl} from './Face';
import {BodySprite} from './BodySprite';
import {performancePath,type Performance} from './studioPerformance';

// 소품과 인물을 같은 64px 좌표계에 둔다. 좌석은 뒤, 노트북은 앞.
export function StudioPerformance({id,move,still}:{id:string;move:Performance;still:boolean}) {
  const [failed,fail]=useState(false);
  if(failed)return <BodySprite id={id} className="st-body"/>;
  return <div class="st-body st-performance" data-move={move} data-still={still}>
    <svg viewBox="0 0 64 64" shape-rendering="crispEdges" aria-hidden="true">
      <path fill="#29182566" d="M10 60h44v3H10z"/>
      {move==='rest'&&<g stroke="#592b30" stroke-width="2">
        <rect x="4" y="26" width="56" height="33" rx="4" fill="#af5a4a"/>
        <path fill="#e18a65" d="M6 46h52v7H6zM2 38h10v21H2zM52 38h10v21H52z"/>
        <path stroke="#f6ab79" d="M9 29h46M15 48h34"/>
      </g>}
      {move==='monitor'&&<rect x="14" y="27" width="36" height="29" fill="#58526c" stroke="#231e2c" stroke-width="2" rx="4"/>}
      {move==='recording'&&<g stroke="#201924" stroke-width="2">
        <path d="M6 60V31h6M1 61l5-5 5 5" fill="none"/>
        <rect x="8" y="23" width="6" height="10" fill="#a9a3b1"/>
        <path stroke="#eee4da" d="M10 25v4"/>
      </g>}
      {move==='shoot'&&<g fill="#302935"><path d="M2 10h10v14H2zM6 24h2v26H6zM2 50h10v2H2z"/><path d="M3 12h8v10H3z" fill="#fff1cb"/></g>}
      {move==='rap'&&<path fill="#7eebce" d="M4 42h2v9H4zM8 37h2v14H8zM12 45h2v6h-2z"/>}
    </svg>
    <img src={portraitUrl(performancePath(id,move))} alt="" onError={()=>fail(true)}/>
    {move==='monitor'&&<svg viewBox="0 0 64 64" shape-rendering="crispEdges" aria-hidden="true">
      <path fill="#472e2f" d="M10 58h44v4H10z"/>
      <path fill="#79768e" stroke="#292539" stroke-width="2" d="M20 45h25v12H20z"/>
      <path fill="#ebe3e5" d="M31 50h3v3h-3zM17 57h31v2H17z"/>
    </svg>}
  </div>;
}
