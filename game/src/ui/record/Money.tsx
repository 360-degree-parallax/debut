// DEC-239 회사 통장 첫 화면 「켜지는 방」 + 들어오고 나간 내역 「돈의 흐름」. 자리 = 확정 시안 993×459 좌표. 숫자 규칙은 그대로.
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {cashFlow} from '../../core/cash-flow';
import {firstMonth,man,monthFlow,recentFlow,shopCards,thisMonth,type Flow,type FlowLine,type ShopCard,type ShopId} from './money-view';
import {T,at,fill,img} from './common';
import {Books} from './Books';
import {Days} from './Days';
import {companySummary} from '../../core/company-growth';
import './money.css';

const M=T.money;
const won=(v:number)=>v.toLocaleString('ko-KR')+M.won;
const signedMan=(v:number)=>(v<0?'−':v>0?'+':'')+man(Math.abs(v))+M.man;
const BG='scene/portrait/ilshin-office-night.webp';

function Head({back,title,children}:{back:()=>void;title:string;children?:preact.ComponentChildren}){
  return <>
    <div class="mn-head">
      <button type="button" class="tr-back" aria-label="돌아가기" onClick={back}>‹</button><h2>{title}</h2>
    </div>
    {children}
  </>;
}
/** 이번 주에 나갈 고정비. 예정 지출이 잔고를 넘으면 모자란 돈 */
function Fixed({s}:{s:GameState}){
  const f=cashFlow(s,R);
  return <p class="mn-fixed" data-money-fixed style={at(72,398)}>{f.remaining<0
    ?<b class="is-down">{fill(M.lack,{n:man(-f.remaining)})}</b>
    :<>{M.fixedWeek} <b class="is-down">−{man(f.fixed)}{M.manWon}</b></>}</p>;
}

function Card({c,x,w,open}:{c:ShopCard;x:number;w:number;open:(id:ShopId)=>void}){
  const company=c.id==='company',buy=c.state==='open'&&!company;
  const art=img(c.art,c.pos);
  const body=<>
    <i class="mn-gray" style={{background:art}}/>
    <i class={'mn-color'+(c.state==='short'?' is-line':'')} style={{height:`max(10px,${c.ratio*100}%)`}}><i style={{background:art}}/></i>
    <i class="mn-scrim"/>
    <b class={'mn-name'+(buy?' is-up':'')}>{c.name}</b>
    <span class={'mn-price'+(buy?' is-up':'')+(c.state==='open'||c.state==='owned'?' is-mint':'')}>
      {c.state==='owned'?M.owned:man(c.price)+M.man}{company&&<small>{M.balanceCond}</small>}</span>
    {c.state==='short'&&<span class="mn-more">{fill(M.more,{n:man(c.short)})}</span>}
    {company&&c.state==='met'&&<span class="mn-more">{M.toGrowth} ›</span>}
  </>;
  const cls='mn-card'+(c.main?' is-main':''),style=at(x,136,w,242);
  return company
    ?<button type="button" class={cls} style={style} data-shop={c.id} data-state={c.state} onClick={()=>open(c.id)}>{body}</button>
    :<div class={cls} style={style} data-shop={c.id} data-state={c.state}>{body}
      {buy&&<button type="button" class="mn-open" aria-label={fill(M.openAria,{name:c.name})} onClick={()=>open(c.id)}>{M.open}</button>}
    </div>;
}

export function Money({s,back,open,flow,invest}:{s:GameState;back:()=>void;open:(id:ShopId)=>void;flow:()=>void;invest:()=>void}){
  const [books,show]=useState(false);
  const cards=shopCards(s,R),n=cards.length,w=(849-14*(n-1))/n;
  const recent=recentFlow(s);
  return <div class="tr-page tr-money mn" data-tr="money">
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c24d8,#1a1240c0 50%,#120c24f4),${img(BG,'50% 40%')}`}}/>
    <div class="mn-stage">
      <Head back={back} title={M.title}>
        <span class="mn-period" style={at(560,28,361)}>{M.recent}</span>
      </Head>
      <p class="tr-balance mn-balance" style={at(72,64)} aria-label={M.balance+' '+won(s.company.balance)}><b>{man(s.company.balance)}</b><small>{M.manWon}</small></p>
      <p class="mn-sum" style={at(420,70,501)}>
        <span>{M.income} <b class="is-up">{signedMan(recent.income)}</b></span>
        <span>{M.spent} <b class="is-down">{signedMan(-recent.spent)}</b></span>
      </p>
      {cards.map((c,i)=><Card key={c.id} c={c} x={72+i*(w+14)} w={w} open={open}/>)}
      <Fixed s={s}/>
      <button type="button" class="mn-link is-mid" data-money-books-open style={at(420,387,154)} onClick={()=>show(true)}>{M.books} ›</button>
      <button type="button" class="mn-link" data-money-flow style={at(621,387,300)} onClick={flow}>{M.flow} ›</button>
    </div>
    {books&&<Books s={s} month={null} open={open} invest={invest} close={()=>show(false)}/>}
  </div>;
}

