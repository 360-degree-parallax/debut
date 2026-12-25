// DEC-288 회사 장부: 「손익과 정산」(달마다 오르내리는 막대 · 멤버 정산) · 「살림」(다음 체급 조건). 값 · 계산 · 가는 길은 DEC-239 그대로.
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {fixedPerMonth,tierUpCheck,tierUpConditions,cutOptions,ensureOps} from '../../core/company';
import {companySummary,upkeepPerMonth,type CompanySummary} from '../../core/company-growth';
import {blackPair,GOALS} from '../../core/notebook';
import {supportOpen} from '../../core/hand';
import {PxFace} from '../pixel';
import {man,monthFlow,recentFlow,thisMonth,type ShopId} from './money-view';
import {Days} from './Days';
import {T,fill,img,nameOf} from './common';

const M=T.money;
const short=(v:number)=>man(v)+M.man;
const manWon=(v:number)=>man(v)+M.manWon;
const signed=(v:number)=>(v>0?'+':'')+short(v);
const OFFICE='scene/portrait/ilshin-office-night.webp';
export const canInvite=(s:GameState)=>s.career?.rank==='chief'&&!s.ops?.invested&&!s.ops?.offer;
/** 옛 「외부 투자 유치 제안」 단추와 같은 일: 제안을 띄움(답은 대표 장면에서) */
export const invite=(x:GameState)=>{const ops=ensureOps(x);if(x.career?.rank==='chief'&&!ops.invested&&!ops.offer)ops.offer={kind:'invest'};};

/** 막대 자리: base = 위에서부터 0선의 비율, per = 1원의 높이 비율. 적자가 작으면 0선은 늘 같은 곳(시안). */
export function barScale(months:{net:number}[]){
  const up=Math.max(0,...months.map(m=>m.net)),down=Math.max(0,...months.map(m=>-m.net));
  const fixed=.746;
  if(up&&down/up*fixed<=1-fixed)return {base:fixed,per:fixed/up};
  // 적자뿐이면 0선을 위쪽에 두고 가장 큰 적자가 그림 높이를 다 채우지 않게
  if(!up)return {base:down?.3:fixed,per:.6/(down||1)};
  return {base:up/(up+down),per:1/(up+down)};
}

function Bars({months,sel,pick}:{months:CompanySummary['months'];sel:number|null;pick:(m:number)=>void}){
  const box=useRef<HTMLDivElement>(null);
  // 최근 달부터 보이고, 고른 달이 앞쪽이면 그 달까지 옮김
  useLayoutEffect(()=>{
    const el=box.current!,on=el.querySelector<HTMLElement>('[aria-pressed=true]');
    // 반 잘린 칸이 없게 한 번에 보이는 달 수를 너비에 맞춤(많아야 일곱)
    el.style.setProperty('--cols',String(Math.max(1,Math.min(7,Math.floor(el.clientWidth/60)))));
    el.scrollLeft=el.scrollWidth;
    if(on&&on.offsetLeft<el.scrollLeft)el.scrollLeft=on.offsetLeft;
  },[]);
  const {base,per}=barScale(months);
  return <div class="bk-bars" ref={box} data-books-bars style={{'--base':base} as never}>
    {months.map(m=>{
      const down=m.net<0;
      return <button type="button" key={m.month} class={'bk-bar'+(down?' is-down':'')} data-book-month={m.month} aria-pressed={sel===m.month}
        aria-label={fill(M.month,{n:m.month})+' '+fill(M.monthNet,{n:signed(m.net)})} onClick={()=>pick(m.month)}>
        <span class="bk-plot" style={{'--h':Math.abs(m.net)*per} as never}><i/><b>{signed(m.net)}</b><small>{fill(M.month,{n:m.month})}</small></span>
      </button>;
    })}
  </div>;
}

