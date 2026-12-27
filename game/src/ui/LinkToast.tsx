// 잠깐 뜨는 LINK 알림(DEC-197의 하루 화면 것). 연습 라이브도 같은 것을 쓴다. 모양은 day-flow.css · alert-wall.css
import {roomName} from '../core/chat';
import type {GameState} from '../core/model';
import {FaceCrop} from './DayParts';
import {Pfp} from './Pfp';
import {colorOf} from './WeekBlocks';

export const clock=(at:number)=>[Math.floor(at%1440/60),at%60].map(n=>String(n).padStart(2,'0')).join(':');
export const LinkFace=({s,room}:{s:GameState;room:string})=>s.members.some(m=>m.id===room)?<FaceCrop id={room} size={36} round/>:<Pfp link who={room} size={36}/>;
export function LinkToast({s,room,text,at,open,style}:{s:GameState;room:string;text:string;at:number;open:()=>void;style?:Record<string,string>}){
  return <button type="button" class="df-toast" data-room={room} style={{'--c':colorOf(room),...style}} onClick={open}>
    <LinkFace s={s} room={room}/><span><b>{roomName(s,room)}</b>{text}</span><time class="fl-time">{clock(at)}</time></button>;
}
