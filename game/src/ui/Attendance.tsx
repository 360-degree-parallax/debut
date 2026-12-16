import { useEffect, useRef, useState } from 'preact/hooks';
import uiJson from '../../data/shop-ui.json';
import { attendancePreview, chatTotal, passActive } from '../core/wallet';
import rosterSeeds from '../../data/roster-seeds.json';
import { attendLine, attendMember, attendThanks } from '../core/attend-member';
import { render } from '../text/josa';
import { portraitUrl } from './Face';
import { GiftIcon } from './GiftIcon';
import { WR, adWaitSeconds, commit, todayStr, useWallet, useWalletDate } from './wallet-store';
import {attendanceReceipt,collectAttendance,type Receipt} from '../core/operations';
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
  const {view:v, streak, bonus, base, daily, total} = attendancePreview(w,date,WR);
  const [got,setGot] = useState<Receipt|null>(null);
  const [display,show]=useState(false);
  const receipt=got??attendanceReceipt(w,date,WR);
  const balance=useRef<HTMLSpanElement>(null);
  const still=useStillArt();
  const [past,setPast] = useState(false);
  const [ad,setAd] = useState(false);
  const pass = passActive(w,date);
  const who = attendMember(date);
  const claim = () => {
    setAd(false);
    if (date !== todayStr()) return;
    const result=commit(wallet=>collectAttendance(wallet,date,WR));
    if(typeof result==='object'){setGot(result);show(true)}
    else if (result === 'past') setPast(true);
  };
  const line = (text:string) => <div class="sh-dm"><div class="bub"><span class="txt">{render(text,{이름:memberName(who)})}</span></div></div>;
  const amount=receipt?.amount??total;
  const detail=breakdown(receipt??{base,streak:bonus,pass:daily});
  const rows=Math.ceil((v.firstWeekday+v.cells.length)/7);
  return <div class="nb-body sh-page sh-att ds-store op-att" data-who={who}>
    <header class="daily-head">
      <button class="sh-back" aria-label={backLabel} onClick={back}>←</button>
      <b data-store-title tabIndex={-1}>출석 달력</b>
      <span ref={balance} class="daily-wallet" aria-label={'대화권 '+chatTotal(w)+'장'}>▤　{chatTotal(w).toLocaleString('ko-KR')}장</span>
    </header>
    <div class="daily-member">
      <img alt="" src={portraitUrl('roster/pixel/member-bust/'+who+'/'+(v.todayDone?(who==='T03'?'wink':who==='T20'?'grin':'smile'):'neutral')+'.webp')}/>
      <div class="daily-talk" aria-live="polite"><b>{memberName(who)}</b>
        {line(v.todayDone?attendThanks(who):attendLine(who))}
      </div>
    </div>
    <section class="daily-pad">
      <div class="daily-month"><strong>{v.year}.{String(v.monthNo).padStart(2,'0')}</strong>
        <span>{v.todayDone?streak+'일 연속 출석':'오늘 출석하면 '+streak+'일 연속'}</span>
      </div>
      <div class="daily-grid sh-cal" style={{gridTemplateRows:'auto repeat('+rows+', minmax(0,1fr))'}} role="list" aria-label={v.monthNo+'월 출석 달력 · '+v.checkedCount+'일 출석'}>
          {SHOP_UI.weekdays.map(d => <span class="daily-week" aria-hidden="true" key={d}>{d}</span>)}
          {Array.from({length:v.firstWeekday},(_,i) => <span key={i} aria-hidden="true"/>)}
          {v.cells.map(c => {
            const count = c.reward.chat;
            const unclaimed = c.today && !c.checked;
            const label = c.checked ? T.checked : c.missed ? T.missed : (unclaimed ? '오늘 받을 수 있는 ' : '')+'대화권 '+count+'장';
            return <span role="listitem" key={date.slice(0,7)+'-'+c.day} aria-current={c.today?'date':undefined}
              aria-label={c.day+'일 '+label+(c.milestone?' 보너스 날':'')}
              class={['sh-day',c.milestone?'extra':'',c.checked?'done on':c.missed?'lost':'',c.today?'now':'',unclaimed?'unclaimed':''].join(' ')}>
              <b>{c.day}</b>
              {c.checked ? <span class="daily-check">✓</span> : c.missed ? '–' : <span class="daily-value">{unclaimed && <GiftIcon size={12}/>}+{count}</span>}
            </span>;
          })}
        </div>
      <div class="daily-key"><span><GiftIcon size={12}/> 보너스 데이 +{WR.milestoneChat}장</span><span>✓ 출석 완료　– 미출석</span></div>
      <div class="daily-foot">
        <div class={v.todayDone?'sh-got':''} role="status">
          <strong>{past?T.past:v.todayDone?'받은 대화권':'오늘의 대화권'} {!past&&(!v.todayDone||receipt)&&<em>{amount}장</em>}</strong>
          <small>{v.todayDone&&!receipt?T.done:detail}</small>
        </div>
        {v.todayDone?<button class="op-replay" disabled={!receipt} onClick={()=>show(true)}>연출 다시 보기</button>
          :<button class="attgo sh-go" disabled={past} onClick={()=>pass?claim():setAd(true)}>
            {pass?<><GiftIcon size={18}/>{amount}장 받기</>:'광고 보고 출석하기'}
          </button>}
      </div>
    </section>
    {display&&receipt&&<Tickets r={receipt} still={still} target={balance.current} close={()=>show(false)}/>}
    {ad && <AdPrompt cancel={() => setAd(false)} claim={claim}/>}
  </div>;
}

