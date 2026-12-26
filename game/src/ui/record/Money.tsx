// DEC-376 회사 통장 「돈의 흐름」 한 장. 자리 = 확정 시안 993×459 좌표. 숫자 계산은 그대로.
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {bankView,flowShape,man,type Bar,type Row} from './money-view';
import {T,at,fill,img,nameOf} from './common';
import {Days} from './Days';
import {portraitUrl} from '../Face';
import './bank-flow.css';

const M=T.money;
const sign=(v:number)=>v<0?'−':v>0?'+':'';
const signed=(v:number)=>sign(v)+man(Math.abs(v))+M.man;
const BG='scene/portrait/ilshin-office-night.webp';
/** 첫 팀 네 명의 새 화풍 큰 얼굴. 그 밖의 사람은 그림 없이 이름만 */
const Face=({id,dim}:{id:string;dim?:boolean})=>['T01','T02','T03','T20'].includes(id)
  ?<img class={dim?'is-dim':''} src={portraitUrl(`art/link-team/${id}.webp`)} alt=""/>:null;
/** 화면 검사용 ?freeze에서는 줄기가 바로 다 보임 */
const FROZEN=import.meta.env.MODE!=='release'&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('freeze');

function band(xa:number,ya:number,ta:number,xb:number,yb:number,tb:number){
  const m=(xa+xb)/2,f=(v:number)=>v.toFixed(1);
  return `M${xa} ${f(ya)}C${m} ${f(ya)} ${m} ${f(yb)} ${xb} ${f(yb)}V${f(yb+tb)}C${m} ${f(yb+tb)} ${m} ${f(ya+ta)} ${xa} ${f(ya+ta)}Z`;
}
const FILL={prev:'url(#bf-prev)',in:'url(#bf-in)',lack:'url(#bf-lack)',debt:'url(#bf-out)',out:'url(#bf-out)',left:'url(#bf-left)'};
const BAR={prev:'#b694ff',in:'#bafffc',lack:'#ffb3b3',debt:'#ffb3b3',out:'#ffb3b3',left:'#fff'};

function Bars({bars,pick}:{bars:Bar[];pick:(m:number)=>void}){
  const up=Math.max(0,...bars.map(b=>b.value)),down=Math.max(0,...bars.map(b=>-b.value));
  const per=52/(up+down||1),base=(up+down?up*per:52)+18;
  return <div class="bf-bars" style={at(959-62*bars.length,352,62*bars.length,96)} data-money-bars>
    {bars.map(b=>{
      const h=b.value?Math.max(3,Math.abs(b.value)*per):2,neg=b.value<0;
      const y=(v:number)=>`calc(var(--y) * ${v})`;
      const body=<>
        <i class={neg?'is-down':''} style={{top:y(neg?base+1:base-h),height:y(h)}}/>
        <b style={{top:neg?`calc(${y(base+h)} + 1px)`:`calc(${y(base-h)} - 18px)`}}>{sign(b.value)}{man(Math.abs(b.value))}</b>
        <small style={{top:neg?`calc(${y(base)} - 18px)`:`calc(${y(base)} + 2px)`}}>{b.label}</small>
        <u style={{top:y(base)}}/>
      </>;
      return b.month===null
        ?<span class={'bf-bar'+(b.on?' is-on':'')} key={b.key}>{body}</span>
        :<button type="button" class={'bf-bar'+(b.on?' is-on':'')} key={b.key} data-book-month={b.month+1} aria-pressed={b.on}
          aria-label={fill(M.month,{n:b.month+1})+' '+fill(M.monthNet,{n:signed(b.value)})} onClick={()=>pick(b.month!)}>{body}</button>;
    })}
  </div>;
}

