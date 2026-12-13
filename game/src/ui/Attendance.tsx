// 출석 체크(DEC-139 · DEC-145): 달력형. 하루 한 번 무상 대화권을 받고, 빠진 날은 채우지 않는다. 패스가 없으면 광고 자리(가짜 기다림)를 먼저 거침. 글은 data/shop-ui.json(자리글, Codex).
import { useEffect, useState } from 'preact/hooks';
import uiJson from '../../data/shop-ui.json';
import { attendState, checkIn, chatTotal, claimPass, passActive, type Reward } from '../core/wallet';
import rosterSeeds from '../../data/roster-seeds.json';
import { attendLine, attendMember, attendThanks } from '../core/attend-member';
import { render } from '../text/josa';
import { MemberFace } from './Face';
import { WR, adWaitSeconds, commit, todayStr, useWallet } from './wallet-store';
import './shop.css';

export const SHOP_UI = uiJson as unknown as {
  glyph: { story: string; chat: string }; weekdays: string[];
  me: Record<string, string>; attend: Record<string, string>; ad: Record<string, string>; age: Record<string, string>;
  shop: Record<string, any>;
};
const T = SHOP_UI.attend;
const G = SHOP_UI.glyph;
const pad = (n: number) => String(n).padStart(2, '0');
const seedName = (id: string): string => (rosterSeeds as { members: { id: string; name: string }[] }).members.find((m) => m.id === id)?.name ?? '';
/** 오늘의 멤버가 LINK처럼 건네는 말풍선(DEC-152 ⑥, 보상은 그대로). 글은 data/return-loop.json(자리글). */
function MemberBubble({ id, text }: { id: string; text: string }) {
  const name = seedName(id);
  return (
    <div class="brow them head sh-dm">
      <span class="bav" aria-hidden="true"><MemberFace id={id} size={40} /></span>
      <div class="bub them"><span class="chat-who">{name}</span><span class="txt">{render(text, { 이름: name }) ?? text}</span></div>
    </div>
  );
}

export function Attendance({ back, backLabel = '닫기' }: { back: () => void; backLabel?: string }) {
  const w = useWallet();
  const date = todayStr();
  const v = attendState(w, date, WR);
  const [got, setGot] = useState<Reward | null>(null);
  const [past, setPast] = useState(false);
  const passOn = passActive(w, date);
  const who = attendMember(date);
  // 광고 자리: idle(닫힘) → ask(안내) → wait(가짜 기다림) → ready(확인 버튼)
  const [ad, setAd] = useState<'idle' | 'ask' | 'wait' | 'ready'>('idle');
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (ad !== 'wait') return;
    if (left <= 0) { setAd('ready'); return; }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [ad, left]);
  const claim = () => {
    const r = commit((x) => {
      const c = checkIn(x, date, WR);
      if (c.ok) claimPass(x, date, WR); // 패스 일일 대화권은 출석할 때 같이(상점 버튼으로도 받을 수 있음)
      return c;
    });
    setAd('idle');
    if (r.ok) { setGot(r.reward); setPast(false); } else if (r.why === 'past') setPast(true);
  };
  const go = () => { if (passOn) claim(); else setAd('ask'); };
  const watch = () => { const n = adWaitSeconds(); setLeft(n); setAd(n > 0 ? 'wait' : 'ready'); };
  return (
    <div class="nb-body sh-page sh-att">
      <div class="sh-head">
        <button class="nb-back sh-back" onClick={back}>{backLabel}</button>
      </div>
      <h2 class="sh-title">{T.title}</h2>
      <div class="sh-bal" aria-label={T.balance}>
        <span class="muted small">{T.balance}</span>
        <b class="sh-num">{G.chat} {chatTotal(w).toLocaleString('ko-KR')}</b>
        {v.streak > 0 && <span class="sh-streak small muted">{T.streak} <b class="sh-num">{v.streak}</b></span>}
      </div>
      <p class="hint nb-hint">{T.intro}</p>
      <MemberBubble id={who} text={attendLine(who)} />
      <h3 class="sh-month sh-num">{v.year}-{pad(v.monthNo)}</h3>
      <div class="sh-cal" role="grid" aria-label={`${v.year}-${pad(v.monthNo)}`}>
        {SHOP_UI.weekdays.map((d, i) => <span key={d} class={`sh-wd ${i === 0 ? 'sun' : ''}`} role="columnheader">{d}</span>)}
        {Array.from({ length: v.firstWeekday }, (_, i) => <span key={`b${i}`} class="sh-day blank" aria-hidden="true" />)}
        {v.cells.map((c) => (
          <span key={c.day} role="gridcell" class={`sh-day ${c.checked ? 'on' : ''} ${c.today ? 'today' : ''} ${c.milestone ? 'ms' : ''} ${c.missed ? 'missed' : ''}`}
            aria-current={c.today ? 'date' : undefined}
            aria-label={`${c.day} ${c.checked ? T.checked : c.missed ? T.missed : ''} ${c.milestone ? T.milestone : ''}`.replace(/\s+/g, ' ').trim()}>
            <i class="sh-dn">{c.day}</i>
            {c.checked
              ? <b class="sh-stamp" aria-hidden="true">✓</b>
              : <b class="sh-rw sh-num" aria-hidden="true">{G.chat}{c.reward.chat}</b>}
            {c.milestone && <u class="sh-star" aria-hidden="true">★</u>}
          </span>
        ))}
      </div>
      <button class="primary sh-go" disabled={v.todayDone} onClick={go}>{v.todayDone ? T.done : T.button}</button>
      {got && <p class="sh-got" role="status">{T.got} <b class="sh-num">{G.chat} +{got.chat}</b>{got.streak ? <span class="small muted"> ({T.streakGot} {G.chat}+{got.streak})</span> : null}</p>}
      {got && <MemberBubble id={who} text={attendThanks(who)} />}
      {past && <p class="hint" role="status">{T.past}</p>}
      {ad !== 'idle' && (
        <div class="modal sh-ad" role="dialog" aria-modal="true" aria-label={SHOP_UI.ad.title}>
          <div class="modal-card sh-ad-card">
            <h3>{SHOP_UI.ad.title}</h3>
            <p class="hint">{SHOP_UI.ad.body}</p>
            {ad === 'ask' && <button class="primary sh-ad-btn" onClick={watch}>{SHOP_UI.ad.watch}</button>}
            {ad === 'wait' && <p class="sh-ad-wait sh-num" role="status">{SHOP_UI.ad.waiting} · {left}</p>}
            {ad === 'ready' && <button class="primary sh-ad-btn" onClick={claim}>{SHOP_UI.ad.confirm}</button>}
            {ad !== 'wait' && <button class="ghost sh-ad-btn" onClick={() => setAd('idle')}>{SHOP_UI.ad.cancel}</button>}
          </div>
        </div>
      )}
    </div>
  );
}
