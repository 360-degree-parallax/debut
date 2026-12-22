import {singlePurchase} from '../core/edition';
import { useEffect, useRef, useState } from 'preact/hooks';
import uiJson from '../../data/shop-ui.json';
import { attendancePreview, passActive } from '../core/wallet';
import rosterSeeds from '../../data/roster-seeds.json';
import { attendLine, attendMember, attendThanks } from '../core/attend-member';
import { render } from '../text/josa';
import { portraitUrl } from './Face';
import { WR, adWaitSeconds, commit, todayStr, useWallet, useWalletDate } from './wallet-store';
import { grantVigor } from './vigor-store';
import {collectAttendance,type Receipt} from '../core/operations';
import {useBack} from './navigation';
import {useStillArt} from './Illust';
import './shop.css';
import './store-front.css';

export const SHOP_UI = uiJson;
const T = SHOP_UI.attend;
export const memberName = (id: string) => rosterSeeds.members.find(m => m.id === id)?.name ?? '';

function AdPrompt({ cancel, claim }: { cancel: () => void; claim: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [left,setLeft] = useState<number | null>(null);
  useEffect(() => {
    const el = dialog.current!;
    const trigger=el.closest('.sh-att')?.querySelector<HTMLButtonElement>('.attgo');
    el.showModal();
    return () => {
      el.close();
      if (trigger?.isConnected && !trigger.disabled) trigger.focus({preventScroll:true});
    };
  },[]);
  useEffect(() => {
    if (!left) return;
    const timer = setTimeout(() => setLeft(left - 1),1000);
    return () => clearTimeout(timer);
  },[left]);
  return <dialog ref={dialog} class="sh-ad ds-dialog" aria-label={SHOP_UI.ad.title}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); cancel(); }}>
    <h3 data-store-title tabIndex={-1} autoFocus>오늘 도장을 찍을까요?</h3>
    <p>{SHOP_UI.ad.body}</p>
    {left === null ? <button class="primary sh-ad-btn" onClick={() => setLeft(adWaitSeconds())}>{SHOP_UI.ad.watch}</button>
      : left ? <p role="status">{SHOP_UI.ad.waiting} · {left}초</p>
      : <button class="primary sh-ad-btn" onClick={claim}>{SHOP_UI.ad.confirm}</button>}
    <button class="sh-ad-btn" onClick={cancel}>{SHOP_UI.ad.cancel}</button>
  </dialog>;
}

type Props = { back: () => void; backLabel?: string };
export function Attendance(props: Props) {
  if(singlePurchase)return <button onClick={props.back}>닫기</button>;
  const date = useWalletDate();
  return <Stamps {...props} date={date} key={date}/>;
}

type Got = Receipt & { before: number; after: number };

function Stamps({ back, backLabel = '닫기', date }: Props & {date:string}) {
  const w = useWallet();
  const {view:v, vigor} = attendancePreview(w,date,WR);
  const [receipt,setReceipt]=useState<Got|null>(null);
  const still=useStillArt();
  const [past,setPast] = useState(false);
  const [ad,setAd] = useState(false);
  const pass = passActive(w,date);
  const who = attendMember(date);
  const last = v.cells.length;
  const claim = () => {
    setAd(false);
    if (date !== todayStr()) return;
    // 지갑에 도장을 먼저 확정하고, 그게 성공했을 때만 활력을 한 번 올린다(저장 칸이 달라 한 번에 못 묶음).
    const result = commit(wallet => collectAttendance(wallet,date,WR));
    if (typeof result === 'object') setReceipt({ ...result, ...grantVigor(result.vigor) });
    else if (result === 'past') setPast(true);
  };
  const line = (text:string) => <div class="sh-dm"><div class="bub"><span class="txt">{render(text,{이름:memberName(who)})}</span></div></div>;
  const note = v.todayDone ? (v.stamps === last ? T.lastDone : T.done) : T.keep;
  return <div class="nb-body sh-page sh-att ds-store op-att" data-who={who}>
    <header class="atthead">
      <button class="sh-back" onClick={back} aria-label={backLabel}>‹</button>
      <b data-store-title tabIndex={-1}>{T.title}</b>
    </header>
    <div class="greeting">
      <img alt="" src={portraitUrl('roster/pixel/member-bust/'+who+'/'+(v.todayDone?(who==='T03'?'wink':who==='T20'?'grin':'smile'):'neutral')+'.webp')}/>
      <div class="hello" aria-live="polite"><b>{memberName(who)}</b>
        {!v.todayDone && line(attendLine(who))}
        {v.todayDone && line(attendThanks(who))}
      </div>
    </div>
    <div class={v.todayDone?"attpad sh-got":"attpad"}>
      <section class="calendar">
        <div class="silverhead">
          <div><small>DEBUT.　/　ATTENDANCE</small><strong>도장 {v.stamps} / {last}</strong></div>
          <div class="type"><span class="code"/>지금까지　<b>{v.count}번</b></div>
        </div>
        <div class="monthgrid sh-cal stamps" role="list" aria-label={`출석 도장 ${v.stamps} / ${last}`}>
          {v.cells.map(c => {
            const unclaimed = c.state === 'today' && !v.todayDone;
            const label = c.state === 'done' ? T.checked : (unclaimed ? T.today+' · ' : '')+'활력 +'+c.vigor;
            return <span role="listitem" key={c.n} aria-current={c.state==='today'?'step':undefined}
              aria-label={c.n+'번째 도장 · '+label}
              class={['datebox sh-day',c.n===last?'extra':'',c.state==='done'?'done on':'',c.state==='today'?'now':'',unclaimed?'unclaimed':''].join(' ')}>
              <b>{c.n}</b>
              {c.state==='done' ? <span class="seal">✓</span> : <span class="reward">+{c.vigor}</span>}
            </span>;
          })}
        </div>
        <p class="attnote stampnote">{`도장마다 활력 +${v.cells[0]!.vigor}, ${last}번째는 활력 +${v.cells[last-1]!.vigor}`}</p>
      </section>
      <p class="attnote" role="status">{note}</p>
      {!v.todayDone&&(past?<p role="status">{T.past}</p>:
        <div class="daily-action">
          <strong>{v.today}번째 도장　활력 +{vigor}</strong>
          <button class="attgo sh-go" onClick={()=>pass?claim():setAd(true)}>
            {pass?'활력 '+vigor+' 받기':'광고 보고 활력 '+vigor+' 받기'}
          </button>
        </div>)}
    </div>
    {receipt&&<Tickets r={receipt} still={still} close={()=>setReceipt(null)}/>}
    {ad && <AdPrompt cancel={() => setAd(false)} claim={claim}/>}
  </div>;
}

function Tickets({r,still,close}:{r:Got;still:boolean;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useBack('store',close,4);
  const last=WR.stampVigor.length;
  return <dialog ref={ref} class="op-receipt" data-gold={r.stamp===last?'yes':'no'}
    data-still={still?'yes':'no'} aria-label="활력 획득" onCancel={e=>{e.preventDefault();close()}}>
    <div class="gift03" aria-hidden="true"><i/><i/><i>활력</i></div>
    <small>DAILY CHECK-IN</small>
    <h2>활력 <b>+{r.vigor}</b></h2>
    <div>{r.stamp}번째 도장{r.stamp===last&&' · 한 바퀴를 채웠어요'}</div>
    <p>보유 활력　<b>{r.before}　→　{r.after}</b></p>
    <button class="op-ok" onClick={close}>확인</button>
  </dialog>;
}
