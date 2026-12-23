import { Wardrobe } from './Wardrobe';
import { freshOutfits } from '../core/wardrobe';
import type { GameState } from '../core/model';
import { HOME_EVENT, RESUME_EVENT } from './ScenePause';
import type { ComponentChildren } from 'preact';
import { useBack } from './navigation';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Attendance, SHOP_UI } from './Attendance';
import { attendancePreview, buyPass, canSpeedUp, claimPass, dailyDue, grant, passActive, passDaysLeft, passOffer, storyTotal, type Tier } from '../core/wallet';
import { WR, commit, todayStr, useWallet, useWalletDate } from './wallet-store';
import { VR, touch } from './vigor-store';
import { grantSplit } from '../core/vigor';

const T = SHOP_UI.shop;
const won = (n:number) => n.toLocaleString('ko-KR')+'원';
/** 상품 확인창(공통): 대화권 · 패스가 같은 모양. 확인창만 팝업이고 닫으면(취소 · 뒤로 가기 한 번 · Esc) 상품 목록과 위치가 그대로. */
function ProductConfirm({title,close,children,scene}:{scene:'pass'|'topup';title:string;close:()=>void;children:ComponentChildren}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog class="ds-info ticket-detail product-confirm" data-store-confirm={scene} aria-label={title} ref={ref} onClose={close}>
    <strong>{title}</strong>
    {children}
    <button onClick={()=>ref.current?.close()}>닫기</button>
  </dialog>;
}

type Shelf = 'pass'|'packs'|'look';
let lastShelf: Shelf = 'pass';

