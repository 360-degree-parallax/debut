// 요일 바꾸기(2026-12-28 사용자 확정 시안): 카드 자리 전체에 그날 넣을 수 있는 활동을 다섯 장씩 편다. 위는 요일과 분류, 아래는 「올릴 것」.
// 누르면 왼쪽 한 주 결과가 바로 바뀌고, 「취소」면 처음으로 돌아간다. 규칙 · 값은 GoalMonday.tsx가 넘기고 여기는 고르고 거르기만. 가로 전용.
import type {ComponentChildren} from 'preact';
import {useEffect,useRef,useState} from 'preact/hooks';
import {THEME_TEXT as T} from '../core/week-theme';
import W from '../../data/week-swap-ui.json';
import {BLOCKS,BLOCK_CATS} from '../core/week-blocks';
import type {Fact} from './week-delta';
import {say} from './week-lights';
import {PAGE,optVeil,type PickArea} from './goal-monday-layout';

export interface Choice{id:string;name:string;cat:number;facts:Fact[];/** 그림. label = 글이 시작하는 높이 */photo:(w:number,label:number)=>ComponentChildren}
export interface StripDay{name:string;act:string;peak:boolean;tap?:()=>void}
/** 분류마다 바탕색 · 선 색(개인 연습 보라 · 단체 훈련 남색 · 콘텐츠 자주 · 외부 활동 주황 · 휴식 청록) */
const TONE:[number,number,number][]=[[58,28,116],[24,44,122],[112,24,88],[118,58,20],[10,76,90]],RIM=['#b69cff','#8fa8ff','#ff9adf','#ffc48a','#7fe0e6'];
/** 「올릴 것」에 놓는 차례. 전체에서는 자주 찾는 여섯만 */
const UPS=['vocal','dance','rap','popularity','fandom','comm','stage','variety','allure','opinion','stamina','mental','motivation','chemi'],MAIN=['vocal','dance','rap','fandom','stamina','mental'],MAX_UPS=6;
const size=(f:Fact)=>Number(f.value.replace(/\D/g,''));
export const gain=(c:Choice,key:string)=>{const f=c.facts.find(f=>f.key===key&&!f.down);return f?size(f):0};
/** 분류와 「올릴 것」으로 거른다. 값으로 거르면 많이 오르는 순서 */
export const sift=(list:Choice[],cat:number,up?:string)=>{const l=list.filter(c=>cat<0||c.cat===cat);return up?l.filter(c=>gain(c,up)>0).sort((a,b)=>gain(b,up)-gain(a,up)):l};
/** 지금 분류에서 실제로 오르는 것만. 하나뿐이면 거를 것이 없다 */
export function upsOf(list:Choice[],cat:number):{key:string;label:string}[]{
  const l=sift(list,cat),out=new Map<string,string>();
  for(const c of l)for(const f of c.facts)if(!f.down&&f.key!=='money')out.set(f.key,f.label);
  const rank=(k:string)=>{const i=UPS.indexOf(k);return i<0?UPS.length:i};
  const keys=[...out.keys()].filter(k=>cat>=0||MAIN.includes(k)).sort((a,b)=>rank(a)-rank(b)).slice(0,MAX_UPS);
  return keys.length>1?keys.map(key=>({key,label:out.get(key)!})):[];
}

