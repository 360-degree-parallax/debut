// SD 얼굴 원(270도 호): 아침 HOME의 체력과 하루 제목 화면이 함께 씀. 호 · 점 · 숫자는 쓰는 쪽이 children으로 그림.
import type {ComponentChildren} from 'preact';
import {FaceCrop} from './DayParts';
import {PX_FACES,TILES} from './pixel';
import './face-ring.css';

const R=24.4,TURN=2*Math.PI*R;
/** v = 0..1 (270도를 채운 몫) */
export const ringDash=(v:number)=>TURN*.75*v+' '+TURN;
export const ringArc=(v:number,stroke:string,width:number,cls?:string)=><circle class={cls} cx="26" cy="26" r={R} stroke={stroke} stroke-width={width} stroke-dasharray={ringDash(v)} transform="rotate(135 26 26)"/>;
/** 체력 v(0..100) 자리의 흰 점 */
export const ringKnob=(v:number)=>{const t=(135+2.7*v)*Math.PI/180;return <circle cx={26+R*Math.cos(t)} cy={26+R*Math.sin(t)} r="2.6" fill="#fff"/>};
export const faceColor=(id:string)=>TILES[id]?.[0]??'#5a3bb5';

/** d = 원 지름(px) · tail = 원 아래에 숫자를 쓸 높이(px). li.face-ring 안에 둠 */
export function FaceRing({id,d,fill,tail=0,children}:{id:string;d:number;fill:string;tail?:number;children:ComponentChildren}){
  const u=d/52;
  return <>
    <i aria-hidden="true" style={{left:3.4*u+'px',top:3.4*u+'px',width:45.2*u+'px',height:45.2*u+'px',background:fill}}>
      {PX_FACES.includes(id)?<img alt="" draggable={false} src={`${import.meta.env.BASE_URL}ui/px-face-${id}.webp`} style={{left:-.9*u+'px',top:-4.4*u+'px',width:47*u+'px',height:47*u+'px'}}/>:<FaceCrop id={id} size={45.2*u} round/>}
    </i>
    <svg width={d} height={d+tail} viewBox={`0 0 52 ${52+tail/u}`} aria-hidden="true">{children}</svg>
  </>;
}
