// 체력 고리(DEC-409 · DEC-425): 270도 호 + SD 얼굴, 숫자는 원 아래. 아침 HOME · 하루 진행 · 회사 일정 HOME이 같이 쓴다.
import {FaceCrop} from './DayParts';
import {PX_FACES,TILES} from './pixel';
import './stamina-ring.css';

const R=24.4,turn=2*Math.PI*R;
/** d = 고리 지름, k = 숫자 크기 배수(12px 기준). 높이는 d + 13k */
export function StaminaRing({id,v,to=v,low,d=41,k=1.1}:{id:string;v:number;/** 고른 일을 마친 뒤의 값(흰 부분 = 늘어날 몫) */to?:number;low:boolean;d?:number;k?:number}){
  const u=d/52,[a,b]=low?['#ff9d9d','#ffb3b3']:['#8fe3ea','#bafffc'],t=(135+2.7*to)*Math.PI/180,color=TILES[id]?.[0]??'#5a3bb5',grad='md-st-'+id;
  const arc=(n:number,stroke:string,width:number,cls?:string)=><circle class={cls} cx="26" cy="26" r={R} stroke={stroke} stroke-width={width} stroke-dasharray={turn*.75*n+' '+turn} transform="rotate(135 26 26)"/>;
  return <span class="st-ring" data-face-of={id} aria-hidden="true" style={{width:d+'px'}}>
    <i style={{left:3.4*u+'px',top:3.4*u+'px',width:45.2*u+'px',height:45.2*u+'px',background:`radial-gradient(${color},${color}73),#1b1235`}}>
      {PX_FACES.includes(id)?<img alt="" draggable={false} src={`${import.meta.env.BASE_URL}ui/px-face-${id}.webp`} style={{left:-.9*u+'px',top:-4.4*u+'px',width:47*u+'px',height:47*u+'px'}}/>:<FaceCrop id={id} size={45.2*u} round/>}
    </i>
    <svg width={d} height={d+13*k} viewBox={`0 0 52 ${52+13*k/u}`}>
      <defs><linearGradient id={grad} x1="0" y1="1" x2="1" y2="0"><stop stop-color={a}/><stop offset="1" stop-color={b}/></linearGradient></defs>
      {arc(1,'#120c24',4.6)}{arc(1,'#ffffff40',2.8)}{to>v&&arc(Math.min(100,to)/100,'#fff',3)}{Math.min(v,to)>0&&arc(Math.min(100,v,to)/100,`url(#${grad})`,3,low?'is-low':'is-on')}
      <circle cx={26+R*Math.cos(t)} cy={26+R*Math.sin(t)} r="2.6" fill="#fff"/>
      <text x="26" y={52+10.5*k/u} font-size={12*k/u} fill={low?b:'#fff'}>{to}</text>
    </svg>
  </span>;
}