export function Books({s,month,open,invest,close}:{s:GameState;month:number|null;open:(id:ShopId)=>void;invest:()=>void;close:()=>void}){
  const book=companySummary(s),ops=s.ops??ensureOps({...s} as GameState);
  const [tab,show]=useState<'profit'|'house'>('profit');
  const [days,showDays]=useState(false);
  // 월별 보기로 들어왔으면 그 달, 아니면 가장 최근에 마감한 달
  const [sel,pick]=useState<number|null>(month===null?book.months.at(-1)?.month??null:month+1);
  const picked=book.months.find(m=>m.month===sel);
  const reports=(s.reports??[]).filter(r=>r.closed&&r.sheets?.length);
  const report=sel===null?reports.at(-1):reports.find(r=>r.month===sel);
  const goals=new Set(Object.keys(s.goals??{}));
  const up=tierUpCheck(s,ops,goals,R),conds=tierUpConditions(s,ops,goals,R),bp=blackPair(s);
  const cuts=cutOptions(R).filter(c=>ops.cuts?.[c.cat]!==undefined);
  const line=(label:string,value:string,down=false,key?:string)=><p class="bk-line" key={key??label}><span>{label}</span><b class={down?'is-down':''}>{value}</b></p>;
  const flow=sel===null?recentFlow(s):monthFlow(s,R,sel-1);
  const total=(label:string,value:string,down=false)=><p><span>{label}</span><b class={down?'is-down':''}>{value}</b></p>;
  return <>
  <div class="mn-books" data-money-books data-tab={tab}>
    <i class="bk-back-art" style={{background:img(OFFICE,'50% 50%')}}/>
    <div class="bk-head">
      <button type="button" class="mn-close bk-close" aria-label="돌아가기" onClick={close}>‹</button><h2>{M.books}</h2>
      <div class="bk-tabs" role="tablist">
        {(['profit','house'] as const).map(k=><button type="button" role="tab" key={k} data-books-tab={k} aria-selected={tab===k} onClick={()=>show(k)}>{k==='profit'?M.tabProfit:M.house}</button>)}
      </div>
    </div>
    <div class="mn-days-body bk-body">
      <section class="bk-profit" data-books-profit hidden={tab!=='profit'}>
        <div class="bk-chart">
          {book.months.length?<Bars months={book.months} sel={sel} pick={pick}/>:<p class="bk-none">{M.notClosed}</p>}
          <div class="bk-totals" data-books-totals>
            {picked?<>{total(M.revenue,short(picked.income))}{total(M.spent,short(picked.spend))}</>:book.months.length>0&&<p class="bk-none">{M.notClosed}</p>}
            {total(M.totalNet,signed(book.totals.net),book.totals.net<0)}
          </div>
        </div>
        <div class="bk-side">
          <div class="bk-scroll tr-scroll">
            <h3 data-books-settle>{report&&fill(M.month,{n:report.month})+' '}{M.settle}</h3>
            {report?report.sheets!.map(row=><p class={'bk-pay'+(row.result<0?' is-down':'')} key={row.member}>
              <PxFace id={row.member}/><span>{nameOf(s,row.member)||M.gone}</span><em>{row.result<0?M.carry:M.paid}</em><b>{short(row.result<0?-row.result:row.paid)}</b></p>):<p class="bk-muted">{M.noSettle}</p>}
            {line(M.black,bp.blackMembers?fill(M.blackCount,{n:bp.blackMembers,max:bp.members}):M.blackNone)}
            {book.totals.investment>0&&line(M.investIn,short(book.totals.investment))}
            {book.totals.loan>0&&line(M.loanIn,short(book.totals.loan))}
            {(book.totals.investment>0||book.totals.loan>0)&&<p class="bk-muted">{M.financeNote}</p>}
            {book.comebacks.map(a=><p class="bk-muted" key={a.cycle}>{fill(M.comeback,{n:a.cycle})} · {M.production} {short(a.production)} · {M.revenue} {short(a.revenue)}</p>)}
          </div>
          <button type="button" class="bk-btn bk-days" data-books-days onClick={()=>showDays(true)}>{M.days}</button>
        </div>
      </section>
      <section class="bk-house" data-books-house hidden={tab!=='house'}>
        <div class="bk-tier">
          <span>{M.now}</span><b>{fill(M.company,{name:s.company.tier})}</b><span>{M.plus} {fill(M.months,{n:ops.plus})}</span>
        </div>
        <div class="bk-side tr-scroll">
          {up.to&&<>
            <h3>{fill(M.nextTier,{name:up.to})}</h3>
            <ul class="bk-conds">{conds.map(c=><li key={c.key} data-ok={c.ok}><i aria-hidden="true"/>{GOALS.find(g=>g.id===c.key)?.label??c.key}<span class="bk-sr">{c.ok?' ✓':''}</span></li>)}</ul>
            {!up.missing.length&&<p class="bk-ready">{M.ready}</p>}
          </>}
          {line(M.fixedMonth,manWon(fixedPerMonth(s.company.tier,R,ops.cuts)+upkeepPerMonth(s)))}
          {ops.loan&&line(M.loan,fill(M.loanLeft,{target:manWon(ops.loan.perMonth),n:ops.loan.left}))}
          {cuts.length>0&&line(M.cuts,cuts.map(c=>c.label).join(' · '))}
          <div class="bk-go">
            <button type="button" class="bk-btn" data-books-facility onClick={()=>open('booth')}>{M.toFacility}</button>
            <button type="button" class="bk-btn" data-books-growth onClick={()=>open('company')}>{M.toGrowth}</button>
            {supportOpen(s,R)&&<button type="button" class="bk-btn" data-books-lesson onClick={()=>open('lesson')}>{M.toLesson}</button>}
            {canInvite(s)&&<button type="button" class="bk-btn" data-books-invest onClick={invest}>{M.invest} <em>{short(R.company.finance.invest.amount)}</em></button>}
          </div>
        </div>
      </section>
    </div>
  </div>
  {days&&<Days s={s} f={flow} current={sel===null||sel-1===thisMonth(s,R)} close={()=>showDays(false)}/>}
  </>;
}
