// PB2x 무대 리프트: 왼쪽은 조명 아래 리프트에 선 멤버, 오른쪽은 넣을 수 있는 연습 세 장. 자리 값은 확정 시안(home/PB2x.html).
// 카드를 고르면 예상 높이 점선과 「↑ +n」이 뜨고 리프트가 그만큼 올라간다. 편성은 주간표에서.
import { memberBg } from '../member-art';
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R,F} from '../../game';
import {posters,moreOptions,basisOf,bustArt} from '../../core/team-record';
import {portraitUrl} from '../Face';
import {T,at,signed,given,img,color,Back} from './common';

/** 오른 만큼 리프트가 올라가는 높이(시안 좌표). 작은 상승도 보이게 최소 24 */
const liftOf=(gain:number,span:number)=>span>0&&gain>0?Math.max(24,Math.min(90,gain/span*400)):0;
const CARDS=[[424,198,150,206,-3],[592,192,150,206,2],[764,204,140,190,4]] as const;

export function More({s,id,back,other,put}:{s:GameState;id:string;back:()=>void;other:()=>void;put:(block:number,act:string)=>void}){
  const p=posters(s,R).find(x=>x.id===id)!;
  const more=moreOptions(s,R,F,id);
  const [picked,pick]=useState(0),[up,setUp]=useState(false);
  const card=more?.cards[picked];
  const basis=basisOf(s,R,p.score);
  const d=card?liftOf(card.gain,basis.high-basis.low):0;
  return <div class="tr-page tr-more" data-tr="more" style={{'--c':color(id)} as Record<string,string>}>
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c2490,#120c2460 45%,#120c24f2),${img('scene/portrait/monthly-stage.webp','50% 40%')}`}}/>
    <svg class="tr-truss" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 62H993M0 76H993" stroke-width="3"/><path d={'M0 76'+Array.from({length:71},(_,i)=>'L'+(i+1)*14+' '+(i%2?76:62)).join('')} stroke-width="1.6"/>
    </svg>
    {[110,290,470,650].map((x,i)=><i key={x} class={'tr-lamp'+(i<2?' is-off':'')} style={at(x-9,77,18)}/>)}
    <i class="tr-beam" style={at(31,0,330,460)}/>
    <i class="tr-pole" style={at(183,342,26,117)}/><i class="tr-pole-base" style={at(176,395,40,64)}/>
    <div class={'tr-rig'+(up?' is-up':'')} data-lift={up?Math.round(d):0} style={{'--d':up?d:0} as unknown as Record<string,string>}>
      <span class="tr-bust" style={{...at(91,134,210,210),backgroundImage:`url("${portraitUrl(bustArt(id))}")`,...memberBg(bustArt(id),'chest')}}/>
      <i class="tr-lift" style={at(101,334,190,26)}/>
    </div>
    {d>0&&<>
      <i class="tr-ring" key={'ring'+picked} style={at(92,334-d,208,24)}/>
      <b class="tr-rise-n" key={'n'+picked} style={at(308,334-d+4)}>↑ {signed(card!.gain)}</b>
    </>}
    <i class="tr-floor" style={at(40,392,320,67)}/>
    <h3 class="tr-lift-name" style={at(66,408,260)}>{given(p.name)}</h3>
    <Back back={back}/>
    <button type="button" class="tr-btn is-thin" data-tr-other style={at(846,26,112,44)} onClick={other}>{T.more.other}</button>
    <h3 class="tr-head is-two tr-more-title" style={at(420,104,540)}>{more?T.more.title:T.more.none}</h3>
    {more?.cards.map((c,i)=>{const [x,y,w,h,turn]=CARDS[i]!;
      return <button type="button" key={c.act} class={'tr-card'+(i===picked?' is-on':'')} data-more={c.act} aria-pressed={i===picked}
        style={{...at(x,y,w,h),transform:`rotate(${turn}deg)`}} onClick={()=>{pick(i);setUp(true)}}>
        <i style={{background:img(c.art,'50% 25%')}}/>
        <span>{c.name}</span><b>{signed(c.gain)}</b><small>{c.why}</small>
      </button>})}
    {more&&card&&<button type="button" class="tr-btn is-go" data-tr-put style={{...at(764,0,192),top:'auto',bottom:'max(4px,calc(var(--y)*9))',height:'max(44px,calc(var(--y)*46))'}} onClick={()=>put(more.block,card.act)}>{T.more.put}</button>}
  </div>;
}
