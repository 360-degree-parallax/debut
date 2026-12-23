import {useState} from 'preact/hooks';
import {R} from '../game';
import type {DeskProps} from './OfficeDesk';
import rules from '../../config/rules.json';
import {showGoods,stageShares,ownedSongs,missingFor,settleConcert,isFlop,type ConcertResult,type ConcertPlan,type PriceId,type SetlistItem} from '../core/concert';
import {reserveShow,rescueShow,showDates,recordMinutes} from '../core/shows';
import {eligibleProducts,ownsCostume} from '../core/costumes';
import products from '../../data/costume-products.json';
import {won} from '../core/ledger';
import type {GameState} from '../core/model';
import {portraitUrl} from './Face';
import {standArt} from './new-art';
const halls=['새벽홀','온빛홀','한강 아레나','V 돔','월드투어'];
const gates:Record<string,string>={debut:'데뷔',fandom:'팬덤 성장',gate:'인지도 상승',nominee:'1위 후보',win:'첫 1위',company:'회사 성장',success:'아레나 공연 성공',overseas:'해외 활동',delay:'이전 공연 후 재정비'};
const prices={cheap:'할인가',normal:'일반가',high:'프리미엄'};
const concert=(p:ConcertPlan|ConcertResult)=>p.kind==='concert'?'콘서트':'팬미팅';
function song(s:GameState,id:string){
  const day=Number(id.split(':')[1]);
  return id.startsWith('debut:')?'데뷔곡':s.albumShelf?.find(a=>a.day===day&&a.kind!=='member')?.name??'DAY '+(day+1)+' 타이틀곡';
}
function Seats({ratio}:{ratio:number}){
  return <div class="od-seats" aria-hidden="true"><b>STAGE</b>
    {Array.from({length:8},(_,row)=><div>{Array.from({length:18},(_,col)=>{
      const i=row*18+col;
      return <i class={i<Math.round(ratio*144)?'lit':''} style={{animationDelay:i*7+'ms'}}/>
    })}</div>)}</div>
}
export function Ticket({s,r}:{s:GameState;r:ConcertResult}){
  return <article class="od-ticket"><small>DAY {r.day+1}　/　{halls[r.tier-1]}</small>
    <strong>{s.group.name} · {concert(r)} {r.cancelled?'취소':''}</strong>
    {!r.cancelled&&<span>{r.seatsSold.toLocaleString()} / {r.seats.toLocaleString()}석 · 팬덤 {r.fandom>0?'+':''}{r.fandom}</span>}
    {r.goods&&<span>한정 굿즈 {r.goods.sold}/{r.goods.quantity}개 · 매출 {won(r.goods.revenue)} · 제작비 {won(r.goods.cost)}</span>}
    <span>매출 {won(r.revenue)} · 비용 {won(r.cost.total)}</span>
    <span>멤버 정산 {won(r.memberPool)} · 회사 손익 {won(r.companyNet,true)}</span>
    <details><summary>비용과 멤버별 정산</summary>
      <p>대관 {won(r.cost.rent)} · 제작 {won(r.cost.production)} · 인건비 {won(r.cost.labor)} · 의상 {won(r.cost.costume)}</p>
      {s.members.map(m=><span>{m.name} {won(r.memberShares[m.id]??0)}　</span>)}
      {r.program?.map(t=><p>{song(s,t.song)} · {s.members.filter(m=>t.members.includes(m.id)).map(m=>m.name).join(' / ')}</p>)}
    </details>
  </article>
}
export function ShowRecap({s,run,r}:DeskProps&{r:ConcertResult}){
  const [page,set]=useState(0);
  const acts=r.cancelled?[]:[...(r.program??[]),...(r.encore?r.program?.filter(t=>t.song===r.encore)??[]:[])];
  const act=acts[page];
  return <section class="od od-show">
    {act?<><div class="od-live" key={page}><small>{halls[r.tier-1]}　/　{page===0?'OPENING':page===acts.length-1&&r.encore?'ENCORE':'LIVE'}</small>
      <h2>{song(s,act.song)}</h2>
      <div>{s.members.filter(m=>act.members.includes(m.id)).map(m=><img class="od-bust" key={m.id} src={portraitUrl(standArt(m.id))} alt={m.name}/>)}</div>
      <Seats ratio={r.sell}/></div>
      <button class="od-go" onClick={()=>set(page+1)}>{page===acts.length-1?'결산 보기':'다음 무대'}</button>
      <button onClick={()=>set(acts.length)}>전체 결산</button></>:<>
      <Ticket s={s} r={r}/><button class="od-go" onClick={()=>run(x=>{
        const h=x.concert?.history.find(a=>a.day===r.day&&a.tier===r.tier&&a.kind===r.kind);
        if(h)h.viewed=true;
      })}>닫기</button></>}
  </section>
}
export function ShowDesk({s,run}:DeskProps){
  const [tier,venue]=useState(1),[kind,format]=useState<ConcertPlan['kind']>('concert'),[price,rate]=useState<PriceId>('normal');
  const [date,move]=useState(0),[list,edit]=useState<SetlistItem[]>([]),[encore,end]=useState(''),[costume,dress]=useState('');
  const [msg,tell]=useState(''),[drag,hold]=useState(-1);
  const pending=s.concert?.plan;
  const def=R.concert.tiers[tier-1]!;
  const missing=missingFor(s,R,tier);
  const dates=missing.length?[]:showDates(s,R,tier);
  const songs=ownedSongs(s);
  const wear=eligibleProducts(products.products).filter(x=>ownsCostume(s,x.id));
  const plan:ConcertPlan={kind,price,tier,day:dates[date]??dates[0]??0,setlist:list,encore:encore||undefined,costume:costume||undefined};
  const result=settleConcert(s,R,pending??plan);
  const offer=pending&&result.sell>=R.concert.result.high.min?showGoods(s,R,pending):null;
  const tired=pending?.setlist.find(t=>t.song===pending.encore)?.members.filter(id=>s.members.some(m=>m.id===id&&m.state.stamina<R.studio.lowStamina));
  const ratio=stageShares(s,plan);
  const reorder=(from:number,to:number)=>{
    if(from<0||from>=list.length||to<0||to>=list.length)return;
    const a=list.slice();a.splice(to,0,...a.splice(from,1));edit(a);hold(-1);
  };
  const problem=missing.length?missing.map(x=>gates[x]).join(' · ')+' 필요':!dates.length?'졸업 전 가능한 평일이 없어요.':!songs.length?'첫 곡 공개 후 편성할 수 있어요.':!list.length?'공연할 곡을 추가해 주세요.':list.some(t=>!t.members.length)?'각 곡의 출연자를 골라주세요.':'';
  const full=def.revenue*(kind==='fanmeet'?R.concert.fanmeet.revenue:1)*R.concert.price[price].revenue;
  const min=Math.ceil(result.cost.total*def.seats/full);
  const last=s.concert?.history.at(-1);
  return <details class="od od-program"><summary>공연 기획　{pending?'DAY '+(pending.day+1)+' · 예매 현황':'팬미팅 · 콘서트'}</summary>
    {pending?<div class="od-grid"><article><b>{halls[pending.tier-1]} · {concert(pending)}</b>
      <Seats ratio={result.sell}/><strong>{result.seatsSold===result.seats?'매진 · ':''}{result.seatsSold.toLocaleString()} / {result.seats.toLocaleString()}석</strong>
      <span>남은 녹음 {pending.recording??0}분{pending.rescue==='invite'?' · 초대 '+(Math.round(result.seats*result.sell)-result.seatsSold)+'석':''}</span>
      <span>예상 회사 손익 {won(result.companyNet,true)}</span></article>
      <article><b>DAY {pending.day+1} · 공연 후 자동 결산</b>
        {pending.setlist.map(t=><span>{song(s,t.song)}</span>)}
        {pending.encore&&<span>앙코르 · {song(s,pending.encore)}</span>}
        {pending.encore&&<><span>앙코르 출연 체력 −{rules.showOperations.value.encoreStamina}</span>
        {!!tired?.length&&<b>{s.members.filter(m=>tired.includes(m.id)).map(m=>m.name).join(' · ')} 체력 낮음</b>}
        <button onClick={()=>run(x=>{if(x.concert?.plan)delete x.concert.plan.encore})}>앙코르 제외</button></>}
        {offer&&<button disabled={!!pending.goods} onClick={()=>run(x=>{if(x.concert?.plan===pending)pending.goods=true})}>
          한정 굿즈 {offer.quantity}개 · {won(offer.cost)} {pending.goods?'제작 예약됨':'제작하기'}</button>}
        {isFlop(s,R,pending)&&!pending.rescue&&<>
          <p>예매가 저조해요. 그대로 진행하거나 한 번만 대책을 선택할 수 있어요.</p>
          {(['discount','invite','cancel'] as const).map(k=><button onClick={()=>{if(confirm('선택한 대책을 적용할까요? 변경할 수 없어요.'))run(x=>rescueShow(x,R,k))}}>
            {{discount:'할인',invite:'초대권',cancel:'공연 취소'}[k]} · {won(settleConcert(s,R,{...pending,rescue:k}).companyNet,true)}</button>)}</>}
      </article></div>:<>
    <div class="od-grid">
      <article><b>01　공연장</b>
        {R.concert.tiers.map((t,i)=><button aria-pressed={tier===i+1} onClick={()=>{venue(i+1);move(0);if(i+1>R.concert.fanmeet.maxTier)format('concert')}}>
          {halls[i]} · {t.seats?t.seats.toLocaleString()+'석':'도시별'} {missingFor(s,R,i+1).length?'잠김':''}</button>)}
      </article>
      <article><b>02　{halls[tier-1]} · 준비 {def.prepWeeks}주</b><Seats ratio={0}/>
        <div class="od-row">{(['fanmeet','concert'] as const).map(k=><button disabled={k==='fanmeet'&&tier>R.concert.fanmeet.maxTier} aria-pressed={kind===k} onClick={()=>format(k)}>{k==='fanmeet'?'팬미팅':'콘서트'}</button>)}</div>
        {!!dates.length&&<select aria-label="공연일" value={plan.day} onChange={e=>move(e.currentTarget.selectedIndex)}>{dates.map(d=><option value={d}>DAY {d+1} · D−{d-s.day}</option>)}</select>}
      </article>
      <article><b>03　예산</b><select aria-label="티켓 가격" value={price} onChange={e=>rate(e.currentTarget.value as PriceId)}>{Object.entries(prices).map(([k,v])=><option value={k}>{v}</option>)}</select>
        <span>잔고 {won(s.company.balance)}</span><span>준비 비용 {won(result.cost.total)}</span>
        {!!def.seats&&<strong>손익분기 {min.toLocaleString()}석</strong>}<span>멤버 체력 {result.stamina} · 녹음 {recordMinutes(s,list.length)}분</span>
        {s.company.balance<result.cost.total&&<b>잔고보다 준비 비용이 커요.</b>}
      </article>
    </div>
    {last?.program&&last.seatsSold===last.seats&&last.seats>0&&!list.length&&<button onClick={()=>{
      venue(last.tier);move(0);format(last.kind);rate(last.price);edit(last.program!.map(t=>({...t,members:[...t.members]})));end(last.encore??'')
    }}>매진 공연으로 추가 회차 기획</button>}
    {!missing.length&&<article><b>04　세트리스트 · 출연 멤버</b>
      <div class="od-row">{songs.map(t=><button disabled={list.some(a=>a.song===t.id)} onClick={()=>edit([...list,{song:t.id,members:s.members.map(m=>m.id)}])}>＋ {song(s,t.id)}</button>)}</div>
      {list.map((t,i)=><div class="od-row" key={t.song} draggable onDragStart={()=>hold(i)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();reorder(drag,i)}}>
        <b>{i+1} · {song(s,t.song)}</b>
        {s.members.map(m=><button aria-pressed={t.members.includes(m.id)} onClick={()=>edit(list.map(a=>a!==t?a:{...a,members:a.members.includes(m.id)?a.members.filter(id=>id!==m.id):[...a.members,m.id]}))}>{m.name}</button>)}
        <button aria-label="위로" disabled={!i} onClick={()=>reorder(i,i-1)}>↑</button>
        <button aria-label="아래로" disabled={i===list.length-1} onClick={()=>reorder(i,i+1)}>↓</button>
        <button aria-pressed={encore===t.song} onClick={()=>end(encore===t.song?'':t.song)}>앙코르</button>
        <button onClick={()=>{edit(list.filter(a=>a!==t));if(encore===t.song)end('')}}>빼기</button>
      </div>)}
      {!!list.length&&<span>{s.members.map(m=>m.name+' '+Math.round(100*(ratio[m.id]??0))+'%').join('　')}</span>}
      <select aria-label="공연 의상" value={costume} onChange={e=>dress(e.currentTarget.value)}><option value="">기본 무대 의상</option>{wear.map(w=><option value={w.id}>{w.name||w.id}</option>)}</select>
    </article>}
    {problem?<p>{problem}</p>:<button class="od-go" onClick={()=>run(x=>{
      if(!reserveShow(x,R,plan))return tell('일정과 보유곡을 다시 확인해 주세요.');
      tell('');edit([]);end('');dress('');
    })}>DAY {plan.day+1} 예매 시작</button>}<span role="status">{msg}</span></>}
    {!!s.concert?.history.length&&<details><summary>공연 티켓 · {s.concert.history.length}장</summary><div class="od-grid">{s.concert.history.slice().reverse().map(r=><Ticket s={s} r={r}/>)}</div></details>}
  </details>
}
