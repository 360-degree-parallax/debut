// PC4x 포스터 완성(꾸미기 전용). 받기는 이 화면이 뜰 때 사진첩에 적는 것뿐.
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {posters,type Earned} from '../../core/team-record';
import {T,at,fill,img,nameOf,color,Fill} from './common';

export function Done({s,got,more,next,wall}:{s:GameState;got:Earned;more:boolean;next:()=>void;wall:()=>void}){
  const art=img(got.art,'50% 25%');
  const others=posters(s,R).filter(p=>p.id!==got.member).slice(0,2);
  return <div class="tr-page tr-done" data-tr="done" data-done={got.id}>
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c24c8,#120c24e4),${art}`}}/>
    {others.map((p,i)=><span key={p.id} class="tr-done-other" style={{...at(...([[36,86,190,300],[196,110,170,280]][i] as [number,number,number,number])),transform:`rotate(${i?2:-5}deg)`}}><Fill p={p}/></span>)}
    <span class="tr-done-poster" style={{...at(362,22,286,412),'--c':color(got.member)}}><i style={{background:art}}/></span>
    <span class="tr-sparks" style={at(330,10,350,440)} aria-hidden="true">{Array.from({length:34},(_,i)=><i key={i} style={{left:(i*37%101)+'%',top:(i*61%97)+'%',animationDelay:(i%7)*.18+'s'}}/>)}</span>
    <div class="tr-done-side" style={at(692,62,286)}>
    <h2>{fill(T.done.title,{이름:nameOf(s,got.member)})}</h2>
    <p class="tr-done-sub">{got.stage==='eval1'?T.done.sub:''}</p>
    <div class="tr-done-card"><i style={{background:art}}/><p><b>{T.done.wall}</b><small>{T.done.home}</small></p></div>
    </div>
    <button type="button" class="tr-btn" data-done-next style={{...at(692,0,112),top:'auto',bottom:'calc(var(--y)*27)'}} onClick={next}>{more?T.done.next:T.done.other}</button>
    <button type="button" class="tr-btn is-go" data-done-wall style={{...at(816,0,142),top:'auto',bottom:'calc(var(--y)*27)'}} onClick={wall}>{T.done.go}</button>
  </div>;
}
