// PA2x 그날의 사진: 사진이 크게, 네 명이 얼마씩 컸는지, 그날의 한마디 · 대화 · 쓴 돈. 옆으로 넘기면 다음 날.
import { memberBg } from '../member-art';
import {useRef,useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {paintDay,weekPaint,dayWords,dayTalk,daySpent,WEEKDAY,bustArt} from '../../core/team-record';
import {dress} from '../wear';
const clock=(m:number)=>[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
import {portraitUrl} from '../Face';
import {PracticeStill} from '../StoryStill';
import {Detail,hasDetail} from './Detail';
import {T,at,fill,signed,img,color,nameOf,won,Back,FaceDot,type Run} from './common';

export function Day({s,run,day,id,back,move,openMoney,openMember,openProfile}:{s:GameState;run:Run;day:number;id:string;back:()=>void;move:(day:number)=>void;openMoney:()=>void;openMember:(id:string)=>void;openProfile:(id:string)=>void}){
  const [talk,setTalk]=useState(false),[detail,setDetail]=useState(false);
  const painted=weekPaint(s,R),row=painted.find(x=>x.day===day)??paintDay(s,R,day);
  const days=[...new Set([...painted.map(x=>x.day),day])].sort((a,b)=>a-b);
  const index=days.indexOf(day),prev=days[index-1],next=days[index+1];
  const wd=WEEKDAY[day%7]!;
  const words=dayWords(s,R,day),lines=dayTalk(s,R,day),spent=daySpent(s,day),more=hasDetail(s,day);
  const gains=s.members.flatMap(m=>row.gains[m.id]==null?[]:[{id:m.id,v:row.gains[m.id]!}]).sort((a,b)=>b.v-a.v);
  // 그날 한마디: 고른 멤버의 이름이 든 기록을 먼저
  const note=words.notes.find(n=>n.includes(nameOf(s,id)))??words.notes[0];
  const start=useRef<number|null>(null);
  const swipe=(x:number)=>{
    const from=start.current;start.current=null;
    if(from==null||Math.abs(x-from)<50)return;
    const to=x<from?next:prev;
    if(to!=null)move(to);
  };
  const buttons=[
    lines&&{key:'talk',label:T.day.talk,run:()=>setTalk(true)},
    more&&{key:'detail',label:T.day.detail,run:()=>setDetail(true)},
    spent>0?{key:'money',label:fill(T.day.spent,{n:won(spent)}),run:openMoney}:{key:'money',label:T.day.money,run:openMoney},
  ].filter(Boolean) as {key:string;label:string;run:()=>void}[];
  const bw=(326-10*(buttons.length-1))/buttons.length;
  return <div class="tr-page tr-day" data-tr="day" onPointerDown={e=>{start.current=e.clientX}} onPointerUp={e=>swipe(e.clientX)}>
    <i class="tr-backdrop" style={{background:`linear-gradient(90deg,#120c24e0,#120c24c8 40%,#120c24f4 72%),${img(row.art)}`}}/>
    <Back back={back}/>
    <button type="button" class="tr-stack" data-day-member style={at(20,150,200,292)} onClick={()=>openMember(id)} aria-label={nameOf(s,id)}>
      <span class="tr-stack-bust" style={{'--c':color(id),backgroundImage:`url("${portraitUrl(dress(bustArt(id)))}")`,...memberBg(dress(bustArt(id)),'chest')} as Record<string,string>}/>
      {days.slice(-4).map(d=>{const c=painted.find(x=>x.day===d)??row;return <i key={d} class={d===day?'is-on':''} style={{background:img(c.art,'50% 30%')}}/>})}
      <b>{nameOf(s,id)}</b>
    </button>
    <figure class="tr-photo" key={day} style={{...at(252,58,356,304)}}>
      <i style={{background:img(row.art,'50% 30%')}}/>
      <figcaption><small>{day===s.day?T.day.today:fill(T.day.weekday,{날:wd})}</small><b>{row.title}</b></figcaption>
    </figure>
    <p class="tr-caption" style={at(646,44,330)}>{gains.length?T.day.up:T.day.noup}</p>
    <ul class="tr-gains" style={at(640,84,326)}>
      {gains.map(g=><li key={g.id}><button type="button" onClick={()=>openMember(g.id)} aria-label={nameOf(s,g.id)+' '+signed(g.v)}>
        <FaceDot id={g.id} size={56}/><b>{signed(g.v)}</b></button></li>)}
    </ul>
    <div class="tr-words" style={at(646,194,330,170)}>
      {note&&<p class="tr-say"><b>{T.day.note}</b> {note}</p>}
      {words.post&&<p class="tr-say is-fan"><b>{T.day.fanPost}</b> {words.post.text}</p>}
    </div>
    <div class="tr-day-actions" style={at(646,372,326)}>
      {buttons.map(b=><button type="button" key={b.key} class="tr-btn" data-day-act={b.key} style={{width:`calc(var(--x)*${bw})`}} onClick={b.run}>{b.label}</button>)}
    </div>
    <div class="tr-swipe" style={at(252,392,356)}>
      <button type="button" data-day-prev disabled={prev==null} aria-label={T.day.prev} onClick={()=>prev!=null&&move(prev)}>‹</button>
      <span>{next!=null?fill(T.day.swipe,{날:WEEKDAY[next%7]!}):''}</span>
      <button type="button" data-day-next disabled={next==null} aria-label={T.day.nextDay} onClick={()=>next!=null&&move(next)}>›</button>
    </div>
    {talk&&lines&&<div class="tr-sheet" data-tr-sheet="talk" role="dialog" aria-label={T.day.talk}>
      <div class="tr-sheet-head"><h3>{fill(T.day.weekday,{날:wd})} · {row.title}</h3><button type="button" onClick={()=>setTalk(false)}>{T.fans.close}</button></div>
      <div class="tr-scroll practice-recap">{lines.map((line,i)=><p key={i}>{line.who&&<b>{clock(line.at)}　{line.who}</b>}{line.text}{!line.who&&day<2&&<PracticeStill day={day} text={line.text}/>}</p>)}</div>
    </div>}
    {detail&&<div class="tr-sheet" data-tr-sheet="detail" role="dialog" aria-label={T.day.detail}>
      <div class="tr-sheet-head"><h3>{fill(T.day.weekday,{날:wd})} · {row.title}</h3><button type="button" onClick={()=>setDetail(false)}>{T.fans.close}</button></div>
      <div class="tr-scroll"><Detail s={s} run={run} day={day} member={openProfile}/></div>
    </div>}
  </div>;
}