// ── 돈의 흐름 ─────────────────────────────────────
interface Band{d:string;fill:string;x:number;y:number;line:FlowLine;side:'in'|'out'}
/** 시안 w36 flow: 굵기 = 금액, 줄 사이는 글이 겹치지 않게 최소 56 */
export function bands(ins:FlowLine[],outs:FlowLine[]):Band[]{
  const sum=(l:FlowLine[])=>l.reduce((n,x)=>n+x.value,0);
  const H=250,most=Math.max(sum(ins),sum(outs),1);
  const layout=(list:FlowLine[],xa:number,xb:number,side:'in'|'out')=>{
    let k=(H-14*3)/most;
    const pitch=(v:number)=>Math.max(Math.max(4,v*k)+14,56);
    while(list.reduce((n,x)=>n+pitch(x.value),0)>300&&k>1e-12)k*=.92;
    const hh=sum(list)*k,total=list.reduce((n,x)=>n+pitch(x.value),0)-14;
    let yy=92+(H-total)/2,yc=92+(H-hh)/2;
    return list.map((line):Band=>{
      const t=Math.max(4,line.value*k),row=pitch(line.value)-14,y=yy+(row-t)/2,m=(xa+xb)/2,f=(v:number)=>v.toFixed(1);
      const d=`M${xa} ${f(y)}C${m} ${f(y)} ${m} ${f(yc)} ${xb} ${f(yc)}V${f(yc+t)}C${m} ${f(yc+t)} ${m} ${f(y+t)} ${xa} ${f(y+t)}Z`;
      const band={d,fill:side==='in'?'url(#mn-in)':'url(#mn-out)',x:xa,y:y+t/2,line,side};
      yy+=row+14;yc+=t;
      return band;
    });
  };
  // 오른쪽은 가운데에서 나가는 모양이라 위아래 순서를 그대로 두고 양 끝만 바꿈
  return [...layout(ins,236,426,'in'),...layout(outs,756,566,'out')];
}

export type FlowPick={mode:'recent'|'month';month?:number};
export function MoneyFlow({s,back,pick,move,open,invest}:{s:GameState;back:()=>void;pick:FlowPick;move:(p:FlowPick)=>void;open:(id:ShopId)=>void;invest:()=>void}){
  const [books,showBooks]=useState(false);
  const last=thisMonth(s,R),first=firstMonth(s,R),now=Math.max(first,Math.min(last,pick.month??last));
  const monthly=pick.mode==='month';
  const [days,show]=useState(false);
  const f=monthly?monthFlow(s,R,now):recentFlow(s),current=!monthly||now===last,cash=cashFlow(s,R);
  const list=bands(f.ins,f.outs),empty=!list.length;
  const big=man(f.end);
  const closed=companySummary(s).months.find(m=>m.month===now+1);
  return <div class="tr-page mn mn-flow" data-tr="flow">
    <i class="tr-backdrop" style={{background:`radial-gradient(ellipse at 50% 48%,#120c24a8,#120c24ee 75%),${img(BG,'50% 40%')}`}}/>
    <div class="mn-stage">
      <Head back={back} title={M.title}>
        <div class="mn-views" role="group" aria-label={M.views}>
          {(['recent','month'] as const).map(mode=><button type="button" key={mode} data-view={mode} aria-pressed={pick.mode===mode} onClick={()=>move({mode})}><span>{mode==='recent'?M.recent:M.monthly}</span></button>)}
        </div>
        {monthly?<div class="mn-months">
          <button type="button" data-month-prev aria-label={M.prevMonth} disabled={now<=first} onClick={()=>move({mode:'month',month:now-1})}>‹</button>
          <b>{fill(M.month,{n:now+1})}{f.since!==null&&<small>{fill(M.since,{n:f.since})}</small>}</b>
          <button type="button" data-month-next aria-label={M.nextMonth} disabled={now>=last} onClick={()=>move({mode:'month',month:now+1})}>›</button>
        </div>:f.since!==null&&<span class="mn-period" style={at(621,28,300)}>{fill(M.since,{n:f.since})}</span>}
      </Head>
      <svg class="mn-bands" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="mn-in"><stop stop-color="#bafffc" stop-opacity=".75"/><stop offset="1" stop-color="#9a5cf0"/></linearGradient>
          <linearGradient id="mn-out"><stop stop-color="#9a5cf0"/><stop offset="1" stop-color="#ffb3b3" stop-opacity=".75"/></linearGradient>
        </defs>
        {list.map((b,i)=><path key={i} d={b.d} fill={b.fill}/>)}
        {empty&&current&&<path class="mn-plan" d="M566 217H756"/>}
      </svg>
      {list.map((b,i)=><p key={i} class={'mn-flow-line is-'+b.side} data-flow={b.side} style={{...at(b.side==='in'?52:768,b.y,b.side==='in'?170:180)}}>
        <span>{b.line.label}</span><b class={b.side==='in'?'is-up':'is-down'}>{(b.side==='in'?'+':'−')+man(b.line.value)+M.man}</b></p>)}
      {empty&&current&&<p class="mn-flow-line is-out" style={at(768,217,180)}><span>{M.fixedPlan}</span><b class="is-down">−{man(cash.fixed)}{M.man}</b></p>}
      {empty&&!current&&<p class="mn-nothing" style={at(296,330,401)}>{M.none}</p>}
      <div class="mn-now" style={at(410,116,172,198)}>
        <span>{current?M.balanceNow:M.monthEnd}</span><b style={{'--n':Math.max(5,big.length)} as never}>{big}</b><small>{M.manWon}</small>
      </div>
      {monthly&&closed&&<p class="mn-net" data-month-net style={at(410,320,172)}>{fill(M.monthNet,{n:signedMan(closed.net)})}</p>}
      <Fixed s={s}/>
      <button type="button" class="mn-link is-mid" data-money-books-open style={at(420,389,154)} onClick={()=>showBooks(true)}>{M.books} ›</button>
      <button type="button" class="mn-link" data-money-dated style={at(621,389,300)} onClick={()=>show(true)}>{M.days} ›</button>
    </div>
    {days&&<Days s={s} f={f} current={current} close={()=>show(false)}/>}
    {books&&<Books s={s} month={monthly?now:null} open={open} invest={invest} close={()=>showBooks(false)}/>}
  </div>;
}