export function WeekdaySwap({at,day,days,list,now,error,pick,cancel,done,all,bar}:{at:PickArea;day:number;days:StripDay[];list:Choice[];/** 지금 고른 활동 */now:string;error:string;pick:(id:string)=>void;cancel:()=>void;done:()=>void;all:()=>void;
  bar:(items:{id:string;name:string;on:boolean;tap:()=>void}[])=>ComponentChildren}){
  const [cat,setCat]=useState(-1),[up,setUp]=useState<string>();
  const shown=sift(list,cat,up),cells:(Choice|null)[]=cat<0&&!up?[...shown,null]:shown,pages=Math.ceil(cells.length/PAGE); // null = 「자세히 고르기」
  const [page,setPage]=useState(()=>Math.max(0,Math.floor(list.findIndex(c=>c.id===now)/PAGE)));
  const touch=useRef<[number,number]|null>(null),box=useRef<HTMLDivElement>(null);
  useEffect(()=>{box.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({preventScroll:true})},[]);
  const turn=(n:number)=>setPage((page+n+pages)%pages),filter=(c:number,u?:string)=>{setCat(c);setUp(u);setPage(0)};
  const cats=[-1,...BLOCK_CATS.keys()].map(c=>({c,n:sift(list,c).length})).filter(x=>x.n),view=cells.slice(page*PAGE,page*PAGE+PAGE),w=at.width(Math.min(PAGE,cells.length));
  const swipe=pages>1?{'data-noswipe':'',onTouchStart:(e:TouchEvent)=>{const t=e.touches[0]!;touch.current=[t.clientX,t.clientY]},onTouchEnd:(e:TouchEvent)=>{const a=touch.current,t=e.changedTouches[0];touch.current=null;if(!a||!t)return;const dx=t.clientX-a[0];if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(t.clientY-a[1])*1.5){e.preventDefault();turn(dx<0?1:-1)}}}:{};
  return <>
    <ol class="gw-days dsw-week" aria-label={T.days} style={{left:at.x+'px',top:at.week+'px',width:at.w-40+'px'}}>{days.map((d,b)=><li key={b} data-day={b} data-act={d.act} data-peak={d.peak?'':undefined}>
      <button type="button" aria-pressed={b===day} disabled={!d.tap} class={d.name.length>5?'is-long':undefined} onClick={d.tap}><b>{BLOCKS[b]!.label}</b><span>{d.name}</span></button></li>)}</ol>
    <div class={'dsw-cats'+(cats.length>5&&at.narrow?' is-tight':'')} role="group" aria-label={W.kinds} style={{left:at.x-8+'px',top:at.cats+'px',width:at.w+16+'px'}}>
      {cats.map(({c,n})=><button key={c} type="button" data-cat={c} aria-pressed={c===cat} onClick={()=>filter(c,up&&upsOf(list,c).some(u=>u.key===up)?up:undefined)}>{c<0?W.every:BLOCK_CATS[c]}<i>{n}</i></button>)}
      {pages>1&&<button type="button" class="dsw-turn" data-day-next aria-label={say(W.turn,{n:page+1,m:pages})} onClick={()=>turn(1)}>{Array.from({length:pages},(_,i)=><i key={i} class={i===page?'is-on':undefined}/>)}<svg aria-hidden="true" viewBox="0 0 14 24" width="9" height="16" fill="none"><path d="M2 2l9 10-9 10"/></svg></button>}</div>
    <div ref={box} class="dsw-cards" role="group" aria-label={say(T.swapDay,{날:BLOCKS[day]!.label})+' '+T.swap} style={{left:at.x+'px',top:at.top+'px',width:at.w+'px',height:at.h+'px'}} {...swipe}>
      {view.map((c,i)=>{const style={left:i*(w+at.gap)+'px',width:w+'px'};
        return c?<Option key={c.id} c={c} w={w} h={at.h} up={up} on={c.id===now} style={style} tap={()=>pick(c.id)}/>
          :<button key="all" type="button" class="dsw-card is-all" data-day-all style={style} onClick={all}><b>{W.detail}</b><span>{W.detailNote}</span></button>})}</div>
    <div class="gw-foot is-week" style={{left:at.x+'px'}}>{bar(upsOf(list,cat).map(u=>({id:u.key,name:u.label,on:u.key===up,tap:()=>filter(cat,u.key===up?undefined:u.key)})))}
      <div class="gw-end">{error&&<p role="alert">{error}</p>}<div class="dsw-end"><button type="button" class="gw-go is-back" data-day-cancel onClick={cancel}><svg aria-hidden="true" viewBox="0 0 12 12" width="11" height="11"><path d="M1 1l10 10M11 1 1 11"/></svg>{T.back}</button>
        <button type="button" class="gw-go is-main" data-day-done onClick={done}>{W.pickThis}</button></div></div></div>
  </>;
}
/** 활동 한 장: 가장 많이 오르는 것(거르는 중이면 그것)을 크게, 드는 것은 선 아래 */
function Option({c,w,h,up,on,style,tap}:{c:Choice;w:number;h:number;up?:string;on:boolean;style:Record<string,string>;tap:()=>void}){
  const ups=c.facts.filter(f=>!f.down).sort((a,b)=>Number(b.key===up)-Number(a.key===up)||Number(a.key==='money')-Number(b.key==='money')||size(b)-size(a)),down=c.facts.filter(f=>f.down),[head,...rest]=ups;
  const rows=rest.length+down.length,top=h-8-24-(head?28:0)-rows*18-(down.length?6:0),rim=RIM[c.cat]!;
  const row=(f:Fact)=><span key={f.key} data-fact={f.key} class={f.down?'dn':undefined}>{f.label}<em>{f.value}</em></span>;
  return <button type="button" class="dsw-card" data-day-act={c.id} aria-pressed={on} aria-label={[c.name,...[...ups,...down].map(f=>f.label+' '+f.value)].join(' ')} style={{...style,'--rim':rim}} onClick={tap}>
    <span class="dsw-art">{c.photo(w,top+30)}<u style={{background:optVeil(TONE[c.cat]!,top,h)}}/></span>
    <span class="dsw-text" style={{top:top+'px'}}><b class={c.name.length>7?'is-long':undefined}>{c.name}</b>{head&&<span class="is-head" data-fact={head.key}>{head.label}<em>{head.value}</em></span>}
      {rest.map(row)}{down.length>0&&<span class="dsw-cost">{down.map(row)}</span>}</span>
    {on&&<i class="dsw-check"><svg aria-hidden="true" viewBox="0 0 12 10" width="11" height="9"><path d="M1.5 5 4.6 8 10.5 1.6"/></svg></i>}</button>;
}
