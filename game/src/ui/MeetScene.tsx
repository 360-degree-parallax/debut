// 멤버와 마주친 장면(비주얼노벨). 저녁에 저절로 생기는 만남(core/life/drop-in.ts)과 일요일에 마주친 멤버(core/life/weekend-own.ts), 녹음 · 안무를 마친 날(core/album-take.ts)이 같이 쓴다.
// 줄과 답은 넘겨받아 그리기만 한다. 효과는 core에서 이미 한 번 들어갔다.
import type {GameState} from '../core/model';
import {weekendUi as T} from '../core/life/weekend-own';
import {VnStage} from './VnStage';
import type {VnLine} from './vn-logic';
import {play} from './sfx';
import './weekend-room.css';

interface Props{
  s:GameState;id:string;title:string;place:string;lines:readonly string[];
  /** 장소 배경 또는 사람이 그려진 그림 */ bg?:string;picture?:string;
  choices?:readonly {id:string;label:string}[];pick?:(id:string)=>void;
  /** 고른 말과 대답 */ picked?:{label:string;reply:readonly string[]};
  /** 오른 관계(호감도 ↑ 같은 말) */ rel?:readonly string[];
  /** 같이 나오는 사람. 없으면 id 한 명 */ with?:readonly string[];
  kind:'evening'|'sunday'|'take';done:()=>void;
}
export function MeetScene({s,id,title,place,lines,bg,picture,choices,pick,picked,rel=[],with:cast=[id],kind,done}:Props){
  // 원고의 「승재: 말」은 그 멤버의 대사, 나머지는 지문
  const line=(text:string):VnLine=>{
    const x=/^(\S+): (.*)$/s.exec(text);
    if(x?.[1]==='매니저')return {who:'manager',text:x[2]!};
    const m=x&&s.members.find(m=>m.name===x[1]||m.name.slice(1)===x[1]);
    return m?{who:m.id,name:m.name,text:x![2]!}:{who:'',text};
  };
  const first=lines.map(line),all=picked?[...first,{who:'manager',text:picked.label},...picked.reply.map(line)]:first;
  const end=!choices||!!picked;
  return <VnStage key={kind+s.day+id} state={s} label={title} chapter={title} class="wk-vn meet-vn" bg={bg??null} picture={picture??null}
    cast={picture?[]:cast.map(id=>({id,kind:'member' as const}))} lines={all} initialStep={picked?first.length:0} initialSeen={picked?first.length:0}
    choices={end?<div class="we-scene-end wk-end">{rel.length>0&&<p class="wkr-gain" role="status">{rel.join(' · ')}</p>}
        <button class="wkr-go" data-meet-end onClick={()=>{play('tap');done()}}>{T.back}</button></div>
      :<div class="choices weekend-answers">{choices!.map(c=><button key={c.id} class="choice wkr-answer" data-meet-pick={c.id} onClick={()=>{play('tap');pick?.(c.id)}}>{c.label}</button>)}</div>}
    attrs={{'data-meet':id,'data-meet-kind':kind,'data-place':place}}/>;
}
