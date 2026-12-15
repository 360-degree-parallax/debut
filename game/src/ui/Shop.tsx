import { StudioAction, fitting, type Actor } from './StudioActions';
import { useStillArt } from './Illust';
import './asset-motion.css';
import { useBack } from './navigation';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Attendance, memberName, SHOP_UI } from './Attendance';
import { ATTEND_MEMBERS } from '../core/attend-member';
import { attendancePreview, buyPass, canSpeedUp, chatTotal, claimPass, dailyDue, grant, passActive, passDaysLeft, passOffer, storyTotal, type Tier } from '../core/wallet';
import { portraitUrl } from './Face';
import { illustFor } from './illust';
import { WR, commit, todayStr, useWallet, useWalletDate } from './wallet-store';
import { VR, touch } from './vigor-store';

const T = SHOP_UI.shop;
const won = (n:number) => n.toLocaleString('ko-KR')+'원';
// 옛 스탠딩(cutout-web)은 #66에서 지움 — 픽셀 상반신으로.
const standing = (id:string) => portraitUrl(illustFor(id) ?? 'roster/pixel/member-bust/'+id+'/neutral.webp');

function useReveal(selected: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  },[selected]);
  return ref;
}

function Wardrobe({expanded,toggle}: {expanded:boolean; toggle:()=>void}) {
  const [member,select] = useState(ATTEND_MEMBERS[0]!);
  const details = useReveal(expanded ? member : null);
  const still = useStillArt();
  return <section class="sh-sec extras">
    <button class="wardrobe" aria-expanded={expanded} onClick={toggle}>
      <span><span class="type">WARDROBE</span><b>코스튬 상점</b><span class="look">{expanded?'접기':'멤버별로 보기　›'}</span></span>
      <span class="cast">{ATTEND_MEMBERS.map(id => <img key={id} src={standing(id)} alt="" style={{imageRendering:"pixelated"}}/>)}</span>
    </button>
    {expanded && <div ref={details} class="ds-info">
      <div class="names">{ATTEND_MEMBERS.map(id =>
        <button key={id} aria-pressed={member===id} onClick={() => select(id)}>{memberName(id)}</button>)}</div>
      <div class="fit"><img alt={memberName(member)+' 기본 착장'} src={standing(member)} style={{imageRendering:"pixelated"}}/><span class="type">DEBUT. / LOOK 01</span>
        {!still && member in fitting && <div key={member} class="look-action" aria-hidden="true"><StudioAction id={member as Actor} move={fitting[member as Actor]}/></div>}
      </div>
      <div class="line" aria-live="polite"><b>{memberName(member)}</b>기본 착장</div>
    </div>}
  </section>;
}

