// DEC-222 〈한 곡만요〉의 표 화면(시안 QA2): 들머리 끝에서 객석 / 무대 옆을 고른다. 원고 문장은 data/one-song.json 그대로.
import {positions,title,type Seat} from '../core/one-song';
import {FINALE as T} from '../core/finale';
import {cssUrl} from './Face';
import {PxFace} from './pixel';
import './finale.css';

export function SongTicket({who,line,pick,close}:{who:string;line:string;pick:(seat:Seat)=>void;close:()=>void}){
  const at=(x:number,y:number,w?:number,h?:number,more:Record<string,string>={})=>({'--x':x,'--y':y,'--w':w,'--h':h,...more}) as never;
  return <div class="fn fn-ticket" data-finale="ticket" data-vn-stop>
    <i class="fn-pic" style={{backgroundImage:cssUrl(T.place.backstage),backgroundPosition:'50% 50%'}}/>
    <i class="fn-shade ticket"/>
    <div class="fn-safe">
      <button type="button" class="fn-p fn-ghost" style={at(32,10,100,44)} onClick={close}>{T.ticket.close}</button>
      <div class="fn-p fn-print fn-slip" style={at(52,66,560,262,{'--r':'-2deg'})}>
        <i class="fn-pic" style={{backgroundImage:'linear-gradient(90deg,#120c2400,#120c2460 60%,#120c24b0),'+cssUrl(T.place.stage),backgroundPosition:'center,50% 40%'}}/>
        <b>{title}</b><p class="fn-slip-show">{T.ticket.show}</p><p class="fn-slip-seat">{T.ticket.seatName}</p>
      </div>
      <div class="fn-p fn-bubble" style={at(664,36,344)}>{who&&<PxFace id={who}/>}<p>{line}</p></div>
      <h2 class="fn-p fn-t h2" style={at(696,184)}>{T.ticket.where}</h2>
      {positions.map((p,i)=><button type="button" key={p.id} class={'fn-p fn-way'+(i===0?' on':'')} data-position={p.id} style={at(696,230+i*104,312,96)} onClick={()=>pick(p.id)}>
        <b>{T.ticket.names[p.id]}</b><span>{p.label}</span></button>)}
      <div class="fn-p" style={at(52,370,600)}>
        <p class="fn-t h2">{T.ticket.note}</p><p class="fn-t soft">{T.ticket.sub}</p></div>
    </div>
  </div>;
}
