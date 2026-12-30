// 네 사람이 따로 보내는 주말 화면(주말 1안 「네 칸」). 토요일에는 누구와 갈지 고르고, 일요일 밤에는 넷의 결과를 본다.
// 무엇을 하는지 · 효과는 core/life/weekend-own.ts, 글은 data/weekend-own.json. 여기는 그리기와 누르기만.
import {useRef,useState} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {fourOf,fourView,joinState,managerBooked,weekendUi as T,wishLine,type OwnView} from '../core/life/weekend-own';
import {people} from '../core/weekend';
import {SKILL_NAME} from '../core/manager';
import {render} from '../text/josa';
import {cssUrl} from './Face';
import {scenePos} from './scene-focus';
import {useScenePause} from './ScenePause';
import {useBox} from './use-box';
import {play} from './sfx';

type Run=(f:(x:GameState)=>void)=>void;
/** 칸 사이 기울기(위아래로 어긋나는 px) */
const SLANT=34;
const say=(line:string,name:string)=>render(line,{이름:name})??line;
const call=(name:string)=>name.slice(1);

/** 멤버에게 바뀐 값. 둘 사이의 숨은 값은 숫자 대신 말로 */
function gained(v:OwnView){
  const g=v.got??{};
  return [...(['stamina','mental','motivation'] as const).flatMap(k=>g[k]?[T[k]+' '+(g[k]!>0?'+':'−')+Math.abs(g[k]!)]:[]),...(v.with?[T.closer]:[])];
}

export function WeekendFour({s,run,onMonday}:{s:GameState;run:Run;onMonday:()=>void}){
  const root=useRef<HTMLDivElement>(null),{ref,box}=useBox<HTMLDivElement>();
  const four=fourOf(s)!,rows=fourView(s),done=!!four.done,booked=managerBooked(s);
  const open=(v:OwnView)=>joinState(s,v.id,R)==='ok';
  const [pick,setPick]=useState<string>();
  const sel=done?rows.find(v=>v.joined):booked?undefined:rows.find(v=>v.id===pick)??rows.find(v=>v.tag==='promise'&&open(v))??rows.find(open);
  const hold=useScenePause(root,{title:done?T.sun:T.sat});
  // 고른 칸을 넓게. 값 = 화면 너비에 대한 %
  const wide=sel?39:25,rest=sel?(100-wide)/3:25,widths=rows.map(v=>v===sel?wide:rest);
  const start=widths.map((_,i)=>widths.slice(0,i).reduce((a,b)=>a+b,0));
  const W=box?.w??844,H=box?.h??390,now=s.weekendRoom!.now!;
  const person=booked?people.find(p=>p.id===now.pick):undefined;
  const trip=done&&now.gain?SKILL_NAME[now.gain.skill]+' +'+now.gain.by:'';
  const choose=(id:string)=>{play('tap');run(x=>{act.weekendRoom.choose(x,id);if(id==='solo')act.weekendRoom.go(x)})};
  return <div ref={root} class={'wf4'+(done?' done':'')} data-weekend={done?'four-night':'four'} style={hold.style} role="region" aria-label={done?T.sun:T.sat}>
    <div ref={ref} class="wf4-stage">
      {rows.map((v,i)=>{
        const first=i===0,last=i===rows.length-1,x=start[i]!,w=widths[i]!;
        const left=first?0:SLANT/2,right=last?0:SLANT/2;
        const pw=W*w/100+left+right;
        // 둘이 보낸 시간은 그림 한 장이 나란한 두 칸에 걸친다
        const duo=!!v.with,lead=duo&&rows[i+1]?.id===v.with,a=duo&&!lead?i-1:i,span=duo?widths[a]!+widths[a+1]!:w;
        const dl=a===0?0:SLANT/2,dr=(duo?a+1:i)===rows.length-1?0:SLANT/2,dw=W*span/100+dl+dr;
        const art='art/day/'+v.art+'.webp';
        const clip=`polygon(${first?0:SLANT}px 0,calc(100% - ${last?0:1.5}px) 0,calc(100% - ${last?0:SLANT+1.5}px) 100%,0 100%)`;
        const state=done?'':joinState(s,v.id,R),lines=done?gained(v):[];
        const body=<>
          <i class="wf4-art" style={{width:dw+'px',left:(duo&&!lead?left-dl-W*widths[a]!/100:0)+'px',backgroundImage:cssUrl(art),backgroundPosition:scenePos(art,dw/H)}}/>
          <span class="wf4-text" style={{left:(first?0:SLANT/2)+'px',right:(last?0:SLANT)+'px'}}>
            {!done&&v.tag&&<em class="wf4-tag">{T[v.tag]}</em>}
            <small>{done?(v.joined?T.with:v.place):v.time+' '+v.place}</small>
            <b>{call(v.name)}</b>
            <span>{done?v.out:v.why}</span>
            {!done&&state==='often'&&<span class="wf4-often">{T.often}</span>}
            {done&&(lines.length>0||v.joined)&&<strong>{[...(v.joined?(four.rel??[]).map(k=>T[k]):[]),...lines].join(' · ')}</strong>}
          </span></>;
        const cls='wf4-panel'+(v===sel?' on':'')+(!done&&state!=='ok'?' off':'');
        const style={left:`calc(${x}% - ${left}px)`,width:`calc(${w}% + ${left+right}px)`,clipPath:clip};
        return done||booked||state!=='ok'
          ?<div key={v.id} class={cls} style={style} data-member={v.id}>{body}</div>
          :<button key={v.id} class={cls} style={style} data-member={v.id} aria-pressed={v===sel} onClick={()=>{play('tap');setPick(v.id)}}>{body}</button>;
      })}
      <div class="wf4-top"><h2>{done?T.sun:T.sat}</h2>
        {done&&<p>{trip&&<span>{'나 · '+trip}</span>}{wishLine(s)&&<span><b>{T.next}</b> {wishLine(s)}</span>}</p>}</div>
      <button class="wf4-menu" aria-label="메뉴" onClick={hold.ask}><i/><i/><i/></button>
      {done?<button class="wf4-go px-btn-main wf4-monday wkr-go" onClick={()=>{play('tap');onMonday()}}>{T.monday}</button>
        :<div class="wf4-acts" style={{left:sel?`calc(${start[rows.indexOf(sel)]}% + ${rows.indexOf(sel)?SLANT/2+16:28}px)`:undefined}}>
          {sel&&<button class="wf4-go px-btn-main" data-join={sel.id} onClick={()=>choose(sel.id)}>{say(sel.tag==='promise'?T.keep:T.join,call(sel.name))}</button>}
          <button class={'wf4-solo '+(person?'px-btn-main':'px-btn')} data-join="solo" onClick={()=>choose('solo')}>{person?say(T.meet,person.name):T.solo}</button>
        </div>}
    </div>
    {hold.dialog}{hold.panel}
  </div>;
}
