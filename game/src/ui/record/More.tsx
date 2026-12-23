// PB2x 미리 차 보기: 넣을 수 있는 연습 세 장. 고르면 포스터의 선이 예상 자리까지 올라간다. 편성은 주간표에서.
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R,F} from '../../game';
import {posters,moreOptions,basisOf,WEEKDAY} from '../../core/team-record';
import {BLOCKS} from '../../core/week-blocks';
import {T,at,fill,signed,given,img,pct,Back,Fill} from './common';

export function More({s,id,back,other,put}:{s:GameState;id:string;back:()=>void;other:()=>void;put:(block:number,act:string)=>void}){
  const p=posters(s,R).find(x=>x.id===id)!;
  const more=moreOptions(s,R,F,id);
  const [picked,pick]=useState(0);
  const card=more?.cards[picked];
  const basis=basisOf(s,R,p.score);
  const rise=card&&basis.high>basis.low?Math.max(0,Math.min(1,(p.score+card.gain-basis.low)/(basis.high-basis.low))):null;
  return <div class="tr-page tr-more" data-tr="more">
    <i class="tr-backdrop" style={{background:`linear-gradient(90deg,#120c24c0,#120c24f0 52%),${img(p.art,'50% 40%')}`}}/>
    <span class="tr-big" style={at(0,0,400,459)}><Fill p={p} rise={rise}>
      {card&&card.gain>0&&<b class="tr-rise-n" style={{top:(1-Math.max(R.teamRecord.floor,rise??0))*100+'%'}}>↑ {signed(card.gain)}</b>}
    </Fill></span>
    <Back back={back}/>
    <h3 class="tr-big-name" style={at(24,358,370)}>{given(p.name)}</h3>
    <p class="tr-big-pct" style={at(24,410,372)}><b>{pct(p.ratio)}</b>{rise!=null&&card&&card.gain>0&&<span>→ {pct(rise)}</span>}</p>
    <button type="button" class="tr-btn is-thin" data-tr-other style={at(846,24,124,44)} onClick={other}>{T.more.other}</button>
    <h3 class="tr-head is-two" style={at(420,84,540)}>{more?<>{T.more.title}<br/>{fill(T.more.pick,{날:WEEKDAY[BLOCKS[more.block]!.days[0]!]!})}</>:T.more.none}</h3>
    {more?.cards.map((c,i)=><button type="button" key={c.act} class={'tr-card'+(i===picked?' is-on':'')} data-more={c.act} aria-pressed={i===picked}
      style={{...at([424,592,764][i]!,[194,188,198][i]!,150,196),transform:`rotate(${[-3,2,4][i]}deg)`}} onClick={()=>pick(i)}>
      <i style={{background:img(c.art,'50% 25%')}}/>
      <span>{c.name}</span><b>{signed(c.gain)}</b><small>{c.why}</small>
    </button>)}
    {more&&card&&<button type="button" class="tr-btn is-go" data-tr-put style={{...at(764,0,192),top:'auto',bottom:'max(4px,calc(var(--y)*8))',height:'max(44px,calc(var(--y)*46))'}} onClick={()=>put(more.block,card.act)}>{T.more.put}</button>}
  </div>;
}
