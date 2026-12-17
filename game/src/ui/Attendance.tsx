import { useEffect, useRef, useState } from 'preact/hooks';
import uiJson from '../../data/shop-ui.json';
import { attendancePreview, chatTotal, passActive } from '../core/wallet';
import rosterSeeds from '../../data/roster-seeds.json';
import { attendLine, attendMember, attendThanks } from '../core/attend-member';
import { render } from '../text/josa';
import { portraitUrl } from './Face';
import { GiftIcon } from './GiftIcon';
import { WR, adWaitSeconds, commit, todayStr, useWallet, useWalletDate } from './wallet-store';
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
    <h3 data-store-title tabIndex={-1} autoFocus>오늘 출석할까요?</h3>
    <p>{SHOP_UI.ad.body}</p>
    {left === null ? <button class="primary sh-ad-btn" onClick={() => setLeft(adWaitSeconds())}>{SHOP_UI.ad.watch}</button>
      : left ? <p role="status">{SHOP_UI.ad.waiting} · {left}초</p>
      : <button class="primary sh-ad-btn" onClick={claim}>{SHOP_UI.ad.confirm}</button>}
    <button class="sh-ad-btn" onClick={cancel}>{SHOP_UI.ad.cancel}</button>
  </dialog>;
}

type Props = { back: () => void; backLabel?: string };
export function Attendance(props: Props) {
  const date = useWalletDate();
  return <Calendar {...props} date={date} key={date}/>;
}

function Calendar({ back, backLabel = '닫기', date }: Props & {date:string}) {
  const w = useWallet();
  const {view:v, streak, total} = attendancePreview(w,date,WR);
  const [receipt,setReceipt]=useState<(Receipt & {after:number})|null>(null);
  const still=useStillArt();
  const [past,setPast] = useState(false);
  const [ad,setAd] = useState(false);
  const pass = passActive(w,date);
  const who = attendMember(date);
  const claim = () => {
    setAd(false);
    if (date !== todayStr()) return;
    const result=commit(wallet=>{
      const r=collectAttendance(wallet,date,WR);
      return typeof r==='object'?{...r,after:chatTotal(wallet)}:r;
    });
    if(typeof result==='object')setReceipt(result);
    else if (result === 'past') setPast(true);
  };
  const line = (text:string) => <div class="sh-dm"><div class="bub"><span class="txt">{render(text,{이름:memberName(who)})}</span></div></div>;
  return <div class="nb-body sh-page sh-att ds-store op-att" data-who={who}>
    <header class="atthead">
      <button class="sh-back" onClick={back} aria-label={backLabel}>‹</button>
      <b data-store-title tabIndex={-1}>출석 달력</b>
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
          <div><small>DEBUT.　/　ATTENDANCE</small><strong>{v.year}. {String(v.monthNo).padStart(2,'0')}</strong></div>
          <div class="type"><span class="code"/>{streak}일 연속　·　이달 출석　<b>{v.checkedCount} / {v.daysInMonth}일</b></div>
        </div>
        <div class="monthgrid sh-cal" role="list" aria-label={v.year+'년 '+v.monthNo+'월 출석 달력'}>
          {SHOP_UI.weekdays.map(d => <span class="dow" aria-hidden="true" key={d}>{d}</span>)}
          {Array.from({length:v.firstWeekday},(_,i) => <span key={i} aria-hidden="true"/>)}
          {v.cells.map(c => {
            const count = c.reward.chat;
            const unclaimed = c.today && !c.checked;
            const label = c.checked ? T.checked : c.missed ? T.missed : (unclaimed ? '오늘 받을 수 있는 ' : '')+'대화권 '+count+'장';
            return <span role="listitem" key={date.slice(0,7)+'-'+c.day} aria-current={c.today?'date':undefined}
              aria-label={c.day+'일 '+label+(c.milestone?' 보너스 날':'')}
              class={['datebox sh-day',c.milestone?'extra':'',c.checked?'done on':c.missed?'lost':'',c.today?'now':'',unclaimed?'unclaimed':''].join(' ')}>
              <b>{c.day}</b>
              {c.checked ? <span class="seal">✓</span> : c.missed ? '–' : <span class="reward">{unclaimed && <GiftIcon size={12}/>}+{count}</span>}
            </span>;
          })}
        </div>
      </section>
      {!v.todayDone&&(past?<p role="status">{T.past}</p>:
        <div class="daily-action">
          <strong>오늘의 보상　LINK 대화권 {total}장</strong>
          <button class="attgo sh-go" onClick={()=>pass?claim():setAd(true)}>
            {pass?total+'장 받기':'광고 보고 '+total+'장 받기'}
          </button>
        </div>)}
    </div>
    {receipt&&<Tickets r={receipt} still={still} close={()=>setReceipt(null)}/>}
    {ad && <AdPrompt cancel={() => setAd(false)} claim={claim}/>}
  </div>;
}

function Tickets({r,still,close}:{r:Receipt & {after:number};still:boolean;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useBack('store',close,4);
  return <dialog ref={ref} class="op-receipt" data-gold={r.base>WR.attendChat?'yes':'no'}
    data-still={still?'yes':'no'} aria-label="대화권 획득" onCancel={e=>{e.preventDefault();close()}}>
    <div class="gift03" aria-hidden="true"><i/><i/><i>LINK</i></div>
    <small>DAILY CHECK-IN</small>
    <h2>LINK 대화권 <b>+{r.amount}장</b></h2>
    {r.amount!==WR.attendChat&&<div>기본 {WR.attendChat}장{r.base>WR.attendChat&&' · 보너스 '+(r.base-WR.attendChat)+'장'}
      {r.streak>0&&' · 연속 '+r.streak+'장'}{r.pass>0&&' · 패스 '+r.pass+'장'}</div>}
    <p>보유 대화권　<b>{(r.after-r.amount).toLocaleString('ko-KR')}장　→　{r.after.toLocaleString('ko-KR')}장</b></p>
    <button class="op-ok" onClick={close}>확인</button>
  </dialog>;
}