export function Shop({back,dev,attend}: {back:()=>void;dev:boolean;attend?:()=>void}) {
  const w = useWallet();
  const date = useWalletDate();
  const [localCalendar,setLocalCalendar] = useState(false);
  const [panel,setPanel] = useState('');
  const [notice,setNotice] = useState('');
  const details = useReveal(panel);
  useBack('chat',localCalendar ? ()=>setLocalCalendar(false) : undefined,2);
  if (localCalendar) return <Attendance back={() => setLocalCalendar(false)} backLabel="SHOP"/>;
  const {view,total} = attendancePreview(w,date,WR);
  const active = passActive(w,date);
  const daily = dailyDue(w,date,WR);
  const toggle = (id:string) => { setPanel(panel===id?'':id); setNotice(''); };
  const pending = <p class="sh-pend">{T.pending} · 지금은 실제 결제가 이루어지지 않아요.</p>;
  const pass = (tier:Tier) => {
    const gold = tier==='gold';
    const {price,buy,daily:perDay,total:maximum} = passOffer(w,date,WR,tier);
    const owned = active && (w.pass.tier??'silver')===tier;
    return <div key={tier}>
      <button class={'pass sh-buy '+tier} aria-expanded={panel===tier} onClick={() => toggle(tier)}>
        <span class="type">DEBUT.　/　{tier.toUpperCase()}</span>
        <span class="passname">{gold?'골드':'실버'} 매니저 패스<span class="sum">최대 {maximum}장</span></span>
        <span class="benefits">즉시 {buy}장 + <b>매일 대화권 {perDay}장</b><br/>출석 광고 면제
          {gold && <> · 진행 속도 2배 / 3배<br/><b>활력 최대치 {VR.cap} → {VR.passCap}</b></>}
        </span>
        <span class="price">{!gold && price!==WR.passPrice && <s>{won(WR.passPrice)}</s>}{won(price)}
          <span>{panel===tier?'접기　⌃':owned?'이용 중 · '+passDaysLeft(w,date)+'일 남음':'혜택 보기　›'}</span>
        </span>
        <span class="stub"><span class="pass-duration">{WR.passDays}<small>DAYS</small></span><span class="code"/></span>
      </button>
      {owned && <button class="collect" disabled={!daily} onClick={() => {
        const n = commit(x => claimPass(x,todayStr(),WR));
        if (n) setNotice('패스 대화권 '+n+'장을 받았어요.');
      }}>{daily?'오늘 대화권 '+daily+'장 받기':'오늘 패스 대화권 수령 완료'}</button>}
      {panel===tier && <div ref={details} class="ds-info">
        <p>구매 즉시 무상 대화권 {buy}장을 받아요. 구매일부터 {WR.passDays}일 동안 매일 {perDay}장씩 모두 받으면 총 {maximum}장이에요.</p>
        <p>출석할 때 일일분도 함께 받아요. 스토어에서 먼저 받았다면 출석 보상만 지급돼요.</p>
        {gold && <p>패스 이용 중 배속을 선택할 수 있어요. 오전 {VR.morningHour}시와 오후 {VR.eveningHour-12}시에 활력 {VR.passCap/2}씩 받아요.</p>}
        {pending}
        {dev && (!active || owned) && <button class="collect" onClick={() => {
          touch();
          commit(x => buyPass(x,todayStr(),WR,tier));
          setPanel(''); setNotice('시험 지급 · 대화권 +'+buy+'장');
        }}>{T.dev} · {gold?'골드':'실버'} {WR.passDays}일</button>}
      </div>}
    </div>;
  };
  return <div class="nb-body sh-page sh-shop ds-store">
    <header>
      <div class="mark" data-store-title tabIndex={-1} autoFocus={!!attend}>DEBUT<span>.</span> <small class="type">SHOP</small></div>
      <button class="wallet" aria-expanded={panel==='wallet'} onClick={() => toggle('wallet')}>
        <span class="mut">대화권</span><i>▤</i><strong>{chatTotal(w).toLocaleString('ko-KR')}</strong> <span aria-hidden="true">{panel==='wallet'?'⌃':'›'}</span>
      </button>
      <button class="sh-back" onClick={back} aria-label="닫기">×</button>
    </header>
    <div class="content">
      {panel==='wallet' && <div ref={details} class="ds-info"><p>유상 {w.chat}장 · 무상 {w.chatFree}장</p>
        {storyTotal(w)>0 && <p>{T.balanceStory} ◆ {storyTotal(w)} · {T.paidNote} {w.storyPaid}</p>}
      </div>}
      <section class="sh-sec office-brand">
        <button class="scene" onClick={attend ?? (() => setLocalCalendar(true))}>
          <span class="crew">{ATTEND_MEMBERS.map(id => <img key={id} src={portraitUrl('roster/pixel/fullbody/'+id+'.webp')} alt=""/>)}</span>
          <span class="copy"><span class="type">DAILY CHECK-IN</span><b>오늘의 출석</b>
            <span class="claim">{view.todayDone?'출석 완료 ✓':'대화권 '+total+'장 받기 ›'}</span>
          </span>
        </button>
      </section>
      <section class="sh-sec sh-pass" aria-label="매니저 패스">
        {pass('silver')}{pass('gold')}
        {canSpeedUp(w,date,WR) && <div class="rates">진행 속도
          {([1,2,3] as const).map(n => <button key={n} aria-pressed={n===(w.speed??1)} onClick={() => commit(x => { x.speed=n; })}>{n}배</button>)}
        </div>}
      </section>
      {notice && <p role="status">{notice}</p>}
      <section class="sh-sec">
        <div class="line section"><h3>LINK 대화권</h3><span class="mut">멤버와의 AI 자유 대화용</span></div>
        <div class="packs">{WR.chatPacks.map((pack,i) =>
          <button key={pack.id} class="pack" aria-expanded={panel===pack.id} onClick={() => toggle(pack.id)}>
            <span class="tickets" aria-hidden="true">{Array.from({length:i+1},(_,j) => <i key={j}>D</i>)}</span>
            <span class="amount">{pack.amount+pack.bonus}<small> 장</small></span>
            <span class="mut">{pack.bonus?<>{pack.amount}장 + <em>보너스 {pack.bonus}장</em></>:'기본 '+pack.amount+'장'}</span>
            <span class="line">{won(pack.price)}<span class="arrow">›</span></span>
          </button>)}</div>
        {WR.chatPacks.filter(p => p.id===panel).map(p => <div ref={details} class="ds-info" key={p.id}>
          <p>{p.amount+p.bonus}장 · {won(p.price)}</p>{pending}
          {dev && <button class="collect" onClick={() => {
            commit(x => grant(x,'chat',p.amount+p.bonus,'시험 지급 '+p.id,todayStr(),WR));
            setPanel('');
          }}>{T.dev} +{p.amount+p.bonus}장</button>}
        </div>)}
      </section>
      <Wardrobe expanded={panel==='wardrobe'} toggle={()=>toggle('wardrobe')}/>
    </div>
  </div>;
}