export function Money({s,back,growth,concert,invest}:{s:GameState;back:()=>void;growth:()=>void;concert:()=>void;invest:()=>void}){
  const [pick,move]=useState<number|null>(null);
  const [days,show]=useState(false);
  const v=bankView(s,R,pick),{flow:f,goal,current,month}=v;
  const shape=flowShape(v.sources,v.sinks),P=shape.pillar;
  const art=shape.left.some(r=>r.art),left=shape.right.find(r=>r.kind==='left');
  const big=man(f.end);
  // 남은 돈 글: 넓은 줄기 가운데. 나간 돈 줄이 아래까지 차면(적자 달 등) 오른쪽 위로 비켜 둠
  const lastOut=shape.right.filter(r=>r.kind!=='left').at(-1);
  const leftY=Math.max(left?left.y+left.h/2:270,lastOut?lastOut.y+lastOut.h/2+50:0);
  const aside=leftY>308;
  const lack=v.week.remaining<0;
  const labelRow=(r:Row)=>{
    const one=r.slot<40,mid=r.top+r.slot/2,income=r.kind==='in';
    return <p class={'bf-in'+(one?' is-one':'')+(art?'':' is-end')+(r.kind==='lack'?' is-down':'')} data-flow="in" key={'l'+r.kind+r.label}
      style={art?at(30,mid,140):at(20,mid,146)}>
      <span>{r.label}</span> <b>{income?'+':''}{man(r.value)}{M.man}</b></p>;
  };
  return <div class={'tr-page tr-money bf'+(FROZEN?' is-frozen':'')} data-tr="money">
    <i class="tr-backdrop bf-back"/>
    <div class="bf-stage">
      {/* 달을 바꾸면 줄기와 그림이 다시 한 번 흐름 */}
      <div class="bf-flow" key={month}>
        {goal&&<i class="bf-goal-art" style={{...at(600,40,393,300),background:img(goal.art,goal.pos)}}/>}
        {shape.left.map(r=>r.art&&<i class="bf-art" key={r.label} data-art={r.art.card}
          style={{...at(96,r.top,220,r.slot),background:img(`activity-cards/${r.art.card}.webp`,r.art.pos)}}/>)}
        <svg class="bf-bands" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="bf-in"><stop stop-color="#bafffc" stop-opacity="0"/><stop offset=".4" stop-color="#9fd6ff" stop-opacity=".5"/><stop offset="1" stop-color="#8a55f2" stop-opacity=".9"/></linearGradient>
            <linearGradient id="bf-prev"><stop stop-color="#8a55f2" stop-opacity=".25"/><stop offset="1" stop-color="#8a55f2" stop-opacity=".9"/></linearGradient>
            <linearGradient id="bf-lack"><stop stop-color="#ffb3b3" stop-opacity=".6"/><stop offset="1" stop-color="#8a55f2" stop-opacity=".9"/></linearGradient>
            <linearGradient id="bf-out"><stop stop-color="#8a55f2" stop-opacity=".9"/><stop offset="1" stop-color="#ffb3b3" stop-opacity=".7"/></linearGradient>
            <linearGradient id="bf-left"><stop stop-color="#8a55f2" stop-opacity=".9"/><stop offset=".55" stop-color="#c3a4ff" stop-opacity=".75"/><stop offset="1" stop-color="#e6dbff" stop-opacity="0"/></linearGradient>
          </defs>
          {shape.left.map(r=>{
            const x=r.art?262:178;
            return <g key={r.kind+r.label}><path d={band(x,r.y,r.h,430,r.c,r.t)} fill={FILL[r.kind]}/>
              {!r.art&&<rect x={174} y={r.y} width={4} height={r.h} rx={2} fill={BAR[r.kind]}/>}</g>;
          })}
          {shape.right.map(r=><g key={r.kind+r.label}>
            <path d={band(436,r.c,r.t,r.kind==='left'?800:628,r.y,r.kind==='left'?r.t:r.h)} fill={FILL[r.kind]}/>
            {r.kind!=='left'&&<rect x={628} y={r.y} width={4} height={r.h} rx={2} fill={BAR[r.kind]}/>}
          </g>)}
          {P.h>0&&<rect x={430} y={P.y} width={6} height={P.h} fill="#e6dbff"/>}
        </svg>
      </div>

      <div class="bf-head">
        <button type="button" class="tr-back" aria-label="돌아가기" onClick={back}>‹</button><h2>{M.title}</h2>
      </div>
      {(v.loan||v.cuts.length>0)&&<p class="bf-notes" data-money-notes style={at(196,14,330)}>
        {v.loan&&<span data-money-loan>{M.loan} · {fill(M.loanLeft,{target:man(v.loan.perMonth)+M.manWon,n:v.loan.left})}</span>}
        {v.cuts.length>0&&<span data-money-cuts>{M.cuts} · {v.cuts.join(', ')}</span>}
      </p>}
      <div class="bf-tools">
        {v.invest&&<button type="button" class="bf-text" data-money-invest onClick={invest}>{M.invest}</button>}
        {v.concert&&<button type="button" class="bf-text" data-money-concert onClick={concert}>{M.concert}</button>}
        <button type="button" class="bf-text" data-money-dated onClick={()=>show(true)}>{M.days}</button>
        <div class="bf-months">
          <button type="button" data-month-prev aria-label={M.prevMonth} disabled={month<=v.first} onClick={()=>move(month-1)}>‹</button>
          <b>{fill(M.month,{n:month+1})}{f.since!==null&&<small>{fill(M.since,{n:f.since})}</small>}</b>
          <button type="button" data-month-next aria-label={M.nextMonth} disabled={month>=v.last} onClick={()=>move(month+1)}>›</button>
        </div>
      </div>

      {shape.left.map(labelRow)}
      {shape.right.filter(r=>r.kind!=='left').map(r=><p class="bf-out" data-flow="out" key={r.kind+r.label} style={at(642,r.y+r.h/2,200)}>
        {r.label} <b>−{man(r.value)}{M.man}</b></p>)}
      {!v.sources.length&&!v.sinks.length&&<p class="bf-none" style={at(232,190,400)}>{M.none}</p>}
      {P.h>0&&<button type="button" class="bf-pillar" data-money-pillar aria-label={M.days} onClick={()=>show(true)}
        style={at(408,Math.min(P.y,190),50,Math.max(P.h,120))}/>}

      <p class={'bf-left'+(f.end<0?' is-down':'')+(aside?' is-aside':'')} style={aside?at(793,150,166):at(642,leftY)} data-money-left>
        <span>{current?M.left:M.monthEnd}</span><b class="tr-balance"><em class={big.length>6?'is-long':''}>{big}</em>{M.manWon}</b></p>

      {goal&&goal.id!=='top'&&<button type="button" class="bf-goal" data-shop={goal.id} data-state={goal.price===null?'none':goal.short?'short':'open'} onClick={growth}
        style={at(810,236,149,104)}>
        <span>{goal.name}{goal.price!==null&&' '+man(goal.price)+M.man}</span>
        {goal.price!==null&&<>
          <b class={goal.short?'':'is-up'}>{goal.short?fill(M.more,{n:man(goal.short)+M.man}):M.canBuy}</b>
          <i class={goal.short?'':'is-up'}><i style={{width:goal.ratio*100+'%'}}/></i>
        </>}
      </button>}

      <i class="bf-rule" style={at(34,344,925)}/>
      <div class="bf-stats" data-money-stats style={at(34,354)}>
        <p data-month-net><span>{current?M.netNow:M.netPast}</span><b class={v.net<0?'is-down':'is-up'}>{signed(v.net)}</b>
          {v.prevNet!==null&&<small>{fill(M.vsPrev,{n:signed(v.net-v.prevNet)})}</small>}</p>
        {current&&<>
          <p data-money-fixed><span>{M.fixedWeek}</span>{lack
            ?<b class="is-down">{fill(M.lackShort,{n:man(-v.week.remaining)})}</b>
            :<b class="is-down">−{man(v.week.fixed)}{M.man}</b>}</p>
          {v.runway!==null&&<p data-money-runway><span>{M.runway}</span><b>{fill(M.weeks,{n:v.runway})}</b></p>}
          {v.company&&v.company.need!==null&&<p data-money-company><span>{fill(M.until,{name:v.company.name})}</span>
            <b>{v.company.need>s.company.balance?man(v.company.need-s.company.balance)+M.man:M.met}</b></p>}
        </>}
      </div>
      <div class="bf-faces" data-money-settle style={at(34,412)}>
        {v.settle.length?<>
          <span>{M.settle}</span>
          {v.settle.map(x=><p key={x.member} class={x.value<0?'is-down':x.value>0?'is-up':''}>
            <Face id={x.member}/>
            <span>{nameOf(s,x.member)||M.gone}<b>{signed(x.value)||'0'+M.man}</b></span></p>)}
        </>:<>
          {s.members.map(m=><Face key={m.id} id={m.id} dim/>)}
          <span>{v.debuted?M.noSettle:M.settleLater}</span>
        </>}
      </div>
      <Bars bars={v.bars} pick={move}/>
    </div>
    {days&&<Days s={s} f={f} current={current} close={()=>show(false)}/>}
  </div>;
}
