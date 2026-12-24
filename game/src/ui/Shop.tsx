import { Wardrobe } from './Wardrobe';
import { freshOutfits } from '../core/wardrobe';
import type { GameState } from '../core/model';
import { HOME_EVENT, RESUME_EVENT } from './ScenePause';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import SHOP_UI from '../../data/shop-ui.json';
import { grant, storyTotal } from '../core/wallet';
import { WR, commit, todayStr, useWallet } from './wallet-store';

const T = SHOP_UI.shop;
const won = (n:number) => n.toLocaleString('ko-KR')+'원';
/** 상품 확인창: 확인창만 팝업이고 닫으면(취소 · 뒤로 가기 한 번 · Esc) 상품 목록과 위치가 그대로. */
function ProductConfirm({title,close,children,scene}:{scene:'topup';title:string;close:()=>void;children:ComponentChildren}) {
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

type Shelf = 'packs'|'look';
let lastShelf: Shelf = 'packs';

export function Shop({back,dev,tickets,s,run}: {back:()=>void;dev:boolean;tickets?:boolean;s:GameState;run:(f:(x:GameState)=>unknown)=>void}) {
  const [shelf,setShelf] = useState<Shelf>(tickets ? 'packs' : lastShelf);
  const w = useWallet();
  const [panel,setPanel] = useState('');
  const toggle = (id:string) => setPanel(panel===id?'':id);
  function choose(next:Shelf) {
    if (!tickets && next!=='look') lastShelf=next; // 의상은 전체 화면이라 다음에 STORE를 열 때 바로 뜨지 않게
    setShelf(next);
    setPanel('');
  }
  const pending = <p class="sh-pend">{T.pending} · 지금은 실제 결제가 이루어지지 않아요.</p>;
  return <div class="sh-page sh-shop store146" data-store-shelf={shelf}>
    <header>
      <button class="sh-back" onClick={back} aria-label="닫기">‹</button>
      <strong data-store-title tabIndex={-1}>STORE</strong>
      <small>{dev?'개발 모드':'결제 준비 중'}</small>
    </header>
    <div class="store-grid">
      <nav aria-label="스토어 분류">
        {([['packs','LINK 대화권'],['look','코스튬 상점']] as const).map(([key,label])=>
          <div key={key} class="sh-sec"><button aria-pressed={shelf===key} onClick={()=>choose(key)}>{label}{key==='look' && freshOutfits(s).length>0 && <i class="wr-dot" aria-label="새 옷"/>}</button></div>)}
      </nav>
      <div class="catalog" key={shelf}>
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