function breakdown({base,streak,pass}:Pick<Receipt,'base'|'streak'|'pass'>){
  return ['기본 '+WR.attendChat+'장',streak&&'연속 '+streak+'장',
    base>WR.attendChat&&'보너스 '+(base-WR.attendChat)+'장',pass&&(pass===WR.goldPass.daily?'골드 ':pass===WR.passDailyChat?'실버 ':'패스 ')+pass+'장'].filter(Boolean).join(' · ');
}

function Tickets({r,still,target,close}:{r:Receipt;still:boolean;target:HTMLElement|null;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null),flying=useRef(false);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  function finish(){
    if(flying.current)return;
    const ticket=ref.current?.querySelector<HTMLElement>('.op-tickets');
    if(!target||!ticket||still){close();return}
    flying.current=true;
    const a=ticket.getBoundingClientRect(),b=target.getBoundingClientRect();
    const dx=b.x+b.width/2-a.x-a.width/2,dy=b.y+b.height/2-a.y-a.height/2;
    ref.current!.classList.add('collecting');
    const fly=ticket.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale(.1)',opacity:.25}],
      {duration:500,easing:'ease-in',fill:'forwards'});
    fly.onfinish=()=>{
      if(!ref.current)return;
      target.animate([{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],320);
      close();
    };
  }
  useBack('store',close,4);
  return <dialog ref={ref} class="op-receipt" data-gold={r.base>WR.attendChat?'yes':'no'}
    data-still={still?'yes':'no'} aria-label="대화권 획득" onCancel={e=>{e.preventDefault();close()}}>
    <div class="op-tickets" aria-hidden="true"><i/><i/><i><small>DEBUT</small>✦<b>LINK</b></i>
      {Array.from({length:12},(_,k)=><span key={k} style={{left:50+92*Math.cos(k*Math.PI/6)+'%',top:50+50*Math.sin(k*Math.PI/6)+'%'}}>{k%2?'✧':'✦'}</span>)}
    </div>
    <div class="op-total">
      <small>{r.base>WR.attendChat?'BONUS DAY':'DAILY CHECK-IN'}</small>
      <b>LINK 대화권 <em>+{r.amount}장</em></b>
      <p>{breakdown(r)}</p>
      {r.before!=null&&<div>▤　{r.before.toLocaleString('ko-KR')}장　→　<strong>{(r.before+r.amount).toLocaleString('ko-KR')}장</strong></div>}
    </div>
    <button class="op-ok" onClick={finish}>확인</button>
  </dialog>;
}
