// DEC-222 〈한 곡만요〉의 표 화면(시안 QA2): 들머리 끝에서 객석 / 무대 옆을 고른다. 원고 문장은 data/one-song.json 그대로.
import { memberBg, FILL } from './member-art';
import {dress} from './wear';
import type {GameState} from '../core/model';
import {positions,title,type Seat} from '../core/one-song';
import {FINALE as T,fullTeam} from '../core/finale';
import {cssUrl} from './Face';
import {memberColor} from './vn-logic';
import {hasArt} from '../art';
import './finale.css';

const BYE:Record<string,string>={T01:'sj',T02:'tg',T03:'dh',T20:'jh'};
export function SongTicket({s,who,line,pick,close}:{s:GameState;who:string;line:string;pick:(seat:Seat)=>void;close:()=>void}){
  const art=fullTeam(s)?T.art.stage:T.art.backstage;
  const face=BYE[who]&&dress(`roster/pixel/vn-v21/${BYE[who]}-A1.webp`,'concert');
  const at=(x:number,y:number,w?:number,h?:number)=>({'--x':x,'--y':y,'--w':w,'--h':h}) as never;
  return <div class="fn fn-ticket" data-finale="ticket" data-vn-stop>
    <i class="fn-pic" style={{backgroundImage:'linear-gradient(#120c24b0,#120c24e8),'+cssUrl(T.art.backstage),backgroundPosition:'center,50% 50%'}}/>
    <div class="fn-safe">
      <button type="button" class="fn-p fn-ghost small" style={at(50,8,86,36)} onClick={close}>{T.ticket.close}</button>
      <div class="fn-p fn-slip" style={at(50,54,560,250)}>
        <i class="fn-pic" style={{backgroundImage:'linear-gradient(90deg,#120c2430,#120c24b0 60%,#120c24e0),'+cssUrl(art),backgroundPosition:'center,50% 32%'}}/>
        <b>{title}</b><p class="fn-slip-show">{T.ticket.show}</p><p class="fn-slip-seat">{T.ticket.seatName}</p>
      </div>
      <div class="fn-p fn-bubble" style={at(636,30,330)}>
        {face&&hasArt(face)&&<span class="fn-face" style={{'--c':memberColor(who)?.bg??'#9B7BF0'} as never}><i style={{backgroundImage:cssUrl(face),...memberBg(face,'face',{style:FILL})}}/></span>}
        <p>{line}</p></div>
      <h2 class="fn-p fn-t h2" style={at(664,184)}>{T.ticket.where}</h2>
      {positions.map((p,i)=><button type="button" key={p.id} class={'fn-p fn-way'+(i===0?' on':'')} data-position={p.id} style={at(664,228+i*102,296,94)} onClick={()=>pick(p.id)}>
        <b>{T.ticket.names[p.id]}</b><span>{p.label}</span></button>)}
      <div class="fn-p" style={at(52,354,560)}>
        <p class="fn-t h2">{T.ticket.note}</p><p class="fn-t soft">{T.ticket.sub}</p></div>
    </div>
  </div>;
}