export function Shop({back,dev,attend,tickets,s,run}: {back:()=>void;dev:boolean;tickets?:boolean;attend?:()=>void;s:GameState;run:(f:(x:GameState)=>unknown)=>void}) {
  const [shelf,setShelf] = useState<Shelf>(tickets ? 'packs' : lastShelf);
  const w = useWallet();
  const date = useWalletDate();
  const [localCalendar,setLocalCalendar] = useState(false);
  const [panel,setPanel] = useState('');
  const [notice,setNotice] = useState('');

  useBack('store',localCalendar ? ()=>setLocalCalendar(false) : undefined,2);
  if (localCalendar) return <Attendance back={() => setLocalCalendar(false)} backLabel="SHOP"/>;
  const {view,vigor} = attendancePreview(w,date,WR);
  const active = passActive(w,date);
  const daily = dailyDue(w,date,WR);
  const toggle = (id:string) => { setPanel(panel===id?'':id); setNotice(''); };
  function choose(next:Shelf) {
    if (!tickets && next!=='look') lastShelf=next; // 의상은 전체 화면이라 다음에 STORE를 열 때 바로 뜨지 않게
    setShelf(next);
    setPanel('');
    setNotice('');
  }
  const pending = <p class="sh-pend">{T.pending} · 지금은 실제 결제가 이루어지지 않아요.</p>;
  const pass = (tier:Tier) => {
    const gold = tier==='gold';
    const {price,buy,daily:perDay,total:maximum} = passOffer(w,date,WR,tier);
    const owned = active && (w.pass.tier??'silver')===tier;
    return <div key={tier} class="pass-group">
      <button class={'sh-buy '+tier} aria-expanded={panel===tier} onClick={() => toggle(tier)}>
        <span class="bx-stock" aria-hidden="true"><small>DEBUT!　MANAGER PASS</small>{gold?'GOLD':'SILVER'}</span>
        <span class="days">{WR.passDays}<small>DAYS</small></span>
        <span class="benefits">
          <b>{gold?'골드':'실버'} 매니저 패스 <strong>최대 {maximum}장</strong></b>
          <span>즉시 {buy}장 ＋ 매일 {perDay}장</span>
          <span>출석 광고 면제{gold&&<>　·　활력 {VR.cap} → {VR.passCap}</>}</span>
        <b class="cost">{!gold && price!==WR.passPrice && <s>{won(WR.passPrice)}</s>}{won(price)} ›
          {owned && <small>이용 중 · {passDaysLeft(w,date)}일 남음</small>}</b>
        </span>
        <svg viewBox="-58 -58 116 116" aria-hidden="true">
          <g stroke="currentColor" fill="none" stroke-width=".52" opacity=".55">
            {Array.from({length:42},(_,j)=><ellipse key={j} rx="54" ry="39" transform={'rotate('+j*180/42+')'}/>)}
            <circle r="33"/><circle r="30" stroke-dasharray="1 2"/>
          </g>
          <path fill="white" d="M0 -40 Q4 -5 29 -4 Q5 0 0 40 Q-5 0 -29 -4 Q-4 -5 0 -40 M24 -32 Q25 -21 34 -20 Q25 -19 24 -9 Q23 -19 14 -20 Q23 -21 24 -32"/>
        </svg>

      </button>
      {owned && <button class="collect" disabled={!daily} onClick={() => {
        const n = commit(x => claimPass(x,todayStr(),WR));
        if (n) setNotice('패스 대화권 '+n+'장을 받았어요.');
      }}>{daily?'오늘 대화권 '+daily+'장 받기':'오늘 패스 대화권 수령 완료'}</button>}
      {panel===tier && <ProductConfirm scene="pass" title={(gold?'골드':'실버')+' 매니저 패스'} close={()=>setPanel('')}>
        <p>{WR.passDays}일 · {won(price)}</p>
        <p>구매 즉시 무상 대화권 {buy}장을 받아요. 구매일부터 {WR.passDays}일 동안 매일 {perDay}장씩 모두 받으면 총 {maximum}장이에요.</p>
        <p>일일 대화권은 스토어에서 직접 받아요. 출석 도장은 패스가 있으면 광고 없이 바로 찍어요.</p>
        {gold && <p>골드는 하루 활력 상한이 {VR.passCap}까지예요. 오전 {VR.morningHour}시에 활력 {grantSplit(VR.passCap).morning}, 오후 {VR.eveningHour-12}시에 {grantSplit(VR.passCap).evening}를 받아요.</p>}
        {pending}
        {dev && (!active || owned) && <button class="collect" onClick={() => {
          touch();
          commit(x => buyPass(x,todayStr(),WR,tier));
          setPanel(''); setNotice('시험 지급 · 대화권 +'+buy+'장');
        }}>{T.dev} · {gold?'골드':'실버'} {WR.passDays}일</button>}
      </ProductConfirm>}
    </div>;
  };
  return <div class="sh-page sh-shop store146" data-store-shelf={shelf}>
    <header>
      <button class="sh-back" onClick={back} aria-label="닫기">‹</button>
      <strong data-store-title tabIndex={-1} autoFocus={!!attend}>STORE</strong>
      <small>{dev?'개발 모드':'결제 준비 중'}</small>
    </header>
    <div class="store-grid">
      <nav aria-label="스토어 분류">
        {([['pass','매니저 패스'],['packs','LINK 대화권'],['look','코스튬 상점']] as const).map(([key,label])=>
          <div key={key} class="sh-sec"><button aria-pressed={shelf===key} onClick={()=>choose(key)}>{label}{key==='look' && freshOutfits(s).length>0 && <i class="wr-dot" aria-label="새 옷"/>}</button></div>)}
        <div class="sh-sec daily-entry">
          <button class="scene" onClick={attend ?? (()=>setLocalCalendar(true))}>출석 도장
            <small>{view.todayDone?'✓ 완료':'오늘 활력 +'+vigor}</small></button>
        </div>
      </nav>
      <div class="catalog" key={shelf}>
      {shelf==='pass' && <div role="region" class="sh-pass" aria-label="매니저 패스">
        {pass('silver')}{pass('gold')}
        {canSpeedUp(w,date,WR) && <div class="rates">진행 속도
          {([1,2,3] as const).map(n => <button key={n} aria-pressed={n===(w.speed??1)} onClick={() => commit(x => { x.speed=n; })}>{n}배</button>)}
        </div>}
      </div>}
      {notice && <p role="status">{notice}</p>}
      {shelf==='packs' && <div role="region" class="ticket-shop" aria-label="LINK 대화권">
        {storyTotal(w)>0 && <p>{T.balanceStory} ◆ {storyTotal(w)} · {T.paidNote} {w.storyPaid}</p>}
        <div class="packs">{WR.chatPacks.map((pack,i) =>
          <button key={pack.id} class="pack" aria-expanded={panel===pack.id} onClick={() => toggle(pack.id)}>
            <span class="tickets" aria-hidden="true">{Array.from({length:i+1},(_,j) => <i key={j} style={{'--n':j}}>✦</i>)}</span>
            <span class="amount">LINK　{pack.amount+pack.bonus}<small> 장</small></span>
            <span class="mut">{pack.bonus?<>{pack.amount}장 + <em>보너스 {pack.bonus}장</em></>:'기본 '+pack.amount+'장'}</span>
            <span class="line">{won(pack.price)}<span class="arrow">›</span></span>
          </button>)}</div>
        {WR.chatPacks.filter(p => p.id===panel).map(p => <ProductConfirm scene="topup" title="LINK 대화권" key={p.id} close={()=>setPanel('')}>
          <p>{p.amount+p.bonus}장 · {won(p.price)}</p>{pending}
          {dev && <button class="collect" onClick={() => {
            commit(x => grant(x,'chat',p.amount+p.bonus,'시험 지급 '+p.id,todayStr(),WR));
            setPanel('');
          }}>{T.dev} +{p.amount+p.bonus}장</button>}
        </ProductConfirm>)}
      </div>}
      {shelf==='look' && <Wardrobe s={s} run={run} close={()=>setShelf(lastShelf)} goStory={()=>{setShelf(lastShelf);dispatchEvent(new Event(HOME_EVENT));dispatchEvent(new Event(RESUME_EVENT))}}/>}
      </div>
    </div>
  </div>;
}
