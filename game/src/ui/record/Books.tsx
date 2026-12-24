// DEC-239 회사 장부: 옛 「이번 주 돈」 · 「월별 장부」를 통장으로 합친 것. 달마다 손익 · 멤버 정산 · 살림 · 누르는 곳.
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {fixedPerMonth,tierUpCheck,cutOptions,ensureOps} from '../../core/company';
import {companySummary,upkeepPerMonth} from '../../core/company-growth';
import {blackPair,GOALS} from '../../core/notebook';
import {supportOpen} from '../../core/hand';
import type {ShopId} from './money-view';
import {T,fill,nameOf} from './common';

const M=T.money;
const won=(v:number)=>v.toLocaleString('ko-KR')+M.won;
/** 지난 달 줄은 만원 단위로 짧게 */
const short=(v:number)=>(v/10000).toLocaleString('ko-KR',{maximumFractionDigits:1})+M.man;
const signed=(v:number)=>(v>0?'+':'')+won(v);
export const canInvite=(s:GameState)=>s.career?.rank==='chief'&&!s.ops?.invested&&!s.ops?.offer;
/** 옛 「외부 투자 유치 제안」 단추와 같은 일: 제안을 띄움(답은 대표 장면에서) */
export const invite=(x:GameState)=>{const ops=ensureOps(x);if(x.career?.rank==='chief'&&!ops.invested&&!ops.offer)ops.offer={kind:'invest'};};

export function Books({s,month,open,invest,close}:{s:GameState;month:number|null;open:(id:ShopId)=>void;invest:()=>void;close:()=>void}){
  const book=companySummary(s),ops=s.ops??ensureOps({...s} as GameState);
  // 고른 달(월별 보기)의 정산. 없으면 가장 최근에 끝난 정산
  const reports=(s.reports??[]).filter(r=>r.closed&&r.sheets?.length);
  const report=month===null?reports.at(-1):reports.find(r=>r.month===month+1);
  const picked=month===null?undefined:book.months.find(m=>m.month===month+1);
  const up=tierUpCheck(s,ops,new Set(Object.keys(s.goals??{})),R),bp=blackPair(s);
  const cuts=cutOptions(R).filter(c=>ops.cuts?.[c.cat]!==undefined);
  const line=(label:string,value:string,down=false,key?:string)=><p class="tr-line" key={key??label}><span>{label}</span><b class={down?'is-down':''}>{value}</b></p>;
  return <div class="mn-days mn-books" data-money-books>
    <div class="mn-days-head"><h3>{M.books}{month!==null&&' · '+fill(M.month,{n:month+1})}</h3><button type="button" class="mn-close" onClick={close}>{M.close}</button></div>
    <div class="mn-days-body tr-scroll">
      <section data-books-profit>
        <h4>{M.profit}</h4>
        {month!==null&&(picked?<>{line(M.revenue,won(picked.income))}{line(M.spent,won(picked.spend))}{line(M.net,signed(picked.net),picked.net<0)}</>:<p class="tr-muted">{M.notClosed}</p>)}
        <h4 data-books-settle>{M.settle}{report&&' · '+fill(M.month,{n:report.month})}</h4>
        {report?report.sheets!.map(row=><p class="tr-line" key={row.member}><span>{nameOf(s,row.member)||M.gone}</span>
          <b class={row.result<0?'is-down':''}>{row.result<0?M.carry:M.paid} {won(row.result<0?-row.result:row.paid)}</b></p>):<p class="tr-muted">{M.noSettle}</p>}
        {line(M.black,bp.blackMembers?fill(M.blackCount,{n:bp.blackMembers,max:bp.members}):M.blackNone)}
        {!book.months.length&&month===null&&<p class="tr-muted">{M.notClosed}</p>}
        {[...book.months].reverse().filter(m=>m.month!==picked?.month).map(m=><p class="tr-line" key={m.month}><span>{fill(M.month,{n:m.month})}　{M.revenue} {short(m.income)} · {M.spent} {short(m.spend)}</span><b class={m.net<0?'is-down':''}>{m.net>0?'+':''}{short(m.net)}</b></p>)}
        {line(M.totalNet,signed(book.totals.net),book.totals.net<0)}
        {line(M.investIn,won(book.totals.investment))}
        {line(M.loanIn,won(book.totals.loan))}
        {book.comebacks.map(a=><p class="tr-muted" key={a.cycle}>{fill(M.comeback,{n:a.cycle})} · {M.production} {won(a.production)} · {M.revenue} {won(a.revenue)}</p>)}
        <p class="tr-muted">{M.financeNote}</p>
      </section>
      <section data-books-house>
        <h4>{M.house}</h4>
        {line(M.tier,s.company.tier)}
        {line(M.plus,fill(M.months,{n:ops.plus}))}
        {line(M.fixedMonth,won(fixedPerMonth(s.company.tier,R,ops.cuts)+upkeepPerMonth(s)))}
        {ops.loan&&line(M.loan,fill(M.loanLeft,{target:won(ops.loan.perMonth),n:ops.loan.left}))}
        {cuts.length>0&&line(M.cuts,cuts.map(c=>c.label).join(' · '))}
        {up.to&&<p class="tr-muted">{fill(M.nextTier,{name:up.to})} {up.missing.length?up.missing.map(key=>GOALS.find(g=>g.id===key)?.label??key).join(' · '):M.ready}</p>}
        <div class="mn-go">
          <button type="button" data-books-facility onClick={()=>open('booth')}>{M.toFacility} ›</button>
          <button type="button" data-books-growth onClick={()=>open('company')}>{M.toGrowth} ›</button>
          {supportOpen(s,R)&&<button type="button" data-books-lesson onClick={()=>open('lesson')}>{M.toLesson} ›</button>}
          {canInvite(s)&&<button type="button" data-books-invest onClick={invest}>{M.invest} · {won(R.company.finance.invest.amount)}</button>}
        </div>
      </section>
    </div>
  </div>;
}
